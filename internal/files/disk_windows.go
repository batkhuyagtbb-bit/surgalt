//go:build windows

package files

import (
	"errors"
	"fmt"
	"os"

	"golang.org/x/sys/windows"
)

// diskSpace — тухайн замын дискний нийт ба сул (хэрэглэгчид боломжтой) багтаамж.
func diskSpace(path string) (total, free uint64) {
	p, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return 0, 0
	}
	var avail, tot, totFree uint64
	if windows.GetDiskFreeSpaceEx(p, &avail, &tot, &totFree) != nil {
		return 0, 0
	}
	return tot, avail
}

// openShared — файлыг уншихаар нээнэ, гэхдээ бусдад устгах/rename хийхийг (FILE_SHARE_DELETE) хориглохгүй. Go-ийн
// os.Open үүнийг хориглодог тул шахаж байх хооронд багш файлаа устгаж чадахгүй болохоос сэргийлнэ.
func openShared(path string) (*os.File, error) {
	p, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return nil, &os.PathError{Op: "open", Path: path, Err: err}
	}
	h, err := windows.CreateFile(p, windows.GENERIC_READ,
		windows.FILE_SHARE_READ|windows.FILE_SHARE_WRITE|windows.FILE_SHARE_DELETE,
		nil, windows.OPEN_EXISTING, windows.FILE_ATTRIBUTE_NORMAL, 0)
	if err != nil {
		return nil, &os.PathError{Op: "open", Path: path, Err: err}
	}
	return os.NewFile(uintptr(h), path), nil
}

// lockedErr — файл өөр процесст нээлттэй тул rename/устгах боломжгүй.
func lockedErr(err error) bool {
	return errors.Is(err, windows.ERROR_SHARING_VIOLATION) || errors.Is(err, windows.ERROR_ACCESS_DENIED) ||
		errors.Is(err, windows.ERROR_LOCK_VIOLATION)
}

// fileKey — файлын (NTFS file ID) давтагдашгүй түлхүүр ба hard link-ийн тоо.
func fileKey(path string) (string, uint32, error) {
	p, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return "", 0, err
	}
	h, err := windows.CreateFile(p, windows.FILE_READ_ATTRIBUTES,
		windows.FILE_SHARE_READ|windows.FILE_SHARE_WRITE|windows.FILE_SHARE_DELETE,
		nil, windows.OPEN_EXISTING, windows.FILE_FLAG_BACKUP_SEMANTICS, 0)
	if err != nil {
		return "", 0, err
	}
	defer windows.CloseHandle(h)
	var fi windows.ByHandleFileInformation
	if err := windows.GetFileInformationByHandle(h, &fi); err != nil {
		return "", 0, err
	}
	return fmt.Sprintf("%x:%x:%x", fi.VolumeSerialNumber, fi.FileIndexHigh, fi.FileIndexLow), fi.NumberOfLinks, nil
}
