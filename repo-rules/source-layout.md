# Source layout

## Templates and frontend

- `src/tpl/` — Go `text/template` files; `page.html` is the entry point. Shared blocks are `head`, `footer`, `mixins`, `meta`, `license-header`, and `css`. Templates use `{{ }}`; Vue uses `[[ ]]`. All labels and text go through `translate('key')`.
- `src/locales/` — locale JSON files, one per language. `en.json` is the source of truth. `de.json` also exists. Each locale has a `_flag` key.
- `src/tpl/mixins.html` — shared blocks: `outputButtons`, `attribution`, `exportSecondaryActions`, `themeToggleIcons`, `brandLogo`, `mobileGate`, `wizardTopbar`. Invoke via `{{template "name" .}}` (carries the page-data dot) or `{{template "name" (dict ...)}}` (map args).
- `src/tpl/meta.html` — meta partials: `metaBase`, `metaAppDescription`, `metaAuthor`, `metaWebappSupport`, `metaFavicon`, `metaLinkPreview`.
- `src/tpl/css.html` — stylesheet links for normalize, Bulma, and the app styles, plus desktop image and script preloads.
- `src/tpl/license-header.html` — GPL license comment block.
- `src/tpl/content.html` — includes all content: wizard, privacy policies, T&C, disclaimer, FAQ, Settings, affiliate.
- `src/tpl/modals.html` — modal wrappers for privacy simple/no-tracking/GDPR and terms.
- `src/tpl/privacy-simple.html`, `src/tpl/privacy-no-tracking.html`, `src/tpl/privacy-gdpr.html` — privacy policy bodies. All text via `translate('key')`.
- `src/tpl/tnc-simple.html` — T&C template. All text via `translate('key')`.
- `src/tpl/wizard-step-1..9.html` — wizard steps. All labels via `translate('key')`.
- `src/tpl/info-modals.html` — Disclaimer, FAQ, and Settings modals with Vue-controlled visibility. Text via `translate('key')`.
- `src/tpl/affiliate-flycricket.html` — Flycricket affiliate integration.
- `src/js/main.js` — Vue app entry point. Creates the app with 3 composables (`useAppState`, `useWizard`, `useContent`) and registers `translate()`, `_updateMeta()`, `switchLocale()`, and dialog actions globally. Validation, storage, modal, and platform helpers stay private and named.
- `src/js/a11y.js` — shared focus helpers: `dialogA11y.focusableElements`, `focusFirst`, and `trapTabKey`.
- `src/js/reviewsMain.js` — reviews page IIFE. Loads and normalizes `reviews-data.json`, sanitizes review markup, renders cards, pagination, search, and the welcome dialog.
- `src/js/boot.js` — desktop-only sequential script loader. Reads `data-app-scripts` and rejects non-local paths.
- `src/js/themeToggle.js` — applies validated theme and accent choices from `localStorage` and swaps themed logos.
- `src/js/swRegister.js` — registers `/sw.js` on desktop with `updateViaCache: "none"`.
- `src/js/utils.js` — helpers: `escapeHtml`, `convertHtmlToMd`, `getRawHTML`, `getContent`, `getTitle`, `loadInTextView`, and private HTML/Markdown export formatters.
- `src/js/flycricket.js` — `window.fc_deploy(bodyContentId)`, shared by all modal deploy buttons.

## Data and styles

- `src/includes/yaml/thirdpartyservices.yml` — third-party service definitions, the source of truth. Supports locale-aware `name_{code}` fields. JavaScript is generated during the build.
- `src/includes/vendor/` — vendored assets. Each subdirectory mirrors to `public/<subdir>/vendor/`. Run `make update-vendor` to refresh `turndown`.
- `src/less/style.less` — Less entry point. Imports `_tokens`, `_variables`, `_base`, `_scrollbar`, `_overrides`, `_mobile-gate`, `_wizard`, and `_bg-pattern`.
- `src/less/_tokens.less` — single source for colour, elevation, and shape tokens. Holds the light, dark, and accent variants.
- `src/less/_variables.less` — maps the Less colour variables and the Bulma custom properties onto the tokens. Keeps `@font-sans` and `@border-radius`.
- `src/less/_base.less` — base layout, typography, hero, cards, footer.
- `src/less/_scrollbar.less` — custom scrollbar styles.
- `src/less/_overrides.less` — label, button, input, modal, and checkbox overrides.
- `src/less/_mobile-gate.less` — desktop-only screen for small viewports.
- `src/less/_wizard.less` — wizard shell, topbar, steps, sidebar, dock, and Settings modal.
- `src/less/_bg-pattern.less` — `.bg-pattern` background for both themes.
- `src/less/reviews.less` — reviews page styles. Imports `_tokens.less` and `_mobile-gate.less`.

## Public files

- `public/site.webmanifest` — PWA manifest. Tracked, edit directly.
- `public/sw.js` — service worker with offline caching. Tracked, edit directly.
- `public/404.html` — custom 404 page. Tracked, edit directly.
- `public/robots.txt` — robots exclusion. Tracked, edit directly.
- `public/humans.txt` — author and tech credits. Tracked, edit directly.
- `public/logo.svg` — SVG logo. Tracked, edit directly.
- `public/images/third_party_logos/` — third-party logos. Tracked, add via the `add-thirdparty-service` skill.
- `public/images/app_graphics/` — hero graphics (`girl_img.png`, `girl_img_dark.png`, `girl_img_with_logo.webp`, `girl_img_with_logo_dark.webp`) and `404.svg`.
- `public/images/app_icons/` — UI icons such as `disclaimer.svg`, `github.svg`, `reviews.svg`, `settings.svg`, and theme icons.
- `public/images/bg_pattern/` — background pattern SVGs for light and dark themes.
- `public/images/text_logo/text_logo.svg` — wordmark. CSS masks it, so it takes the text colour.
- `public/favicon*`, `public/apple-touch-icon.png`, `public/android-chrome-*` — favicons and PWA icons.
- `public/reviews.html` — built by the web app from `src/tpl/reviews.html`, committed for convenience.
- `public/reviews-data.json` — generated reviews data, committed for convenience.
- `public/reviews-data.json.sha256` — checksum of the reviews data, verified by the build.
- `public/downloaded_images/` — generated reviews images served as WebP, committed for convenience. Source PNGs stay in `tools/reviews-page-generator/downloaded_images/`.

## Tooling and tests

- `cmd/build/*.go` — Go build toolchain. Edit to change the pipeline. Includes `serve.go`, the local HTTP server, with security headers and request timeouts. Validation lives in `locale.go` and `yaml.go`.
- `tests/golden-parity.spec.ts` — served HTML parity tests for English and German.
- `tests/golden/` — golden HTML fixtures for the parity tests.
- `tests/` — Playwright E2E tests. Node.js is used only on demand for testing. Security coverage lives in `hosting-security.spec.ts`, `service-worker.spec.ts`, `reviews.spec.ts`, and `special-characters.spec.ts`.
- `tools/reviews-page-generator/` — Go tool that generates the reviews data and cached images. The reviews page UI is built by the web app from `src/tpl/reviews.html`.
- `Makefile` — commands for formatting, building, serving, testing, and deployment.
- `changelogs/<version>.md` — release notes per version. `make release` reads the matching file and never builds notes from git history. Older entries come from GitHub releases or, when a release is missing, from commits between tags.
- `repo-rules/` — rule files loaded on demand from `AGENTS.md`.
