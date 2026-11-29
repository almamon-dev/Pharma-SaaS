<?php

namespace Tests\Feature;

use App\Enums\TenantRole;
use App\Models\Counter;
use App\Models\CounterSession;
use App\Models\Sale;
use App\Models\SalePayment;
use App\Models\User;
use App\Services\TenantProvisioningService;
use App\Tenancy\CurrentTenant;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CashierPhase1ShiftGateTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SubscriptionPlanSeeder::class);
    }

    private function createCashier(User $owner, \App\Models\Tenant $tenant, \App\Models\Branch $branch, string $email): User
    {
        $cashier = User::factory()->create([
            'account_type' => 'staff',
            'subscriber_id' => $owner->id,
            'status' => 'active',
            'email' => $email,
        ]);

        $tenant->users()->attach($cashier->id, [
            'branch_id' => $branch->id,
            'is_owner' => false,
            'role' => TenantRole::CASHIER->value,
            'roles' => json_encode([TenantRole::CASHIER->value]),
            'is_active' => true,
        ]);

        DB::table('user_branches')->insert([
            'user_id' => $cashier->id,
            'branch_id' => $branch->id,
        ]);

        return $cashier;
    }

    public function test_closed_shift_cashier_gets_null_session_zero_metrics_and_empty_activity(): void
    {
        $provisioning = app(TenantProvisioningService::class);
        $owner = User::factory()->create(['account_type' => 'admin']);
        $tenant = $provisioning->createTenantForUser($owner, [
            'name' => 'Phase1 Gate Pharmacy',
            'plan_key' => 'growth',
        ]);
        $branch = $tenant->branches()->firstOrFail();
        $cashier = $this->createCashier($owner, $tenant, $branch, 'cashier1@phase1.test');

        app(CurrentTenant::class)->run($tenant, function () use ($tenant, $branch, $cashier, $owner) {
            // Simulate a stale current_user_id with no open CounterSession
            $c1 = Counter::create([
                'tenant_id' => $tenant->id,
                'branch_id' => $branch->id,
                'code' => 'C-01',
                'name' => 'Main Counter',
                'type' => 'pos',
                'status' => 'active',
                'current_user_id' => $cashier->id,
                'is_active' => true,
            ]);

            $sale = Sale::create([
                'tenant_id' => $tenant->id,
                'branch_id' => $branch->id,
                'counter_id' => $c1->id,
                'user_id' => $owner->id,
                'invoice_number' => 'INV-LEAK-001',
                'order_status' => 'completed',
                'subtotal' => 450.00,
                'total_amount' => 450.00,
                'paid_amount' => 450.00,
                'sold_at' => now(),
                'completed_at' => now(),
            ]);

            SalePayment::create([
                'tenant_id' => $tenant->id,
                'sale_id' => $sale->id,
                'payment_method' => 'cash',
                'amount' => 450.00,
                'received_by' => $owner->id,
            ]);
        });

        app(CurrentTenant::class)->set($tenant);
        $sessionCtx = ['active_tenant_id' => $tenant->id, 'active_branch_id' => $branch->id];

        $this->actingAs($cashier)
            ->withSession($sessionCtx)
            ->get('/cashier/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Cashier/Dashboard')
                ->where('activeSession', null)
                ->where('activeCounter', null)
                ->where('isCashier', true)
                ->where('canManageCounters', false)
                ->where('metrics.total_collection', 0)
                ->where('metrics.total_transactions', 0)
                ->where('latestActivity', [])
                ->where('recentTransactions', [])
            );

        $this->actingAs($cashier)
            ->withSession($sessionCtx)
            ->get('/pos')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Pos/Index')
                ->where('activeSession', null)
                ->where('activeCounter', null)
                ->where('isCashier', true)
                ->where('canManageCounters', false)
            );

        $this->actingAs($cashier)
            ->withSession($sessionCtx)
            ->get('/counters')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Counters/Index')
                ->where('isCashier', true)
                ->where('canManageCounters', false)
            );
    }

    public function test_zero_counters_state_exposes_can_manage_counters_flag_by_role(): void
    {
        $provisioning = app(TenantProvisioningService::class);
        $owner = User::factory()->create(['account_type' => 'admin']);
        $tenant = $provisioning->createTenantForUser($owner, [
            'name' => 'No Counter Pharmacy',
            'plan_key' => 'growth',
        ]);
        $branch = $tenant->branches()->firstOrFail();
        $cashier = $this->createCashier($owner, $tenant, $branch, 'nocounter@phase1.test');

        app(CurrentTenant::class)->set($tenant);
        $sessionCtx = ['active_tenant_id' => $tenant->id, 'active_branch_id' => $branch->id];

        $this->actingAs($cashier)
            ->withSession($sessionCtx)
            ->get('/cashier/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Cashier/Dashboard')
                ->where('availableCounters', [])
                ->where('canManageCounters', false)
                ->where('isCashier', true)
            );

        $this->actingAs($owner)
            ->withSession($sessionCtx)
            ->get('/cashier/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Cashier/Dashboard')
                ->where('availableCounters', [])
                ->where('canManageCounters', true)
                ->where('isCashier', false)
            );
    }

    public function test_backend_prevents_duplicate_open_shift_on_same_or_different_counter_and_via_auto_open(): void
    {
        $provisioning = app(TenantProvisioningService::class);
        $owner = User::factory()->create(['account_type' => 'admin']);
        $tenant = $provisioning->createTenantForUser($owner, [
            'name' => 'Single Shift Lock Pharmacy',
            'plan_key' => 'growth',
        ]);
        $branch = $tenant->branches()->firstOrFail();
        $cashierA = $this->createCashier($owner, $tenant, $branch, 'cashiera@phase1.test');
        $cashierB = $this->createCashier($owner, $tenant, $branch, 'cashierb@phase1.test');

        [$counter1, $counter2] = app(CurrentTenant::class)->run($tenant, function () use ($tenant, $branch) {
            return [
                Counter::create([
                    'tenant_id' => $tenant->id,
                    'branch_id' => $branch->id,
                    'code' => 'C-01',
                    'name' => 'Counter 1',
                    'type' => 'pos',
                    'status' => 'closed',
                    'is_active' => true,
                ]),
                Counter::create([
                    'tenant_id' => $tenant->id,
                    'branch_id' => $branch->id,
                    'code' => 'C-02',
                    'name' => 'Counter 2',
                    'type' => 'pos',
                    'status' => 'closed',
                    'is_active' => true,
                ]),
            ];
        });

        app(CurrentTenant::class)->set($tenant);
        $sessionCtx = ['active_tenant_id' => $tenant->id, 'active_branch_id' => $branch->id];

        // Cashier A opens Counter 1
        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->post("/counters/{$counter1->id}/open-session", [
                'opening_float' => 1500.00,
                'shift' => 'morning',
            ])
            ->assertSessionHas('success');

        // Re-opening SAME Counter 1 must fail
        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->post("/counters/{$counter1->id}/open-session", [
                'opening_float' => 500.00,
                'shift' => 'morning',
            ])
            ->assertSessionHas('error');

        // Opening SECOND Counter 2 must fail
        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->post("/counters/{$counter2->id}/open-session", [
                'opening_float' => 500.00,
            ])
            ->assertSessionHas('error');

        // Auto-open while shift already active must also fail
        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->post('/cashier/shift/auto-open', [
                'opening_float' => 500.00,
            ])
            ->assertSessionHas('error');

        // Cashier B opening occupied Counter 1 must fail
        $this->actingAs($cashierB)
            ->withSession($sessionCtx)
            ->post("/counters/{$counter1->id}/open-session", [
                'opening_float' => 500.00,
            ])
            ->assertSessionHas('error');

        $this->assertSame(
            1,
            CounterSession::query()->where('tenant_id', $tenant->id)->where('status', 'open')->count()
        );

        // Cashier A can now access Cashier Dashboard & POS with active session
        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->get('/cashier/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Cashier/Dashboard')
                ->where('activeCounter.code', 'C-01')
                ->where('activeSession.opening_float', 1500)
            );

        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->get('/pos')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Pos/Index')
                ->where('activeCounter.code', 'C-01')
                ->where('activeSession.opening_float', 1500)
            );

        $this->actingAs($cashierA)
            ->withSession($sessionCtx)
            ->get('/counters')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Counters/Index')
                ->where('isCashier', true)
                ->where('counters.0.code', 'C-01')
                ->where('counters.0.current_session.opening_float', 1500)
            );
    }

    public function test_cashier_with_open_shift_on_another_branch_can_view_and_close_active_shift_without_deadlock(): void
    {
        $provisioning = app(TenantProvisioningService::class);
        $owner = User::factory()->create(['account_type' => 'admin']);
        $tenant = $provisioning->createTenantForUser($owner, [
            'name' => 'Cross Branch Shift Pharmacy',
            'plan_key' => 'growth',
        ]);
        $branchA = $tenant->branches()->firstOrFail();
        app(CurrentTenant::class)->set($tenant, $branchA);

        $branchB = \App\Models\Branch::query()->create([
            'tenant_id' => $tenant->id,
            'name' => 'Dhanmondi 27 Care Point',
            'code' => 'DHN',
            'is_active' => true,
        ]);

        $counterA = Counter::query()->create([
            'tenant_id' => $tenant->id,
            'branch_id' => $branchA->id,
            'code' => 'C-02',
            'name' => 'Banani Counter 2',
            'status' => 'closed',
            'is_active' => true,
        ]);

        Counter::query()->create([
            'tenant_id' => $tenant->id,
            'branch_id' => $branchB->id,
            'code' => 'C-05',
            'name' => 'Dhanmondi Main Billing',
            'status' => 'closed',
            'is_active' => true,
        ]);

        $cashier = $this->createCashier($owner, $tenant, $branchA, 'cross-cashier@test.local');
        DB::table('user_branches')->insert([
            'user_id' => $cashier->id,
            'branch_id' => $branchB->id,
        ]);

        // Cashier opens C-02 on Branch A
        $this->actingAs($cashier)
            ->withSession(['active_tenant_id' => $tenant->id, 'active_branch_id' => $branchA->id])
            ->post("/counters/{$counterA->id}/open-session", [
                'opening_float' => 2000.00,
                'shift' => 'morning',
            ])
            ->assertRedirect();

        // Session active_branch_id switches to Branch B (the screenshot scenario)
        $staleBranchSession = ['active_tenant_id' => $tenant->id, 'active_branch_id' => $branchB->id];

        $this->actingAs($cashier)
            ->withSession($staleBranchSession)
            ->get('/counters')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Counters/Index')
                ->where('isCashier', true)
                ->has('counters', 1)
                ->where('counters.0.code', 'C-02')
                ->where('counters.0.branch_name', $branchA->name)
                ->where('counters.0.current_session.opening_float', 2000)
                ->where('branchName', $branchA->name)
            );

        $this->actingAs($cashier)
            ->withSession($staleBranchSession)
            ->get('/cashier/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Cashier/Dashboard')
                ->where('activeCounter.code', 'C-02')
                ->where('activeSession.opening_float', 2000)
                ->where('branchName', $branchA->name)
            );

        $this->actingAs($cashier)
            ->withSession($staleBranchSession)
            ->get('/pos')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Pos/Index')
                ->where('activeCounter.code', 'C-02')
                ->where('activeSession.opening_float', 2000)
                ->where('branchName', $branchA->name)
            );

        // Cashier can close C-02 directly without branch deadlock
        $this->actingAs($cashier)
            ->withSession($staleBranchSession)
            ->post("/counters/{$counterA->id}/close-session", [
                'closing_cash_counted' => 2000.00,
            ])
            ->assertSessionHas('success');

        $this->assertSame(
            0,
            CounterSession::query()->where('tenant_id', $tenant->id)->where('status', 'open')->count()
        );
    }
}

