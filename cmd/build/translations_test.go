package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

var (
	placeholderPattern     = regexp.MustCompile(`\{\{\s*(\w+)\s*\}\}`)
	translationCallPattern = regexp.MustCompile(`translate(?:Html)?\(\s*(?:'([^']+)'|&quot;([^&]+)&quot;|"([^"]+)")`)
)

func repoRoot(t *testing.T) string {
	t.Helper()
	dir, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	for {
		if _, err := os.Stat(filepath.Join(dir, "src", "locales", "en.json")); err == nil {
			return dir
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			t.Fatal("could not find the repository root")
		}
		dir = parent
	}
}

func readLocale(t *testing.T, path string) map[string]string {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	var locale map[string]string
	if err := json.Unmarshal(data, &locale); err != nil {
		t.Fatalf("parse %s: %v", path, err)
	}
	return locale
}

func placeholderNames(text string) map[string]bool {
	names := make(map[string]bool)
	for _, match := range placeholderPattern.FindAllStringSubmatch(text, -1) {
		names[match[1]] = true
	}
	return names
}

func TestLocaleKeysMatchEnglish(t *testing.T) {
	localeDir := filepath.Join(repoRoot(t), "src", "locales")
	en := readLocale(t, filepath.Join(localeDir, "en.json"))

	entries, err := os.ReadDir(localeDir)
	if err != nil {
		t.Fatal(err)
	}
	for _, entry := range entries {
		if entry.IsDir() || filepath.Ext(entry.Name()) != ".json" || entry.Name() == "en.json" {
			continue
		}
		locale := readLocale(t, filepath.Join(localeDir, entry.Name()))

		for key := range en {
			if _, ok := locale[key]; !ok {
				t.Errorf("%s: missing key %q", entry.Name(), key)
			}
		}
		for key := range locale {
			if _, ok := en[key]; !ok {
				t.Errorf("%s: key %q does not exist in en.json", entry.Name(), key)
			}
		}
		for key, text := range en {
			translated, ok := locale[key]
			if !ok {
				continue
			}
			want := placeholderNames(text)
			got := placeholderNames(translated)
			for name := range want {
				if !got[name] {
					t.Errorf("%s: %q is missing placeholder {{%s}}", entry.Name(), key, name)
				}
			}
			for name := range got {
				if !want[name] {
					t.Errorf("%s: %q has unknown placeholder {{%s}}", entry.Name(), key, name)
				}
			}
		}
	}
}

func TestTranslationKeysUsedByTemplatesExist(t *testing.T) {
	root := repoRoot(t)
	en := readLocale(t, filepath.Join(root, "src", "locales", "en.json"))

	files, err := filepath.Glob(filepath.Join(root, "src", "tpl", "*.html"))
	if err != nil {
		t.Fatal(err)
	}
	files = append(files, mustGlob(t, filepath.Join(root, "src", "js", "*.js"))...)

	for _, file := range files {
		data, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		for _, match := range translationCallPattern.FindAllStringSubmatch(string(data), -1) {
			key := firstNonEmpty(match[1:])
			if key == "" || strings.Contains(key, "{{") {
				continue
			}
			if _, ok := en[key]; !ok {
				t.Errorf("%s: translation key %q does not exist in en.json", filepath.Base(file), key)
			}
		}
	}
}

func mustGlob(t *testing.T, pattern string) []string {
	t.Helper()
	matches, err := filepath.Glob(pattern)
	if err != nil {
		t.Fatal(err)
	}
	return matches
}

func firstNonEmpty(values []string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}
