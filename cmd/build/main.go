package main

import (
	"flag"
	"fmt"
	"os"
	"slices"
	"strings"
	"time"
)

type buildStep struct {
	name string
	fn   func() error
}

func main() {
	langFlag := flag.String("lang", "", "Comma-separated list of locales to build (default: all)")
	cleanFlag := flag.Bool("clean", false, "Clean public/ directory before building")
	cleanOnlyFlag := flag.Bool("clean-only", false, "Clean public/ directory and exit")
	watchFlag := flag.Bool("watch", false, "Watch for file changes and rebuild")
	serveFlag := flag.Bool("serve", false, "Build and serve locally")
	portFlag := flag.String("port", "8000", "Port to serve on")
	flag.Parse()

	langs, err := determineLangs(*langFlag)
	if err != nil {
		fmt.Fprintf(os.Stderr, " ❌  %v\n", err)
		os.Exit(1)
	}

	if *cleanOnlyFlag {
		if err := cleanPublic(langs); err != nil {
			fmt.Fprintf(os.Stderr, " ❌  %v\n", err)
			os.Exit(1)
		}
		return
	}

	switch {
	case *serveFlag:
		runServe(langs, *cleanFlag, *portFlag)
	case *watchFlag:
		runWatch(langs)
	default:
		if err := runBuild(langs, *cleanFlag); err != nil {
			os.Exit(1)
		}
	}
}

func runBuild(langs []string, clean bool) error {
	start := time.Now()

	fmt.Printf("\n 👨🏻‍💻 Starting build for locales: %s\n\n", strings.Join(langs, ", "))

	if err := runStep("Verify reviews data", verifyReviewsData); err != nil {
		return err
	}

	steps := []buildStep{
		{"STEP 1: Copy CSS", buildCSS},
		{"STEP 2: Convert YAML → JS (third-party services)", buildThirdPartyJS},
		{"STEP 3: Build locales registry JS", buildLocalesRegistry},
		{"STEP 4: Minify JS", buildMinifyJS},
		{"STEP 5: Copy vendor assets", copyVendorAssets},
		{"STEP 6: Per-locale builds", func() error { return buildLocales(langs) }},
		{"STEP 7: Build reviews page", renderReviews},
		{"STEP 8: Build sitemap", func() error { return buildSitemap(langs) }},
		{"STEP 9: Cache-busting", cacheBust},
	}

	if clean {
		steps = append([]buildStep{{"Cleaning public/", func() error { return cleanPublic(langs) }}}, steps...)
	}

	for _, step := range steps {
		if err := runStep(step.name, step.fn); err != nil {
			return err
		}
	}

	elapsed := time.Since(start)
	fmt.Printf("\n 📈  Build complete in %s\n\n", elapsed)
	return nil
}

func runStep(name string, fn func() error) error {
	start := time.Now()
	if err := fn(); err != nil {
		fmt.Fprintf(os.Stderr, " ❌  %s: %v\n", name, err)
		return err
	}
	fmt.Printf(" ✅  %s (%s)\n", name, time.Since(start).Round(time.Millisecond))
	return nil
}

func determineLangs(flagLang string) ([]string, error) {
	available, err := getLocales()
	if err != nil {
		return nil, err
	}
	if flagLang == "" {
		return available, nil
	}

	var langs []string
	for _, raw := range strings.Split(flagLang, ",") {
		lang := strings.TrimSpace(raw)
		if !slices.Contains(available, lang) {
			return nil, fmt.Errorf("unknown locale %q", lang)
		}
		langs = append(langs, lang)
	}
	return langs, nil
}
