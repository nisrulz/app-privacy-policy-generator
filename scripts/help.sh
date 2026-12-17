#!/bin/bash

cat <<'EOF_HELP'
App Privacy Policy Generator
------------------------------------------------------------------------------------

  make help              Show available commands
  make build             Build the project into public/
  make clean             Move build and test output to .trash
  make format            Format Go source, templates, and tidy modules
  make check             Run Go, script, golden, and Playwright checks
  make serve             Build and serve on http://localhost:8000
  make watch             Watch for changes and rebuild
  make compress-images   Compress images in public/images
  make purge-css         Purge unused Bulma CSS
  make update-deps       Update Go dependencies
  make update-vendor     Update vendored turndown from npm and rebuild
  make test-ui           Run Playwright tests in UI mode
  make test-debug        Run Playwright tests in debug mode
  make browsers          Install full Chromium for the headed modes
  make firebase-preview  Build and preview via Firebase local server
  make deploy            Deploy to Firebase Hosting
  make release           Create a GitHub release from changelogs/<version>.md
  make reviews           Generate reviews page

------------------------------------------------------------------------------------
      Options:                             Examples:

      PORT=8000                            make serve PORT="9090"

      FORCE=false                          make reviews FORCE="true"

      VERSION=<latest changelog>           make deploy VERSION="3.0.9"
                                           make release VERSION="5.2.3"
EOF_HELP
