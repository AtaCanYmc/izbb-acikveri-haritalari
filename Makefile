.PHONY: help install ci-install dev build preview lint lint-fix format type-check test test-watch coverage e2e e2e-install audit audit-fix clean check verify

# Default target
.DEFAULT_GOAL := help

help: ## Mevcut komutlari listeler
	@echo "Kullanim: make [hedef]"
	@echo ""
	@echo "Komutlar:"
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

install: ## Bagimliliklari yukler (npm install)
	npm install

ci-install: ## Kilit dosyasindan temiz kurulum yapar (npm ci)
	npm ci

dev: ## Yerel gelistirme sunucusunu baslatir (http://localhost:5173)
	npm run dev

build: ## Uretim derlemesi olusturur (dist/)
	npm run build

preview: ## Uretim derlemesini yerel olarak onizler
	npm run preview

lint: ## ESLint kod kalitesi kontrolu yapar
	npm run lint

lint-fix: ## ESLint hatalarini otomatik duzeltir
	npm run lint-fix

format: ## Prettier ile kod formatlar
	npm run format

type-check: ## TypeScript tip kontrollerini calistirir
	npm run type-check

test: ## Birim, entegrasyon ve bilesen testlerini tek seferlik calistirir
	npm test -- --run

test-watch: ## Testleri izleme (watch) modunda calistirir
	npm test

coverage: ## V8 test kapsama (coverage) raporu olusturur
	npm run test:coverage -- --run

e2e-install: ## Playwright Chromium tarayicisini yukler
	npx playwright install chromium

e2e: ## Playwright E2E testlerini calistirir (once build gerekir)
	npm run test:e2e

audit: ## npm guvenlik acigi denetimi calistirir
	npm audit --audit-level=moderate

audit-fix: ## Guvenli bagimlilik aciklarini otomatik duzeltir
	npm audit fix

clean: ## Derleme, coverage ve test ciktilarini temizler
	rm -rf dist coverage playwright-report test-results .lighthouseci

check: lint type-check coverage audit ## Tum kod kalitesi ve guvenlik kontrollerini calistirir

verify: check build e2e ## Tam yerel CI dogrulamasi (check + build + e2e)
