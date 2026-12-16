package main

import (
	"bytes"
	"fmt"
	"html"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"text/template"
)

type pageData struct {
	Lang        string
	Flycricket  bool
	NoTracking  bool
	Gdpr        bool
	ThemeToggle bool
	Meta        pageMeta
	Mobile      pageMobile
	Alternates  []alternateLink
	DefaultURL  string
}

type pageMobile struct {
	Kicker   string
	Headline string
	Body     string
}

type alternateLink struct {
	Lang string
	URL  string
}

type pageMeta struct {
	Title              string
	Description        string
	Author             string
	Copyright          string
	OGTitle            string
	OGDescription      string
	OGImageAlt         string
	OGLocale           string
	TwitterTitle       string
	TwitterDescription string
	CanonicalURL       string
}

const siteBaseURL = "https://app-privacy-policy-generator.nisrulz.com"

func localeURL(lang string) string {
	if lang == "en" {
		return siteBaseURL + "/"
	}
	return siteBaseURL + "/" + lang + "/"
}

func localeOrKey(locale LocaleData, key string) string {
	if value, ok := locale[key]; ok && value != "" {
		return value
	}
	return key
}

func pageMetaFor(lang string, locale LocaleData) pageMeta {
	return pageMeta{
		Title:              locale["meta.title"],
		Description:        locale["meta.description"],
		Author:             locale["meta.author"],
		Copyright:          locale["meta.author.copyright"],
		OGTitle:            locale["meta.og.title"],
		OGDescription:      locale["meta.og.description"],
		OGImageAlt:         locale["meta.og.imageAlt"],
		OGLocale:           locale["meta.og.locale"],
		TwitterTitle:       locale["meta.twitter.title"],
		TwitterDescription: locale["meta.twitter.description"],
		CanonicalURL:       localeURL(lang),
	}
}

func alternateLinks() ([]alternateLink, error) {
	langs, err := getLocales()
	if err != nil {
		return nil, err
	}
	links := make([]alternateLink, 0, len(langs))
	for _, lang := range langs {
		links = append(links, alternateLink{Lang: lang, URL: localeURL(lang)})
	}
	return links, nil
}

func dict(pairs ...any) (map[string]any, error) {
	if len(pairs)%2 != 0 {
		return nil, fmt.Errorf("dict expects key/value pairs")
	}
	m := make(map[string]any, len(pairs)/2)
	for i := 0; i < len(pairs); i += 2 {
		k, ok := pairs[i].(string)
		if !ok {
			return nil, fmt.Errorf("dict keys must be strings")
		}
		m[k] = pairs[i+1]
	}
	return m, nil
}

func parsePageTemplates() (*template.Template, error) {
	fsys := os.DirFS("src/tpl")
	var files []string
	err := fs.WalkDir(fsys, ".", func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if !d.IsDir() && strings.HasSuffix(path, ".html") {
			files = append(files, path)
		}
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("walk src/tpl: %w", err)
	}

	tmpl := template.New("page.html").Funcs(template.FuncMap{"dict": dict, "escape": html.EscapeString})
	tmpl, err = tmpl.ParseFS(fsys, files...)
	if err != nil {
		return nil, fmt.Errorf("parse templates: %w", err)
	}
	return tmpl, nil
}

func renderHTML(tmpl *template.Template, lang, outDir string, locale LocaleData) error {
	alternates, err := alternateLinks()
	if err != nil {
		return err
	}

	data := pageData{
		Lang:        lang,
		Flycricket:  true,
		NoTracking:  true,
		Gdpr:        true,
		ThemeToggle: true,
		Meta:        pageMetaFor(lang, locale),
		Mobile: pageMobile{
			Kicker:   localeOrKey(locale, "mobile.kicker"),
			Headline: localeOrKey(locale, "mobile.headline"),
			Body:     localeOrKey(locale, "mobile.body"),
		},
		Alternates: alternates,
		DefaultURL: localeURL("en"),
	}

	var buf bytes.Buffer
	if err := tmpl.ExecuteTemplate(&buf, "page.html", data); err != nil {
		return fmt.Errorf("execute templates for %s: %w", lang, err)
	}

	outPath := filepath.Join(outDir, "index.html")
	if err := os.WriteFile(outPath, buf.Bytes(), 0644); err != nil {
		return fmt.Errorf("write %s: %w", outPath, err)
	}
	return nil
}

func renderReviews() error {
	tmpl, err := parsePageTemplates()
	if err != nil {
		return err
	}

	locale, err := loadLocale("en")
	if err != nil {
		return err
	}

	data := pageData{
		Lang: "en",
		Meta: pageMetaFor("en", locale),
		Mobile: pageMobile{
			Kicker:   localeOrKey(locale, "mobile.kicker"),
			Headline: localeOrKey(locale, "mobile.headline"),
			Body:     localeOrKey(locale, "mobile.body"),
		},
	}

	var buf bytes.Buffer
	if err := tmpl.ExecuteTemplate(&buf, "reviews.html", data); err != nil {
		return fmt.Errorf("execute reviews template: %w", err)
	}

	outPath := filepath.Join("public", "reviews.html")
	if err := os.WriteFile(outPath, buf.Bytes(), 0644); err != nil {
		return fmt.Errorf("write %s: %w", outPath, err)
	}
	return nil
}
