package httpapi

import (
	"net/http"
	"sort"
	"strings"
	"time"

	"surgalt/internal/store"
)

// ---- Лабораторийн хандалт (хянагчийн самбар) ----
// lab.js лаб нээгдэх бүрт (хуудас, самбар, хичээл дотроос) POST /api/hit {p: "/lab/<салбар>/<лаб>" | "/gamelab/<лаб>"}
// илгээнэ; каталог, салбарын хуудас нээхэд /lab, /lab/<салбар>, /gamelab. Энд зам бүрийг лаб, салбарт буулгаж нэгтгэнэ.
//   GET /api/admin/labs?days=30

type labStatRow struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Cat     string `json:"cat"`
	CatName string `json:"cat_name"`
	Game    bool   `json:"game"`
	Views   int64  `json:"views"`
	Unique  int64  `json:"unique"`
}

type labCatStat struct {
	Key    string `json:"key"`
	Name   string `json:"name"`
	Emoji  string `json:"emoji"`
	Game   bool   `json:"game"`
	Labs   int    `json:"labs"`   // салбарын лабын тоо
	Opened int    `json:"opened"` // хугацаанд дор хаяж нэг нээгдсэн лаб
	Views  int64  `json:"views"`  // лабын нээлт (нийлбэр)
	Page   int64  `json:"page"`   // салбарын жагсаалтын хуудас үзсэн
}

func (s *Server) handleAdminLabs(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.requireAdmin(w, r); !ok {
		return
	}
	ctx := r.Context()
	days := intParam(r, "days", 30, 1, 366)
	now := time.Now()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	since := today.AddDate(0, 0, -(days - 1))
	_, off := now.Zone()
	s.flushHits(ctx)
	st, err := s.store.LabHits(ctx, since, off)
	if s.storeErr(w, r, err) {
		return
	}
	// Каталог: лаб → салбар
	type meta struct {
		name string
		cat  *labCatStat
	}
	labsBy := map[string]meta{}
	cats := []*labCatStat{}
	catBy := map[string]*labCatStat{}
	total := 0
	for _, cg := range []labCatalog{labs(), gameLabs()} {
		for _, c := range cg.Cats {
			cs := &labCatStat{Key: c.Key, Name: c.Name, Emoji: c.Emoji, Game: c.Game, Labs: len(c.Labs)}
			cats, catBy[c.Key] = append(cats, cs), cs
			for _, l := range c.Labs {
				labsBy[l.ID] = meta{l.Name, cs}
				total++
			}
		}
	}
	rows := []labStatRow{}
	var catalog, opens int64
	for _, p := range st.Paths {
		parts := strings.Split(strings.Trim(p.Path, "/"), "/")
		id := ""
		switch {
		case len(parts) == 3 && parts[0] == "lab":
			id = parts[2]
		case len(parts) == 2 && parts[0] == "gamelab":
			id = parts[1]
		case len(parts) == 2 && parts[0] == "lab":
			if c := catBy[parts[1]]; c != nil {
				c.Page += p.Views
			}
			continue
		default: // /lab, /gamelab — каталогийн нүүр
			catalog += p.Views
			continue
		}
		m, ok := labsBy[id]
		if !ok {
			continue
		}
		rows = append(rows, labStatRow{ID: id, Name: m.name, Cat: m.cat.Key, CatName: m.cat.Name, Game: m.cat.Game, Views: p.Views, Unique: p.Unique})
		m.cat.Views += p.Views
		m.cat.Opened++
		opens += p.Views
	}
	sort.SliceStable(rows, func(i, j int) bool { return rows[i].Views > rows[j].Views })
	sort.SliceStable(cats, func(i, j int) bool { return cats[i].Views > cats[j].Views })
	// Өдөр бүр (хоосон өдрийг нөхнө)
	byDay := map[string]store.TrafficDay{}
	for _, d := range st.Daily {
		byDay[d.Day] = d
	}
	daily := make([]store.TrafficDay, days)
	for i := range daily {
		k := since.AddDate(0, 0, i).Format("2006-01-02")
		daily[i] = byDay[k]
		daily[i].Day = k
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"days": days, "total": st.Total, "opens": opens, "catalog_views": catalog, "labs_total": total, "labs_opened": len(rows),
		"daily": daily, "labs": rows, "cats": cats, "source": st.Source, "device": st.Device,
	})
}
