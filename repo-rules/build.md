# Build

```sh
make format     # gofmt, gotmplfmt, go mod tidy
make check      # Go tests, vet, build checks, Playwright
make build      # go run ./cmd/build/
make serve      # build then serve public/ on :8000
```

Compiles `src/` to `public/index.html`, `public/css/style.min.css`, and `public/js/*.min.js`. Build outputs are tracked. The build is pure Go and has no Node/npm dependency.

## Pipeline

1. Go compiles `src/less/style.less` to `public/css/style.min.css` via `toakleaf/less.go`.
2. Go validates every entry in `src/includes/yaml/thirdpartyservices.yml`, parses it to `public/tmp/thirdpartyservices.js`, and recomputes `logoTone` from each local logo. Entries with invalid logo paths, non-HTTPS links, credentials in URLs, or unknown link types fail the build.
3. Go builds the locales registry from `src/locales/` to `public/js/locales.min.js`. Locale file names must match `^[a-z]{2}(?:-[A-Za-z]{2})?$`.
4. Go renders `src/tpl/` (`text/template`, entry `page.html`) to `public/index.html`. Dynamic locale fields pass through the `escape` helper.
5. Go minifies every `src/js/*.js` and `public/tmp/*.js` to `public/js/<name>.min.js`.
6. Go mirrors each `src/includes/vendor/<type>/` directory to `public/<type>/vendor/`.
7. Per locale, Go renders HTML with a `lang` override and generates `locale.min.js`.
8. Cache-busting: `?v=<sha256>` is appended to all CSS and JS references in HTML files.

## Dev server and CSS

`make serve` builds and serves `public/` on port 8000 via a Go HTTP server bound to loopback. It sends the production security headers, uses the stricter CSP for `/reviews.html`, and sets request timeouts. `public/css/vendor/bulma.min.css` is purged out of band: run `make purge-css` after template or Bulma class changes, then `make build`. Node.js is required for `purge-css` only.

## Vendored assets

`src/includes/vendor/` holds vendored third-party assets. Each subdirectory mirrors to `public/<subdir>/vendor/`, for example `js/` to `public/js/vendor/`. `turndown.version` and `turndown.LICENSE` sit at the vendor root. Run `make update-vendor` to refresh `turndown` from npm and rebuild.
