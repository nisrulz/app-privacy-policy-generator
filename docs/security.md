# Security

The generator runs in your browser. Wizard answers stay there; the app does not send them to a server. Saved answers expire after 24 hours. Treat generated policies as templates and have them reviewed for your app and jurisdiction.

## Input and output

The wizard validates required fields before generation. It checks non-empty values, email syntax, real ISO dates, consent ages from 13 through 18, a selected platform, and the required individual or company name. Restored session data is typed and validated before use. The preview renders generated application content. HTML exports are pretty-printed with indented markup, and Markdown exports use headings, cleaned list markers, and normalized spacing. Both go to a text area before you copy them.

Use the copy button to place generated text on the clipboard. Nothing is uploaded. Markdown conversion loads only when requested, keeping the initial page smaller. The lazy loader accepts only same-origin script paths.

Policy templates are Go `text/template` files in `src/tpl`. Locale text passes through `translate()` as plain text and renders through normal Vue text interpolation, which escapes output. Locale-driven Go template fields use the `escape` helper, and build-time locale codes must match `^[a-z]{2}(?:-[A-Za-z]{2})?$`. Invalid locale names fail the build. Exported HTML escapes the document title in `src/js/utils.js`.

The build is pure Go. Node is only required for Playwright tests, `make purge-css`, and the image scripts.

## Reviews and third-party data

The reviews page reads the checked-in `public/reviews-data.json`. The page normalizes each record, checks `response.ok`, and sanitizes review markup before inserting it into the page. The sanitizer keeps an allowlist of tags, removes all attributes, allows only HTTP and HTTPS links with `noopener noreferrer`, and allows only same-origin images under `/downloaded_images/` with safe extensions. The reviews tool fetches GitHub data during an explicit refresh. The tool downloads GitHub user attachment images over HTTPS, rejects redirects to other hosts and unsupported content types, and caps each image at 10 MB. The tool writes a SHA-256 checksum next to the data file. The build fails when the checksum does not match, so an edit without regeneration stops the deploy.

Third-party service definitions come from `src/includes/yaml/thirdpartyservices.yml`. The build validates every entry: names are required, logos must stay under `/images/third_party_logos/` without path traversal, links must be HTTPS with no embedded credentials, and only `privacy` and `terms` link types are allowed.

## Browser protections

Firebase Hosting sends a Content Security Policy, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a strict referrer policy, and a restrictive Permissions Policy. It also sends `Strict-Transport-Security` with `includeSubDomains`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, and `X-Permitted-Cross-Domain-Policies: none`.

Scripts, workers, styles, images, fonts, and network requests are limited to the site origin. Script attribute handlers are blocked with `script-src-attr 'none'`. The Flycricket form endpoint is allowed for its deploy flow. Styles load from same-origin CSS files under `style-src 'self'`. The reviews page gets an extra, stricter CSP without `'unsafe-eval'` and with `form-action 'none'`. The hosting tests load the app under the production policy and the reviews page under its stricter policy; both fail on a violation.

`unsafe-eval` remains in the main app `script-src` because the Vue runtime build evaluates compiled templates. Removing it requires a runtime-only Vue build and a template precompilation step. `frame-ancestors` and `X-Frame-Options` are both set because older browsers ignore one or the other. The local Go server in `cmd/build/serve.go` sends the same security headers and sets request timeouts. `.htaccess` includes matching headers and forces HTTPS.

## Caching and updates

HTML and `sw.js` use `no-cache` headers so deployments can update quickly. Review pages and review data carry `X-Robots-Tag: noindex, nofollow`. Hashed JavaScript and CSS use immutable long-term caching. Images use a one-day cache. Review data uses a short cache with background revalidation.

The service worker (`app-privacy-policy-v11`) caches the application shell for offline use. It registers with `updateViaCache: "none"`. Navigation, scripts, and styles use network-first with a cache fallback. Other same-origin assets use stale-while-revalidate. It caches only complete same-origin `200` responses to `GET` requests.

## Local checks

Run these checks before opening a pull request:

```sh
make check
```

`make check` runs Go tests, vet, build checks, image script tests, and Playwright tests. The Go tests include locale code validation, third-party YAML validation, and local security headers. The Playwright tests include CSP and header checks, service worker checks, review sanitizer checks, and golden HTML parity checks.

The GitHub Actions workflows run the same build, Go, and browser checks with read-only repository permissions and job timeouts.
