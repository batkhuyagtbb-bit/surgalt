package store

import (
	"archive/zip"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"
)

// unescapeCHLiteral — ClickHouse-ийн нэг хашилттай string literal-ийг задлагчийн дүрмээр тайлна (тестэд):
// ташуу зураасын escape (\\ \' \0 \n \t \r \b \f \a \v; бусад нь тэмдэгт өөрөө) ба давхар нэг хашилт.
// Хашилт хаагдаагүй эсвэл литерал эрт хаагдвал алдаа.
func unescapeCHLiteral(lit string) (string, error) {
	if len(lit) < 2 || lit[0] != '\'' || lit[len(lit)-1] != '\'' {
		return "", errors.New("хашилтгүй")
	}
	var b strings.Builder
	s := lit[1:]
	for i := 0; i < len(s); i++ {
		c := s[i]
		switch c {
		case '\\':
			if i+1 >= len(s) {
				return "", errors.New("төгсгөлд ганц \\")
			}
			i++
			switch s[i] {
			case 'n':
				b.WriteByte('\n')
			case 't':
				b.WriteByte('\t')
			case 'r':
				b.WriteByte('\r')
			case '0':
				b.WriteByte(0)
			case 'b':
				b.WriteByte('\b')
			case 'f':
				b.WriteByte('\f')
			case 'a':
				b.WriteByte('\a')
			case 'v':
				b.WriteByte('\v')
			default:
				b.WriteByte(s[i]) // \\ → \, \' → ', бусад нь өөрөө
			}
		case '\'':
			if i == len(s)-1 {
				return b.String(), nil // хаах хашилт
			}
			if s[i+1] == '\'' {
				b.WriteByte('\'')
				i++
				continue
			}
			return "", fmt.Errorf("%d-д литерал эрт хаагдлаа", i)
		default:
			b.WriteByte(c)
		}
	}
	return "", errors.New("хаах хашилт алга")
}

func TestCHStringLiteral(t *testing.T) {
	cases := []struct{ in, want string }{
		{"", `''`},
		{"abc", `'abc'`},
		{"it's", `'it\'s'`},
		{`a\b`, `'a\\b'`},
		{`{"a":"x\"y\n\u0041"}`, `'{"a":"x\\"y\\n\\u0041"}'`},
		{"мөр1\nмөр2", "'мөр1\nмөр2'"},
		{"nul\x00x", `'nul\0x'`},
		{`'\'`, `'\'\\\''`},
		{"? $1 {x:String} @p", `'? $1 {x:String} @p'`}, // driver-ийн bind-д хүрэхгүй (args-гүй Exec)
	}
	for _, c := range cases {
		got := chStringLiteral(c.in)
		if got != c.want {
			t.Errorf("chStringLiteral(%q) = %s, хүлээсэн %s", c.in, got, c.want)
		}
		back, err := unescapeCHLiteral(got)
		if err != nil || back != c.in {
			t.Errorf("тайлсан %q (%v), анх %q", back, err, c.in)
		}
	}
}

// Санамсаргүй байт ба жинхэнэ JSON мөрүүд литерал → тайлалтаар яг хэвээр буцна.
func TestCHStringLiteralRoundTrip(t *testing.T) {
	rng := rand.New(rand.NewSource(1))
	alphabet := []byte("ab'\\\"\n\r\t\x00{}:,?$@` яё")
	for range 2000 {
		n := rng.Intn(40)
		b := make([]byte, n)
		for i := range b {
			b[i] = alphabet[rng.Intn(len(alphabet))]
		}
		lit := chStringLiteral(string(b))
		back, err := unescapeCHLiteral(lit)
		if err != nil || back != string(b) {
			t.Fatalf("%q → %s → %q (%v)", b, lit, back, err)
		}
	}
	// encoding/json-ийн жинхэнэ гаралт (escape-үүдтэй).
	rec := map[string]any{"s": "it's \"quoted\" \\ back\nslash <html> & \u2028", "n": 1764500000000000000, "a": []string{"x'", `y\z`}}
	line, _ := json.Marshal(rec)
	back, err := unescapeCHLiteral(chStringLiteral(string(line)))
	if err != nil || back != string(line) {
		t.Fatalf("JSON мөр өөрчлөгдлөө: %s → %s (%v)", line, back, err)
	}
}

func TestUnwrapCHType(t *testing.T) {
	cases := []struct {
		in, base string
		null     bool
	}{
		{"String", "String", false},
		{"Nullable(Int32)", "Int32", true},
		{"LowCardinality(String)", "String", false},
		{"LowCardinality(Nullable(DateTime))", "DateTime", true},
		{"Nullable(DateTime64(3, 'UTC'))", "DateTime64(3, 'UTC')", true},
		{"Array(Nullable(Date))", "Array(Nullable(Date))", false}, // дотоод бүрхүүлийг хөндөхгүй
	}
	for _, c := range cases {
		base, null := unwrapCHType(c.in)
		if base != c.base || null != c.null {
			t.Errorf("unwrapCHType(%q) = %q,%v; хүлээсэн %q,%v", c.in, base, null, c.base, c.null)
		}
	}
}

func TestDateTime64Precision(t *testing.T) {
	for in, want := range map[string]int{
		"DateTime64(3, 'UTC')":              3,
		"DateTime64(6)":                     6,
		"DateTime64(0, 'Asia/Ulaanbaatar')": 0,
		"DateTime64(9,'UTC')":               9,
		"DateTime64(x)":                     3,
	} {
		if got := dateTime64Precision(in); got != want {
			t.Errorf("dateTime64Precision(%q) = %d, хүлээсэн %d", in, got, want)
		}
	}
}

func TestRestoreColumnSQL(t *testing.T) {
	cases := []struct{ typ, st, expr string }{
		{"String", "String", "`c`"},
		{"UInt64", "UInt64", "`c`"},
		{"Float64", "Float64", "`c`"},
		{"Bool", "Bool", "`c`"},
		{"Nullable(Int32)", "Nullable(Int32)", "`c`"},
		{"Array(String)", "Array(String)", "`c`"},
		{"Map(String, UInt32)", "Map(String, UInt32)", "`c`"},
		{"Map(Int32, Int32)", "Map(Int32, Int32)", "`c`"},
		{"LowCardinality(String)", "LowCardinality(String)", "`c`"},
		{"Enum8('a' = 1, 'b' = 2)", "Enum8('a' = 1, 'b' = 2)", "`c`"},
		{"DateTime64(3, 'UTC')", "String",
			"CAST(parseDateTime64BestEffortOrZero(`c`, 3, 'UTC') AS DateTime64(3, 'UTC'))"},
		{"Nullable(DateTime64(3, 'UTC'))", "Nullable(String)",
			"CAST(parseDateTime64BestEffortOrNull(`c`, 3, 'UTC') AS Nullable(DateTime64(3, 'UTC')))"},
		{"DateTime64(6)", "String",
			"CAST(parseDateTime64BestEffortOrZero(`c`, 6, 'UTC') AS DateTime64(6))"},
		{"DateTime", "String",
			"CAST(parseDateTime64BestEffortOrZero(`c`, 0, 'UTC') AS DateTime)"},
		{"DateTime('Asia/Ulaanbaatar')", "String",
			"CAST(parseDateTime64BestEffortOrZero(`c`, 0, 'UTC') AS DateTime('Asia/Ulaanbaatar'))"},
		{"LowCardinality(Nullable(DateTime))", "Nullable(String)",
			"CAST(parseDateTime64BestEffortOrNull(`c`, 0, 'UTC') AS LowCardinality(Nullable(DateTime)))"},
		{"Date", "String",
			"CAST(parseDateTime64BestEffortOrZero(substring(`c`, 1, 10), 0, 'UTC') AS Date)"},
		{"Date32", "String",
			"CAST(parseDateTime64BestEffortOrZero(substring(`c`, 1, 10), 0, 'UTC') AS Date32)"},
		{"Nullable(Date)", "Nullable(String)",
			"CAST(parseDateTime64BestEffortOrNull(substring(`c`, 1, 10), 0, 'UTC') AS Nullable(Date))"},
		// Дотоод огноо: зорилтот төрлөөр (date_time_input_format=best_effort DateTime-ийг уншина).
		{"Array(DateTime64(3, 'UTC'))", "Array(DateTime64(3, 'UTC'))", "`c`"},
	}
	for _, c := range cases {
		st, expr := restoreColumnSQL("c", c.typ)
		if st != c.st || expr != c.expr {
			t.Errorf("%s:\n  бүтэц %q (хүлээсэн %q)\n  илэрхийлэл %q\n  (хүлээсэн %q)", c.typ, st, c.st, expr, c.expr)
		}
	}
}

func rawKeys(keys ...string) map[string]json.RawMessage {
	m := map[string]json.RawMessage{}
	for _, k := range keys {
		m[k] = json.RawMessage(`null`)
	}
	return m
}

func TestBuildRestorePlan(t *testing.T) {
	cols := []restoreColumn{
		{"id", "String", ""},
		{"at", "DateTime64(3, 'UTC')", ""},
		{"note", "String", "DEFAULT"},       // backup-д алга → DEFAULT
		{"twice", "UInt64", "MATERIALIZED"}, // хэзээ ч оруулахгүй
		{"alias", "UInt64", "ALIAS"},
		{"eph", "String", "EPHEMERAL"},
		{"ver", "UInt64", ""},
	}
	// backup-ийн түлхүүр: twice (хуучин материалчлагдаагүй) ба old (хассан багана) нь алгасагдана.
	p := buildRestorePlan(cols, rawKeys("ver", "id", "at", "twice", "old"))
	if want := []string{"id", "at", "ver"}; !slices.Equal(p.Cols, want) {
		t.Fatalf("Cols = %v, хүлээсэн %v (хүснэгтийн дарааллаар)", p.Cols, want)
	}
	if want := "`id` String, `at` String, `ver` UInt64"; p.Structure != want {
		t.Fatalf("Structure = %q, хүлээсэн %q", p.Structure, want)
	}
	if want := []string{"`id`", "CAST(parseDateTime64BestEffortOrZero(`at`, 3, 'UTC') AS DateTime64(3, 'UTC'))", "`ver`"}; !slices.Equal(p.Exprs, want) {
		t.Fatalf("Exprs = %v", p.Exprs)
	}
	if want := []string{"note"}; !slices.Equal(p.Defaulted, want) {
		t.Fatalf("Defaulted = %v, хүлээсэн %v", p.Defaulted, want)
	}
	if want := []string{"old", "twice"}; !slices.Equal(p.Ignored, want) {
		t.Fatalf("Ignored = %v, хүлээсэн %v", p.Ignored, want)
	}
	if len(p.Cols) != len(p.Exprs) {
		t.Fatal("Cols ба Exprs-ийн тоо зөрлөө")
	}
}

// restoreDemoCols — тайланд өгөх жишээ хүснэгт (system.columns-ийн хэлбэрээр).
var restoreDemoCols = []restoreColumn{
	{"id", "String", ""},
	{"at", "DateTime64(3, 'UTC')", ""},
	{"done_at", "Nullable(DateTime64(3, 'UTC'))", ""},
	{"day", "Date", ""},
	{"tags", "Array(String)", ""},
	{"counts", "Map(String, UInt32)", ""},
	{"ver", "UInt64", ""},
	{"score", "Float64", ""},
	{"ok", "Bool", ""},
	{"kind", "LowCardinality(String)", ""},
	{"note", "String", "DEFAULT"},
	{"twice", "UInt64", "MATERIALIZED"},
}

const restoreDemoLine1 = `{"at":"2026-11-30T10:56:55.123Z","counts":{"k":3},"day":"2026-11-30T00:00:00+08:00","done_at":null,"id":"a'1","kind":"teacher","ok":true,"old":"x","score":0.5,"tags":["x","y\\z"],"ver":1764500000000000000}`
const restoreDemoLine2 = `{"at":"2026-11-30T18:56:55+08:00","counts":{},"day":"2026-12-01T00:00:00Z","done_at":"2026-11-30T11:00:00.5Z","id":"b","kind":"student","ok":false,"old":"y","score":1e+21,"tags":[],"ver":1764500000000000001}`

// Тайланд өгөх жишээ SQL-ийг яг таг шалгана (ахлах инженер scratch сан дээр туршина).
func TestRestoreInsertSQLSample(t *testing.T) {
	var keys map[string]json.RawMessage
	if err := json.Unmarshal([]byte(restoreDemoLine1), &keys); err != nil {
		t.Fatal(err)
	}
	p := buildRestorePlan(restoreDemoCols, keys)
	got := restoreInsertSQL("restore_demo", p, []byte(restoreDemoLine1+"\n"+restoreDemoLine2+"\n"))
	want := "INSERT INTO `restore_demo` (`id`, `at`, `done_at`, `day`, `tags`, `counts`, `ver`, `score`, `ok`, `kind`) SELECT `id`, " +
		"CAST(parseDateTime64BestEffortOrZero(`at`, 3, 'UTC') AS DateTime64(3, 'UTC')), " +
		"CAST(parseDateTime64BestEffortOrNull(`done_at`, 3, 'UTC') AS Nullable(DateTime64(3, 'UTC'))), " +
		"CAST(parseDateTime64BestEffortOrZero(substring(`day`, 1, 10), 0, 'UTC') AS Date), " +
		"`tags`, `counts`, `ver`, `score`, `ok`, `kind` FROM format(JSONEachRow, " +
		"'`id` String, `at` String, `done_at` Nullable(String), `day` String, `tags` Array(String), `counts` Map(String, UInt32), `ver` UInt64, `score` Float64, `ok` Bool, `kind` LowCardinality(String)', " +
		`'{"at":"2026-11-30T10:56:55.123Z","counts":{"k":3},"day":"2026-11-30T00:00:00+08:00","done_at":null,"id":"a\'1","kind":"teacher","ok":true,"old":"x","score":0.5,"tags":["x","y\\\\z"],"ver":1764500000000000000}` + "\n" +
		`{"at":"2026-11-30T18:56:55+08:00","counts":{},"day":"2026-12-01T00:00:00Z","done_at":"2026-11-30T11:00:00.5Z","id":"b","kind":"student","ok":false,"old":"y","score":1e+21,"tags":[],"ver":1764500000000000001}` + "\n')"
	if got != want {
		t.Fatalf("SQL зөрлөө:\n%s\n---хүлээсэн---\n%s", got, want)
	}
	if os.Getenv("SURGALT_PRINT_RESTORE_SQL") != "" {
		t.Log("\n" + got)
	}
	if !slices.Equal(p.Defaulted, []string{"note"}) || !slices.Equal(p.Ignored, []string{"old"}) {
		t.Fatalf("Defaulted=%v Ignored=%v", p.Defaulted, p.Ignored)
	}
}

func TestRestoreSettings(t *testing.T) {
	s := restoreSettings(5 << 20)
	if s["max_query_size"] != 5<<20+1<<20 {
		t.Fatalf("max_query_size = %v", s["max_query_size"])
	}
	for k, v := range map[string]any{"input_format_skip_unknown_fields": 1, "input_format_null_as_default": 1,
		"date_time_input_format": "best_effort", "async_insert": 0, "insert_deduplicate": 0} {
		if s[k] != v {
			t.Errorf("%s = %v, хүлээсэн %v", k, s[k], v)
		}
	}
}

type chunkRec struct {
	data  string
	lines int
}

func collectChunks(t *testing.T, in string, limit int) ([]chunkRec, uint64) {
	t.Helper()
	var out []chunkRec
	n, err := restoreChunks(strings.NewReader(in), limit, func(chunk []byte, lines int) error {
		out = append(out, chunkRec{string(chunk), lines}) // chunk дахин ашиглагдана — хуулна
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	return out, n
}

func TestRestoreChunks(t *testing.T) {
	// Хоосон оролт — fn дуудагдахгүй.
	if got, n := collectChunks(t, "", 10); len(got) != 0 || n != 0 {
		t.Fatalf("хоосон: %v %d", got, n)
	}
	// Хоосон мөр, CRLF, төгсгөлийн \n-гүй мөр.
	got, n := collectChunks(t, "\n{\"a\":1}\r\n\n  \n{\"a\":2}", 1<<20)
	if n != 2 || len(got) != 1 || got[0].data != "{\"a\":1}\n{\"a\":2}\n" || got[0].lines != 2 {
		t.Fatalf("цэвэрлэгээ: %+v %d", got, n)
	}
	// limit: мөр бүр 8 байт ("{\"a\":N}" 7 + \n). limit=20 → 2 мөр/багц.
	in := ""
	for i := range 5 {
		in += fmt.Sprintf("{\"a\":%d}\n", i)
	}
	got, n = collectChunks(t, in, 20)
	if n != 5 || len(got) != 3 || got[0].lines != 2 || got[1].lines != 2 || got[2].lines != 1 {
		t.Fatalf("багцлал: %+v %d", got, n)
	}
	for _, c := range got {
		if len(c.data) > 20 {
			t.Fatalf("багц limit-ээс том: %d", len(c.data))
		}
	}
	// limit-ээс том ганц мөр өөрөө нэг багц; bufio-ийн буфер (1MB)-ээс урт мөр бүтнээрээ.
	big := "{\"s\":\"" + strings.Repeat("я", 700_000) + "\"}" // ~1.4MB
	got, n = collectChunks(t, "{\"a\":1}\n"+big+"\n{\"a\":2}\n", 100)
	if n != 3 || len(got) != 3 || got[1].data != big+"\n" || got[1].lines != 1 {
		t.Fatalf("том мөр: n=%d chunks=%d", n, len(got))
	}
}

// fn алдаа буцаавал зогсож, зөвхөн амжилттай багцын мөрийг тоолно.
func TestRestoreChunksError(t *testing.T) {
	calls := 0
	boom := errors.New("boom")
	n, err := restoreChunks(strings.NewReader("{}\n{}\n{}\n{}\n"), 6, func(chunk []byte, lines int) error {
		calls++
		if calls == 2 {
			return boom
		}
		return nil
	})
	if !errors.Is(err, boom) || n != 2 || calls != 2 {
		t.Fatalf("err=%v n=%d calls=%d", err, n, calls)
	}
}

// Урт алдааг (мөрийн иш таталттай) таслана, UTF-8-ийг хуваахгүй, эх алдаа errors.Is-д үлдэнэ.
func TestShortErr(t *testing.T) {
	base := errors.New(strings.Repeat("я", 2000))
	e := shortErr{base}
	if !errors.Is(e, base) {
		t.Fatal("errors.Is эх алдааг олох ёстой")
	}
	s := e.Error()
	if len(s) > shortErrMax+64 || !utf8ValidString(s) || !strings.Contains(s, "байт таслав") {
		t.Fatalf("таслалт: len=%d", len(s))
	}
	if got := (shortErr{errors.New("богино")}).Error(); got != "богино" {
		t.Fatalf("богино алдаа өөрчлөгдлөө: %q", got)
	}
}

func utf8ValidString(s string) bool { return strings.ToValidUTF8(s, "�") == s }

func TestMemoryIsNotRestorer(t *testing.T) {
	if _, ok := any(NewMemory()).(DBRestorer); ok {
		t.Fatal("санах ойн store DBRestorer хэрэгжүүлэх ёсгүй (автомат сэргээлт унтарна)")
	}
}

// ---- Жинхэнэ ClickHouse (SURGALT_TEST_CLICKHOUSE_DSN-тэй scratch сервер дээр л; түр t_xxxx сан) ----

const restoreDemoDDL = `CREATE TABLE IF NOT EXISTS restore_demo (
	id String, at DateTime64(3, 'UTC'), done_at Nullable(DateTime64(3, 'UTC')), day Date, tags Array(String),
	counts Map(String, UInt32), ver UInt64, score Float64, ok Bool, kind LowCardinality(String)%s
) ENGINE = MergeTree ORDER BY id`

// restoreDemoDump — restore_demo-г харьцуулах текст (баганын toString, id-аар эрэмбэлсэн).
func restoreDemoDump(t *testing.T, ctx context.Context, c *ClickHouse) []string {
	t.Helper()
	var out []string
	rows, err := c.conn.Query(ctx, `SELECT concat(id, '|', toString(at), '|', toString(done_at), '|', toString(day), '|',
		toString(tags), '|', toString(counts), '|', toString(ver), '|', toString(score), '|', toString(ok), '|', toString(kind))
		FROM restore_demo ORDER BY id`)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	for rows.Next() {
		var s string
		if err := rows.Scan(&s); err != nil {
			t.Fatal(err)
		}
		out = append(out, s)
	}
	return out
}

func TestClickHouseBackupRestore(t *testing.T) {
	src := testClickHouse(t)
	ctx := context.Background()
	if empty, err := src.DBEmpty(ctx); err != nil || !empty {
		t.Fatalf("шинэ сан хоосон байх ёстой: %v %v", empty, err)
	}
	if err := src.conn.Exec(ctx, fmt.Sprintf(restoreDemoDDL, ", old String DEFAULT ''")); err != nil {
		t.Fatal(err)
	}
	if err := src.conn.Exec(ctx, `INSERT INTO restore_demo VALUES
		('a''1 \\ "q"', '2026-11-30 10:56:55.123', NULL, '2026-11-30', ['x', 'y\\z', 'мөр\nшинэ'], {'k': 3}, 1764500000000000000, 0.5, true, 'teacher', 'хуучин'),
		('b ?', '2026-11-30 11:00:00.000', '2026-11-30 11:30:00.250', '2026-12-01', [], {}, 1764500000000000001, 1e21, false, 'student', ''),
		('c', '1970-01-01 00:00:00.000', NULL, '1970-01-01', [], {'a': 0, 'b': 4294967295}, 0, -0.0, false, '', '')`); err != nil {
		t.Fatal(err)
	}
	u := &User{Username: "r1", Email: "r1@x.mn", Role: RoleTeacher, DisplayName: "Сэргээх 'тест'"}
	if err := src.CreateUser(ctx, u); err != nil {
		t.Fatal(err)
	}
	if empty, _ := src.DBEmpty(ctx); empty {
		t.Fatal("өгөгдөлтэй сан хоосон гэж гарлаа")
	}
	zipPath := filepath.Join(t.TempDir(), "any-name.zip")
	f, err := os.Create(zipPath)
	if err != nil {
		t.Fatal(err)
	}
	if err := src.Backup(ctx, f); err != nil {
		t.Fatal(err)
	}
	f.Close()

	// Өгөгдөлтэй сан руу хэзээ ч сэргээхгүй.
	if _, err := src.Restore(ctx, zipPath); !errors.Is(err, ErrRestoreNotEmpty) {
		t.Fatalf("өгөгдөлтэй санд ErrRestoreNotEmpty хүлээсэн, %v", err)
	}

	// Шинэ сан: restore_demo-д шинэ багана (added DEFAULT), old багана алга.
	dst := testClickHouse(t)
	if err := dst.conn.Exec(ctx, fmt.Sprintf(restoreDemoDDL, ", added String DEFAULT 'def'")); err != nil {
		t.Fatal(err)
	}
	res, err := dst.Restore(ctx, zipPath)
	if err != nil {
		t.Fatal(err)
	}
	if len(res.Mismatches) != 0 || !res.Complete {
		t.Fatalf("зөрүү: %+v complete=%v", res.Mismatches, res.Complete)
	}
	var demo *RestoreTable
	for i := range res.Tables {
		if res.Tables[i].Name == "restore_demo" {
			demo = &res.Tables[i]
		}
	}
	if demo == nil || demo.Rows != 3 || !slices.Equal(demo.Defaulted, []string{"added"}) || !slices.Equal(demo.Ignored, []string{"old"}) {
		t.Fatalf("restore_demo: %+v", demo)
	}
	if a, b := restoreDemoDump(t, ctx, src), restoreDemoDump(t, ctx, dst); !slices.Equal(a, b) {
		t.Fatalf("өгөгдөл зөрлөө:\n эх:  %q\n сэргээсэн: %q", a, b)
	}
	var added string
	if err := dst.conn.QueryRow(ctx, "SELECT any(added) FROM restore_demo").Scan(&added); err != nil || added != "def" {
		t.Fatalf("DEFAULT ажиллаагүй: %q %v", added, err)
	}
	got, err := dst.UserByEmail(ctx, "r1@x.mn")
	if err != nil || got.ID != u.ID || got.DisplayName != u.DisplayName || !got.CreatedAt.Equal(u.CreatedAt.Truncate(time.Millisecond)) {
		t.Fatalf("хэрэглэгч сэргээгдсэнгүй: %+v %v", got, err)
	}
	if _, err := dst.Restore(ctx, zipPath); !errors.Is(err, ErrRestoreNotEmpty) {
		t.Fatalf("давтан сэргээлт ErrRestoreNotEmpty байх ёстой, %v", err)
	}
}

// Дунд нь эвдэрсэн мөр — алдаа буцааж, оруулсан хүснэгтүүдийг TRUNCATE хийн сан хоосон үлдэнэ.
func TestClickHouseRestoreRollback(t *testing.T) {
	c := testClickHouse(t)
	ctx := context.Background()
	zipPath := filepath.Join(t.TempDir(), "broken.zip")
	f, err := os.Create(zipPath)
	if err != nil {
		t.Fatal(err)
	}
	zw := zip.NewWriter(f)
	write := func(name, body string) {
		w, err := zw.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		_, _ = w.Write([]byte(body))
	}
	write("identities.jsonl", `{"provider":"g","subject":"s1","user_id":"u1","ver":1}`+"\n")
	write("site_hits.jsonl", `{"at":"2026-11-30T10:00:00Z","visitor_id":"v","user_id":"","path":"/","referrer":"","device":"desktop"}`+"\n{эвдэрсэн\n")
	write("manifest.json", `{"engine":"ClickHouse","tables":[{"name":"identities","rows":1},{"name":"site_hits","rows":2}]}`)
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	f.Close()
	if _, err := c.Restore(ctx, zipPath); err == nil {
		t.Fatal("эвдэрсэн мөртэй backup алдаа өгөх ёстой")
	}
	if empty, err := c.DBEmpty(ctx); err != nil || !empty {
		t.Fatalf("алдааны дараа сан хоосон үлдэх ёстой (TRUNCATE): %v %v", empty, err)
	}
}
