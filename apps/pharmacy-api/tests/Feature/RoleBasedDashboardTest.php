<?php

namespace Tests\Feature;

use App\Enums\TenantRole;
use App\Models\Branch;
use App\Models\SaasPlan;
use App\Models\Sale;
use App\Models\Tenant;
use App\Models\TenantDomain;
use App\Models\User;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RoleBasedDashboardTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $coAdmin;

    private User $manager;

    private User $pharmacist;

    private User $salesman;

    private User $cashier;

    private Tenant $tenant;

    private Branch $branch;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SubscriptionPlanSeeder::class);

        $plan = SaasPlan::where('key', 'growth')->first();

        $this->owner = User::create([
            'name' => 'Dr. Owner',
            'email' => 'admin@testpharma.test',
            'password' => Hash::make('password'),
            'account_type' => 'admin',
            'status' => 'active',
        ]);

        $this->tenant = Tenant::create([
            'owner_id' => $this->owner->id,
            'name' => 'Test Pharma Care',
            'slug' => 'test-pharma',
            'currency_code' => 'BDT',
            'status' => 'active',
        ]);

        TenantDomain::setPrimaryForTenant($this->tenant, 'demo.localhost');

        $currentTenant = app(\App\Tenancy\CurrentTenant::class);

        $this->branch = $currentTenant->run($this->tenant, function () {
            return Branch::create([
                'tenant_id' => $this->tenant->id,
                'name' => 'Main Branch',
                'code' => 'MB-01',
                'is_head_office' => true,
                'is_active' => true,
            ]);
        });

        $this->owner->subscriptions()->create([
            'tenant_id' => $this->tenant->id,
            'plan_id' => $plan->id,
            'status' => 'active',
            'billing_cycle' => 'monthly',
            'starts_at' => now(),
            'current_period_starts_at' => now(),
            'current_period_ends_at' => now()->addMonth(),
        ]);

        $makeStaff = fn (string $name, string $email): User => User::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make('password'),
            'account_type' => 'staff',
            'subscriber_id' => $this->owner->id,
            'status' => 'active',
        ]);

        $this->coAdmin = $makeStaff('Co-Admin Farhan', 'coadmin@testpharma.test');
        $this->manager = $makeStaff('Manager Tariq', 'manager@testpharma.test');
        $this->pharmacist = $makeStaff('Pharm Nusrat', 'pharmacist@testpharma.test');
        $this->salesman = $makeStaff('Salesman Mahbub', 'salesman@testpharma.test');
        $this->cashier = $makeStaff('Cashier Rafiq', 'cashier@testpharma.test');

        $this->tenant->users()->sync([
            $this->owner->id => [
                'branch_id' => $this->branch->id,
                'is_owner' => true,
                'role' => TenantRole::ADMIN->value,
                'roles' => json_encode([TenantRole::ADMIN->value]),
                'is_active' => true,
            ],
            $this->coAdmin->id => [
                'branch_id' => null,
                'is_owner' => false,
                'role' => TenantRole::CO_ADMIN->value,
                'roles' => json_encode([TenantRole::CO_ADMIN->value]),
                'is_active' => true,
            ],
            $this->manager->id => [
                'branch_id' => $this->branch->id,
                'is_owner' => false,
                'role' => TenantRole::MANAGER->value,
                'roles' => json_encode([TenantRole::MANAGER->value]),
                'is_active' => true,
            ],
            $this->pharmacist->id => [
                'branch_id' => $this->branch->id,
                'is_owner' => false,
                'role' => TenantRole::PHARMACIST->value,
                'roles' => json_encode([TenantRole::PHARMACIST->value]),
                'is_active' => true,
            ],
            $this->salesman->id => [
                'branch_id' => $this->branch->id,
                'is_owner' => false,
                'role' => TenantRole::SALESMAN->value,
                'roles' => json_encode([TenantRole::SALESMAN->value]),
                'is_active' => true,
            ],
            $this->cashier->id => [
                'branch_id' => $this->branch->id,
                'is_owner' => false,
                'role' => TenantRole::CASHIER->value,
                'roles' => json_encode([TenantRole::CASHIER->value]),
                'is_active' => true,
            ],
        ]);
    }

    public function test_super_admin_owner_sees_company_overview_with_profit_and_usage(): void
    {
        $response = $this->actingAs($this->owner)
            ->withSession([
                'active_tenant_id' => $this->tenant->id,
                'active_branch_id' => $this->branch->id,
            ])
            ->get('/dashboard');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('roleContext.role', 'owner')
                ->where('roleContext.isOwner', true)
                ->has('grossProfitSummary')
                ->has('stats.cashDiscrepancyCount')
                ->has('usage')
            );
    }

    public function test_co_admin_sees_operations_overview_without_profit_or_billing(): void
    {
        $response = $this->actingAs($this->coAdmin)
            ->withSession([
                'active_tenant_id' => $this->tenant->id,
                'active_branch_id' => $this->branch->id,
            ])
            ->get('/dashboard');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('roleContext.role', 'co_admin')
                ->where('roleContext.isCoAdmin', true)
                ->where('grossProfitSummary', null)
                ->where('stats.inventoryValuation', null)
                ->where('usage', null)
            );
    }

    public function test_branch_manager_sees_single_branch_overview(): void
    {
        $response = $this->actingAs($this->manager)
            ->withSession([
                'active_tenant_id' => $this->tenant->id,
                'active_branch_id' => $this->branch->id,
            ])
            ->get('/dashboard');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('roleContext.role', 'manager')
                ->where('roleContext.isManager', true)
                ->where('grossProfitSummary', null)
                ->where('usage', null)
            );
    }

    public function test_pharmacist_sees_clinical_pharmacy_dashboard(): void
    {
        $response = $this->actingAs($this->pharmacist)
            ->withSession([
                'active_tenant_id' => $this->tenant->id,
                'active_branch_id' => $this->branch->id,
            ])
            ->get('/dashboard');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Pharmacist/Dashboard')
            );
    }

    public function test_salesman_sees_sales_home_with_target_and_awaiting_payment(): void
    {
        app(\App\Tenancy\CurrentTenant::class)->run($this->tenant, function () {
            Sale::create([
                'tenant_id' => $this->tenant->id,
                'branch_id' => $this->branch->id,
                'user_id' => $this->salesman->id,
                'salesman_id' => $this->salesman->id,
                'order_number' => 'ORD-TEST-001',
                'invoice_number' => 'ORD-TEST-001',
                'order_status' => 'waiting',
                'subtotal' => 1500,
                'total_amount' => 1500,
                'paid_amount' => 0,
                'due_amount' => 1500,
                'payment_method' => 'pending',
                'payment_status' => 'unpaid',
                'sold_at' => now(),
            ]);
        });

        $response = $this->actingAs($this->salesman)
            ->withSession([
                'active_tenant_id' => $this->tenant->id,
                'active_branch_id' => $this->branch->id,
            ])
            ->get('/dashboard');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('roleContext.role', 'salesman')
                ->where('roleContext.isSalesman', true)
                ->where('stats.myTodaySalesTotal', 1500)
                ->where('stats.awaitingPaymentCount', 1)
                ->where('grossProfitSummary', null)
                ->where('usage', null)
            );
    }

    public function test_cashier_redirects_to_cashier_station(): void
    {
        $response = $this->actingAs($this->cashier)
            ->withSession([
                'active_tenant_id' => $this->tenant->id,
                'active_branch_id' => $this->branch->id,
            ])
            ->get('/dashboard');

        $response->assertRedirect('/cashier/dashboard');
    }

    public function test_demo_enter_supports_all_6_roles(): void
    {
        $expectedRedirects = [
            'admin' => ['/demo/enter?role=admin&email=admin@testpharma.test', '/dashboard'],
            'co_admin' => ['/demo/enter?role=co_admin&email=coadmin@testpharma.test', '/dashboard'],
            'manager' => ['/demo/enter?role=manager&email=manager@testpharma.test', '/dashboard'],
            'pharmacist' => ['/demo/enter?role=pharmacist&email=pharmacist@testpharma.test', '/dashboard'],
            'salesman' => ['/demo/enter?role=salesman&email=salesman@testpharma.test', '/dashboard'],
            'cashier' => ['/demo/enter?role=cashier&email=cashier@testpharma.test', '/cashier/dashboard'],
        ];

        foreach ($expectedRedirects as [$url, $target]) {
            $response = $this->get($url);
            $response->assertRedirect($target);
            $this->assertAuthenticated();
        }
    }
}
