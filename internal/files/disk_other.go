//go:build !windows

package files

import (
	"fmt"
	"os"
	"syscall"
)

// diskSpace — тухайн замын дискний нийт ба сул (хэрэглэгчид боломжтой) багтаамж.
func diskSpace(path string) (total, free uint64) {
	var st syscall.Statfs_t
	if syscall.Statfs(path, &st) != nil {
		return 0, 0
	}
	return st.Blocks * uint64(st.Bsize), st.Bavail * uint64(st.Bsize)
}

// openShared — Unix дээр нээлттэй файлыг устгах/rename хийхэд саадгүй.
func openShared(path string) (*os.File, error) { return os.Open(path) }

// lockedErr — Unix дээр нээлттэй файлыг rename-ээр дарж болно.
func lockedErr(error) bool { return false }

// fileKey — файлын (device:inode) давтагдашгүй түлхүүр ба hard link-ийн тоо.
func fileKey(path string) (string, uint32, error) {
	fi, err := os.Stat(path)
	if err != nil {
		return "", 0, err
	}
	st, ok := fi.Sys().(*syscall.Stat_t)
	if !ok {
		return path, 1, nil
	}
	return fmt.Sprintf("%d:%d", st.Dev, st.Ino), uint32(st.Nlink), nil
}
