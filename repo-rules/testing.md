# Testing

- Run `make format` after Go source changes.
- Run `make check` for Go vet, build checks, and Playwright.
- The Playwright parity test compares served English and German HTML against `tests/golden/`.
- Security and hosting coverage lives in `tests/hosting-security.spec.ts`, `tests/service-worker.spec.ts`, `tests/reviews.spec.ts`, and `tests/special-characters.spec.ts`.
- Go coverage includes locale code validation, third-party YAML validation, and local server security headers alongside the build checks.
- Golden fixtures in `tests/golden/` must be refreshed after template changes. Copy `public/index.html` and `public/de/index.html` after `make build`.
- Node.js is required only for `make check`, `make test-ui`, and `make test-debug`.
- `make check` runs tests, vet, build, and Playwright checks.
