package main

import (
	"fmt"
	"os"
	"os/signal"
	"path/filepath"
	"sort"
	"strings"
	"syscall"
	"time"
)

type fileState struct {
	modified int64
	size     int64
}

func runWatch(langs []string) {
	fmt.Println(" 👀  Watching for changes...")
	fileTimes, err := snapshotFiles("src")
	if err != nil {
		fmt.Fprintf(os.Stderr, " ❌  Watch source: %v\n", err)
		return
	}

	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()

	for {
		select {
		case <-sigChan:
			fmt.Println("\n 🛑  Watcher stopped")
			return
		case <-ticker.C:
			current, err := snapshotFiles("src")
			if err != nil {
				continue
			}
			changed := changedFile(fileTimes, current)
			if changed == "" {
				continue
			}
			fileTimes = current
			fmt.Printf(" 🔄  Changed: %s\n", changed)
			if err := runBuild(langs, false); err != nil {
				fmt.Fprintf(os.Stderr, " ❌  Build failed, waiting for the next change\n")
			}
		}
	}
}

func snapshotFiles(root string) (map[string]fileState, error) {
	files := make(map[string]fileState)
	err := filepath.Walk(root, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		if info.IsDir() || strings.HasSuffix(path, ".bak") || strings.Contains(path, string(filepath.Separator)+"tmp"+string(filepath.Separator)) {
			return nil
		}
		files[path] = fileState{modified: info.ModTime().UnixNano(), size: info.Size()}
		return nil
	})
	return files, err
}

func changedFile(before, after map[string]fileState) string {
	paths := make([]string, 0, len(before)+len(after))
	seen := make(map[string]bool)
	for path := range before {
		seen[path] = true
		paths = append(paths, path)
	}
	for path := range after {
		if !seen[path] {
			paths = append(paths, path)
		}
	}
	sort.Strings(paths)
	for _, path := range paths {
		if before[path] != after[path] {
			return path
		}
	}
	return ""
}
