dev:
	pnpm dev
lint:
	pnpm lint
format:
	pnpm format
typecheck:
	pnpm typecheck
test:
	pnpm test
coverage:
	pnpm coverage
build:
	pnpm build
e2e:
	pnpm e2e
check: lint typecheck coverage build

.PHONY: dev lint format typecheck test coverage build e2e check
