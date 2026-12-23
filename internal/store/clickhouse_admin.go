package store

import (
	"archive/zip"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"reflect"
	"time"

	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// ---- Хянагчийн самбар (admin.go) ----

func (c *ClickHouse) AdminUsers(ctx context.Context) ([]User, error) {
	out := []User{}
	err := c.query(ctx, "SELECT "+userCols+" FROM users FINAL ORDER BY created_at DESC", nil, func(r driver.Rows) error {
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
	ids := make([]string, len(out))
	for i := range out {
		ids[i] = out[i].ID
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

func (c *ClickHouse) AdminCourses(ctx context.Context) ([]Course, error) {
	return c.coursesWhere(ctx, "1 = 1", "ORDER BY created_at DESC")
}

func (c *ClickHouse) AdminBooks(ctx context.Context) ([]Book, error) {
	return c.booksWhere(ctx, "1 = 1", "ORDER BY created_at DESC")
}

func (c *ClickHouse) AdminOrders(ctx context.Context, since time.Time) ([]Order, error) {
	rows, err := c.ordersWhere(ctx, "created_at >= ?", "ORDER BY created_at DESC", since.UTC())
	if err != nil {
		return nil, err
	}
	out := make([]Order, len(rows))
	for i := range rows {
		out[i] = rows[i].Order
	}
	return out, nil
}

func (c *ClickHouse) AdminEnrollments(ctx context.Context) ([]Enrollment, error) {
	out := []Enrollment{}
	err := c.query(ctx, `SELECT user_id, course_id, teacher_id, created_at, false FROM enrollments FINAL
		UNION ALL SELECT user_id, course_id, teacher_id, created_at, true FROM lesson_access FINAL`, nil, func(r driver.Rows) error {
		var e Enrollment
		if err := r.Scan(&e.UserID, &e.CourseID, &e.TeacherID, &e.At, &e.Lesson); err != nil {
			return err
		}
		out = append(out, e)
		return nil
	})
	return out, err
}

func (c *ClickHouse) AddSiteHits(ctx context.Context, hs []SiteHit) error {
	if len(hs) == 0 {
		return nil
	}
	b, err := c.conn.PrepareBatch(ctx, "INSERT INTO site_hits (at, visitor_id, user_id, path, referrer, device)")
	if err != nil {
		return err
	}
	for _, h := range hs {
		if err := b.Append(h.At.UTC(), h.VisitorID, h.UserID, h.Path, h.Referrer, h.Device); err != nil {
			return err
		}
	}
	return b.Send()
}

func (c *ClickHouse) SiteTraffic(ctx context.Context, q TrafficQuery) (*SiteTraffic, error) {
	out := &SiteTraffic{Daily: []TrafficDay{}}
	from := q.Since
	for _, t := range []time.Time{q.Month, q.Week, q.Today} {
		if t.Before(from) {
			from = t
		}
	}
	var w [10]uint64
	err := c.query(ctx, `SELECT countIf(at >= ?), uniqExactIf(visitor_id, at >= ?), countIf(at >= ?), uniqExactIf(visitor_id, at >= ?),
		countIf(at >= ?), uniqExactIf(visitor_id, at >= ?), countIf(at >= ?), uniqExactIf(visitor_id, at >= ?),
		countIf(at >= ?), uniqExactIf(visitor_id, at >= ?) FROM site_hits WHERE at >= ?`,
		[]any{q.Online.UTC(), q.Online.UTC(), q.Today.UTC(), q.Today.UTC(), q.Week.UTC(), q.Week.UTC(), q.Month.UTC(), q.Month.UTC(),
			q.Since.UTC(), q.Since.UTC(), from.UTC()},
		func(r driver.Rows) error {
			return r.Scan(&w[0], &w[1], &w[2], &w[3], &w[4], &w[5], &w[6], &w[7], &w[8], &w[9])
		})
	if err != nil {
		return nil, err
	}
	win := func(i int) TrafficWindow { return TrafficWindow{Views: int64(w[i]), Unique: int64(w[i+1])} }
	out.Online, out.Today, out.Week, out.Month, out.Period = win(0), win(2), win(4), win(6), win(8)
	err = c.query(ctx, `SELECT toString(toDate(at + toIntervalSecond(?))) AS d, count(), uniqExact(visitor_id), uniqExactIf(user_id, user_id != '')
		FROM site_hits WHERE at >= ? GROUP BY d ORDER BY d`, []any{q.TZOffset, q.Since.UTC()}, func(r driver.Rows) error {
		var d TrafficDay
		var v, u, m uint64
		if err := r.Scan(&d.Day, &v, &u, &m); err != nil {
			return err
		}
		d.Views, d.Unique, d.Members = int64(v), int64(u), int64(m)
		out.Daily = append(out.Daily, d)
		return nil
	})
	if err != nil {
		return nil, err
	}
	top := func(col string, limit int) ([]NameCount, error) {
		res := []NameCount{}
		err := c.query(ctx, "SELECT "+col+" AS k, count() AS n FROM site_hits WHERE at >= ? GROUP BY k ORDER BY n DESC, k LIMIT ?",
			[]any{q.Since.UTC(), limit}, func(r driver.Rows) error {
				var nc NameCount
				var n uint64
				if err := r.Scan(&nc.Name, &n); err != nil {
					return err
				}
				nc.Count = int64(n)
				res = append(res, nc)
				return nil
			})
		return res, err
	}
	if out.Pages, err = top("path", 12); err != nil {
		return nil, err
	}
	if out.Referrers, err = top("referrer", 8); err != nil {
		return nil, err
	}
	if out.Devices, err = top("device", 3); err != nil {
		return nil, err
	}
	return out, nil
}

func (c *ClickHouse) writeExpense(ctx context.Context, e *Expense, deleted bool) error {
	return c.insert(ctx, "admin_expenses", []string{"id", "date", "category", "amount", "note", "created_by", "created_at", "ver", "deleted"},
		e.ID, e.Date.UTC(), e.Category, e.Amount, e.Note, e.CreatedBy, e.CreatedAt.UTC(), ver(), deleted)
}

func (c *ClickHouse) SaveExpense(ctx context.Context, e *Expense) error {
	if e.ID == "" {
		e.ID, e.CreatedAt = NewID(), time.Now()
	}
	return c.writeExpense(ctx, e, false)
}

func (c *ClickHouse) expensesWhere(ctx context.Context, where string, args ...any) ([]Expense, error) {
	out := []Expense{}
	err := c.query(ctx, "SELECT id, date, category, amount, note, created_by, created_at FROM admin_expenses FINAL WHERE deleted = false AND "+where+
		" ORDER BY date DESC, created_at DESC", args, func(r driver.Rows) error {
		var e Expense
		if err := r.Scan(&e.ID, &e.Date, &e.Category, &e.Amount, &e.Note, &e.CreatedBy, &e.CreatedAt); err != nil {
			return err
		}
		out = append(out, e)
		return nil
	})
	return out, err
}

func (c *ClickHouse) DeleteExpense(ctx context.Context, id string) error {
	es, err := c.expensesWhere(ctx, "id = ?", id)
	if err != nil {
		return err
	}
	if len(es) == 0 {
		return ErrNotFound
	}
	return c.writeExpense(ctx, &es[0], true)
}

func (c *ClickHouse) Expenses(ctx context.Context, since time.Time) ([]Expense, error) {
	return c.expensesWhere(ctx, "date >= ?", since.UTC())
}

// DBStats — ClickHouse-ийн хүснэгт бүрийн мөр, дискэн дээрх (шахсан) ба шахаагүй хэмжээ, серверийн диск.
func (c *ClickHouse) DBStats(ctx context.Context) (*DBStats, error) {
	st := &DBStats{Engine: "ClickHouse", Tables: []DBTable{}, Disks: []DBDisk{}}
	if err := c.conn.QueryRow(ctx, "SELECT version(), currentDatabase()").Scan(&st.Version, &st.Database); err != nil {
		return nil, err
	}
	add := func(t DBTable) {
		st.Rows, st.Bytes, st.Raw = st.Rows+t.Rows, st.Bytes+t.Bytes, st.Raw+t.Raw
		st.Tables = append(st.Tables, t)
	}
	err := c.query(ctx, `SELECT table, sum(rows), sum(bytes_on_disk), sum(data_uncompressed_bytes)
		FROM system.parts WHERE active AND database = currentDatabase() GROUP BY table ORDER BY sum(bytes_on_disk) DESC`, nil,
		func(r driver.Rows) error {
			var t DBTable
			if err := r.Scan(&t.Name, &t.Rows, &t.Bytes, &t.Raw); err != nil {
				return err
			}
			add(t)
			return nil
		})
	if err != nil {
		// system.parts-ийг унших эрхгүй (жишээ нь app хэрэглэгч) — system.tables-ийн нийт мөр, хэмжээгээр (шахаагүй хэмжээгүй).
		st.Rows, st.Bytes, st.Raw, st.Tables = 0, 0, 0, []DBTable{}
		err = c.query(ctx, `SELECT name, ifNull(total_rows, 0), ifNull(total_bytes, 0) FROM system.tables
			WHERE database = currentDatabase() AND NOT is_temporary ORDER BY ifNull(total_bytes, 0) DESC`, nil, func(r driver.Rows) error {
			var t DBTable
			if err := r.Scan(&t.Name, &t.Rows, &t.Bytes); err != nil {
				return err
			}
			add(t)
			return nil
		})
	}
	if err != nil {
		return nil, err
	}
	// Диск: эрхгүй бол алгасна (хүснэгтийн хэмжээ хангалттай).
	_ = c.query(ctx, "SELECT name, free_space, total_space FROM system.disks", nil, func(r driver.Rows) error {
		var d DBDisk
		if err := r.Scan(&d.Name, &d.Free, &d.Total); err != nil {
			return err
		}
		st.Disks = append(st.Disks, d)
		return nil
	})
	return st, nil
}

// backupTableInfo — manifest.json доторх нэг хүснэгтийн тэмдэглэл.
type backupTableInfo struct {
	Name string `json:"name"`
	Rows uint64 `json:"rows"`
}

// Backup — сангийн бүх (View биш, түр биш) хүснэгтийн өгөгдлийг нэг ZIP болгон w руу урсгаж бичнэ.
// Хүснэгт бүр <name>.jsonl (NDJSON) болж бичигдэнэ; manifest.json-д ерөнхий мэдээлэл, _errors.txt-д алдаанууд.
// Хүснэгтийг FINAL-гүйгээр уншина — backup нь бүх хувилбар, deleted мөрүүдийг түүхий байдлаар авна (нөхөн сэргээхэд бүрэн).
// Санах ойд бүгдийг хураахгүй: ZIP writer руу шууд урсгана. Best-effort — нэг хүснэгтийн алдаа бусдыг зогсоохгүй.
func (c *ClickHouse) Backup(ctx context.Context, w io.Writer) error {
	zw := zip.NewWriter(w)
	defer zw.Close()

	var dbName, chVersion string
	if err := c.conn.QueryRow(ctx, "SELECT currentDatabase(), version()").Scan(&dbName, &chVersion); err != nil {
		return err
	}

	// Хүснэгтийн нэрс (chTables-д байхгүй admin_expenses зэргийг ч багтаана).
	var tables []string
	if err := c.query(ctx, `SELECT name FROM system.tables WHERE database = currentDatabase()
		AND engine NOT LIKE '%View%' AND NOT is_temporary ORDER BY name`, nil, func(r driver.Rows) error {
		var name string
		if err := r.Scan(&name); err != nil {
			return err
		}
		tables = append(tables, name)
		return nil
	}); err != nil {
		return err
	}

	// firstErr — зөвхөн ҮХМЭЛ алдаа (manifest бичих, zip хаах). Нэг хүснэгтийн алдаа backup-ийг бүхэлд нь
	// унагахгүй — _errors.txt-д тэмдэглээд үргэлжилнэ (нэг эвдэрсэн мөр бүх хуулбарыг зогсоохоос сэргийлнэ).
	var firstErr error
	var errLines []string
	infos := make([]backupTableInfo, 0, len(tables))
	for _, name := range tables {
		rows, err := c.backupTable(ctx, zw, name)
		if err != nil {
			errLines = append(errLines, name+": "+err.Error())
		}
		infos = append(infos, backupTableInfo{Name: name, Rows: rows})
	}

	// manifest.json — хамгийн сүүлд (мөрийн тоо гарсан хойно).
	manifest := map[string]any{
		"created_at": time.Now().UTC().Format(time.RFC3339),
		"database":   dbName,
		"version":    chVersion,
		"engine":     "ClickHouse",
		"tables":     infos,
	}
	if mw, err := zw.Create("manifest.json"); err == nil {
		enc := json.NewEncoder(mw)
		enc.SetIndent("", "  ")
		if err := enc.Encode(manifest); err != nil && firstErr == nil {
			firstErr = err
		}
	} else if firstErr == nil {
		firstErr = err
	}

	if len(errLines) > 0 {
		if ew, err := zw.Create("_errors.txt"); err == nil {
			for _, line := range errLines {
				_, _ = io.WriteString(ew, line+"\n")
			}
		}
	}
	if err := zw.Close(); err != nil && firstErr == nil {
		firstErr = err
	}
	return firstErr
}

// backupTable — нэг хүснэгтийн бүх мөрийг <name>.jsonl (NDJSON) болгон zw руу бичиж, мөрийн тоог буцаана.
func (c *ClickHouse) backupTable(ctx context.Context, zw *zip.Writer, name string) (uint64, error) {
	jw, err := zw.Create(name + ".jsonl")
	if err != nil {
		return 0, err
	}
	var rowCount uint64
	// backtick-ээр хашина; FINAL биш — түүхий бүх мөр (хувилбар, deleted орно).
	err = c.query(ctx, "SELECT * FROM `"+name+"`", nil, func(r driver.Rows) error {
		cols := r.Columns()
		types := r.ColumnTypes()
		ptrs := make([]any, len(cols))
		for i, ct := range types {
			ptrs[i] = reflect.New(ct.ScanType()).Interface()
		}
		if err := r.Scan(ptrs...); err != nil {
			return err
		}
		rec := make(map[string]any, len(cols))
		for i, col := range cols {
			rec[col] = jsonSafeFloat(reflect.ValueOf(ptrs[i]).Elem().Interface())
		}
		b, err := json.Marshal(rec)
		if err != nil {
			return fmt.Errorf("мөрийг JSON болгоход: %w", err)
		}
		if _, err := jw.Write(append(b, '\n')); err != nil {
			return err
		}
		rowCount++
		return nil
	})
	return rowCount, err
}

// jsonSafeFloat — NaN/±Inf float утгыг null болгоно (json.Marshal тэдгээрт алдаа өгдөг тул). Nullable (*float)
// болон scalar хоёуланг барина. Ийм утга study_sessions.focus_sum зэрэгт орж ирж болзошгүй.
func jsonSafeFloat(v any) any {
	switch x := v.(type) {
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) {
			return nil
		}
	case float32:
		if d := float64(x); math.IsNaN(d) || math.IsInf(d, 0) {
			return nil
		}
	case *float64:
		if x != nil && (math.IsNaN(*x) || math.IsInf(*x, 0)) {
			return nil
		}
	case *float32:
		if x != nil {
			if d := float64(*x); math.IsNaN(d) || math.IsInf(d, 0) {
				return nil
			}
		}
	}
	return v
}

// labHitWhere — лабораторийн зам: /lab, /lab/<салбар>[/<лаб>], /gamelab[/<лаб>].
const labHitWhere = `(path = '/lab' OR path = '/gamelab' OR startsWith(path, '/lab/') OR startsWith(path, '/gamelab/'))`

func (c *ClickHouse) LabHits(ctx context.Context, since time.Time, tzOffset int) (*LabHitStats, error) {
	out := &LabHitStats{Paths: []PathHits{}, Daily: []TrafficDay{}, Source: []NameCount{}, Device: []NameCount{}}
	var tv, tu uint64
	if err := c.query(ctx, `SELECT count(), uniqExact(visitor_id) FROM site_hits WHERE at >= ? AND `+labHitWhere, []any{since.UTC()},
		func(r driver.Rows) error { return r.Scan(&tv, &tu) }); err != nil {
		return nil, err
	}
	out.Total = TrafficWindow{Views: int64(tv), Unique: int64(tu)}
	err := c.query(ctx, `SELECT path, count() AS n, uniqExact(visitor_id) FROM site_hits WHERE at >= ? AND `+labHitWhere+` GROUP BY path ORDER BY n DESC, path LIMIT 5000`,
		[]any{since.UTC()}, func(r driver.Rows) error {
			var p PathHits
			var v, u uint64
			if err := r.Scan(&p.Path, &v, &u); err != nil {
				return err
			}
			p.Views, p.Unique = int64(v), int64(u)
			out.Paths = append(out.Paths, p)
			return nil
		})
	if err != nil {
		return nil, err
	}
	err = c.query(ctx, `SELECT toString(toDate(at + toIntervalSecond(?))) AS d, count(), uniqExact(visitor_id), uniqExactIf(user_id, user_id != '')
		FROM site_hits WHERE at >= ? AND `+labHitWhere+` GROUP BY d ORDER BY d`, []any{tzOffset, since.UTC()}, func(r driver.Rows) error {
		var d TrafficDay
		var v, u, m uint64
		if err := r.Scan(&d.Day, &v, &u, &m); err != nil {
			return err
		}
		d.Views, d.Unique, d.Members = int64(v), int64(u), int64(m)
		out.Daily = append(out.Daily, d)
		return nil
	})
	if err != nil {
		return nil, err
	}
	top := func(col string, limit int) ([]NameCount, error) {
		res := []NameCount{}
		err := c.query(ctx, "SELECT "+col+" AS k, count() AS n FROM site_hits WHERE at >= ? AND "+labHitWhere+" GROUP BY k ORDER BY n DESC, k LIMIT ?",
			[]any{since.UTC(), limit}, func(r driver.Rows) error {
				var nc NameCount
				var n uint64
				if err := r.Scan(&nc.Name, &n); err != nil {
					return err
				}
				nc.Count = int64(n)
				res = append(res, nc)
				return nil
			})
		return res, err
	}
	if out.Source, err = top("referrer", 8); err != nil {
		return nil, err
	}
	if out.Device, err = top("device", 3); err != nil {
		return nil, err
	}
	return out, nil
}
