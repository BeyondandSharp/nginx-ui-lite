package filetree

import (
	"os"
	"path/filepath"
	"syscall"
	"testing"

	"github.com/stretchr/testify/require"
)

// overlayfs answers EXDEV for a directory that comes from an image layer. The
// content is then replaced in place, and can still be rolled back.
func TestApplyDirectoryReplacesInPlaceWhenItCannotBeMoved(t *testing.T) {
	original := renameDirectory
	renameDirectory = func(from, to string) error {
		return &os.LinkError{Op: "rename", Old: from, New: to, Err: syscall.EXDEV}
	}
	t.Cleanup(func() { renameDirectory = original })

	root := t.TempDir()
	candidate, destination := filepath.Join(root, "candidate"), filepath.Join(root, "nginx")
	for path, content := range map[string]string{
		filepath.Join(candidate, "nginx.conf"):   "restored",
		filepath.Join(destination, "nginx.conf"): "current",
		filepath.Join(destination, "extra.conf"): "extra",
	} {
		require.NoError(t, os.MkdirAll(filepath.Dir(path), 0o755))
		require.NoError(t, os.WriteFile(path, []byte(content), 0o644))
	}
	read := func(name string) string {
		content, err := os.ReadFile(filepath.Join(destination, name))
		require.NoError(t, err)
		return string(content)
	}

	applied, err := ApplyDirectoryWithRollback(candidate, destination)
	require.NoError(t, err)
	require.Equal(t, "restored", read("nginx.conf"))
	require.NoFileExists(t, filepath.Join(destination, "extra.conf"))

	require.NoError(t, applied.Rollback())
	require.Equal(t, "current", read("nginx.conf"))
	require.Equal(t, "extra", read("extra.conf"))
}
