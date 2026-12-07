# Development

The web app uses:

- [Vue.js](https://vuejs.org/) for templating and reactive updates
- [Firebase Hosting](https://firebase.google.com/docs/hosting/) for hosting
- A pure Go toolchain behind `make build` that compiles Less to CSS, YAML to JS, and `text/template` files to HTML. It also minifies JavaScript and adds cache-busting values.
- [firebase-tools](https://github.com/firebase/firebase-tools) for Firebase CLI (install globally)

---

The Make targets provide the project commands for builds, image compression, testing, and deployment.

## Source layout

The main application source lives in [`src`](../src). The build and review tools live in [`cmd/build`](../cmd/build) and [`tools/reviews-page-generator`](../tools/reviews-page-generator):

- Page templates (build source of truth): [`src/tpl`](src/tpl) — Go `text/template` files with `{{ }}` delimiters; Vue uses `[[ ]]` delimiters so its syntax passes through unchanged
- Less stylesheets and a YAML file for third-party service definitions

The Go build combines the templates into one `index.html` file under [`public`](public). It also writes minified CSS and JavaScript files.

To build:

```sh
make build
```

This generates `index.html`, `style.min.css`, `main.min.js`, `utils.min.js`, `thirdpartyservices.min.js`, and the locale files.

Other useful commands:

```sh
make format           # format Go source, templates, and tidy modules
make check            # run tests, vet, and build checks
make clean            # clean public/ directory
make compress-images  # compress images in public/images
make purge-css        # purge unused Bulma CSS from public/css/vendor
make watch            # watch for changes and rebuild automatically
make reviews          # generate reviews page from cached data
make update-deps      # update Go dependencies
```

You can also clean before building:

```sh
make clean && make build
```

## Format templates

Format the Go HTML templates using [gotmplfmt](https://github.com/gohugoio/gotmplfmt):

```sh
make format
```

This formats Go source files and HTML templates, then updates Go dependencies.

## Compress images

```sh
make compress-images
```

## Purge unused CSS

Bulma ships every component. The page uses a small subset. Purge the unused rules after you change templates or add Bulma classes:

```sh
make purge-css
make build
```

`purge-css` scans `src/tpl/`, `src/js/`, and the built HTML, then rewrites `public/css/vendor/bulma.min.css`. Run `make build` after it to refresh the cache-busting hashes. Node.js is required for this command.

## Review images

`make reviews` calls `scripts/optimize_review_images.sh` after it generates the page. The script converts the source PNGs to WebP in `public/downloaded_images/` and points `public/reviews-data.json` at the WebP files. Source PNGs stay in `tools/reviews-page-generator/downloaded_images/`. The tool `cwebp` is required (`brew install webp`).

## Adding a 3rd party service

The third-party services list is generated from a YAML file. To add one, open a PR that adds an entry to [`src/includes/yaml/thirdpartyservices.yml`](src/includes/yaml/thirdpartyservices.yml):

```yml
- name: Google Play Services
  enabled: false
  logo: images/third_party_logos/gps.png
  link:
    privacy: https://www.google.com/policies/privacy/
    terms: https://policies.google.com/terms
```

Drop the logo into [`public/images/third_party_logos/`](public/images/third_party_logos/). Make it 160x160 pixels.

Tip: Use [remove.bg](https://www.remove.bg/) to strip the background and [imagetools.org/trim](https://www.imagetools.org/trim) to trim excess space.

## Vendored JavaScript

`src/includes/vendor/js/turndown.js` is vendored from the npm `turndown` package. The Go build copies it to `public/js/vendor/`. The version and MIT license sit next to it as `src/includes/vendor/turndown.version` and `src/includes/vendor/turndown.LICENSE`.

Update the vendored file from the latest npm release and rebuild:

```sh
make update-vendor
```

This command needs npm. It replaces the script, version, and license, then runs `make build`. The page exposes the cache-busted path through `data-markdown-src`, so the build updates the script URL for the lazy Markdown loader.

## Serving locally

Builds and serves on port 8000:

```sh
make serve
```

Use a custom port with:

```sh
make serve PORT="9090"
```

## Testing

Format Go source files before you run the checks:

```sh
make format
```

Run the Go checks:

```sh
make check
```

E2E tests use Playwright. Node.js is only required for these tests.

```sh
make check
```

`make check` installs the local npm dependencies and Chromium when needed. Playwright starts the dev server.
Tests are in `tests/`.

### Security checks

See [security.md](security.md) for the validation rules, export handling, reviews data policy, hosting headers, and cache behavior. Run `make check` before you open a pull request.

## Updating dependencies

```sh
make update-deps
```

This updates all Go dependencies.

## Firebase preview

Build and preview the site locally using Firebase Hosting:

```sh
make firebase-preview
```

This runs the build, then starts a Firebase local preview.

## Deploying to production

Note: Only maintainers with Firebase console access can deploy.

```sh
firebase login
make deploy VERSION="3.0.9"
```

Omit `VERSION` and you will be prompted for it.

## Tools

- [Reviews Page Generator](tools/reviews-page-generator/readme.md)
