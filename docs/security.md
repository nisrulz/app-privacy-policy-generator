# Security

The generator runs in your browser. Wizard answers stay there; the app does not send them to a server. Saved answers expire after 24 hours. Treat generated policies as templates and have them reviewed for your app and jurisdiction.

## Input and output

The wizard validates required fields before generation. It checks non-empty values, email syntax, real ISO dates, consent ages from 13 through 18, a selected platform, and the required individual or company name. The preview renders generated application content. HTML and Markdown exports go to a text area before you copy them.

Use the copy button to place generated text on the clipboard. Nothing is uploaded. Markdown conversion loads only when requested, keeping the initial page smaller.

Policy templates are Go `text/template` files in `src/tpl`. Locale text passes through `translate()` as plain text. Substituted wizard values pass through `translateHtml()`, which HTML-encodes each value before it reaches `v-html`. Locale-authored markup is preserved; user input is not.

The build is pure Go. Node is only required for Playwright tests, `make purge-css`, and the image scripts.

## Reviews and third-party data

The reviews page reads the checked-in `public/reviews-data.json`. The generator accepts only the fields it needs, sanitizes review markup before inserting it into the page, and allows images from the same origin. The reviews tool fetches GitHub data during an explicit refresh. It does not run as part of a normal site build. The tool only downloads GitHub user attachment images over HTTPS, rejects redirects to other hosts and unsupported content types, and caps each image at 10 MB. The tool writes a SHA-256 checksum next to the data file. The build fails when the checksum does not match, so an edit without regeneration stops the deploy.

Third-party service definitions come from `src/includes/yaml/thirdpartyservices.yml`. Links are data, not executable code. Additions should include a privacy link, a terms link when available, and a local logo.

## Browser protections

Firebase Hosting sends a Content Security Policy, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a strict referrer policy, and a restrictive Permissions Policy. Scripts, workers, styles, images, fonts, and network requests are limited to the site origin. The Flycricket form endpoint is allowed for its deploy flow. Styles come from same-origin CSS files; the app has no inline style attributes, so `style-src 'self'` needs no `'unsafe-inline'`. The hosting test loads the app and the reviews page under the production policy and fails on a violation. `unsafe-eval` remains in `script-src` because the Vue runtime build evaluates compiled templates. Removing it requires a runtime-only Vue build and a template precompilation step. `frame-ancestors` and `X-Frame-Options` are both set because older browsers ignore one or the other.

## Caching and updates

HTML, `sw.js`, and review data use `no-cache` headers so deployments can update quickly. Hashed JavaScript and CSS use immutable long-term caching. Images use a one-day cache. The service worker caches the application shell for offline use. It uses network-first navigation for the root and locale routes, then refreshes other same-origin assets in the background. It never caches cross-origin requests or non-GET requests.

## Local checks

Run these checks before opening a pull request:

```sh
go test ./...
(cd tools/reviews-page-generator && go test ./...)
npx playwright install chromium --only-shell
npx playwright test
make build
```

The GitHub Actions workflows run the same build, Go, and browser checks with read-only repository permissions and job timeouts.
