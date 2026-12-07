# Code conventions

- Do not write comments in source code unless a complex legal rationale needs them.
- Commit style: `type(scope): Description`.
- Vue.js 3 is self-hosted from `public/js/vendor/vue.global.prod.js` and uses `[[ ]]` delimiters, configured in `createApp`.
- Go `text/template` files use the default `{{ }}` delimiters. A Vue `[[ variable ]]` mustache passes through untouched. It is Vue syntax, not Go template syntax.
- Use `translate('key')` in templates (global method set in `main.js`), not `$t('key')`.
- Use `computed()` properties in Vue composables. Prefer them over inline string matching.
- Compute derived text such as `deviceType` and `platformDesc` inside `generate()`, following the existing pattern. Do not use watchers.
- Compile-time flags are context fields on `pageData` in `cmd/build/render.go`: `Lang`, `Flycricket`, `NoTracking`, `Gdpr`, and `ThemeToggle` (always `true` on the current site).
- The `data-theme` attribute on `<html>` controls dark mode. Support lives in `_dark.less` and `toggleTheme()` in `main.js`.
- Go 1.27 toolchain. It uses `github.com/tdewolff/minify/v2` for JS and `gopkg.in/yaml.v3` for YAML parsing.
