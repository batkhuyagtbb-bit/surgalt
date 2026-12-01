//go:build windows

package files

import (
	"bytes"
	"os/exec"
	"unsafe"

	"golang.org/x/sys/windows"
)

// runLimited — гадны хэрэгслийг (qpdf, ffmpeg) итгэлгүй файл дээр ажиллуулахдаа Windows Job Object-оор санах ойн
// дээд хязгаар тавина: хэтэрвэл OS процессыг зогсооно (decompression bomb сервисийн санах ойг барихгүй). Job
// хаагдахад (KILL_ON_JOB_CLOSE) үлдсэн процесс ч зогсоно. Job үүсгэж чадахгүй бол хязгааргүй ажиллуулна.
// Гаралт (stdout+stderr) нь CombinedOutput-тэй адил.
func runLimited(cmd *exec.Cmd, memLimit uint64) ([]byte, error) {
	var buf bytes.Buffer
	cmd.Stdout, cmd.Stderr = &buf, &buf
	job, err := windows.CreateJobObject(nil, nil)
	if err != nil {
		err = cmd.Run()
		return buf.Bytes(), err
	}
	defer windows.CloseHandle(job)
	var info windows.JOBOBJECT_EXTENDED_LIMIT_INFORMATION
	info.BasicLimitInformation.LimitFlags = windows.JOB_OBJECT_LIMIT_PROCESS_MEMORY | windows.JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
	info.ProcessMemoryLimit = uintptr(memLimit)
	_, _ = windows.SetInformationJobObject(job, windows.JobObjectExtendedLimitInformation,
		uintptr(unsafe.Pointer(&info)), uint32(unsafe.Sizeof(info)))
	if err := cmd.Start(); err != nil {
		return buf.Bytes(), err
	}
	if h, err := windows.OpenProcess(windows.PROCESS_SET_QUOTA|windows.PROCESS_TERMINATE, false, uint32(cmd.Process.Pid)); err == nil {
		_ = windows.AssignProcessToJobObject(job, h)
		windows.CloseHandle(h)
	}
	err = cmd.Wait()
	return buf.Bytes(), err
}
