<?php

use Database\Seeders\RbacPermissionCatalogSeeder;
use Illuminate\Database\Migrations\Migration;

/**
 * Production-safe permission catalog sync.
 *
 * Run automatically on `php artisan migrate` during deployment.
 * Safe to run multiple times — uses upsert (no duplicates, no data loss).
 *
 * HOW TO ADD A NEW PERMISSION:
 *   1. Add the entry to RbacPermissionCatalogSeeder::permissionsCatalog()
 *   2. Create a new migration file (copy this template, change the timestamp)
 *   3. Deploy → `php artisan migrate` applies it automatically
 *
 * DO NOT add permissions directly to this file — always keep the
 * single source of truth in permissionsCatalog().
 */
return new class extends Migration
{
    public function up(): void
    {
        RbacPermissionCatalogSeeder::syncCatalog();
    }

    public function down(): void
    {
        // Intentionally no rollback — permissions are referenced by roles.
        // To remove a permission, remove it from permissionsCatalog() and
        // create a new migration that deletes it by key.
    }
};

