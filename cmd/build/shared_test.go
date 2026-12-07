package main

import (
	"os"
	"path/filepath"
	"testing"
)

func writeTestFile(t *testing.T, path string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte("test"), 0644); err != nil {
		t.Fatal(err)
	}
}

func TestCleanPreservesTrackedSourceAssets(t *testing.T) {
	publicDir := t.TempDir()
	generated := []string{"index.html", "sitemap.xml", "css/style.min.css", "css/reviews.min.css", "js/main.min.js", "tmp/locales.js", "de/index.html", "fr/index.html"}
	preserved := []string{"sw.js", "site.webmanifest", "404.html", "reviews.html", "reviews-data.json", "images/logo.svg", "css/vendor/bulma.min.css"}
	for _, path := range append(generated, preserved...) {
		writeTestFile(t, filepath.Join(publicDir, path))
	}

	if err := cleanPublicAt(publicDir, []string{"de", "en", "fr"}); err != nil {
		t.Fatal(err)
	}
	for _, path := range generated {
		if _, err := os.Stat(filepath.Join(publicDir, path)); !os.IsNotExist(err) {
			t.Errorf("generated path still exists: %s", path)
		}
	}
	for _, path := range preserved {
		if _, err := os.Stat(filepath.Join(publicDir, path)); err != nil {
			t.Errorf("source asset was removed: %s", path)
		}
	}
}
