package store

import (
	"slices"
	"strings"
	"testing"
	"time"
)

func TestMemoryIsNotReplacer(t *testing.T) {
	if _, ok := any(NewMemory()).(DBReplacer); ok {
		t.Fatal("санах ойн store DBReplacer хэрэгжүүлэх ёсгүй (хянагчийн сэргээлт 501 буцаана)")
	}
}

func TestReplaceTargets(t *testing.T) {
	got, err := replaceTargets([]restoreTableInfo{
		{name: "users", engine: "ReplacingMergeTree"},
		{name: "counters", engine: "SummingMergeTree"},
		{name: "events", engine: "ReplicatedMergeTree"},
		{name: "shared", engine: "SharedReplacingMergeTree"},
		{name: "log", engine: "Log"},
		{name: "mem", engine: "Memory"},
		{name: "mv", engine: "MaterializedView"},
		{name: "v", engine: "View"},
		{name: "sink", engine: "Null"},
	})
	if err != nil || !slices.Equal(got, []string{"users", "counters", "events", "shared", "log", "mem"}) {
		t.Fatalf("got %v err %v", got, err)
	}
	for _, eng := range []string{"Buffer", "Distributed", "Kafka", "URL", "S3", "MySQL", "Dictionary"} {
		if _, err := replaceTargets([]restoreTableInfo{{name: "users", engine: "MergeTree"}, {name: "x", engine: eng}}); err == nil || !strings.Contains(err.Error(), eng) {
			t.Errorf("%s: татгалзах ёстой, err=%v", eng, err)
		}
	}
}

func TestSessionAndVisitBufferHoldClear(t *testing.T) {
	vb := &visitBuffer{m: map[string]*bufVisit{"a": {v: PageVisit{ID: "a"}, dirty: true}}}
	release := vb.hold()
	if vb.fmu.TryLock() {
		t.Fatal("hold — flush түгжигдсэн байх ёстой")
	}
	vb.clear()
	release()
	release() // давхар дуудалт аюулгүй
	if len(vb.m) != 0 || !vb.fmu.TryLock() {
		t.Fatal("clear, release")
	}
	vb.fmu.Unlock()
}

func TestRestoreChunksLineLimit(t *testing.T) {
	old := restoreMaxLine
	restoreMaxLine = 32
	t.Cleanup(func() { restoreMaxLine = old })
	var got []int
	_, err := restoreChunks(strings.NewReader("{\"a\":1}\n{\"b\":\""+strings.Repeat("x", 64)+"\"}\n"), 1<<20, func(_ []byte, n int) error {
		got = append(got, n)
		return nil
	})
	if err == nil || !strings.Contains(err.Error(), "хэт урт") || len(got) != 0 {
		t.Fatalf("хэт урт мөр хураагдах ёсгүй: err=%v got=%v", err, got)
	}
	if n, err := restoreChunks(strings.NewReader("{\"a\":1}\n{\"b\":2}\n"), 1<<20, func([]byte, int) error { return nil }); err != nil || n != 2 {
		t.Fatalf("богино мөрүүд: %d %v", n, err)
	}
}

func TestRaiseVer(t *testing.T) {
	future := uint64(time.Now().Add(48 * time.Hour).UnixNano()) // цаг нь урагшилсан серверээс авсан нөөц
	raiseVer(future)
	if v := ver(); v <= future {
		t.Fatalf("шинэ ver (%d) сэргээсэн мөрийнхөөс (%d) их байх ёстой", v, future)
	}
	raiseVer(1) // бууруулахгүй
	if v := ver(); v <= future {
		t.Fatalf("бууруулах ёсгүй: %d", v)
	}
}
