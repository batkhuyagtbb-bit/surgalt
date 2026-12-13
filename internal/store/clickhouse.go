package store

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"os"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/ClickHouse/clickhouse-go/v2"
	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// ClickHouse — Store-ийн ClickHouse хэрэгжилт (native протокол, clickhouse-go/v2).
//
// ClickHouse бол OLAP сан: транзакц, unique constraint, шуурхай UPDATE байхгүй.
// Тиймээс:
//   - Өөрчлөгддөг бүх entity нь ReplacingMergeTree(ver): "засвар" = шинэ ver-тэй бүтэн мөр
//     нэмэх, уншихдаа FINAL (сүүлийн хувилбар). Устгал = deleted=true мөр.
//   - Зөвхөн нэмэгддэг өгөгдөл (мессеж, мэдэгдэл, лог, үйл явдал) нь энгийн MergeTree.
//   - Тоолуур (үзэлт, борлуулалт) нь SummingMergeTree "counters" хүснэгт: нэмэх = мөр нэмэх,
//     унших = sum().
//   - Имэйл/нэрний давхардалгүй байдал, "яг нэг удаа" төлбөр, pending захиалгын дедуп зэргийг
//     Locker-ээр хангана: нэг хуулбарт процесс доторх мутекс, олон хуулбарт ClickHouse Keeper
//     дээрх түгжээ (locker.go). Имэйлийн давхардалд нэмээд бичсэний дараах шалгалт (CreateUser) бий.
type ClickHouse struct {
	conn   driver.Conn
	locker Locker         // процесс доторх эсвэл Keeper дээрх түгжээ (олон хуулбарт)
	rc     *readCache     // уншилтын кэш (clickhouse_cache.go); олон хуулбарт nil
	sess   *sessionBuffer // идэвхтэй сессийн бичилтийн буфер (clickhouse_sessbuf.go); олон хуулбарт nil
	visits *visitBuffer   // хуудас үзэлтийн хугацааны буфер (clickhouse_visitbuf.go); олон хуулбарт nil
	stop   context.CancelFunc
}

type ClickHouseOptions struct {
	// DSN: clickhouse://user:pass@host:9000/surgalt?dial_timeout=5s
	// (ClickHouse-ийн тохиргоог query параметрээр дамжуулж болно, ж: &async_insert=1&wait_for_async_insert=1)
	DSN string
	// Locker: nil бол процесс доторх (нэг хуулбар). Олон хуулбарт NewKeeperLocker өгнө.
	Locker Locker
	// CAFile: өөрийн CA-аар гарын үсэг зурсан серверийн сертификатыг шалгах PEM файл (secure=true-тэй).
	CAFile string
	// NoCache: уншилтын кэш, сессийн буферийг унтраана (CLICKHOUSE_CACHE=0 — асуудал гарвал шууд хаах).
	NoCache bool
}

// chUnknownDatabase — ClickHouse-ийн UNKNOWN_DATABASE алдааны код.
const chUnknownDatabase = 81

func NewClickHouse(ctx context.Context, o ClickHouseOptions) (*ClickHouse, error) {
	opts, err := clickhouse.ParseDSN(o.DSN)
	if err != nil {
		return nil, fmt.Errorf("clickhouse dsn: %w", err)
	}
	if o.CAFile != "" {
		pem, err := os.ReadFile(o.CAFile)
		if err != nil {
			return nil, fmt.Errorf("clickhouse ca: %w", err)
		}
		pool := x509.NewCertPool()
		if !pool.AppendCertsFromPEM(pem) {
			return nil, fmt.Errorf("clickhouse ca: %s дотор PEM сертификат алга", o.CAFile)
		}
		if opts.TLS == nil {
			opts.TLS = &tls.Config{}
		}
		opts.TLS.RootCAs = pool
		opts.TLS.MinVersion = tls.VersionTLS12
	}
	db := opts.Auth.Database
	if db == "" {
		db = "surgalt"
	}
	opts.Auth.Database = db
	if err := ensureDatabase(ctx, opts, db); err != nil {
		return nil, err
	}

	// Жижиг, олон INSERT-ийг ClickHouse өөрөө багцалж нэг part болгоно (async insert): мянга мянган суралцагчийн
	// beat/явц бичилтэд "too many parts"-гүй, дамжуулалт олон дахин өснө. wait_for_async_insert=1 тул
	// хариу ирэхэд өгөгдөл уншигдах боломжтой (бичсэний дараах шалгалтууд хэвээр). DSN-д өгвөл тэр нь давамгайлна.
	if opts.Settings == nil {
		opts.Settings = clickhouse.Settings{}
	}
	// max_query_size: has(?, id)-д дамжуулах ID-ийн жагсаалт (ж: 30 000 суралцагчийн нэр) query-ийн текст рүү
	// бичигддэг; анхны 256KB-д ~9 500 ID л багтаж, түүнээс олон бол «Max query size exceeded» алдаа гардаг байв.
	for k, v := range map[string]any{"async_insert": 1, "wait_for_async_insert": 1, "async_insert_busy_timeout_ms": 50, "async_insert_max_data_size": 1_000_000,
		"max_query_size": 16 << 20} {
		if _, ok := opts.Settings[k]; !ok {
			opts.Settings[k] = v
		}
	}
	if opts.MaxOpenConns == 0 {
		opts.MaxOpenConns = 64
	}
	if opts.MaxIdleConns == 0 {
		opts.MaxIdleConns = opts.MaxOpenConns // холболтыг нээж/хаахгүй дахин ашиглана (TIME_WAIT порт дуусахаас сэргийлнэ)
	}
	if opts.ConnMaxLifetime == 0 {
		opts.ConnMaxLifetime = time.Hour
	}
	conn, err := clickhouse.Open(opts)
	if err != nil {
		return nil, fmt.Errorf("clickhouse connect: %w", err)
	}
	c := &ClickHouse{conn: conn, locker: o.Locker}
	if c.locker == nil {
		c.locker = &LocalLocker{}
	}
	if _, single := c.locker.(*LocalLocker); single && !o.NoCache { // нэг хуулбар: бичилт бүр энэ процессоор дамжина
		bg, cancel := context.WithCancel(context.Background())
		c.stop = cancel
		c.rc = newReadCache()
		c.rc.startJanitors(bg)
		c.sess = newSessionBuffer(c)
		go c.sess.run(bg)
		c.visits = newVisitBuffer(c)
		go c.visits.run(bg)
	}
	if err := c.ensureSchema(ctx); err != nil {
		_ = conn.Close()
		return nil, err
	}
	return c, nil
}

// ensureDatabase нь өөрийн сан руу шууд холбогдоно; сан байхгүй үед л "default" сан руу холбогдож үүсгэнэ.
// Ингэснээр зөвхөн өөрийн санд эрхтэй хэрэглэгчээр (default санд хандах эрхгүй) ажиллаж болно.
func ensureDatabase(ctx context.Context, opts *clickhouse.Options, db string) error {
	pc, err := clickhouse.Open(opts)
	if err != nil {
		return fmt.Errorf("clickhouse connect: %w", err)
	}
	err = pc.Ping(ctx)
	_ = pc.Close()
	var ex *clickhouse.Exception
	if err == nil {
		return nil
	} else if !errors.As(err, &ex) || ex.Code != chUnknownDatabase {
		return fmt.Errorf("clickhouse ping: %w", err)
	}
	boot := *opts
	boot.Auth.Database = "default"
	bc, err := clickhouse.Open(&boot)
	if err != nil {
		return fmt.Errorf("clickhouse connect: %w", err)
	}
	defer bc.Close()
	if err := bc.Exec(ctx, "CREATE DATABASE IF NOT EXISTS "+quoteIdent(db)); err != nil {
		return fmt.Errorf("clickhouse create database: %w", err)
	}
	return nil
}

// Close — буферт хүлээгдэж буй сессүүдийг бичээд холболтыг хаана.
func (c *ClickHouse) Close() {
	if c.sess != nil {
		c.sess.flush(context.Background())
	}
	if c.visits != nil {
		c.visits.flush(context.Background())
	}
	if c.stop != nil {
		c.stop()
	}
	_ = c.conn.Close()
}

// DropAll нь тестэд: бүх хүснэгтийг устгана.
func (c *ClickHouse) DropAll(ctx context.Context) error {
	for _, t := range chTables {
		if err := c.conn.Exec(ctx, "DROP TABLE IF EXISTS "+t.name); err != nil {
			return err
		}
	}
	return nil
}

// DropDatabase нь тестэд: өөрийн санг бүхэлд нь устгана.
func (c *ClickHouse) DropDatabase(ctx context.Context, name string) error {
	return c.conn.Exec(ctx, "DROP DATABASE IF EXISTS "+quoteIdent(name))
}

func quoteIdent(s string) string { return "`" + strings.ReplaceAll(s, "`", "") + "`" }

// ver — ReplacingMergeTree-ийн хувилбар: наносекунд. Нэг процесст өсөх дараалалтай.
var verMu sync.Mutex
var lastVer uint64

func ver() uint64 {
	verMu.Lock()
	defer verMu.Unlock()
	v := uint64(time.Now().UnixNano())
	if v <= lastVer {
		v = lastVer + 1
	}
	lastVer = v
	return v
}

// lock нь түлхүүрээр түгжээ авна (Locker-ээс хамаарч процесс доторх эсвэл Keeper); буцаасан функцээр тавина.
func (c *ClickHouse) lock(ctx context.Context, key string) (func(), error) {
	return c.locker.Lock(ctx, key)
}

// ---- схем ----

type chTable struct{ name, ddl string }

const tsType = "DateTime64(3, 'UTC')"

// chMigrations — өмнөх хувилбарын хүснэгтэд багана нэмэх ALTER-ууд (IF NOT EXISTS тул давтахад аюулгүй).
var chMigrations = []string{
	"ALTER TABLE lesson_progress ADD COLUMN IF NOT EXISTS quiz_done_at Nullable(" + tsType + ")",
	"ALTER TABLE lessons ADD COLUMN IF NOT EXISTS assignment String DEFAULT ''",
	"ALTER TABLE submissions ADD COLUMN IF NOT EXISTS links Array(String)",
	"ALTER TABLE lessons ADD COLUMN IF NOT EXISTS discussion Bool DEFAULT true",
	"ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to String DEFAULT ''",
	"ALTER TABLE books ADD COLUMN IF NOT EXISTS download Bool DEFAULT false",
	"ALTER TABLE books ADD COLUMN IF NOT EXISTS download_price Int64 DEFAULT 0",
	"ALTER TABLE books ADD COLUMN IF NOT EXISTS file_url String DEFAULT ''",
	"ALTER TABLE book_access ADD COLUMN IF NOT EXISTS download Bool DEFAULT false",
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS access_code String DEFAULT ''",
	"ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_body String DEFAULT ''",
	"ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_name String DEFAULT ''",
	"ALTER TABLE messages ADD COLUMN IF NOT EXISTS attachment String DEFAULT ''",
	"ALTER TABLE lessons ADD COLUMN IF NOT EXISTS unlock_rule String DEFAULT ''",
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS max_warnings Int32 DEFAULT 0",
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS block_hours Int32 DEFAULT 0",
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS block_minutes Int32 DEFAULT 0",
	"ALTER TABLE lessons ADD COLUMN IF NOT EXISTS hidden Bool DEFAULT false",
	"ALTER TABLE meetings ADD COLUMN IF NOT EXISTS price Int64 DEFAULT 0",
	"ALTER TABLE meetings ADD COLUMN IF NOT EXISTS members_free Bool DEFAULT false",
	"ALTER TABLE orders ADD COLUMN IF NOT EXISTS meeting_id String DEFAULT ''",
	"ALTER TABLE submissions ADD COLUMN IF NOT EXISTS rubric String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS phone String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_pending String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS rank_hidden Bool DEFAULT false",
	"ALTER TABLE orders ADD COLUMN IF NOT EXISTS slot_id String DEFAULT ''",
	"ALTER TABLE orders ADD COLUMN IF NOT EXISTS fee Int64 DEFAULT 0", // үйлчилгээний хураамж
	"ALTER TABLE slots ADD COLUMN IF NOT EXISTS series_id String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS consent_version String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS consent_at Nullable(" + tsType + ")",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS tokens_after Nullable(" + tsType + ")",
	"ALTER TABLE notifications ADD COLUMN IF NOT EXISTS actor_id String DEFAULT ''",
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS plan String DEFAULT ''",            // системийн эрх (plans.go)
	"ALTER TABLE orders ADD COLUMN IF NOT EXISTS plan String DEFAULT ''",           // багцын захиалга
	"ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_pct Float64 DEFAULT 0", // төлөгдөх үеийн шимтгэл (0 = хуучин)
	"ALTER TABLE payouts ADD COLUMN IF NOT EXISTS bank_ref String DEFAULT ''",      // Хаан банкаар шилжүүлсэн: transferid
	"ALTER TABLE payouts ADD COLUMN IF NOT EXISTS journal String DEFAULT ''",
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS cover String DEFAULT ''",          // толгойн зургийн загвар (t01–t20)
	"ALTER TABLE submissions ADD COLUMN IF NOT EXISTS peers String DEFAULT ''",      // ангийн найзуудын үнэлгээ (JSON)
	"ALTER TABLE submissions ADD COLUMN IF NOT EXISTS tab_switches Int32 DEFAULT 0", // даалгаврын хариу бичихэд таб сольсон тоо
	"ALTER TABLE submissions ADD COLUMN IF NOT EXISTS html String DEFAULT ''",       // текст засварлагчийн хариу (цэвэрлэсэн HTML)       // банкны журналын дугаар
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS org String DEFAULT ''",              // байгууллагын гэрээ, хөтөлбөрүүд (JSON)
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS program_id String DEFAULT ''",     // байгууллагын мэргэжлийн хөтөлбөр
	"ALTER TABLE courses ADD COLUMN IF NOT EXISTS teachers Array(String)",           // байгууллагын сургалтад холбосон багш нар
	"ALTER TABLE users ADD COLUMN IF NOT EXISTS cover_y Int32 DEFAULT 50",           // нүүр зургийн босоо байрлал (%)
	"ALTER TABLE exam_attempts ADD COLUMN IF NOT EXISTS mix Bool DEFAULT false",     // хариултын хувилбарыг холисон оролдлого
	"ALTER TABLE exam_attempts ADD COLUMN IF NOT EXISTS opt_n Map(String, Int32)",   // холисон асуултын эхлэх үеийн хувилбарын тоо
	// Эцэг эхийн зөвшөөрлийн боломжийг хассан: хадгалсан нас, эцэг эхийн нэр, утсыг устгана.
	"ALTER TABLE users DROP COLUMN IF EXISTS age_group",
	"ALTER TABLE users DROP COLUMN IF EXISTS guardian_name",
	"ALTER TABLE users DROP COLUMN IF EXISTS guardian_relation",
	"ALTER TABLE users DROP COLUMN IF EXISTS guardian_phone",
	"ALTER TABLE users DROP COLUMN IF EXISTS guardian_at",
}

// chTTLs — хувийн мэдээллийг хадгалах хугацаа (нууцлалын бодлогод заасан). Хүснэгтэд TTL байхгүй үед л нэг удаа тавина
// (давтан MODIFY TTL хийвэл өгөгдлийг дахин шалгах ачаалалтай тул).
var chTTLs = []struct{ table, ttl string }{
	{"activity_events", "toDateTime(at) + INTERVAL 180 DAY"},      // хичээлийн хяналтын үйл явдал (таб солих г.м.)
	{"page_visits", "toDateTime(at) + INTERVAL 365 DAY"},          // профайл, сургалтын үзэлт
	{"quiz_logs", "toDateTime(at) + INTERVAL 365 DAY"},            // асуулт бүрийн оролдлого
	{"chat_reports", "toDateTime(created_at) + INTERVAL 730 DAY"}, // чатын мэдүүлэг
}

// chColTTLs — мөрийг (суралцсан цагийг) үлдээж, зөвхөн хувийн баганыг хугацааны дараа хоосолно.
var chColTTLs = []struct{ table, col, typ, ttl string }{
	{"study_sessions", "ip", "String", "toDateTime(started_at) + INTERVAL 180 DAY"}, // хичээл үзсэн IP хаяг
}

var chTables = []chTable{
	{"users", `(
		id String, username String, email String, password_hash String, role String,
		display_name String, headline String, bio String, avatar_url String, cover_url String,
		subjects Array(String), location String, links Map(String, String),
		created_at ` + tsType + `, storage_extra_bytes Int64, storage_expires_at Nullable(` + tsType + `),
		google_token String, phone String DEFAULT '', phone_verified String DEFAULT '', phone_pending String DEFAULT '', rank_hidden Bool DEFAULT false, consent_version String DEFAULT '', consent_at Nullable(` + tsType + `),
		tokens_after Nullable(` + tsType + `), plan String DEFAULT '',
		ver UInt64, deleted Bool DEFAULT false,
		INDEX ix_email email TYPE bloom_filter GRANULARITY 1,
		INDEX ix_username username TYPE bloom_filter GRANULARITY 1
	) ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"identities", `(provider String, subject String, user_id String, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (provider, subject)`},
	// Тоолуур: мөр нэмэх = нэмэгдүүлэх; унших = sum(). entity: user | course | book
	{"counters", `(entity String, id String, views Int64, sales Int64, revenue Int64,
		previews Int64, reads Int64, interest Int64)
	ENGINE = SummingMergeTree ORDER BY (entity, id)`},
	{"notifications", `(id String, user_id String, type String, title String, body String, link String,
		count Int64, created_at ` + tsType + `, actor_id String DEFAULT '')
	ENGINE = MergeTree ORDER BY (user_id, id) TTL toDateTime(created_at) + INTERVAL 90 DAY`},
	// Уншсан тэмдэглэгээ: user_id -> уншсан хамгийн сүүлийн мэдэгдлийн id (ID цаг хугацаагаар өсдөг).
	{"notification_reads", `(user_id String, upto String, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY user_id`},
	// Дээр нь дарж уншсан мэдэгдлүүд (upto-оос хойших; мэдэгдэлтэйгээ адил 90 хоног хадгална).
	{"notification_opens", `(user_id String, id String, at ` + tsType + `)
	ENGINE = ReplacingMergeTree ORDER BY (user_id, id) TTL toDateTime(at) + INTERVAL 90 DAY`},
	// Цаг захиалга: багшийн сул цаг ба захиалга нэг мөрөнд (slots.go).
	{"slots", `(id String, teacher_id String, starts_at ` + tsType + `, duration_min Int32, mode String, price Int64,
		location String, student_id String, student_name String, note String, hold_by String,
		hold_until Nullable(` + tsType + `), series_id String DEFAULT '', meeting_id String, meet_url String, created_at ` + tsType + `,
		ver UInt64, deleted Bool DEFAULT false,
		INDEX ix_id id TYPE bloom_filter GRANULARITY 1,
		INDEX ix_student student_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (teacher_id, id)`},
	{"meetings", `(id String, teacher_id String, course_id String, title String, starts_at ` + tsType + `,
		duration_min Int32, meet_url String, event_id String, created_at ` + tsType + `, price Int64 DEFAULT 0,
		members_free Bool DEFAULT false, ver UInt64,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"courses", `(id String, teacher_id String, title String, description String, price Int64,
		published Bool, drip Bool, unlock_all_paid Bool, camera String, certificate Bool,
		created_at ` + tsType + `, updated_at ` + tsType + `, ver UInt64, deleted Bool DEFAULT false,
		max_warnings Int32 DEFAULT 0, block_hours Int32 DEFAULT 0, block_minutes Int32 DEFAULT 0,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"lessons", `(id String, course_id String, title String, content String, video_url String,
		is_free Bool, price Int64, unlock_after_h Int32, always_open Bool, format String, mode String,
		section String, blocks String, active_min Int32, exam String, position Int32,
		created_at ` + tsType + `, ver UInt64, deleted Bool DEFAULT false, assignment String DEFAULT '', discussion Bool DEFAULT true, unlock_rule String DEFAULT '',
		hidden Bool DEFAULT false)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (course_id, id)`},
	{"comments", `(id String, course_id String, lesson_id String, teacher_id String, user_id String, user_name String,
		parent_id String, body String, created_at ` + tsType + `, deleted Bool DEFAULT false, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (lesson_id, id)`},
	{"likes", `(target String, target_id String, user_id String, liked Bool, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (target, target_id, user_id)`},
	{"submissions", `(id String, user_id String, user_name String, course_id String, lesson_id String, teacher_id String,
		text String, files Array(String), submitted_at ` + tsType + `, late Bool, score Nullable(Int32), feedback String,
		graded_at Nullable(` + tsType + `), ver UInt64, links Array(String), rubric String DEFAULT '')
	ENGINE = ReplacingMergeTree(ver) ORDER BY (lesson_id, user_id)`},
	{"lesson_progress", `(user_id String, course_id String, lesson_id String, viewed_at ` + tsType + `,
		completed_at Nullable(` + tsType + `), quiz Map(String, Bool), quiz_done_at Nullable(` + tsType + `), ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, lesson_id)`},
	{"enrollments", `(user_id String, course_id String, teacher_id String, created_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, course_id)`},
	{"chat_hides", `(user_id String, conversation_id String, at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, conversation_id)`},
	// Гар утасны апп-ын FCM токен (push_devices.go). Токен нэг л хэрэглэгчийнх (UpsertPushDevice түгжээгээр);
	// 270 хоног дахин бүртгэгдээгүй төхөөрөмж (FCM ч тийм токеныг хүчингүй болгодог) ба устгасан мөр TTL-ээр арилна.
	{"push_devices", `(user_id String, token String, platform String, updated_at ` + tsType + `,
		ver UInt64, deleted Bool DEFAULT false,
		INDEX ix_token token TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, token) TTL toDateTime(updated_at) + INTERVAL 270 DAY`},
	// Давтах сануулга (reviews.go): (суралцагч, хичээл, үе шат) нэг л удаа.
	{"review_reminders", `(user_id String, lesson_id String, stage Int32, course_id String, sent_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, lesson_id, stage) TTL toDateTime(sent_at) + INTERVAL 120 DAY`},
	{"course_unlocks", `(user_id String, course_id String, code_hash String, at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, course_id)`},
	// Дарааллын «багш гараар нээнэ» хичээлийг багш тодорхой суралцагчид нээсэн эрх (lesson_grants.go).
	{"lesson_grants", `(user_id String, course_id String, lesson_id String, granted_by String, at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, course_id, lesson_id)`},
	// Журнал: багшийн сургалтын хүрээнд суралцагчид өгсөн нэр, бүлэг, архив, өгөгдөл устгасан тэмдэг (journal_meta.go).
	{"course_student_meta", `(course_id String, user_id String, alias String, grp String, archived Bool,
		archived_at Nullable(` + tsType + `), reset_at Nullable(` + tsType + `), reset_by String,
		updated_by String, updated_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (course_id, user_id)`},
	// Ухаалаг журнал (journal_grades.go): сургалтын дүнгийн тохиргоо (JSON, ver-ээр өрсөлдөөн илрүүлнэ), багшийн гар
	// дүн/тэмдэг (col_id "c_<ID>" гар багана, "l:<хичээл>" платформын нүдний тэмдэг), өөрчлөлтийн түүх (730 хоног).
	{"journal_config", `(course_id String, data String CODEC(ZSTD(3)), updated_by String, updated_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY course_id`},
	{"journal_marks", `(course_id String, user_id String, col_id String, val Nullable(Float64), mark LowCardinality(String), note String,
		updated_by String, updated_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (course_id, user_id, col_id)`},
	{"journal_mark_log", `(course_id String, user_id String, col_id String, old_val Nullable(Float64), new_val Nullable(Float64),
		old_mark String, new_mark String, src LowCardinality(String), edited_by String, at ` + tsType + `)
	ENGINE = MergeTree ORDER BY (course_id, user_id, col_id, at) TTL toDateTime(at) + INTERVAL 730 DAY`},
	// Бүлэг чатын харилцан үнэлгээ: суралцагч ангийн найздаа өгсөн «хамтарч ажилласан» оноо, ерөнхий (lesson_id "")
	// эсвэл хичээл бүрээр (peer_ratings.go).
	// snap_* — суралцагчийн өдрийн snapshot-д: өнөөдрийн хилээс өмнөх төлөв (store.PeerRating).
	{"peer_ratings", `(course_id String, rater_id String, ratee_id String, lesson_id String, score UInt8, updated_at ` + tsType + `,
		ver UInt64, deleted UInt8, snap_score UInt8, snap_at ` + tsType + `, snap_ok UInt8)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (course_id, ratee_id, rater_id, lesson_id)`},
	{"lesson_access", `(user_id String, lesson_id String, course_id String, teacher_id String,
		created_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, lesson_id)`},
	{"orders", `(id String, kind String, storage_mb Int64, months Int32, user_id String, course_id String,
		lesson_id String, book_id String, meeting_id String DEFAULT '', slot_id String DEFAULT '', teacher_id String, title String, amount Int64, status String,
		created_at ` + tsType + `, paid_at Nullable(` + tsType + `), applied Bool DEFAULT false, fee Int64 DEFAULT 0,
		plan String DEFAULT '', commission_pct Float64 DEFAULT 0, ver UInt64,
		INDEX ix_user user_id TYPE bloom_filter GRANULARITY 1,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"conversations", `(id String, teacher_id String, visitor_key String, visitor_name String, user_id String,
		kind String, course_id String, last_message String, created_at ` + tsType + `,
		last_message_at ` + tsType + `, ver UInt64,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1,
		INDEX ix_user user_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"messages", `(id String, conversation_id String, teacher_id String, visitor_key String, sender String,
		sender_id String, sender_name String, body String, created_at ` + tsType + `,
		reply_to String DEFAULT '', reply_body String DEFAULT '', reply_name String DEFAULT '', attachment String DEFAULT '')
	ENGINE = MergeTree ORDER BY (conversation_id, id)`},
	{"message_edits", `(message_id String, conversation_id String, body String, deleted Bool, edited_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (conversation_id, message_id)`},
	{"conversation_members", `(conversation_id String, user_id String, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (conversation_id, user_id)`},
	{"message_reactions", `(message_id String, user_key String, name String, emoji String, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (message_id, user_key)`},
	{"conversation_reads", `(conversation_id String, user_key String, last_id String, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (conversation_id, user_key)`},
	{"chat_reports", `(id String, conversation_id String, conv_kind String, teacher_id String, message_id String,
		reporter_key String, reporter_id String, reporter_name String, target_key String, target_id String, target_name String,
		reason String, note String, context String, status String, resolution String, resolved_by String,
		created_at ` + tsType + `, resolved_at Nullable(` + tsType + `), ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"conversation_blocks", `(conversation_id String, side String, deleted Bool, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (conversation_id, side)`},
	{"rank_points", `(user_id String, course_id String, points Int32, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, course_id)`},
	{"rank_levels", `(user_id String, level Int32, awarded_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY user_id`},
	{"box_opens", `(id String, user_id String, box String, animal Int32, cost Int32, refund Int32, opened_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, id)`},
	{"exam_attempts", `(id String, user_id String, user_name String, course_id String, lesson_id String,
		teacher_id String, started_at ` + tsType + `, deadline_at Nullable(` + tsType + `),
		finished_at Nullable(` + tsType + `), status String, reason String, score Float64, max Float64,
		pct Int32, passed Bool, violations Int32, results Map(String, Bool), order_ids Array(String), mix Bool DEFAULT false, opt_n Map(String, Int32), ver UInt64,
		INDEX ix_user user_id TYPE bloom_filter GRANULARITY 1,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"study_sessions", `(id String, user_id String, user_name String, course_id String, lesson_id String,
		teacher_id String, kind String, title String, started_at ` + tsType + `, last_at ` + tsType + `,
		active_sec Int32, idle_sec Int32, away_sec Int32, focus_sum Float64, focus_n Int32, camera Bool,
		ip String, ended Bool, end_reason String, counts Map(String, Int32), ver UInt64,
		INDEX ix_user user_id TYPE bloom_filter GRANULARITY 1,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"activity_events", `(id String, user_id String, user_name String, course_id String, lesson_id String,
		teacher_id String, session_id String, type String, detail String, at ` + tsType + `)
	ENGINE = MergeTree ORDER BY (teacher_id, at, id)`},
	{"quiz_logs", `(id String, user_id String, user_name String, course_id String, lesson_id String,
		teacher_id String, block_id String, question String, correct Bool, ms Int32, at ` + tsType + `)
	ENGINE = MergeTree ORDER BY (teacher_id, at, id)`},
	{"reflections", `(id String, user_id String, user_name String, course_id String, lesson_id String,
		lesson String, teacher_id String, text String, words Int32, at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"video_watches", `(id String, user_id String, user_name String, course_id String, lesson_id String,
		teacher_id String, block_id String, duration Int32, buckets Map(Int32, Int32), at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"books", `(id String, teacher_id String, kind String, title String, author String, description String,
		cover_url String, price Int64, published Bool, pages Int32, preview_n Int32,
		created_at ` + tsType + `, updated_at ` + tsType + `, ver UInt64, deleted Bool DEFAULT false)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"book_access", `(user_id String, book_id String, created_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, book_id)`},
	{"meeting_access", `(user_id String, meeting_id String, course_id String, teacher_id String, created_at ` + tsType + `, ver UInt64,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, meeting_id)`},
	{"page_visits", `(id String, teacher_id String, kind String, target_id String, visitor_id String, user_name String,
		at ` + tsType + `, seconds Int32, referrer String, device String, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (teacher_id, at, id)`},
	{"payment_invoices", `(order_id String, provider String, invoice_id String, amount Int64, qr_text String, urls String,
		created_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY order_id`},
	{"book_events", `(id String, book_id String, teacher_id String, user_id String, user_name String,
		type String, detail String, ip String, at ` + tsType + `)
	ENGINE = MergeTree ORDER BY (teacher_id, at, id)`},
	// Багшийн орлого хүлээн авах данс ба татах хүсэлт (payouts.go).
	{"payout_accounts", `(teacher_id String, bank String, account_no String, account_name String, schedule String,
		schedule_at ` + tsType + `, updated_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY teacher_id`},
	{"payouts", `(id String, teacher_id String, amount Int64, bank String, account_no String, account_name String,
		status String, auto Bool, note String, created_at ` + tsType + `, processed_at Nullable(` + tsType + `),
		processed_by String, bank_ref String DEFAULT '', journal String DEFAULT '', ver UInt64,
		INDEX ix_teacher teacher_id TYPE bloom_filter GRANULARITY 1)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	// Суралцагчийн маркераар тодруулсан хэсгүүд (highlights.go) — зөвхөн өөрт нь харагдана.
	{"highlights", `(user_id String, lesson_id String, data String, updated_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (user_id, lesson_id)`},
	// «Үүлэн үг» хэсгийн хариултууд (cloud.go) — суралцагч бүрийн сүүлийн илгээлт.
	{"cloud_answers", `(lesson_id String, block_id String, user_id String, words Array(String), at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (lesson_id, block_id, user_id)`},
	// «Цагаан самбар» (board.go) — өрөө бүрийн сүүлийн агшин зураг (Fabric.js объектууд, JSON).
	{"board_rooms", `(lesson_id String, block_id String, room String, data String CODEC(ZSTD(3)), updated_at ` + tsType + `, ver UInt64)
	ENGINE = ReplacingMergeTree(ver) ORDER BY (lesson_id, block_id, room)`},
	// Хянагчийн самбар: сайтын хуудас нээлт (хөтчөөс; 400 хоног) ба платформын зардлын бүртгэл (admin.go).
	{"site_hits", `(at ` + tsType + `, visitor_id String, user_id String, path String, referrer String, device String)
	ENGINE = MergeTree ORDER BY at TTL toDateTime(at) + INTERVAL 400 DAY`},
	// Багш хооронд хуваалцалт (lesson_share.go).
	{"shares", `(id String, from_id String, to_id String, course_id String, lesson_id String, mode String,
		created_at ` + tsType + `, ver UInt64, deleted Bool DEFAULT false)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
	{"admin_expenses", `(id String, date ` + tsType + `, category String, amount Int64, note String, created_by String,
		created_at ` + tsType + `, ver UInt64, deleted Bool DEFAULT false)
	ENGINE = ReplacingMergeTree(ver) ORDER BY id`},
}

func (c *ClickHouse) ensureSchema(ctx context.Context) error {
	for _, t := range chTables {
		if err := c.conn.Exec(ctx, "CREATE TABLE IF NOT EXISTS "+t.name+" "+t.ddl); err != nil {
			return fmt.Errorf("clickhouse schema %s: %w", t.name, err)
		}
	}
	// Хуучин сангуудад нэмэгдсэн баганууд (шинэ санд DDL-д байгаа; IF NOT EXISTS тул давтахад аюулгүй).
	for _, alter := range chMigrations {
		if err := c.conn.Exec(ctx, alter); err != nil {
			return fmt.Errorf("clickhouse migrate: %w", err)
		}
	}
	for _, t := range chTTLs {
		var ddl string
		if err := c.conn.QueryRow(ctx, "SELECT create_table_query FROM system.tables WHERE database = currentDatabase() AND name = ?", t.table).Scan(&ddl); err != nil {
			return fmt.Errorf("clickhouse ttl %s: %w", t.table, err)
		}
		if strings.Contains(ddl, " TTL ") {
			continue
		}
		if err := c.conn.Exec(ctx, "ALTER TABLE "+t.table+" MODIFY TTL "+t.ttl); err != nil {
			return fmt.Errorf("clickhouse ttl %s: %w", t.table, err)
		}
	}
	for _, t := range chColTTLs {
		var ddl string
		if err := c.conn.QueryRow(ctx, "SELECT create_table_query FROM system.tables WHERE database = currentDatabase() AND name = ?", t.table).Scan(&ddl); err != nil {
			return fmt.Errorf("clickhouse ttl %s.%s: %w", t.table, t.col, err)
		}
		if strings.Contains(ddl, "`"+t.col+"` "+t.typ+" TTL ") {
			continue
		}
		if err := c.conn.Exec(ctx, "ALTER TABLE "+t.table+" MODIFY COLUMN "+t.col+" "+t.typ+" TTL "+t.ttl); err != nil {
			return fmt.Errorf("clickhouse ttl %s.%s: %w", t.table, t.col, err)
		}
	}
	return nil
}

// ---- туслах ----

// insert нь нэг мөрийг багцын API-аар бичнэ (массив, map, Nullable төрлийг найдвартай холбоно).
func (c *ClickHouse) insert(ctx context.Context, table string, cols []string, vals ...any) error {
	if len(cols) != len(vals) {
		return fmt.Errorf("insert %s: %d багана, %d утга", table, len(cols), len(vals))
	}
	b, err := c.conn.PrepareBatch(ctx, "INSERT INTO "+table+" ("+strings.Join(cols, ", ")+")")
	if err != nil {
		return err
	}
	if err := b.Append(vals...); err != nil {
		return err
	}
	return b.Send()
}

// query нь мөр бүрт fn дуудна.
func (c *ClickHouse) query(ctx context.Context, q string, args []any, fn func(driver.Rows) error) error {
	rows, err := c.conn.Query(ctx, q, args...)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		if err := fn(rows); err != nil {
			return err
		}
	}
	return rows.Err()
}

// count нь нэг тоон утга буцаана.
func (c *ClickHouse) count(ctx context.Context, q string, args ...any) (int64, error) {
	var n uint64
	err := c.query(ctx, q, args, func(r driver.Rows) error { return r.Scan(&n) })
	return int64(n), err
}

// nzStrings / nzLinks — nil-ийг хоосон болгоно (драйвер nil массив/map-ыг холбохгүй).
func nzStrings(v []string) []string {
	if v == nil {
		return []string{}
	}
	return v
}

func nzLinks(v map[string]string) map[string]string {
	if v == nil {
		return map[string]string{}
	}
	return v
}

func nullTime(t *time.Time) *time.Time {
	if t == nil || t.IsZero() {
		return nil
	}
	u := t.UTC()
	return &u
}

func nilIfZero(t time.Time) *time.Time {
	if t.IsZero() {
		return nil
	}
	return &t
}

// ---- тоолуур ----

func (c *ClickHouse) counterAdd(ctx context.Context, entity, id string, col string, by int64) error {
	cols := []string{"entity", "id", "views", "sales", "revenue", "previews", "reads", "interest"}
	vals := []any{entity, id, int64(0), int64(0), int64(0), int64(0), int64(0), int64(0)}
	for i, cname := range cols {
		if cname == col {
			vals[i] = by
		}
	}
	return c.insert(ctx, "counters", cols, vals...)
}

type counterRow struct{ views, sales, revenue, previews, reads, interest int64 }

func (c *ClickHouse) counters(ctx context.Context, entity string, ids []string) (map[string]counterRow, error) {
	out := map[string]counterRow{}
	if len(ids) == 0 {
		return out, nil
	}
	err := c.query(ctx, `SELECT id, sum(views), sum(sales), sum(revenue), sum(previews), sum(reads), sum(interest)
		FROM counters WHERE entity = ? AND has(?, id) GROUP BY id`, []any{entity, ids}, func(r driver.Rows) error {
		var id string
		var cr counterRow
		if err := r.Scan(&id, &cr.views, &cr.sales, &cr.revenue, &cr.previews, &cr.reads, &cr.interest); err != nil {
			return err
		}
		out[id] = cr
		return nil
	})
	return out, err
}

// ---- хэрэглэгч ----

const userCols = `id, username, email, password_hash, role, display_name, headline, bio, avatar_url, cover_url,
	subjects, location, links, created_at, storage_extra_bytes, storage_expires_at, google_token, phone, phone_verified, phone_pending, rank_hidden, consent_version, consent_at, tokens_after, deleted, plan, org, cover_y`

func scanUser(r driver.Rows) (*User, bool, error) {
	var u User
	var role string
	var deleted bool
	var exp *time.Time
	var plan, org string
	var coverY int32
	if err := r.Scan(&u.ID, &u.Username, &u.Email, &u.PasswordHash, &role, &u.DisplayName, &u.Headline, &u.Bio,
		&u.AvatarURL, &u.CoverURL, &u.Subjects, &u.Location, &u.Links, &u.CreatedAt, &u.StorageExtraBytes, &exp,
		&u.GoogleToken, &u.Phone, &u.PhoneVerified, &u.PhonePending, &u.RankHidden, &u.ConsentVersion, &u.ConsentAt, &u.TokensAfter, &deleted, &plan, &org, &coverY); err != nil {
		return nil, false, err
	}
	u.CoverY = int(coverY)
	u.Role = Role(role)
	u.Plan = decodePlan(plan)
	u.Org = decodeOrg(org)
	u.StorageExpiresAt = exp
	u.MeetConnected = u.GoogleToken != ""
	if u.Subjects == nil {
		u.Subjects = []string{}
	}
	if u.Links == nil {
		u.Links = map[string]string{}
	}
	return &u, deleted, nil
}

func (c *ClickHouse) writeUser(ctx context.Context, u *User, deleted bool) error {
	defer c.forgetUser(u.ID)
	return c.insert(ctx, "users", []string{"id", "username", "email", "password_hash", "role", "display_name", "headline", "bio",
		"avatar_url", "cover_url", "subjects", "location", "links", "created_at", "storage_extra_bytes", "storage_expires_at",
		"google_token", "phone", "phone_verified", "phone_pending", "rank_hidden", "consent_version", "consent_at", "tokens_after", "plan", "org", "cover_y", "ver", "deleted"},
		u.ID, u.Username, u.Email, u.PasswordHash, string(u.Role), u.DisplayName, u.Headline, u.Bio,
		u.AvatarURL, u.CoverURL, nzStrings(u.Subjects), u.Location, nzLinks(u.Links), u.CreatedAt.UTC(), u.StorageExtraBytes,
		nullTime(u.StorageExpiresAt), u.GoogleToken, u.Phone, u.PhoneVerified, u.PhonePending, u.RankHidden, u.ConsentVersion, nullTime(u.ConsentAt), nullTime(u.TokensAfter), u.Plan.encode(), u.Org.encode(), int32(u.CoverY), ver(), deleted)
}

func (c *ClickHouse) userWhere(ctx context.Context, where string, args ...any) (*User, error) {
	var found *User
	err := c.query(ctx, "SELECT "+userCols+" FROM users FINAL WHERE "+where+" LIMIT 1", args, func(r driver.Rows) error {
		u, deleted, err := scanUser(r)
		if err != nil {
			return err
		}
		if !deleted {
			found = u
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	if found == nil {
		return nil, ErrNotFound
	}
	cs, err := c.counters(ctx, "user", []string{found.ID})
	if err != nil {
		return nil, err
	}
	found.ProfileViews = cs[found.ID].views
	return found, nil
}

func (c *ClickHouse) CreateUser(ctx context.Context, u *User) error {
	unlock, err := c.lock(ctx, "users")
	if err != nil {
		return err
	}
	defer unlock()
	email := strings.ToLower(u.Email)
	n, err := c.count(ctx, "SELECT count() FROM users FINAL WHERE deleted = false AND (email = ? OR username = ?)", email, u.Username)
	if err != nil {
		return err
	}
	if n > 0 {
		return ErrConflict
	}
	u.ID, u.CreatedAt, u.Email = NewID(), time.Now(), email
	if u.CoverY == 0 {
		u.CoverY = 50 // нүүр зураг голлож харагдана
	}
	if err := c.writeUser(ctx, u, false); err != nil {
		return err
	}
	// Хоёр дахь хамгаалалт (түгжээ алдагдсан ч): ижил имэйл/нэртэй хэд хэдэн мөр үүссэн бол зөвхөн
	// хамгийн эрт ID-тай нь үлдэнэ — ID цаг хугацаагаар өсдөг тул бүх хуулбар ижил шийдвэрт хүрнэ.
	var first string
	if err := c.query(ctx, "SELECT min(id) FROM users FINAL WHERE deleted = false AND (email = ? OR username = ?)", []any{email, u.Username},
		func(r driver.Rows) error { return r.Scan(&first) }); err != nil {
		return err
	}
	if first != "" && first != u.ID {
		_ = c.writeUser(ctx, u, true) // өөрийн мөрөө устгасан гэж тэмдэглэнэ
		return ErrConflict
	}
	return nil
}

func (c *ClickHouse) UserByID(ctx context.Context, id string) (*User, error) {
	if c.rc == nil {
		return c.userWhere(ctx, "id = ?", id)
	}
	u, err := c.rc.users.GetOrLoad(ctx, id, func(ctx context.Context) (User, error) {
		u, err := c.userWhere(ctx, "id = ?", id)
		if err != nil {
			return User{}, err
		}
		return *u, nil
	})
	if err != nil {
		return nil, err
	}
	u = deepCopy(u)
	return &u, nil
}

func (c *ClickHouse) UserByEmail(ctx context.Context, email string) (*User, error) {
	return c.userWhere(ctx, "email = ?", strings.ToLower(email))
}

func (c *ClickHouse) UserByUsername(ctx context.Context, username string) (*User, error) {
	return c.userWhere(ctx, "username = ?", username)
}

func (c *ClickHouse) UsersByRecoveryPhone(ctx context.Context, phone string) ([]User, error) {
	out := []User{}
	if phone == "" {
		return out, nil
	}
	err := c.query(ctx, "SELECT "+userCols+" FROM users FINAL WHERE phone_verified = ? OR phone_pending = ? LIMIT 20", []any{phone, phone}, func(r driver.Rows) error {
		u, deleted, err := scanUser(r)
		if err == nil && !deleted {
			out = append(out, *u)
		}
		return err
	})
	return out, err
}

func (c *ClickHouse) UpdateProfile(ctx context.Context, id string, p ProfileUpdate) error {
	unlock, err := c.lock(ctx, "user:"+id)
	if err != nil {
		return err
	}
	defer unlock()
	u, err := c.UserByID(ctx, id)
	if err != nil {
		return err
	}
	if u.CoverURL != p.CoverURL {
		u.CoverY = 50 // шинэ нүүр зураг голлож эхэлнэ
	}
	u.DisplayName, u.Headline, u.Bio, u.AvatarURL, u.CoverURL = p.DisplayName, p.Headline, p.Bio, p.AvatarURL, p.CoverURL
	u.Subjects, u.Location, u.Links, u.Phone = cloneStrings(p.Subjects), p.Location, cloneLinks(p.Links), p.Phone
	return c.writeUser(ctx, u, false)
}

func (c *ClickHouse) UpdateUsername(ctx context.Context, id, username string) error {
	unlock, err := c.lock(ctx, "users")
	if err != nil {
		return err
	}
	defer unlock()
	n, err := c.count(ctx, "SELECT count() FROM users FINAL WHERE deleted = false AND username = ? AND id != ?", username, id)
	if err != nil {
		return err
	}
	if n > 0 {
		return ErrConflict
	}
	_, err = c.UpdateUser(ctx, id, func(u *User) error { u.Username = username; return nil }) // мөрийг бүхэлд нь дахин бичдэг тул хэрэглэгчийн түгжээ ч авна
	return err
}

func (c *ClickHouse) OrgsManagedBy(ctx context.Context, userID string) ([]User, error) {
	out := []User{}
	if userID == "" {
		return out, nil
	}
	err := c.query(ctx, "SELECT "+userCols+" FROM users FINAL WHERE org != '' AND position(org, ?) > 0 LIMIT 50", []any{userID}, func(r driver.Rows) error {
		u, deleted, err := scanUser(r)
		if err != nil {
			return err
		}
		if !deleted && u.Org != nil && slices.Contains(u.Org.Managers, userID) {
			out = append(out, *u)
		}
		return nil
	})
	return out, err
}

func (c *ClickHouse) UsersByIDs(ctx context.Context, ids []string) ([]User, error) {
	out := []User{}
	if len(ids) == 0 {
		return out, nil
	}
	err := c.query(ctx, "SELECT "+userCols+" FROM users FINAL WHERE has(?, id)", []any{ids}, func(r driver.Rows) error {
		u, deleted, err := scanUser(r)
		if err != nil {
			return err
		}
		if !deleted {
			out = append(out, *u)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	cs, err := c.counters(ctx, "user", ids)
	if err != nil {
		return nil, err
	}
	for i := range out {
		out[i].ProfileViews = cs[out[i].ID].views
	}
	return out, nil
}

func (c *ClickHouse) TeacherStudentCount(ctx context.Context, teacherID string) (int64, error) {
	return c.count(ctx, `SELECT uniqExact(user_id) FROM (
		SELECT user_id FROM enrollments FINAL WHERE teacher_id = ?
		UNION ALL SELECT user_id FROM lesson_access FINAL WHERE teacher_id = ?)`, teacherID, teacherID)
}

func (c *ClickHouse) UpdateUser(ctx context.Context, id string, fn func(*User) error) (*User, error) {
	unlock, err := c.lock(ctx, "user:"+id)
	if err != nil {
		return nil, err
	}
	defer unlock()
	u, err := c.UserByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := fn(u); err != nil {
		return nil, err
	}
	return u, c.writeUser(ctx, u, false)
}

func (c *ClickHouse) SetGoogleToken(ctx context.Context, userID, encrypted string) error {
	unlock, err := c.lock(ctx, "user:"+userID)
	if err != nil {
		return err
	}
	defer unlock()
	u, err := c.UserByID(ctx, userID)
	if err != nil {
		return err
	}
	u.GoogleToken = encrypted
	return c.writeUser(ctx, u, false)
}

func (c *ClickHouse) IncViews(ctx context.Context, profile map[string]int64, course map[string]int64) error {
	for id, n := range profile {
		if err := c.counterAdd(ctx, "user", id, "views", n); err != nil {
			return err
		}
	}
	for id, n := range course {
		if err := c.counterAdd(ctx, "course", id, "views", n); err != nil {
			return err
		}
	}
	return nil
}

// ---- гадаад нэвтрэлт ----

func (c *ClickHouse) UserByIdentity(ctx context.Context, provider, subject string) (*User, error) {
	var uid string
	err := c.query(ctx, "SELECT user_id FROM identities FINAL WHERE provider = ? AND subject = ? LIMIT 1", []any{provider, subject},
		func(r driver.Rows) error { return r.Scan(&uid) })
	if err != nil {
		return nil, err
	}
	if uid == "" {
		return nil, ErrNotFound
	}
	return c.UserByID(ctx, uid)
}

func (c *ClickHouse) LinkIdentity(ctx context.Context, userID, provider, subject string) error {
	return c.insert(ctx, "identities", []string{"provider", "subject", "user_id", "ver"}, provider, subject, userID, ver())
}

// UnlinkIdentity — хоосон user_id-тай шинэ хувилбар (UserByIdentity үүнийг ErrNotFound гэж үзнэ).
func (c *ClickHouse) UnlinkIdentity(ctx context.Context, provider, subject string) error {
	return c.insert(ctx, "identities", []string{"provider", "subject", "user_id", "ver"}, provider, subject, "", ver())
}

func (c *ClickHouse) IdentityProviders(ctx context.Context, userID string) ([]string, error) {
	out := []string{}
	err := c.query(ctx, "SELECT DISTINCT provider FROM identities FINAL WHERE user_id = ?", []any{userID}, func(r driver.Rows) error {
		var p string
		if err := r.Scan(&p); err != nil {
			return err
		}
		out = append(out, p)
		return nil
	})
	return out, err
}

// ---- мэдэгдэл ----

func (c *ClickHouse) AddNotifications(ctx context.Context, ns []*Notification) error {
	if len(ns) == 0 {
		return nil
	}
	b, err := c.conn.PrepareBatch(ctx, "INSERT INTO notifications (id, user_id, type, title, body, link, count, created_at, actor_id)")
	if err != nil {
		return err
	}
	for _, n := range ns {
		n.ID, n.CreatedAt = NewID(), time.Now()
		if err := b.Append(n.ID, n.UserID, n.Type, n.Title, n.Body, n.Link, n.Count, n.CreatedAt.UTC(), n.ActorID); err != nil {
			return err
		}
	}
	return b.Send()
}

func (c *ClickHouse) readUpto(ctx context.Context, userID string) (string, error) {
	var upto string
	err := c.query(ctx, "SELECT upto FROM notification_reads FINAL WHERE user_id = ? LIMIT 1", []any{userID},
		func(r driver.Rows) error { return r.Scan(&upto) })
	return upto, err
}

func (c *ClickHouse) Notifications(ctx context.Context, userID, before string, limit int) ([]Notification, int64, error) {
	upto, err := c.readUpto(ctx, userID)
	if err != nil {
		return nil, 0, err
	}
	out := []Notification{}
	opened := map[string]bool{}
	if err := c.query(ctx, "SELECT id FROM notification_opens WHERE user_id = ? AND id > ?", []any{userID, upto}, func(r driver.Rows) error {
		var id string
		if err := r.Scan(&id); err != nil {
			return err
		}
		opened[id] = true
		return nil
	}); err != nil {
		return nil, 0, err
	}
	q, args := `SELECT id, user_id, type, title, body, link, count, created_at, actor_id FROM notifications
		WHERE user_id = ?`, []any{userID}
	if before != "" {
		q += " AND id < ?"
		args = append(args, before)
	}
	err = c.query(ctx, q+" ORDER BY id DESC LIMIT ?", append(args, limit), func(r driver.Rows) error {
		var n Notification
		if err := r.Scan(&n.ID, &n.UserID, &n.Type, &n.Title, &n.Body, &n.Link, &n.Count, &n.CreatedAt, &n.ActorID); err != nil {
			return err
		}
		n.Read = n.ID <= upto || opened[n.ID]
		out = append(out, n)
		return nil
	})
	if err != nil {
		return nil, 0, err
	}
	unread, err := c.count(ctx, `SELECT count() FROM notifications WHERE user_id = ? AND id > ?
		AND id NOT IN (SELECT id FROM notification_opens WHERE user_id = ?)`, userID, upto, userID)
	if err != nil {
		return nil, 0, err
	}
	return out, unread, nil
}

func (c *ClickHouse) MarkNotificationsRead(ctx context.Context, userID string) error {
	var maxID string
	if err := c.query(ctx, "SELECT max(id) FROM notifications WHERE user_id = ?", []any{userID},
		func(r driver.Rows) error { return r.Scan(&maxID) }); err != nil {
		return err
	}
	if maxID == "" {
		return nil
	}
	return c.insert(ctx, "notification_reads", []string{"user_id", "upto", "ver"}, userID, maxID, ver())
}

func (c *ClickHouse) MarkNotificationRead(ctx context.Context, userID, id string) error {
	return c.insert(ctx, "notification_opens", []string{"user_id", "id", "at"}, userID, id, time.Now().UTC())
}

// ---- уулзалт ----

const meetingCols = "id, teacher_id, course_id, title, starts_at, duration_min, meet_url, event_id, created_at, price, members_free"

func scanMeeting(r driver.Rows) (Meeting, error) {
	var m Meeting
	var dur int32
	err := r.Scan(&m.ID, &m.TeacherID, &m.CourseID, &m.Title, &m.StartsAt, &dur, &m.MeetURL, &m.EventID, &m.CreatedAt, &m.Price, &m.MembersFree)
	m.DurationMin = int(dur)
	return m, err
}

func (c *ClickHouse) writeMeeting(ctx context.Context, m *Meeting) error {
	return c.insert(ctx, "meetings", []string{"id", "teacher_id", "course_id", "title", "starts_at", "duration_min", "meet_url", "event_id", "created_at", "price", "members_free", "ver"},
		m.ID, m.TeacherID, m.CourseID, m.Title, m.StartsAt.UTC(), int32(m.DurationMin), m.MeetURL, m.EventID, m.CreatedAt.UTC(), m.Price, m.MembersFree, ver())
}

func (c *ClickHouse) CreateMeeting(ctx context.Context, m *Meeting) error {
	m.ID, m.CreatedAt = NewID(), time.Now()
	return c.writeMeeting(ctx, m)
}

func (c *ClickHouse) MeetingByID(ctx context.Context, id string) (*Meeting, error) {
	var out *Meeting
	err := c.query(ctx, "SELECT "+meetingCols+" FROM meetings FINAL WHERE id = ? LIMIT 1", []any{id}, func(r driver.Rows) error {
		m, err := scanMeeting(r)
		out = &m
		return err
	})
	if err == nil && out == nil {
		err = ErrNotFound
	}
	return out, err
}

func (c *ClickHouse) SetMeetingPrice(ctx context.Context, id string, price int64, membersFree bool) error {
	unlock, err := c.lock(ctx, "meeting:"+id)
	if err != nil {
		return err
	}
	defer unlock()
	m, err := c.MeetingByID(ctx, id)
	if err != nil {
		return err
	}
	m.Price, m.MembersFree = price, membersFree
	return c.writeMeeting(ctx, m)
}

func (c *ClickHouse) SetMeetingURL(ctx context.Context, id, url string) error {
	unlock, err := c.lock(ctx, "meeting:"+id)
	if err != nil {
		return err
	}
	defer unlock()
	m, err := c.MeetingByID(ctx, id)
	if err != nil {
		return err
	}
	m.MeetURL = url
	return c.writeMeeting(ctx, m)
}

func (c *ClickHouse) CreateOrGetPendingMeetingOrder(ctx context.Context, userID string, m *Meeting, title string) (*Order, error) {
	return c.pendingOrder(ctx, userID+":m:"+m.ID, "user_id = ? AND meeting_id = ? AND kind = ?", []any{userID, m.ID, OrderKindMeeting},
		&Order{Kind: OrderKindMeeting, Title: title, UserID: userID, CourseID: m.CourseID, MeetingID: m.ID, TeacherID: m.TeacherID, Amount: m.Price})
}

// grantMeeting — захиалга төлөгдөхөд шууд хичээлд нэгдэх эрх (MarkOrderPaid-ийн түгжээн дотор, нэг л удаа).
func (c *ClickHouse) grantMeeting(ctx context.Context, o *Order) error {
	return c.insert(ctx, "meeting_access", []string{"user_id", "meeting_id", "course_id", "teacher_id", "created_at", "ver"},
		o.UserID, o.MeetingID, o.CourseID, o.TeacherID, time.Now().UTC(), ver())
}

func (c *ClickHouse) MeetingAccess(ctx context.Context, userID string) (map[string]bool, error) {
	out := map[string]bool{}
	err := c.query(ctx, "SELECT meeting_id FROM meeting_access FINAL WHERE user_id = ?", []any{userID}, func(r driver.Rows) error {
		var id string
		if err := r.Scan(&id); err != nil {
			return err
		}
		out[id] = true
		return nil
	})
	return out, err
}

func (c *ClickHouse) MeetingBuyers(ctx context.Context, teacherID string) (map[string]int, error) {
	out := map[string]int{}
	err := c.query(ctx, "SELECT meeting_id, toInt64(count()) FROM meeting_access FINAL WHERE teacher_id = ? GROUP BY meeting_id", []any{teacherID}, func(r driver.Rows) error {
		var id string
		var n int64
		if err := r.Scan(&id, &n); err != nil {
			return err
		}
		out[id] = int(n)
		return nil
	})
	return out, err
}

func (c *ClickHouse) Meetings(ctx context.Context, teacherID, courseID string, from time.Time, limit int) ([]Meeting, error) {
	out := []Meeting{}
	err := c.query(ctx, "SELECT "+meetingCols+` FROM meetings FINAL
		WHERE teacher_id = ? AND (? = '' OR course_id = ?) AND addMinutes(starts_at, duration_min) > ?
		ORDER BY starts_at LIMIT ?`, []any{teacherID, courseID, courseID, from.UTC(), limit}, func(r driver.Rows) error {
		m, err := scanMeeting(r)
		if err != nil {
			return err
		}
		out = append(out, m)
		return nil
	})
	return out, err
}

func (c *ClickHouse) MeetingsByCourses(ctx context.Context, courseIDs []string, from time.Time, limit int) ([]Meeting, error) {
	out := []Meeting{}
	if len(courseIDs) == 0 {
		return out, nil
	}
	err := c.query(ctx, "SELECT "+meetingCols+` FROM meetings FINAL
		WHERE course_id != '' AND has(?, course_id) AND addMinutes(starts_at, duration_min) > ?
		ORDER BY starts_at LIMIT ?`, []any{courseIDs, from.UTC(), limit}, func(r driver.Rows) error {
		m, err := scanMeeting(r)
		if err != nil {
			return err
		}
		out = append(out, m)
		return nil
	})
	return out, err
}
