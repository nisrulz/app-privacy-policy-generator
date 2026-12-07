package main

import (
	"encoding/xml"
	"fmt"
	"os"
	"path/filepath"
)

type sitemapURLSet struct {
	XMLName xml.Name     `xml:"urlset"`
	Xmlns   string       `xml:"xmlns,attr"`
	URLs    []sitemapURL `xml:"url"`
}

type sitemapURL struct {
	Loc string `xml:"loc"`
}

func buildSitemap(langs []string) error {
	if err := ensureDir("public"); err != nil {
		return fmt.Errorf("create public directory: %w", err)
	}

	set := sitemapURLSet{Xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9"}
	for _, lang := range langs {
		set.URLs = append(set.URLs, sitemapURL{Loc: localeURL(lang)})
	}

	data, err := xml.MarshalIndent(set, "", "  ")
	if err != nil {
		return fmt.Errorf("marshal sitemap: %w", err)
	}
	data = append([]byte(xml.Header), data...)
	data = append(data, '\n')

	if err := os.WriteFile(filepath.Join("public", "sitemap.xml"), data, 0644); err != nil {
		return fmt.Errorf("write sitemap: %w", err)
	}
	return nil
}
