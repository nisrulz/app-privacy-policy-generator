package main

import (
	"os"
	"strings"
	"testing"
)

func TestBuildSitemap(t *testing.T) {
	t.Chdir(t.TempDir())

	if err := buildSitemap([]string{"en", "de"}); err != nil {
		t.Fatalf("buildSitemap: %v", err)
	}

	data, err := os.ReadFile("public/sitemap.xml")
	if err != nil {
		t.Fatal(err)
	}

	xmlText := string(data)
	for _, want := range []string{
		`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
		"<loc>https://app-privacy-policy-generator.nisrulz.com/</loc>",
		"<loc>https://app-privacy-policy-generator.nisrulz.com/de/</loc>",
	} {
		if !strings.Contains(xmlText, want) {
			t.Errorf("sitemap is missing %q:\n%s", want, xmlText)
		}
	}
}
