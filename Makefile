.PHONY: up down clean build test

up:
	docker compose up --build

down:
	docker compose down

clean:
	docker compose down --volumes

build:
	cd frontend && npm ci && npm run build

test:
	cd frontend && npm ci && npm test
