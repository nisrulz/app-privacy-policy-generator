# Testing

- Run `make format` after Go source changes.
- Run `make check` for Go vet, build checks, and Playwright.
- The Playwright parity test compares served English and German HTML against `tests/golden/`.
- Security and hosting coverage lives in `tests/hosting-security.spec.ts`, `tests/service-worker.spec.ts`, and `tests/reviews.spec.ts`.
- Node.js is required only for `make check`, `make test-ui`, and `make test-debug`.
- `make check` runs tests, vet, build, and Playwright checks.
