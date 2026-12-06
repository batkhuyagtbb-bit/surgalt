//go:build windows

package httpapi

import (
	"syscall"
	"time"
	"unsafe"
)

var procGetSystemTimes = syscall.NewLazyDLL("kernel32.dll").NewProc("GetSystemTimes")

func ftTicks(f syscall.Filetime) uint64 { return uint64(f.HighDateTime)<<32 | uint64(f.LowDateTime) } // 100 нс

// procCPUTime — энэ процессын нийт зарцуулсан CPU хугацаа (kernel + user, бүх цөмөөр).
func procCPUTime() time.Duration {
	h, err := syscall.GetCurrentProcess()
	if err != nil {
		return 0
	}
	var c, e, k, u syscall.Filetime
	if syscall.GetProcessTimes(h, &c, &e, &k, &u) != nil {
		return 0
	}
	return time.Duration(ftTicks(k)+ftTicks(u)) * 100
}

// sysCPUTimes — серверийн (бүх процессын) завгүй ба нийт CPU хугацаа; ялгавраар нь ачааллын хувийг гаргана.
func sysCPUTimes() (busy, total uint64, ok bool) {
	var idle, kernel, user syscall.Filetime
	r, _, _ := procGetSystemTimes.Call(uintptr(unsafe.Pointer(&idle)), uintptr(unsafe.Pointer(&kernel)), uintptr(unsafe.Pointer(&user)))
	if r == 0 {
		return 0, 0, false
	}
	total = ftTicks(kernel) + ftTicks(user) // kernel нь idle-ийг агуулдаг
	return total - ftTicks(idle), total, true
}
