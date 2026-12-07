#!/bin/bash

cat <<'EOF'

Build
  build              Build the project
  clean              Clean public/ directory
  compress-images    Compress images in public/images
  purge-css          Purge unused Bulma CSS
  serve              Build and serve locally
                     Example: make serve PORT="9090"
  watch              Watch for changes and rebuild

Code Quality
  format             Format Go source, templates, and tidy modules
  check              Run Go, script, golden, and Playwright checks
  test-ui            Run Playwright tests in UI mode
  test-debug         Run Playwright tests in debug mode
  browsers           Install full Chromium for the headed modes
  update-deps        Update Go dependencies
  update-vendor      Update vendored turndown from npm and rebuild

Node.js is only required for the Playwright test commands and update-vendor.

Data
  reviews            Generate reviews page
                     Example: make reviews FORCE="true"

Deploy
  deploy             Deploy to Firebase Hosting
                     Example: make deploy VERSION="3.0.9"
  release            Create a GitHub release from changelogs/<version>.md
                     Example: make release VERSION="5.2.3"
                     Without VERSION it releases the newest untagged changelog
                     A missing changelog can be generated with OpenCode
  firebase-preview   Build and preview via Firebase local server

EOF
