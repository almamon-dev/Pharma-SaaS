<?php

namespace Database\Seeders;

use App\Actions\Tenancy\ProvisionTenantAccess;
use App\Enums\TenantRole;
use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\Counter;
use App\Models\CounterSession;
use App\Models\Customer;
use App\Models\Role;
use App\Models\SaasPlan;
use App\Models\Supplier;
use App\Models\Tenant;
use App\Models\TenantDomain;
use App\Models\User;
use App\Services\Commercial\SubscriptionService;
use App\Tenancy\CurrentTenant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class TenantWorkspaceSeeder extends Seeder
{
    public function run(): void
    {
        $currentTenant = app(CurrentTenant::class);
        $provisionAccess = app(ProvisionTenantAccess::class);
        $subscriptionService = app(SubscriptionService::class);

        $growthPlan = SaasPlan::query()->where('key', 'growth')->first();
        $starterPlan = SaasPlan::query()->where('key', 'starter')->first();

        // 1. SaaS Platform Business Owner (Super Admin)
        User::query()->updateOrCreate(
            ['email' => 'superadmin@pharmacore.test'],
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

        // 2. Subscriber Admin 1 (owns GreenLife Pharmacy & CarePlus Medico tenants under 1 Growth subscription)
        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@pharmacore.test'],
            [
                'name' => 'Dr. Mahmudul Hasan',
                'phone' => '+880 1711-000101',
                'password' => Hash::make('password'),
                'is_super_admin' => false,
                'account_type' => 'admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $coAdmin = User::query()->updateOrCreate(
            ['email' => 'coadmin@pharmacore.test'],
            [
                'name' => 'Farhanul Kabir',
                'phone' => '+880 1711-000120',
                'password' => Hash::make('password'),
                'account_type' => 'staff',
                'subscriber_id' => $admin->id,
                'access_all_branches' => false,
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $manager = User::query()->updateOrCreate(
            ['email' => 'manager@pharmacore.test'],
            [
                'name' => 'Tariqul Islam',
                'phone' => '+880 1711-000155',
                'password' => Hash::make('password'),
                'account_type' => 'staff',
                'subscriber_id' => $admin->id,
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $pharmacist = User::query()->updateOrCreate(
            ['email' => 'pharmacist@pharmacore.test'],
            [
                'name' => 'Nusrat Jahan, B.Pharm',
                'phone' => '+880 1711-000202',
                'password' => Hash::make('password'),
                'account_type' => 'staff',
                'subscriber_id' => $admin->id,
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $cashier = User::query()->updateOrCreate(
            ['email' => 'cashier@pharmacore.test'],
            [
                'name' => 'Rafiqul Islam',
                'phone' => '+880 1711-000303',
                'password' => Hash::make('password'),
                'account_type' => 'staff',
                'subscriber_id' => $admin->id,
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $clerk = User::query()->updateOrCreate(
            ['email' => 'clerk@pharmacore.test'],
            [
                'name' => 'Kabir Hossain',
                'phone' => '+880 1711-000404',
                'password' => Hash::make('password'),
                'account_type' => 'staff',
                'subscriber_id' => $admin->id,
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $salesman = User::query()->updateOrCreate(
            ['email' => 'salesman@pharmacore.test'],
            [
                'name' => 'Mahbub Hossain',
                'phone' => '+880 1711-000505',
                'password' => Hash::make('password'),
                'account_type' => 'staff',
                'subscriber_id' => $admin->id,
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        // Tenant 1: GreenLife Pharmacy & Diagnostics
        $greenlife = Tenant::query()->updateOrCreate(
            ['slug' => 'greenlife-pharmacy'],
            [
                'owner_id' => $admin->id,
                'name' => 'GreenLife Pharmacy & Diagnostics',
                'license_number' => 'DGDA-DHK-2026-4418',
                'tax_id' => 'BIN-004829104-0201',
                'email' => 'hello@greenlifepharma.bd',
                'phone' => '+880 2-9841220',
                'address' => 'House 42, Road 11, Banani Commercial Area',
                'city' => 'Dhaka',
                'country' => 'Bangladesh',
                'currency_code' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'status' => 'active',
                'settings' => [
                    'low_stock_alert_days' => 30,
                    'default_tax_rate' => 0,
                    'require_prescription_verification' => true,
                    'fefo_enabled' => true,
                    'operation_mode' => 'standard',
                    'onboarding_completed' => false,
                ],
            ]
        );

        TenantDomain::setPrimaryForTenant($greenlife);
        TenantDomain::setPrimaryForTenant($greenlife, TenantDomain::defaultSubdomain('demo'), false);

        [$bananiBranch, $dhanmondiBranch] = $currentTenant->run($greenlife, function () use ($greenlife): array {
            $banani = Branch::query()->updateOrCreate(
                ['tenant_id' => $greenlife->id, 'code' => 'DHK-01'],
                [
                    'name' => 'Banani Head Office',
                    'phone' => '+880 1711-889900',
                    'email' => 'banani@greenlifepharma.bd',
                    'address' => 'House 42, Road 11, Banani',
                    'city' => 'Dhaka',
                    'is_head_office' => true,
                    'is_active' => true,
                ]
            );

            $dhanmondi = Branch::query()->updateOrCreate(
                ['tenant_id' => $greenlife->id, 'code' => 'DHK-02'],
                [
                    'name' => 'Dhanmondi 27 Care Point',
                    'phone' => '+880 1711-889901',
                    'email' => 'dhanmondi@greenlifepharma.bd',
                    'address' => 'Plot 18, Satmasjid Road, Dhanmondi',
                    'city' => 'Dhaka',
                    'is_head_office' => false,
                    'is_active' => true,
                ]
            );

            return [$banani, $dhanmondi];
        });

        $greenlife->users()->syncWithoutDetaching([
            $admin->id => [
                'branch_id' => $bananiBranch->id,
                'is_owner' => true,
                'role' => TenantRole::ADMIN->value,
                'roles' => json_encode([TenantRole::ADMIN->value]),
                'is_active' => true,
                'joined_at' => now()->subMonths(4),
            ],
            $coAdmin->id => [
                'branch_id' => null,
                'is_owner' => false,
                'role' => TenantRole::CO_ADMIN->value,
                'roles' => json_encode([TenantRole::CO_ADMIN->value]),
                'is_active' => true,
                'joined_at' => now()->subMonths(3),
            ],
            $manager->id => [
                'branch_id' => $bananiBranch->id,
                'is_owner' => false,
                'role' => TenantRole::MANAGER->value,
                'roles' => json_encode([TenantRole::MANAGER->value]),
                'is_active' => true,
                'joined_at' => now()->subMonths(3),
            ],
            $pharmacist->id => [
                'branch_id' => $bananiBranch->id,
                'is_owner' => false,
                'role' => TenantRole::PHARMACIST->value,
                'roles' => json_encode([TenantRole::PHARMACIST->value]),
                'is_active' => true,
                'joined_at' => now()->subMonths(2),
            ],
            $cashier->id => [
                'branch_id' => $bananiBranch->id,
                'is_owner' => false,
                'role' => TenantRole::CASHIER->value,
                'roles' => json_encode([TenantRole::CASHIER->value]),
                'is_active' => true,
                'joined_at' => now()->subWeeks(3),
            ],
            $salesman->id => [
                'branch_id' => $bananiBranch->id,
                'is_owner' => false,
                'role' => TenantRole::SALESMAN->value,
                'roles' => json_encode([TenantRole::SALESMAN->value]),
                'is_active' => true,
                'joined_at' => now()->subMonth(),
            ],
        ]);

        // Assign Co-Admin to Banani & Dhanmondi branches
        \Illuminate\Support\Facades\DB::table('user_branches')->where('user_id', $coAdmin->id)->delete();
        \Illuminate\Support\Facades\DB::table('user_branches')->insert([
            ['user_id' => $coAdmin->id, 'branch_id' => $bananiBranch->id, 'created_at' => now(), 'updated_at' => now()],
            ['user_id' => $coAdmin->id, 'branch_id' => $dhanmondiBranch->id, 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Tenant 2 under same Subscriber Admin 1: CarePlus Medico Hub
        $careplus = Tenant::query()->updateOrCreate(
            ['slug' => 'careplus-medico'],
            [
                'owner_id' => $admin->id,
                'name' => 'CarePlus Medico Hub',
                'license_number' => 'DGDA-CTG-2026-8821',
                'tax_id' => 'BIN-009182301-0501',
                'email' => 'support@careplusmedico.bd',
                'phone' => '+880 31-654210',
                'address' => '108 O.R. Nizam Road, GEC Circle',
                'city' => 'Chattogram',
                'country' => 'Bangladesh',
                'currency_code' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'status' => 'active',
                'settings' => [
                    'low_stock_alert_days' => 45,
                    'default_tax_rate' => 0,
                    'require_prescription_verification' => true,
                    'fefo_enabled' => true,
                    'operation_mode' => 'standard',
                    'onboarding_completed' => false,
                ],
            ]
        );

        TenantDomain::setPrimaryForTenant($careplus);

        $ctgBranch = $currentTenant->run($careplus, function () use ($careplus): Branch {
            return Branch::query()->updateOrCreate(
                ['tenant_id' => $careplus->id, 'code' => 'CTG-01'],
                [
                    'name' => 'GEC Circle Head Office',
                    'phone' => '+880 1819-221100',
                    'email' => 'gec@careplusmedico.bd',
                    'address' => '108 O.R. Nizam Road, GEC Circle',
                    'city' => 'Chattogram',
                    'is_head_office' => true,
                    'is_active' => true,
                ]
            );
        });

        $careplus->users()->syncWithoutDetaching([
            $admin->id => [
                'branch_id' => $ctgBranch->id,
                'is_owner' => true,
                'role' => TenantRole::ADMIN->value,
                'roles' => json_encode([TenantRole::ADMIN->value]),
                'is_active' => true,
                'joined_at' => now()->subDays(10),
            ],
        ]);

        // Set current tenant defaults for Admin 1 & Team
        $admin->update(['current_tenant_id' => $greenlife->id]);
        $coAdmin->update(['current_tenant_id' => $greenlife->id]);
        $manager->update(['current_tenant_id' => $greenlife->id]);
        $pharmacist->update(['current_tenant_id' => $greenlife->id]);
        $cashier->update(['current_tenant_id' => $greenlife->id]);
        $salesman->update(['current_tenant_id' => $greenlife->id]);

        $provisionAccess->execute($greenlife);
        $provisionAccess->execute($careplus);

        if ($growthPlan) {
            $growthSub = $subscriptionService->activate(
                admin: $admin,
                plan: $growthPlan,
                billingCycle: 'monthly',
                paymentMethod: 'card',
                primaryTenant: $greenlife,
                idempotencyKey: 'seed-growth-admin-1',
            );

            $subscriptionService->syncModulesForTenant($greenlife, $growthPlan, $growthSub->status);
            $subscriptionService->syncModulesForTenant($careplus, $growthPlan, $growthSub->status);
        }

        // Phase 2 Plan & Features Subscription: Unlock POS, FEFO, Batches, Catalog for Demo Tenant
        $phase2PremiumPlan = \App\Modules\Billing\Models\Plan::where('code', 'premium')->first();
        if ($phase2PremiumPlan) {
            foreach ([$greenlife, $careplus] as $t) {
                $currentTenant->run($t, function () use ($t, $phase2PremiumPlan) {
                    \App\Modules\Billing\Models\Subscription::updateOrCreate(
                        ['tenant_id' => $t->id],
                        [
                            'plan_id' => $phase2PremiumPlan->id,
                            'billing_cycle' => 'yearly',
                            'status' => \App\Modules\Billing\Models\Subscription::STATUS_ACTIVE,
                            'starts_at' => now()->subMonths(1),
                            'ends_at' => now()->addYears(2),
                            'auto_renew' => true,
                        ]
                    );
                });
            }
        }

        // Seed default roles and bind role_id for demo users
        PermissionCatalogSeeder::seedRolesForTenant($greenlife);
        PermissionCatalogSeeder::seedRolesForTenant($careplus);

        $ownerRole = Role::withoutGlobalScopes()->where('tenant_id', $greenlife->id)->where('slug', 'owner')->first();
        $coAdminRole = Role::withoutGlobalScopes()->where('tenant_id', $greenlife->id)->where('slug', 'co_admin')->first();
        $managerRole = Role::withoutGlobalScopes()->where('tenant_id', $greenlife->id)->where('slug', 'manager')->first();
        $pharmacistRole = Role::withoutGlobalScopes()->where('tenant_id', $greenlife->id)->where('slug', 'pharmacist')->first();
        $salesmanRole = Role::withoutGlobalScopes()->where('tenant_id', $greenlife->id)->where('slug', 'salesman')->first();
        $cashierRole = Role::withoutGlobalScopes()->where('tenant_id', $greenlife->id)->where('slug', 'cashier')->first();

        $admin->update(['role_id' => $ownerRole?->id]);
        $coAdmin->update(['role_id' => $coAdminRole?->id]);
        $manager->update(['role_id' => $managerRole?->id]);
        $pharmacist->update(['role_id' => $pharmacistRole?->id]);
        $salesman->update(['role_id' => $salesmanRole?->id]);
        $cashier->update(['role_id' => $cashierRole?->id]);

        // 3. Independent Second Subscriber Admin (Metro Health Pharma)
        $subscriberTwo = User::query()->updateOrCreate(
            ['email' => 'metro@pharmacore.test'],
            [
                'name' => 'Farzana Chowdhury',
                'phone' => '+880 1912-334455',
                'password' => Hash::make('password'),
                'account_type' => 'admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $metroTenant = Tenant::query()->updateOrCreate(
            ['slug' => 'metro-health-pharma'],
            [
                'owner_id' => $subscriberTwo->id,
                'name' => 'Metro Health Pharma',
                'license_number' => 'DGDA-SYL-2026-1190',
                'email' => 'hello@metrohealth.bd',
                'phone' => '+880 821-719201',
                'address' => 'Zindabazar Main Road, Sylhet',
                'city' => 'Sylhet',
                'country' => 'Bangladesh',
                'currency_code' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'status' => 'active',
                'settings' => [
                    'low_stock_alert_days' => 30,
                    'default_tax_rate' => 0,
                    'require_prescription_verification' => true,
                    'fefo_enabled' => true,
                    'operation_mode' => 'standard',
                    'onboarding_completed' => false,
                ],
            ]
        );

        TenantDomain::setPrimaryForTenant($metroTenant);

        $sylhetBranch = $currentTenant->run($metroTenant, function () use ($metroTenant): Branch {
            return Branch::query()->updateOrCreate(
                ['tenant_id' => $metroTenant->id, 'code' => 'SYL-01'],
                [
                    'name' => 'Zindabazar Head Office',
                    'city' => 'Sylhet',
                    'is_head_office' => true,
                    'is_active' => true,
                ]
            );
        });

        $metroTenant->users()->syncWithoutDetaching([
            $subscriberTwo->id => [
                'branch_id' => $sylhetBranch->id,
                'is_owner' => true,
                'role' => TenantRole::ADMIN->value,
                'roles' => json_encode([TenantRole::ADMIN->value]),
                'is_active' => true,
                'joined_at' => now()->subDays(3),
            ],
        ]);

        $subscriberTwo->update(['current_tenant_id' => $metroTenant->id]);
        $provisionAccess->execute($metroTenant);

        if ($starterPlan) {
            $starterSub = $subscriptionService->activate(
                admin: $subscriberTwo,
                plan: $starterPlan,
                billingCycle: 'monthly',
                paymentMethod: 'trial',
                primaryTenant: $metroTenant,
                idempotencyKey: 'seed-starter-metro-1',
            );

            $subscriptionService->syncModulesForTenant($metroTenant, $starterPlan, $starterSub->status);
        }

        PermissionCatalogSeeder::seedRolesForTenant($metroTenant);
        $metroOwnerRole = Role::withoutGlobalScopes()->where('tenant_id', $metroTenant->id)->where('slug', 'owner')->first();
        $subscriberTwo->update(['role_id' => $metroOwnerRole?->id]);

        // Seed inventory, customers, suppliers & sample invoices inside TenantScope
        $currentTenant->run($greenlife, fn () => $this->seedPrimaryTenantInventory($greenlife, $bananiBranch, $dhanmondiBranch, $admin));
        $currentTenant->run($careplus, fn () => $this->seedCarePlusInventory($careplus, $ctgBranch, $admin));
    }

    private function seedPrimaryTenantInventory(Tenant $tenant, Branch $branch, Branch $secondaryBranch, User $user): void
    {
        Supplier::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Square Pharmaceuticals Distributors'],
            [
                'contact_person' => 'Kamrul Hasan',
                'phone' => '+880 1713-456789',
                'email' => 'orders@squaredist.bd',
                'address' => 'Tejgaon Industrial Area, Dhaka',
                'tax_number' => 'BIN-SQ-771204',
                'payment_terms' => 'Net-15',
                'is_active' => true,
            ]
        );

        Supplier::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Beximco Healthcare Logistics'],
            [
                'contact_person' => 'Sabbir Ahmed',
                'phone' => '+880 1711-334499',
                'email' => 'supply@beximcopharma.bd',
                'address' => 'Tongi Industrial Estate, Gazipur',
                'tax_number' => 'BIN-BX-221901',
                'payment_terms' => 'Net-30',
                'is_active' => true,
            ]
        );

        Customer::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'phone' => '+880 1811-223344'],
            [
                'name' => 'Tanvir Ahmed',
                'email' => 'tanvir.ahmed@example.com',
                'address' => 'Banani Block C, Dhaka',
                'allergies' => 'Penicillin sensitivity',
                'loyalty_points' => 140,
            ]
        );

        Customer::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'phone' => '+880 1715-667788'],
            [
                'name' => 'Samira Hossain',
                'email' => 'samira.h@example.com',
                'address' => 'Gulshan-2, Dhaka',
                'allergies' => 'Sulfa drugs',
                'loyalty_points' => 85,
            ]
        );

        // Seed branch counters & active session
        $c1 = Counter::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'branch_id' => $branch->id, 'code' => 'C-01'],
            [
                'name' => 'Main OPD Dispensing',
                'type' => 'opd',
                'zone' => 'Ground Floor Area A',
                'status' => 'active',
                'current_user_id' => $user->id,
                'is_active' => true,
            ]
        );

        CounterSession::query()->firstOrCreate(
            ['counter_id' => $c1->id, 'status' => 'open'],
            [
                'tenant_id' => $tenant->id,
                'branch_id' => $branch->id,
                'user_id' => $user->id,
                'opened_at' => now()->subHours(4),
                'opening_float' => 2000.00,
                'system_expected_cash' => 2000.00,
                'total_sales_amount' => 0.00,
                'total_transactions' => 0,
            ]
        );

        $c2 = Counter::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'branch_id' => $branch->id, 'code' => 'C-02'],
            [
                'name' => 'Cashier & Billing Station',
                'type' => 'billing',
                'zone' => 'Central Cash Counter',
                'status' => 'active',
                'current_user_id' => User::where('email', 'cashier@pharmacore.test')->value('id'),
                'is_active' => true,
            ]
        );

        $cashierUserId = User::where('email', 'cashier@pharmacore.test')->value('id');

        if ($cashierUserId) {
            CounterSession::query()->firstOrCreate(
                ['counter_id' => $c2->id, 'status' => 'open'],
                [
                    'tenant_id' => $tenant->id,
                    'branch_id' => $branch->id,
                    'user_id' => $cashierUserId,
                    'opened_at' => now()->subHours(2),
                    'opening_float' => 5000.00,
                    'system_expected_cash' => 5000.00,
                    'total_sales_amount' => 0.00,
                    'total_transactions' => 0,
                ]
            );
        }

        $c3 = Counter::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'branch_id' => $branch->id, 'code' => 'C-03'],
            [
                'name' => 'Express & Baby Care',
                'type' => 'express',
                'zone' => 'Retail Wing',
                'status' => 'closed',
                'is_active' => true,
            ]
        );

        // Seed a closed shift with minor cash discrepancy for Owner dashboard alert visibility
        if ($cashierUserId && ! CounterSession::query()->where('counter_id', $c3->id)->where('status', 'closed')->exists()) {
            CounterSession::query()->create([
                'tenant_id' => $tenant->id,
                'branch_id' => $branch->id,
                'counter_id' => $c3->id,
                'user_id' => $cashierUserId,
                'status' => 'closed',
                'opened_at' => now()->subHours(9),
                'closed_at' => now()->subHours(3),
                'opening_float' => 3000.00,
                'system_expected_cash' => 8450.00,
                'closing_cash_counted' => 8300.00,
                'discrepancy' => -150.00,
                'total_sales_amount' => 5450.00,
                'total_transactions' => 14,
                'notes' => 'Short by BDT 150 during rush hour shift handover — flagged for review.',
            ]);
        }

        Counter::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'branch_id' => $branch->id, 'code' => 'C-04'],
            [
                'name' => 'Emergency 24/7 Counter',
                'type' => 'emergency',
                'zone' => 'Emergency Wing',
                'status' => 'closed',
                'is_active' => true,
            ]
        );

        Counter::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'branch_id' => $secondaryBranch->id, 'code' => 'C-05'],
            [
                'name' => 'Dhanmondi Main Billing',
                'type' => 'billing',
                'zone' => 'Ground Floor Front',
                'status' => 'closed',
                'is_active' => true,
            ]
        );

        Counter::query()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'branch_id' => $secondaryBranch->id, 'code' => 'C-06'],
            [
                'name' => 'Dhanmondi Express POS',
                'type' => 'express',
                'zone' => 'Express Desk',
                'status' => 'closed',
                'is_active' => true,
            ]
        );

        if (! AuditLog::query()->where('action', 'inventory.batch_verified')->exists()) {
            AuditLog::record(
                action: 'inventory.batch_verified',
                description: 'Verified initial FEFO stock batches for Banani Head Office.',
                metadata: ['branch' => 'DHK-01'],
                tenantId: $tenant->id,
                userId: $user->id,
            );
        }
    }

    private function seedCarePlusInventory(Tenant $tenant, Branch $branch, User $user): void
    {
        if (! AuditLog::query()->where('action', 'tenant.initialized')->exists()) {
            AuditLog::record(
                action: 'tenant.initialized',
                description: 'Initialized CarePlus Medico Hub tenant under Growth subscription.',
                metadata: ['branch' => 'CTG-01'],
                tenantId: $tenant->id,
                userId: $user->id,
            );
        }
    }
}
