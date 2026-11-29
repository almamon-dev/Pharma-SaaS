.PHONY: up down logs migrate seed test build dev typecheck autoload verify

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f app

autoload:
	docker exec pharmacy-saas-app composer dump-autoload

migrate:
	docker exec pharmacy-saas-app php artisan migrate --force

seed:
	docker exec pharmacy-saas-app php artisan db:seed --class=RbacPermissionCatalogSeeder --force
	docker exec pharmacy-saas-app php artisan db:seed --class=DemoPharmacySeeder --force
	docker exec pharmacy-saas-app php artisan tinker --execute '\App\Models\DemoRole::seedDefaults();'

test:
	docker exec pharmacy-saas-app php artisan test

build:
	cd apps/pharmacy-web && npm run build

dev:
	cd apps/pharmacy-web && npm run dev

typecheck:
	cd apps/pharmacy-web && npx tsc --noEmit --noUnusedLocals false --noUnusedParameters false

verify: autoload typecheck build test
