<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with platform catalog & Super Admin only.
     * No sample/demo pharmacy tenants or tenant data are seeded.
     */
    public function run(): void
    {
        $this->call([
            SubscriptionPlanSeeder::class,
            SubscriptionFeatureSeeder::class,
            PermissionCatalogSeeder::class,
        ]);

        User::query()->updateOrCreate(
            ['email' => 'superadmin@pharmacore.com'],
            [
                'name' => 'Platform Business Owner',
                'phone' => '+880 1700-000001',
                'password' => Hash::make('password'),
                'is_super_admin' => true,
                'account_type' => 'super_admin',
                'platform_compliance_role' => 'owner',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
    }
}
