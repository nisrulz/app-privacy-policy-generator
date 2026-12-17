# Reviews Page Generator

Pulls comments from [GitHub Issue #65](https://github.com/nisrulz/app-privacy-policy-generator/issues/65) and generates the data for the static Guestbook page. `cmd/build/` builds the page from `src/tpl/reviews.html`.

## Quick start

From the repo root:

```sh
make reviews                 # uses cached data (if < 1 week old)
make reviews FORCE="true"    # re-fetches everything from GitHub
```

## How it works

1. Fetches comment pages from the GitHub Issues API (paginated, cached as JSON for 1 week)
2. Downloads embedded images in parallel with host, content-type, redirect, and size checks
3. Converts markdown bodies to HTML, formats timestamps, and remaps embedded image URLs
4. Writes `public/reviews-data.json` and its checksum
5. Runs `scripts/optimize_review_images.sh` to convert PNG sources to WebP in `public/downloaded_images/` and refresh the checksum

The browser sanitizes review markup and allows only same-origin images from `/downloaded_images/`. The build verifies the data checksum before it renders the site.

## Requirements

- [Go](https://go.dev/dl/) 1.27+
- All dependencies are in `go.mod`
- `cwebp` for `make reviews` image optimization (`brew install webp`)

## Files

| File | What it does |
|------|-------------|
| `main.go` | Fetches, processes, and writes output |
| `go.mod` / `go.sum` | Go module definition |
| `comments_json/` | Cached API responses |
| `downloaded_images/` | Raw images pulled from GitHub |
