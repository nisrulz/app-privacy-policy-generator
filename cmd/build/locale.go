package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"text/template"
)

var localeCodePattern = regexp.MustCompile(`^[a-z]{2}(?:-[A-Za-z]{2})?$`)

type LocaleData map[string]string

func isValidLocaleCode(lang string) bool {
	return localeCodePattern.MatchString(lang)
}

func loadLocale(lang string) (LocaleData, error) {
	if !isValidLocaleCode(lang) {
		return nil, fmt.Errorf("invalid locale code %q", lang)
	}
	path := fmt.Sprintf("src/locales/%s.json", lang)
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read locale %s: %w", lang, err)
	}

	var locale LocaleData
	if err := json.Unmarshal(data, &locale); err != nil {
		return nil, fmt.Errorf("parse locale %s: %w", lang, err)
	}

	return locale, nil
}

func getLocales() ([]string, error) {
	entries, err := os.ReadDir("src/locales")
	if err != nil {
		return nil, fmt.Errorf("read locales directory: %w", err)
	}

	var langs []string
	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".json") {
			continue
		}
		lang := strings.TrimSuffix(entry.Name(), ".json")
		if !isValidLocaleCode(lang) {
			return nil, fmt.Errorf("invalid locale file name %q", entry.Name())
		}
		langs = append(langs, lang)
	}
	return langs, nil
}

func buildLocalesRegistry() error {
	if err := ensureDir("public/js"); err != nil {
		return fmt.Errorf("create js directory: %w", err)
	}

	langs, err := getLocales()
	if err != nil {
		return err
	}

	type LocaleEntry struct {
		Code string `json:"code"`
		Flag string `json:"flag"`
	}

	localeEntries := make([]LocaleEntry, 0, len(langs))
	for _, lang := range langs {
		locale, err := loadLocale(lang)
		if err != nil {
			return err
		}
		localeEntries = append(localeEntries, LocaleEntry{Code: lang, Flag: locale["_flag"]})
	}

	jsonData, err := json.Marshal(localeEntries)
	if err != nil {
		return fmt.Errorf("marshal locales: %w", err)
	}

	js := fmt.Sprintf("var availableLocalesJsonArray = %s", jsonData)
	if err := os.WriteFile("public/tmp/locales.js", []byte(js), 0644); err != nil {
		return fmt.Errorf("write locales js: %w", err)
	}

	return nil
}

func buildLocales(langs []string) error {
	tmpl, err := parsePageTemplates()
	if err != nil {
		return err
	}

	for _, lang := range langs {
		lang = strings.TrimSpace(lang)
		if err := buildSingleLocale(tmpl, lang); err != nil {
			return fmt.Errorf("build locale %s: %w", lang, err)
		}
	}
	return nil
}

func buildSingleLocale(tmpl *template.Template, lang string) error {
	outDir := outputDirFor(lang)

	if err := ensureDir(outDir); err != nil {
		return fmt.Errorf("create output directory for %s: %w", lang, err)
	}

	locale, err := loadLocale(lang)
	if err != nil {
		return err
	}

	jsonData, err := json.Marshal(locale)
	if err != nil {
		return fmt.Errorf("marshal locale %s: %w", lang, err)
	}

	localeJS := fmt.Sprintf("window.__locale = %s", jsonData)

	jsDir := filepath.Join(outDir, "js")
	if err := ensureDir(jsDir); err != nil {
		return fmt.Errorf("create js directory for %s: %w", lang, err)
	}

	if err := os.WriteFile(filepath.Join(jsDir, "locale.min.js"), []byte(localeJS), 0644); err != nil {
		return fmt.Errorf("write locale js for %s: %w", lang, err)
	}

	if err := renderHTML(tmpl, lang, outDir, locale); err != nil {
		return fmt.Errorf("render %s: %w", lang, err)
	}

	return nil
}
