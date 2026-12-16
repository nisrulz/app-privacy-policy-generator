.DEFAULT_GOAL := help

.PHONY: build clean compress-images purge-css format check update-deps update-vendor serve watch deploy release firebase-preview reviews test-ui test-debug browsers help

help: ## Show available commands
	@./scripts/help.sh

build: ## Build the project
	@echo "→ Building project..."
	@go run ./cmd/build/
	@echo "✅ Build complete"

clean: ## Move build and test output to .trash
	@echo "→ Moving build and test output to .trash..."
	@go run ./cmd/build/ -clean-only
	@mkdir -p .trash
	@stamp=$$(date +%Y%m%d-%H%M%S); \
	for path in .bin playwright-report test-results; do \
		if [ -e "$$path" ]; then \
			mv "$$path" ".trash/$$(basename "$$path")-$$stamp"; \
		fi; \
	done
	@echo "✅ Moved"

format: ## Format Go source, templates, and tidy modules
	@echo "→ Formatting..."
	@gofmt -w cmd/build/*.go tools/reviews-page-generator/*.go
	@gotmplfmt -w src/tpl/*.html
	@go mod tidy
	@echo "✅ Format complete"

check: node_modules ## Run Go, script, golden, and Playwright checks
	@echo "→ Running checks..."
	@go vet ./...
	@go test ./...
	@go build -o /dev/null ./...
	@cd tools/reviews-page-generator && go vet ./... && go build -o /dev/null ./...
	@bash scripts/test_optimize_review_images.sh
	@npx playwright install chromium --only-shell
	@npx playwright test
	@echo "✅ All checks passed"

compress-images: ## Compress images in public/images
	@echo "→ Compressing images..."
	@./scripts/compress_images.sh
	@echo "✅ Images compressed"

purge-css: ## Purge unused Bulma CSS || Run make build afterwards to refresh cache-busting hashes
	@echo "→ Purging unused CSS..."
	@./scripts/purge_css.sh
	@echo "✅ CSS purged"

update-deps: ## Update Go dependencies
	@echo "→ Updating dependencies..."
	@./scripts/update_deps.sh
	@echo "✅ Dependencies updated"

update-vendor: ## Update vendored turndown from the latest npm release
	@echo "→ Updating vendored turndown..."
	@./scripts/vendor_turndown.sh
	@$(MAKE) build
	@echo "✅ Vendored package updated"

serve: ## Build and serve locally || Example: make serve PORT="9090"
	@echo "→ Starting server..."
	@./scripts/serve.sh $(if $(PORT),$(PORT))

watch: ## Watch for changes and rebuild
	@echo "→ Watching for changes..."
	@echo "→ Serve the site in another terminal: make serve (http://localhost:8000)"
	@go run ./cmd/build/ -watch

firebase-preview: ## Build and preview via Firebase local server
	@echo "→ Starting Firebase preview..."
	@./scripts/firebase_local_preview.sh
	@echo "✅ Preview running"

deploy: ## Deploy to Firebase Hosting || Example: make deploy VERSION="3.0.9"
	@echo "→ Deploying to Firebase..."
	@./scripts/firebase_deploy.sh $(VERSION)
	@echo "✅ Deployed"

release: ## Create a GitHub release from changelogs/<version>.md || Example: make release VERSION="5.2.3"
	@echo "→ Creating release..."
	@./scripts/release.sh $(VERSION)

reviews: ## Generate reviews page || Example: make reviews FORCE="true"
	@echo "→ Generating reviews page..."
	@if [ "$(FORCE)" = "true" ]; then ./scripts/gen_reviews_page.sh -f; else ./scripts/gen_reviews_page.sh; fi
	@echo "✅ Reviews page generated"

test-ui: node_modules browsers ## Run Playwright tests in UI mode
	@npx playwright test --ui

test-debug: node_modules browsers ## Run Playwright tests in debug mode
	@npx playwright test --debug

browsers: ## Install full Chromium, required by the headed UI and debug modes
	@echo "→ Installing Chromium..."
	@npx playwright install chromium
	@echo "✅ Chromium installed"

node_modules: package-lock.json package.json
	@echo "→ Installing Playwright dependencies..."
	@npm ci --no-audit --no-fund
