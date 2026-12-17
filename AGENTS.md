# AGENTS.md

Static Vue.js app that generates privacy policies and Terms & Conditions for Android, iOS, and web apps. The build writes one `index.html`. The toolchain is pure Go (`cmd/build/`); Node is not needed for the build.

## Commands

```sh
make build    # src/ -> public/
make check    # tests, vet, build, Playwright
make serve    # build and serve public/ on :8000
make format   # gofmt, gotmplfmt, go mod tidy
```

## Map

Read a linked file only when the task touches that area.

| Area | Read |
|------|------|
| Build pipeline, dev server, vendoring | `repo-rules/build.md` |
| File and directory layout | `repo-rules/source-layout.md` |
| Vue, templates, translations, Less | `repo-rules/code-conventions.md` |
| Tests and golden fixtures | `repo-rules/testing.md` |
| Wizard, export, storage, modals, service worker | `repo-rules/behaviour.md` |
| Deploy, release, changelog files | `repo-rules/deployment.md` |
| Changelog structure | `repo-rules/changelog-template.md` |
| PR scope and tracked generated files | `repo-rules/contributing.md` |
| Security, CSP, headers, caching, sanitizer | `docs/security.md` |
| Locale guide and translation rules | `docs/localization.md` |

## Always apply

- Do not write comments in source code unless a complex legal rationale needs them.
- All user-facing text goes through `translate('key')` in templates, not `$t('key')`.
- Commit style: `type(scope): Description`.
- Build output in `public/` is tracked. Commit it with the source change.
- `public/sw.js`, `public/site.webmanifest`, `public/404.html`, `public/robots.txt`, `public/humans.txt`, and `public/logo.svg` are source files. Edit them directly.
- Bug fixes only for PRs. Discuss features in an issue first.
- When asked for web app screenshots, use `node tools/screenshots/capture.cjs`. It writes the images to `img/screenshots/`.

## Skills

- Add a third-party service: load `.agents/skills/add-thirdparty-service/`.
- Add a language: load `.agents/skills/add-localization/`.

## Quick edit flow

1. Edit `src/tpl/`.
2. Run `make format` after Go changes.
3. Run `make build`.
4. Check the result in `public/index.html`.
5. Commit the source and the build output.
