//go:build !windows

package httpapi

import (
	"os"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// procCPUTime — энэ процессын нийт зарцуулсан CPU хугацаа (kernel + user, бүх цөмөөр).
func procCPUTime() time.Duration {
	var ru syscall.Rusage
	if syscall.Getrusage(syscall.RUSAGE_SELF, &ru) != nil {
		return 0
	}
	return time.Duration(ru.Utime.Nano() + ru.Stime.Nano())
}

// sysCPUTimes — серверийн завгүй ба нийт CPU хугацаа (Linux: /proc/stat; бусад системд мэдэгдэхгүй).
func sysCPUTimes() (busy, total uint64, ok bool) {
	b, err := os.ReadFile("/proc/stat")
	if err != nil {
		return 0, 0, false
	}
	line, _, _ := strings.Cut(string(b), "\n")
	f := strings.Fields(line)
	if len(f) < 5 || f[0] != "cpu" {
		return 0, 0, false
	}
	var idle uint64
	for i, v := range f[1:] {
		n, _ := strconv.ParseUint(v, 10, 64)
		total += n
		if i == 3 || i == 4 { // idle, iowait
			idle += n
		}
	}
	return total - idle, total, true
}
