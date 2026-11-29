<?php

use App\Models\Role;
use Illuminate\Database\Migrations\Migration;

/**
 * Rename tenant-level `owner` role from "Super Admin (Owner)" to "Subscription Owner"
 * so it is clearly distinct from the SaaS Platform Super Admin / Business Owner,
 * and ensure it remains locked.
 */
return new class extends Migration
{
    public function up(): void
    {
        Role::withoutGlobalScopes()
            ->where('slug', 'owner')
            ->update([
                'name' => 'Subscription Owner',
                'description' => 'Full authority for the subscription holder over branches, approvals, catalog pricing, financials, audit logs, and billing.',
                'is_locked' => true,
                'is_system' => true,
            ]);
    }

    public function down(): void
    {
        Role::withoutGlobalScopes()
            ->where('slug', 'owner')
            ->update([
                'name' => 'Super Admin (Owner)',
                'description' => 'Full company-wide authority over branches, approvals, catalog pricing, financials, audit logs, and SaaS billing.',
            ]);
    }
};

