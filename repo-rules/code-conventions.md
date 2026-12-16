# Code conventions

- Do not write comments in source code unless a complex legal rationale needs them.
- Commit style: `type(scope): Description`.
- Vue.js 3 is self-hosted from `public/js/vendor/vue.global.prod.js` and uses `[[ ]]` delimiters, configured in `createApp`.
- Go `text/template` files use the default `{{ }}` delimiters. A Vue `[[ variable ]]` mustache passes through untouched. It is Vue syntax, not Go template syntax.
- Use `translate('key')` in templates (global method set in `main.js`), not `$t('key')`.
- Render translated text and wizard values with normal Vue text interpolation. Locale strings are plain text.
- Escape locale-driven Go template fields with the `escape` helper. Keep locale codes valid and static dict arguments safe.
- Use `computed()` properties in Vue composables. Prefer them over inline string matching.
- Compute derived text such as `deviceType` and `platformDesc` inside `generate()`, following the existing pattern. Do not use watchers.
- Compile-time flags are context fields on `pageData` in `cmd/build/render.go`: `Lang`, `Flycricket`, `NoTracking`, `Gdpr`, and `ThemeToggle` (always `true` on the current site).
- The `data-theme` attribute on `<html>` controls light and dark mode. The `data-accent` attribute selects the blue, violet, or teal accent. Colour values live in `_tokens.less`. `themeToggle.js` sets both attributes, validates stored values, and saves them in `localStorage`.
- Share dialog focus handling through `dialogA11y` in `src/js/a11y.js`. Do not duplicate focus-trap code in page scripts.
- Keep model validation and restore helpers as small named private functions. Validate stored session data before applying it.
- Go 1.27 toolchain. It uses `github.com/tdewolff/minify/v2` for JS and `gopkg.in/yaml.v3` for YAML parsing.
