# Studio Music — Makefile
# Comandos padronizados para o projeto (React Native + Expo + TypeScript).
#
# Regras do AGENTS.md respeitadas aqui:
#   - Dependências só via `npx @expo/agent-cli install` (nunca npm/yarn/pnpm/bun add direto)
#   - android/ e ios/ são gerados (expo prebuild / Continuous Native Generation); nunca editados à mão
#   - Testes ficam em tests/ (unit/ e integration/)
#   - Qualidade antes de concluir: typecheck, lint e testes
#
# Convenção de nomes: hífens em vez de dois-pontos, pois o GNU Make trata
# alvos como `build:web` como regras de padrão (exigem `%`).

SHELL := /bin/bash

EXPO := npx @expo/agent-cli
JEST := npx jest
TSC  := npx tsc --noEmit

.PHONY: help install start android ios web lint typecheck test test-unit test-integration test-metro test-web build-web build-android prebuild-android assets smoke dev-stop clean check

help: ## Mostra os comandos disponíveis
	@grep -E '^[a-zA-Z0-9_.:-]+:.*?## ' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2}'

# ---------- Setup ----------

install: ## Instala dependências compatíveis com o SDK do Expo
	$(EXPO) install

# ---------- Servidores de desenvolvimento ----------

start: ## Servidor de desenvolvimento (dev client): npx expo start --dev-client
	npx expo start --dev-client

android: ## Compila e instala o dev client no Android: npx expo run:android
	npx expo run:android

ios: ## Compila e instala o dev client no iOS: npx expo run:ios
	npx expo run:ios

web: ## Servidor de desenvolvimento para web na porta 5091
	npm run web

# ---------- Builds ----------

prebuild-android: ## Gera a pasta android/ nativa (Continuous Native Generation)
	$(EXPO) prebuild --platform android

build-android: ## Gera o APK de release do Android (requer android/ gerado)
	cd android && ./gradlew assembleRelease

test-web: ## Exporta a app para web em modo dev (verifica o alvo web)
	npx expo export --platform web

build-web: ## Build de produção para web (--no-dev --minify)
	npx expo export --platform web --no-dev --minify

# ---------- Testes ----------

test: ## Roda todos os testes (unitários + integração)
	$(JEST)

test-unit: ## Roda os testes unitários
	$(JEST) tests/unit

test-integration: ## Roda os testes de integração
	$(JEST) tests/integration

test-metro: ## Smoke test do bundler Metro: empacota a app uma vez e sai
	npx expo export --platform web --no-dev

# ---------- Qualidade ----------

lint: ## Executa o linter do Expo (expo lint)
	npx expo lint

typecheck: ## Verifica os tipos TypeScript (tsc --noEmit)
	$(TSC)

check: lint typecheck test ## Porta de qualidade completa: lint, typecheck e testes

# ---------- Operações ----------

assets: ## Gera ícones e splash a partir dos SVGs (scripts/generate-assets.sh)
	bash scripts/generate-assets.sh

smoke: ## Porta de qualidade final do Expo (requer dispositivo vinculado: rode make android primeiro)
	$(EXPO) smoke --android

dev-stop: ## Para o servidor de desenvolvimento do Expo
	$(EXPO) dev:stop

clean: ## Remove saídas locais de build (pastas gitignored)
	rm -rf dist web-build .expo
