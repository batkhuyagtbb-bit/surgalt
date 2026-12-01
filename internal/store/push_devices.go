package store

import (
	"cmp"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"slices"
	"time"

	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
)

// ---- Гар утасны push мэдэгдэл: төхөөрөмжийн FCM токен (internal/push, httpapi/push_devices.go) ----

// MaxPushDevices — нэг хэрэглэгчид бүртгэх төхөөрөмжийн дээд тоо (хэтэрвэл хамгийн удаан шинэчлээгүйг хасна).
const MaxPushDevices = 10

// PushDevice — апп-ын FCM токен. Токен нь бүх хэрэглэгчийн дунд давтагдахгүй: өөр хүн тэр утсаар нэвтэрвэл
// токен түүн рүү шилжинэ.
type PushDevice struct {
	Token     string    `json:"token"`
	UserID    string    `json:"user_id"`
	Platform  string    `json:"platform"` // android | ios
	UpdatedAt time.Time `json:"updated_at"`
}

// PushDeviceStore — төхөөрөмжийн бүртгэл.
type PushDeviceStore interface {
	// UpsertPushDevice — токеноор: өөр хэрэглэгчид бүртгэлтэй байсан бол d.UserID руу шилжинэ; хэрэглэгч бүрт
	// сүүлд шинэчилсэн MaxPushDevices л үлдэнэ (энэ токен үргэлж үлдэнэ). UpdatedAt хоосон бол одоо. Ижил эзэмшигч,
	// платформтой мөр PushRefreshEvery дотор шинэчлэгдсэн бол юу ч бичихгүй.
	UpsertPushDevice(ctx context.Context, d PushDevice) error
	// DeletePushDevice — токен userID-ийнх бол л устгана (байхгүй бол алдаагүй).
	DeletePushDevice(ctx context.Context, userID, token string) error
	// DeletePushTokens — эзэмшигчээс үл хамааран (FCM хүчингүй гэж хариулсан токенууд).
	DeletePushTokens(ctx context.Context, tokens []string) error
	// DeleteUserPushDevices — хэрэглэгчийн бүх төхөөрөмж (нууц үг сэргээсэн: алдсан утсанд түлхэхгүй).
	DeleteUserPushDevices(ctx context.Context, userID string) error
	// PushDevicesByUsers — олон хэрэглэгчийн төхөөрөмжийг нэг query-ээр.
	PushDevicesByUsers(ctx context.Context, userIDs []string) ([]PushDevice, error)
}

// PushRefreshEvery — апп асах бүрт бүртгэдэг: ижил хэрэглэгч, платформтой мөр үүнээс шинэ бол дахин бичихгүй
// (бичилтийн өсөлтөөс сэргийлнэ; TTL 270 хоногоос хол).
const PushRefreshEvery = 24 * time.Hour

// pushFresh — d нь байгаа p мөрийг өөрчлөхгүй (ижил эзэмшигч, платформ, PushRefreshEvery дотор шинэчлэгдсэн).
func pushFresh(p, d PushDevice) bool {
	return p.UserID == d.UserID && p.Platform == d.Platform && d.UpdatedAt.Sub(p.UpdatedAt) < PushRefreshEvery
}

// pushEvict — хэрэглэгчийн бусад төхөөрөмжөөс (шинээр бүртгэснийг оруулахгүй) хасах ёстойг: хамгийн сүүлд
// шинэчилсэн MaxPushDevices-1-ээс бусад нь. Ижил цагтайг токеноор эрэмбэлнэ (хоёр store-д ижил).
func pushEvict(others []PushDevice) []PushDevice {
	if len(others) < MaxPushDevices {
		return nil
	}
	slices.SortFunc(others, func(a, b PushDevice) int {
		if c := b.UpdatedAt.Compare(a.UpdatedAt); c != 0 {
			return c
		}
		return cmp.Compare(a.Token, b.Token)
	})
	return others[MaxPushDevices-1:]
}

// ---- ClickHouse ----
// push_devices нь ORDER BY (user_id, token): мэдэгдэл бүрт уншдаг PushDevicesByUsers анхдагч түлхүүрээр явна,
// эзэмшигчийн шалгалт түлхүүрт шингэсэн. Токен нэг л хэрэглэгчийнх байхыг UpsertPushDevice түгжээгээр хангана.

// pushLockKey — токен 4096 тэмдэгт хүртэл тул Keeper-ийн замд хэшээр.
func pushLockKey(token string) string {
	h := sha256.Sum256([]byte(token))
	return "push:" + hex.EncodeToString(h[:16])
}

func pushUserLockKey(userID string) string { return "pushuser:" + userID }

type pushRow struct {
	PushDevice
	deleted bool
}

func (c *ClickHouse) putPushRows(ctx context.Context, rows []pushRow) error {
	if len(rows) == 0 {
		return nil
	}
	b, err := c.conn.PrepareBatch(ctx, "INSERT INTO push_devices (user_id, token, platform, updated_at, ver, deleted)")
	if err != nil {
		return err
	}
	for _, r := range rows {
		if err := b.Append(r.UserID, r.Token, r.Platform, r.UpdatedAt.UTC(), ver(), r.deleted); err != nil {
			_ = b.Abort()
			return err
		}
	}
	return b.Send()
}

// pushTombstones — (хэрэглэгч, токен) мөрүүдийг устгагдсан болгоно.
func (c *ClickHouse) pushTombstones(ctx context.Context, ds []PushDevice) error {
	now := time.Now()
	rows := make([]pushRow, 0, len(ds))
	for _, d := range ds {
		rows = append(rows, pushRow{PushDevice: PushDevice{Token: d.Token, UserID: d.UserID, UpdatedAt: now}, deleted: true})
	}
	return c.putPushRows(ctx, rows)
}

func (c *ClickHouse) pushDevicesWhere(ctx context.Context, where string, args ...any) ([]PushDevice, error) {
	out := []PushDevice{}
	err := c.query(ctx, "SELECT token, user_id, platform, updated_at FROM push_devices FINAL WHERE deleted = false AND "+where, args,
		func(r driver.Rows) error {
			var d PushDevice
			if err := r.Scan(&d.Token, &d.UserID, &d.Platform, &d.UpdatedAt); err != nil {
				return err
			}
			out = append(out, d)
			return nil
		})
	return out, err
}

func (c *ClickHouse) UpsertPushDevice(ctx context.Context, d PushDevice) error {
	if d.UpdatedAt.IsZero() {
		d.UpdatedAt = time.Now()
	}
	// Токен ба хэрэглэгчийн түгжээ (эрэмбэлсэн): хязгаарын уншилт+хасалт нэг хэрэглэгчийн зэрэг бүртгэлтэй давхцахгүй.
	unlock, err := c.lockAll(ctx, []string{pushLockKey(d.Token), pushUserLockKey(d.UserID)})
	if err != nil {
		return err
	}
	defer unlock()
	prev, err := c.pushDevicesWhere(ctx, "token = ?", d.Token)
	if err != nil {
		return err
	}
	if len(prev) == 1 && pushFresh(prev[0], d) {
		return nil
	}
	var moved []PushDevice // өмнө нь өөр хэрэглэгчид бүртгэлтэй байсан
	for _, p := range prev {
		if p.UserID != d.UserID {
			moved = append(moved, p)
		}
	}
	if err := c.pushTombstones(ctx, moved); err != nil {
		return err
	}
	if err := c.putPushRows(ctx, []pushRow{{PushDevice: d}}); err != nil {
		return err
	}
	mine, err := c.pushDevicesWhere(ctx, "user_id = ? AND token != ?", d.UserID, d.Token)
	if err != nil {
		return err
	}
	return c.pushTombstones(ctx, pushEvict(mine))
}

func (c *ClickHouse) DeletePushDevice(ctx context.Context, userID, token string) error {
	n, err := c.count(ctx, "SELECT count() FROM push_devices FINAL WHERE user_id = ? AND token = ? AND deleted = false", userID, token)
	if err != nil || n == 0 { // байхгүй токенд хоосон мөр бичихгүй
		return err
	}
	return c.pushTombstones(ctx, []PushDevice{{UserID: userID, Token: token}})
}

func (c *ClickHouse) DeletePushTokens(ctx context.Context, tokens []string) error {
	if len(tokens) == 0 {
		return nil
	}
	ds, err := c.pushDevicesWhere(ctx, "token IN ?", tokens)
	if err != nil {
		return err
	}
	return c.pushTombstones(ctx, ds)
}

func (c *ClickHouse) DeleteUserPushDevices(ctx context.Context, userID string) error {
	ds, err := c.pushDevicesWhere(ctx, "user_id = ?", userID)
	if err != nil {
		return err
	}
	return c.pushTombstones(ctx, ds)
}

func (c *ClickHouse) PushDevicesByUsers(ctx context.Context, userIDs []string) ([]PushDevice, error) {
	if len(userIDs) == 0 {
		return []PushDevice{}, nil
	}
	return c.pushDevicesWhere(ctx, "has(?, user_id)", userIDs)
}

// ---- Memory ----

func (m *Memory) UpsertPushDevice(_ context.Context, d PushDevice) error {
	if d.UpdatedAt.IsZero() {
		d.UpdatedAt = time.Now()
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.push == nil {
		m.push = map[string]PushDevice{}
	}
	if p, ok := m.push[d.Token]; ok && pushFresh(p, d) {
		return nil
	}
	m.push[d.Token] = d // өөр хэрэглэгчийнх байсан бол шилжинэ
	var mine []PushDevice
	for _, x := range m.push {
		if x.UserID == d.UserID && x.Token != d.Token {
			mine = append(mine, x)
		}
	}
	for _, x := range pushEvict(mine) {
		delete(m.push, x.Token)
	}
	return nil
}

func (m *Memory) DeletePushDevice(_ context.Context, userID, token string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if d, ok := m.push[token]; ok && d.UserID == userID {
		delete(m.push, token)
	}
	return nil
}

func (m *Memory) DeletePushTokens(_ context.Context, tokens []string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, t := range tokens {
		delete(m.push, t)
	}
	return nil
}

func (m *Memory) DeleteUserPushDevices(_ context.Context, userID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.deleteUserPushLocked(userID)
	return nil
}

func (m *Memory) deleteUserPushLocked(userID string) {
	for t, d := range m.push {
		if d.UserID == userID {
			delete(m.push, t)
		}
	}
}

func (m *Memory) PushDevicesByUsers(_ context.Context, userIDs []string) ([]PushDevice, error) {
	want := make(map[string]bool, len(userIDs))
	for _, u := range userIDs {
		want[u] = true
	}
	m.mu.RLock()
	defer m.mu.RUnlock()
	out := []PushDevice{}
	for _, d := range m.push {
		if want[d.UserID] {
			out = append(out, d)
		}
	}
	slices.SortFunc(out, func(a, b PushDevice) int {
		return cmp.Or(cmp.Compare(a.UserID, b.UserID), cmp.Compare(a.Token, b.Token))
	})
	return out, nil
}
