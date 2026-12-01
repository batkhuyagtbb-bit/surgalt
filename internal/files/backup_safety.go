package files

import (
	"archive/zip"
	"context"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"time"
)

// ---- Сэргээлтийн дараах хамгаалалт: төлбөрийн зөрүү, шилжүүлгийн түр зогсолт, нэвтрэлтийн доод хязгаар, эргэлт ----

// PaymentDiff — сэргээлтийн өмнөх бодит байдал (safety backup) ба сэргээсэн өгөгдлийн төлбөрийн зөрүү. Хуучин нөөц
// сэргээвэл түүнээс хойш шилжүүлсэн татах хүсэлт дахин «хүлээгдэж буй» болж, төлөгдсөн захиалга алга болдог —
// хянагч банкны хуулгатай тулгахад хэрэглэнэ.
type PaymentDiff struct {
	PayoutsBefore    map[string]int `json:"payouts_before"` // төлөв → тоо (safety)
	PayoutsAfter     map[string]int `json:"payouts_after"`  // төлөв → тоо (сэргээсэн)
	LostPayouts      int            `json:"lost_payouts"`   // өмнө нь шилжсэн/шилжиж буй/шалгах — одоо алга эсвэл шилжээгүй
	LostPayoutAmount int64          `json:"lost_payout_amount"`
	LostPayoutList   []PayoutLoss   `json:"lost_payout_list,omitempty"` // эхний lossListMax
	PaidOrdersBefore int            `json:"paid_orders_before"`
	PaidOrdersAfter  int            `json:"paid_orders_after"`
	LostOrders       int            `json:"lost_orders"` // өмнө нь төлөгдсөн — одоо алга эсвэл төлөгдөөгүй
	LostOrderAmount  int64          `json:"lost_order_amount"`
	LostOrderList    []OrderLoss    `json:"lost_order_list,omitempty"`
}

// PayoutLoss — сэргээлтээр «буцсан» нэг татах хүсэлт.
type PayoutLoss struct {
	ID        string `json:"id"`
	TeacherID string `json:"teacher_id"`
	Amount    int64  `json:"amount"`
	Before    string `json:"before"`
	After     string `json:"after"` // "" — сэргээсэн өгөгдөлд алга
	Journal   string `json:"journal,omitempty"`
}

// OrderLoss — сэргээлтээр алга болсон (эсвэл төлөгдөөгүй болсон) төлөгдсөн захиалга.
type OrderLoss struct {
	ID        string `json:"id"`
	Kind      string `json:"kind"`
	UserID    string `json:"user_id"`
	TeacherID string `json:"teacher_id"`
	Amount    int64  `json:"amount"`
	After     string `json:"after"`
}

const lossListMax = 50

// payRow — payouts/orders.jsonl-ийн хэрэгтэй багана (ReplacingMergeTree: id бүрийн хамгийн их ver-тэй мөр хүчинтэй).
type payRow struct {
	ID        string      `json:"id"`
	Status    string      `json:"status"`
	Amount    int64       `json:"amount"`
	TeacherID string      `json:"teacher_id"`
	UserID    string      `json:"user_id"`
	Kind      string      `json:"kind"`
	Journal   string      `json:"journal"`
	Ver       json.Number `json:"ver"`
	ver       uint64
}

// latestRows — ZIP-ийн <table>.jsonl-ээс id бүрийн сүүлийн хувилбар; файл алга бол хоосон.
func latestRows(ctx context.Context, zr *zip.Reader, table string) (map[string]payRow, error) {
	out := map[string]payRow{}
	for _, f := range zr.File {
		if f.Name != table+".jsonl" {
			continue
		}
		rc, err := f.Open()
		if err != nil {
			return nil, err
		}
		err = scanJSONL(ctx, rc, func(line []byte) error {
			var r payRow
			if err := json.Unmarshal(line, &r); err != nil || r.ID == "" {
				return nil // эвдэрсэн мөрийг алгасна (зөрүүний тайлан — шалгалт биш)
			}
			r.ver, _ = strconv.ParseUint(r.Ver.String(), 10, 64)
			if cur, ok := out[r.ID]; !ok || r.ver >= cur.ver {
				out[r.ID] = r
			}
			return nil
		})
		rc.Close()
		return out, err
	}
	return out, nil
}

func openZip(path string) (*zip.ReadCloser, error) {
	zr, err := zip.OpenReader(path)
	if err != nil && !errors.Is(err, zip.ErrInsecurePath) {
		return nil, err
	}
	return zr, nil
}

// ComparePayments — safety backup (before) ба сэргээсэн нөөцийн (after; амжилттай Replace-ийн дараа сан яг түүнтэй тэнцүү)
// payouts, orders хүснэгтийг харьцуулна.
func ComparePayments(ctx context.Context, beforePath, afterPath string) (*PaymentDiff, error) {
	bz, err := openZip(beforePath)
	if err != nil {
		return nil, err
	}
	defer bz.Close()
	az, err := openZip(afterPath)
	if err != nil {
		return nil, err
	}
	defer az.Close()
	load := func(zr *zip.Reader, table string) (map[string]payRow, error) { return latestRows(ctx, zr, table) }
	pb, err := load(&bz.Reader, "payouts")
	if err != nil {
		return nil, err
	}
	pa, err := load(&az.Reader, "payouts")
	if err != nil {
		return nil, err
	}
	ob, err := load(&bz.Reader, "orders")
	if err != nil {
		return nil, err
	}
	oa, err := load(&az.Reader, "orders")
	if err != nil {
		return nil, err
	}
	d := &PaymentDiff{PayoutsBefore: map[string]int{}, PayoutsAfter: map[string]int{}}
	for _, p := range pa {
		d.PayoutsAfter[p.Status]++
	}
	moved := map[string]bool{"paid": true, "sending": true, "review": true}
	ids := sortedKeys(pb)
	for _, id := range ids {
		p := pb[id]
		d.PayoutsBefore[p.Status]++
		after := pa[id].Status
		if moved[p.Status] && after != "paid" && after != p.Status {
			d.LostPayouts++
			d.LostPayoutAmount += p.Amount
			if len(d.LostPayoutList) < lossListMax {
				d.LostPayoutList = append(d.LostPayoutList, PayoutLoss{ID: id, TeacherID: p.TeacherID, Amount: p.Amount, Before: p.Status, After: after, Journal: p.Journal})
			}
		}
	}
	for _, o := range oa {
		if o.Status == "paid" {
			d.PaidOrdersAfter++
		}
	}
	for _, id := range sortedKeys(ob) {
		o := ob[id]
		if o.Status != "paid" {
			continue
		}
		d.PaidOrdersBefore++
		if a := oa[id].Status; a != "paid" {
			d.LostOrders++
			d.LostOrderAmount += o.Amount
			if len(d.LostOrderList) < lossListMax {
				d.LostOrderList = append(d.LostOrderList, OrderLoss{ID: id, Kind: o.Kind, UserID: o.UserID, TeacherID: o.TeacherID, Amount: o.Amount, After: a})
			}
		}
	}
	return d, nil
}

func sortedKeys(m map[string]payRow) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

// ---- банкны шилжүүлгийн түр зогсолт (payout-hold.json) ----

// PayoutHold — нөөцөөс сэргээсний дараа (хуучин төлөв буцсан) автомат татах, банкны шилжүүлэг зогсоно: хянагч төлбөрийг
// банкны хуулгатай тулгаад самбараас тодорхой товчоор сэргээтэл. Өгөгдлийн сангаас гадуур (дискэнд) хадгалагдана —
// сан дахин солигдсон ч алга болохгүй.
type PayoutHold struct {
	Since    time.Time    `json:"since"`
	Backup   string       `json:"backup"`           // сэргээсэн нөөц (файлын нэр эсвэл зам)
	Safety   string       `json:"safety,omitempty"` // сэргээлтийн өмнөх safety backup
	Reason   string       `json:"reason,omitempty"`
	By       string       `json:"by,omitempty"`
	Payments *PaymentDiff `json:"payments,omitempty"`
}

const payoutHoldName = "payout-hold.json"

// LoadPayoutHold — идэвхтэй зогсолт; байхгүй бол (nil, nil). Уншиж чадахгүй бол (зогсолт, алдаа) — дуудагч
// болгоомжтойгоор «зогссон» гэж үзнэ.
func (s *Store) LoadPayoutHold() (*PayoutHold, error) {
	b, err := os.ReadFile(filepath.Join(s.BackupsDir(), payoutHoldName))
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return &PayoutHold{Reason: "зогсолтын файл уншигдсангүй"}, err
	}
	var h PayoutHold
	if err := json.Unmarshal(b, &h); err != nil {
		return &PayoutHold{Reason: "зогсолтын файл эвдэрсэн"}, err
	}
	return &h, nil
}

// SavePayoutHold — зогсолтыг дискэнд баталгаажуулж бичнэ (fsync + rename).
func (s *Store) SavePayoutHold(h PayoutHold) error {
	b, err := json.MarshalIndent(h, "", "  ")
	if err != nil {
		return err
	}
	return writeFileSync(filepath.Join(s.BackupsDir(), payoutHoldName), append(b, '\n'), 0o640)
}

// ClearPayoutHold — зогсолтыг арилгана (байхгүй бол алдаагүй).
func (s *Store) ClearPayoutHold() error {
	if err := os.Remove(filepath.Join(s.BackupsDir(), payoutHoldName)); err != nil && !os.IsNotExist(err) {
		return err
	}
	return nil
}

// ---- нэвтрэлтийн доод хязгаар (session-floor.json) ----

const sessionFloorName = "session-floor.json"

// LoadSessionFloor — үүнээс өмнө олгосон бүх нэвтрэлт (токен, хянагчийн cookie) хүчингүй; файл алга бол тэг цаг.
func (s *Store) LoadSessionFloor() (time.Time, error) {
	b, err := os.ReadFile(filepath.Join(s.BackupsDir(), sessionFloorName))
	if err != nil {
		if os.IsNotExist(err) {
			return time.Time{}, nil
		}
		return time.Time{}, err
	}
	var v struct {
		Floor time.Time `json:"floor"`
	}
	err = json.Unmarshal(b, &v)
	return v.Floor, err
}

// RaiseSessionFloor — доод хязгаарыг t хүртэл өсгөнө (хэзээ ч бууруулахгүй); хадгалсан утгыг буцаана.
func (s *Store) RaiseSessionFloor(t time.Time, reason string) (time.Time, error) {
	cur, _ := s.LoadSessionFloor()
	if !t.After(cur) {
		return cur, nil
	}
	b, err := json.MarshalIndent(map[string]any{"floor": t.UTC(), "reason": reason}, "", "  ")
	if err != nil {
		return cur, err
	}
	if err := writeFileSync(filepath.Join(s.BackupsDir(), sessionFloorName), append(b, '\n'), 0o640); err != nil {
		return cur, err
	}
	return t, nil
}

// ---- эргэлт, дискний сул зай ----

// PruneKind — kind төрлийн нөөцөөс хамгийн шинэ keep-ийг (нэр дэх цагаар) үлдээж бусдыг устгана; protect(name) true
// бол (явагдаж буй сэргээлт, тэмдэг, шилжүүлгийн зогсолт ашиглаж буй) устгахгүй. keep<=0 бол юу ч хийхгүй.
func (s *Store) PruneKind(kind string, keep int, protect func(name string) bool) error {
	if keep <= 0 {
		return nil
	}
	all, err := s.ListBackups()
	if err != nil {
		return err
	}
	var list []BackupInfo
	for _, b := range all {
		if b.Kind == kind {
			list = append(list, b)
		}
	}
	sort.SliceStable(list, func(i, j int) bool { return backupStamp(list[i].Name) > backupStamp(list[j].Name) })
	var firstErr error
	for _, b := range list[min(keep, len(list)):] {
		if protect != nil && protect(b.Name) {
			continue
		}
		if err := s.DeleteBackup(b.Name); err != nil && firstErr == nil {
			firstErr = err
		}
	}
	return firstErr
}

// BackupsFree — нөөцийн хавтасны дискний сул зай; хэмжиж чадахгүй бол ok=false.
func (s *Store) BackupsFree() (free uint64, ok bool) {
	dir := s.BackupsDir()
	if err := os.MkdirAll(dir, 0o750); err != nil {
		return 0, false
	}
	total, free := diskSpace(dir)
	return free, total > 0
}
