package store

import (
	"context"
	"testing"
	"time"
)

// LabHits — зөвхөн лабораторийн замыг (/lab…, /gamelab…) зам, өдөр тус бүрээр нэгтгэнэ.
func TestMemoryLabHits(t *testing.T) {
	m := NewMemory()
	ctx, now := context.Background(), time.Now()
	hits := []SiteHit{
		{At: now, VisitorID: "a:1", Path: "/lab/phys/phys-1", Referrer: "Facebook", Device: "mobile"},
		{At: now, VisitorID: "a:1", Path: "/lab/phys/phys-1", Referrer: "Facebook", Device: "mobile"},
		{At: now, VisitorID: "a:2", UserID: "u1", Path: "/lab/phys/phys-1", Referrer: "Шууд", Device: "desktop"},
		{At: now, VisitorID: "a:2", UserID: "u1", Path: "/gamelab/mnread-1", Referrer: "Шууд", Device: "desktop"},
		{At: now, VisitorID: "a:3", Path: "/lab", Referrer: "Google", Device: "desktop"},
		{At: now, VisitorID: "a:3", Path: "/courses", Referrer: "Google", Device: "desktop"},        // лаб биш
		{At: now, VisitorID: "a:4", Path: "/laboratory", Referrer: "Google", Device: "desktop"},     // лаб биш
		{At: now.AddDate(0, 0, -10), VisitorID: "a:5", Path: "/lab/chem/chem-1", Device: "desktop"}, // хугацаанаас өмнө
	}
	if err := m.AddSiteHits(ctx, hits); err != nil {
		t.Fatal(err)
	}
	st, err := m.LabHits(ctx, now.AddDate(0, 0, -1), 0)
	if err != nil {
		t.Fatal(err)
	}
	if st.Total.Views != 5 || st.Total.Unique != 3 {
		t.Fatalf("нийт: %+v", st.Total)
	}
	if len(st.Paths) != 3 || st.Paths[0].Path != "/lab/phys/phys-1" || st.Paths[0].Views != 3 || st.Paths[0].Unique != 2 {
		t.Fatalf("замууд: %+v", st.Paths)
	}
	if len(st.Daily) != 1 || st.Daily[0].Views != 5 || st.Daily[0].Members != 1 {
		t.Fatalf("өдөр: %+v", st.Daily)
	}
	if len(st.Source) == 0 || st.Source[0].Count != 2 || len(st.Device) != 2 {
		t.Fatalf("эх сурвалж/төхөөрөмж: %+v %+v", st.Source, st.Device)
	}
}
