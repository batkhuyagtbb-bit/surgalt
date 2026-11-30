package store

import (
	"encoding/json"
	"math"
	"testing"
)

// TestJSONSafeFloat — NaN/±Inf float утгыг null болгож, бусдыг хэвээр үлдээдгийг шалгана.
// Энэ нь backup-ийн гол алдааг (суралцагчийн илгээсэн focus_sum=NaN бүх нөөшлөлтийг унагадаг) хамгаална.
func TestJSONSafeFloat(t *testing.T) {
	f64 := 3.5
	nan64 := math.NaN()
	inf32 := float32(math.Inf(1))
	ok32 := float32(2.0)
	cases := []struct {
		name string
		in   any
		want any // nil гэвэл null хүлээнэ
	}{
		{"float64 хэвийн", 1.25, 1.25},
		{"float64 NaN", math.NaN(), nil},
		{"float64 +Inf", math.Inf(1), nil},
		{"float64 -Inf", math.Inf(-1), nil},
		{"float32 NaN", float32(math.NaN()), nil},
		{"*float64 хэвийн", &f64, 3.5},
		{"*float64 NaN", &nan64, nil},
		{"*float32 +Inf", &inf32, nil},
		{"*float32 хэвийн", &ok32, float32(2.0)},
		{"string хэвээр", "сайн", "сайн"},
		{"int хэвээр", int64(7), int64(7)},
	}
	for _, c := range cases {
		got := jsonSafeFloat(c.in)
		// json.Marshal нь NaN/Inf дээр алдаа өгдөг тул эхлээд бүхэл мөр кодлогдож байгааг шалгана.
		if _, err := json.Marshal(map[string]any{"v": got}); err != nil {
			t.Fatalf("%s: json.Marshal алдаа: %v", c.name, err)
		}
		if c.want == nil {
			if got != nil {
				t.Errorf("%s: null хүлээсэн, %v (%T) гарлаа", c.name, got, got)
			}
			continue
		}
		gb, _ := json.Marshal(got)
		wb, _ := json.Marshal(c.want)
		if string(gb) != string(wb) {
			t.Errorf("%s: %s хүлээсэн, %s гарлаа", c.name, wb, gb)
		}
	}
}
