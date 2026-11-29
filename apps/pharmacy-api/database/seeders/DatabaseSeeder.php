<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            SubscriptionPlanSeeder::class,
            SubscriptionFeatureSeeder::class,
            TenantWorkspaceSeeder::class,
            PermissionCatalogSeeder::class,
            CrmEngagementSeeder::class,
        ]);

        \App\Models\DemoRole::seedDefaults();
    }
}
