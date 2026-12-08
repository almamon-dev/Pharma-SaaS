<?php

namespace Tests\Feature;

use App\Models\SaasPlan;
use App\Models\Tenant;
use App\Models\User;
use App\Services\TenantProvisioningService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OnboardingSetupTest extends TestCase
{
    use RefreshDatabase;

    public function test_subscriber_admin_can_submit_onboarding_setup(): void
    {
        $plan = SaasPlan::query()->create([
            'key' => 'growth-test',
            'name' => 'Growth',
            'monthly_price' => 1999,
            'annual_price' => 19990,
            'trial_days' => 14,
            'max_pharmacies' => 3,
            'max_branches' => 5,
            'max_users' => 25,
            'max_medicines' => 20000,
            'is_active' => true,
            'is_public' => true,
        ]);

        $user = User::factory()->create([
            'account_type' => 'admin',
            'email_verified_at' => now(),
        ]);

        $provisioning = app(TenantProvisioningService::class);
        $tenant = $provisioning->createTenantForUser($user, ['name' => 'XYZ Trading Ltd.']);
        $provisioning->activateSubscriptionForAdmin($user, $plan, 'monthly', 'trial', $tenant);

        $response = $this->actingAs($user)
            ->withSession(['active_tenant_id' => $tenant->id])
            ->post(route('onboarding.setup'), [
                'business_size' => 'large',
                'active_roles' => ['co_admin', 'manager', 'pharmacist', 'salesman', 'cashier'],
                'features' => ['pos', 'counters', 'credit_ledger', 'approvals', 'batch_expiry', 'multi_branch'],
                'license_number' => null,
                'city' => null,
                'low_stock_alert_days' => 30,
            ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertTrue((bool) ($tenant->fresh()->settings['onboarding_completed'] ?? false));
    }
}
