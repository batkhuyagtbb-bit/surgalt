package store

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"
)

func TestPushDevicesMemory(t *testing.T) { testPushDevices(t, NewMemory()) }

// SURGALT_TEST_CLICKHOUSE_DSN-тэй scratch сервер дээр л (түр t_xxxx сан); үгүй бол алгасна.
func TestPushDevicesClickHouse(t *testing.T) { testPushDevices(t, testClickHouse(t)) }

func pushTokens(t *testing.T, st Store, users ...string) []string {
	t.Helper()
	ds, err := st.PushDevicesByUsers(context.Background(), users)
	if err != nil {
		t.Fatal(err)
	}
	out := make([]string, 0, len(ds))
	for _, d := range ds {
		out = append(out, d.UserID+"/"+d.Token)
	}
	slices.Sort(out)
	return out
}

// Хязгаараас хэтэрсэн үед ижил цагтай төхөөрөмжүүдийг токеноор эрэмбэлж хасна (хоёр store-д ижил).
func TestPushEvictTie(t *testing.T) {
	at := time.Unix(1700000000, 0)
	var ds []PushDevice
	for i := range MaxPushDevices {
		ds = append(ds, PushDevice{Token: fmt.Sprintf("t%02d", i), UpdatedAt: at})
	}
	ev := pushEvict(ds)
	if len(ev) != 1 || ev[0].Token != "t09" {
		t.Fatalf("ижил цагтайд токеноор: %+v", ev)
	}
	if pushEvict(ds[:MaxPushDevices-1]) != nil {
		t.Fatal("9 бусад + шинэ = 10 — хасахгүй")
	}
}

// Төхөөрөмжийн бүртгэл: токеноор upsert (өөр хүн рүү шилжинэ), хэрэглэгч бүрт 10 (хамгийн удаан шинэчлээгүйг
// хасна, шинээр бүртгэсэн нь үргэлж үлдэнэ), эзэмшигчийн шалгалттай устгал, FCM-ийн хүчингүй токен, бүх төхөөрөмж,
// бүртгэл устгах.
func testPushDevices(t *testing.T, st Store) {
	ctx := context.Background()
	base := time.Now().Add(-time.Hour).Truncate(time.Millisecond)
	up := func(user, token, platform string, at time.Time) {
		t.Helper()
		if err := st.UpsertPushDevice(ctx, PushDevice{Token: token, UserID: user, Platform: platform, UpdatedAt: at}); err != nil {
			t.Fatal(err)
		}
	}
	if got := pushTokens(t, st, "ua"); len(got) != 0 {
		t.Fatalf("хоосон: %v", got)
	}
	if got, err := st.PushDevicesByUsers(ctx, nil); err != nil || got == nil || len(got) != 0 {
		t.Fatalf("хэрэглэгчгүй: %v %v", got, err)
	}
	up("ua", "tok-a1", "android", base)
	up("ua", "tok-a1", "android", base.Add(time.Second)) // давтан — нэг л мөр
	up("ub", "tok-b1", "ios", base)
	if got := pushTokens(t, st, "ua", "ub", "uc"); !slices.Equal(got, []string{"ua/tok-a1", "ub/tok-b1"}) {
		t.Fatalf("бүртгэл: %v", got)
	}
	ds, _ := st.PushDevicesByUsers(ctx, []string{"ub"})
	if len(ds) != 1 || ds[0].Platform != "ios" || !ds[0].UpdatedAt.Equal(base) {
		t.Fatalf("талбарууд: %+v", ds)
	}

	// Өөр хүн тэр утсаар нэвтэрлээ — токен түүн рүү шилжинэ.
	up("ub", "tok-a1", "android", base.Add(2*time.Second))
	if got := pushTokens(t, st, "ua", "ub"); !slices.Equal(got, []string{"ub/tok-a1", "ub/tok-b1"}) {
		t.Fatalf("шилжүүлэлт: %v", got)
	}

	// Эзэмшигчийн шалгалт: ua нь ub-ийн токеныг устгаж чадахгүй; байхгүй токен — алдаагүй.
	if err := st.DeletePushDevice(ctx, "ua", "tok-a1"); err != nil {
		t.Fatal(err)
	}
	if err := st.DeletePushDevice(ctx, "ua", "tok-none"); err != nil {
		t.Fatal(err)
	}
	if got := pushTokens(t, st, "ub"); len(got) != 2 {
		t.Fatalf("бусдын токен устах ёсгүй: %v", got)
	}
	if err := st.DeletePushDevice(ctx, "ub", "tok-a1"); err != nil {
		t.Fatal(err)
	}
	if got := pushTokens(t, st, "ub"); !slices.Equal(got, []string{"ub/tok-b1"}) {
		t.Fatalf("өөрийнхөө: %v", got)
	}

	// Хязгаар 10: хамгийн удаан шинэчлээгүй нь хасагдана; хуучин цагтай бүртгэсэн ч шинэ нь үлдэнэ.
	for i := range 12 {
		up("uc", fmt.Sprintf("tok-c%02d", i), "android", base.Add(time.Duration(i)*time.Second))
	}
	got := pushTokens(t, st, "uc")
	if len(got) != MaxPushDevices || slices.Contains(got, "uc/tok-c00") || slices.Contains(got, "uc/tok-c01") || !slices.Contains(got, "uc/tok-c11") {
		t.Fatalf("хязгаар: %v", got)
	}
	up("uc", "tok-old", "ios", base.Add(-time.Hour))
	got = pushTokens(t, st, "uc")
	if len(got) != MaxPushDevices || !slices.Contains(got, "uc/tok-old") || slices.Contains(got, "uc/tok-c02") {
		t.Fatalf("шинээр бүртгэсэн нь үлдэнэ: %v", got)
	}
	up("uc", "tok-c03", "android", base.Add(time.Minute)) // шинэчлэлт — тоо өөрчлөгдөхгүй
	if got := pushTokens(t, st, "uc"); len(got) != MaxPushDevices {
		t.Fatalf("шинэчлэлт: %v", got)
	}

	// FCM хүчингүй гэсэн токен — эзэмшигчээс үл хамааран.
	if err := st.DeletePushTokens(ctx, []string{"tok-b1", "tok-c03", "tok-none"}); err != nil {
		t.Fatal(err)
	}
	if err := st.DeletePushTokens(ctx, nil); err != nil {
		t.Fatal(err)
	}
	if got := pushTokens(t, st, "ub", "uc"); len(got) != MaxPushDevices-1 || slices.Contains(got, "uc/tok-c03") {
		t.Fatalf("хүчингүй токен: %v", got)
	}

	// Устгасан токеныг дахин бүртгэж болно.
	up("ub", "tok-b1", "ios", base)
	if got := pushTokens(t, st, "ub"); !slices.Equal(got, []string{"ub/tok-b1"}) {
		t.Fatalf("дахин бүртгэл: %v", got)
	}

	// Бүх төхөөрөмж (нууц үг сэргээсэн).
	if err := st.DeleteUserPushDevices(ctx, "uc"); err != nil {
		t.Fatal(err)
	}
	if got := pushTokens(t, st, "uc", "ub"); !slices.Equal(got, []string{"ub/tok-b1"}) {
		t.Fatalf("бүх төхөөрөмж: %v", got)
	}

	// Апп асах бүрт бүртгэдэг: 24 цагийн дотор ижил эзэмшигч, платформ бол дахин бичихгүй; платформ солигдвол,
	// эсвэл 24 цаг өнгөрвөл шинэчилнэ.
	at := func(user string) PushDevice {
		t.Helper()
		ds, err := st.PushDevicesByUsers(ctx, []string{user})
		if err != nil || len(ds) != 1 {
			t.Fatalf("%s: %v %v", user, ds, err)
		}
		return ds[0]
	}
	up("ud", "tok-d", "android", base)
	up("ud", "tok-d", "android", base.Add(time.Hour))
	if d := at("ud"); !d.UpdatedAt.Equal(base) {
		t.Fatalf("24 цагийн дотор бичих ёсгүй: %v", d.UpdatedAt)
	}
	up("ud", "tok-d", "ios", base.Add(2*time.Hour))
	if d := at("ud"); d.Platform != "ios" || !d.UpdatedAt.Equal(base.Add(2*time.Hour)) {
		t.Fatalf("платформ солигдвол бичнэ: %+v", d)
	}
	up("ud", "tok-d", "ios", base.Add(27*time.Hour))
	if d := at("ud"); !d.UpdatedAt.Equal(base.Add(27 * time.Hour)) {
		t.Fatalf("24 цагийн дараа шинэчилнэ: %+v", d)
	}

	// Бүртгэл устгах (DeleteUserData).
	u := &User{Username: "pushdel", Email: "pushdel@x.mn", Role: RoleStudent}
	if err := st.CreateUser(ctx, u); err != nil {
		t.Fatal(err)
	}
	up(u.ID, "tok-del", "android", base)
	if err := st.DeleteUserData(ctx, u.ID); err != nil {
		t.Fatal(err)
	}
	if got := pushTokens(t, st, u.ID); len(got) != 0 {
		t.Fatalf("бүртгэл устгасны дараа: %v", got)
	}
}

// push_devices нь backup-д (system.tables-ийн бүх хүснэгт) ба автомат сэргээлтэд (system.tables + system.columns)
// нэрээр нь орно; баганын төрлүүд нь сэргээлтийн хөрвүүлэлтэд дэмжигдсэн эсэх (DateTime64 нь Go-ийн RFC3339-өөс).
func TestPushDevicesRestorable(t *testing.T) {
	var ddl string
	for _, tb := range chTables {
		if tb.name == "push_devices" {
			ddl = tb.ddl
		}
	}
	if ddl == "" {
		t.Fatal("push_devices хүснэгт chTables-д алга")
	}
	cols := []restoreColumn{{Name: "user_id", Type: "String"}, {Name: "token", Type: "String"}, {Name: "platform", Type: "String"},
		{Name: "updated_at", Type: tsType}, {Name: "ver", Type: "UInt64"}, {Name: "deleted", Type: "Bool", DefaultKind: "DEFAULT"}}
	for _, c := range cols {
		if !strings.Contains(ddl, c.Name+" "+c.Type) {
			t.Fatalf("DDL-д %s %s алга: %s", c.Name, c.Type, ddl)
		}
	}
	p := buildRestorePlan(cols, rawKeys("user_id", "token", "platform", "updated_at", "ver", "deleted"))
	if len(p.Cols) != len(cols) || len(p.Defaulted) != 0 || len(p.Ignored) != 0 {
		t.Fatalf("сэргээлтийн бүтэц: %+v", p)
	}
	if want := "CAST(parseDateTime64BestEffortOrZero(`updated_at`, 3, 'UTC') AS " + tsType + ")"; p.Exprs[3] != want {
		t.Fatalf("updated_at: %s", p.Exprs[3])
	}
	for _, c := range []int{0, 1, 2, 4, 5} {
		if p.Exprs[c] != quoteIdent(cols[c].Name) {
			t.Fatalf("%s: %s", cols[c].Name, p.Exprs[c])
		}
	}
}
