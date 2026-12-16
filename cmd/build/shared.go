package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
)

var generatedFiles = map[string]bool{
	"index.html":   true,
	"reviews.html": true,
	"sitemap.xml":  true,
}

var cssGeneratedFiles = map[string]bool{
	"style.min.css":   true,
	"reviews.min.css": true,
}

func cleanPublic(langs []string) error {
	return cleanPublicAt("public", langs)
}

func cleanPublicAt(publicDir string, langs []string) error {
	generatedDirs := map[string]bool{
		"js":  true,
		"tmp": true,
	}
	for _, lang := range langs {
		if lang != "en" {
			generatedDirs[lang] = true
		}
	}

	root := filepath.Dir(filepath.Clean(publicDir))
	trashRun := ""

	moveToTrash := func(path string) error {
		if trashRun == "" {
			trashDir := filepath.Join(root, ".trash")
			if err := os.MkdirAll(trashDir, 0755); err != nil {
				return fmt.Errorf("create .trash directory: %w", err)
			}
			runDir, err := os.MkdirTemp(trashDir, "clean-")
			if err != nil {
				return fmt.Errorf("create trash run directory: %w", err)
			}
			trashRun = runDir
		}

		rel, err := filepath.Rel(root, path)
		if err != nil {
			return fmt.Errorf("resolve trash path for %s: %w", path, err)
		}
		dest := filepath.Join(trashRun, rel)
		if err := os.MkdirAll(filepath.Dir(dest), 0755); err != nil {
			return fmt.Errorf("create trash directory %s: %w", filepath.Dir(dest), err)
		}
		if err := os.Rename(path, dest); err != nil {
			return fmt.Errorf("move %s to .trash: %w", path, err)
		}
		return nil
	}

	entries, err := os.ReadDir(publicDir)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return fmt.Errorf("read public/ directory: %w", err)
	}

	for _, entry := range entries {
		name := entry.Name()
		path := filepath.Join(publicDir, name)

		if generatedDirs[name] || generatedFiles[name] {
			if err := moveToTrash(path); err != nil {
				return err
			}
			continue
		}

		if entry.IsDir() && name == "css" {
			subEntries, err := os.ReadDir(path)
			if err != nil {
				return fmt.Errorf("read css directory: %w", err)
			}
			for _, sub := range subEntries {
				if cssGeneratedFiles[sub.Name()] {
					subPath := filepath.Join(path, sub.Name())
					if err := moveToTrash(subPath); err != nil {
						return err
					}
				}
			}
		}
	}
	return nil
}

func outputDirFor(lang string) string {
	if lang == "en" {
		return "public"
	}
	return filepath.Join("public", lang)
}

func ensureDir(path string) error {
	return os.MkdirAll(path, 0755)
}

func fileExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

func copyFile(src, dst string) error {
	if err := ensureDir(filepath.Dir(dst)); err != nil {
		return err
	}

	srcFile, err := os.Open(src)
	if err != nil {
		return fmt.Errorf("open %s: %w", src, err)
	}
	defer srcFile.Close()

	dstFile, err := os.Create(dst)
	if err != nil {
		return fmt.Errorf("create %s: %w", dst, err)
	}
	defer dstFile.Close()

	if _, err := io.Copy(dstFile, srcFile); err != nil {
		return fmt.Errorf("copy %s to %s: %w", src, dst, err)
	}
	return nil
}
