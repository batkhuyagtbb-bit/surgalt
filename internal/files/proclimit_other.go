//go:build !windows

package files

import "os/exec"

// runLimited — Windows биш системд санах ойн хязгааргүй (сервис Windows дээр ажилладаг; хөгжүүлэлтэд хангалттай).
func runLimited(cmd *exec.Cmd, _ uint64) ([]byte, error) { return cmd.CombinedOutput() }
