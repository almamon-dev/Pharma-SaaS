<?php

namespace Tests\Feature;

use App\Exceptions\AiTokenLimitException;
use App\Models\AiTokenQuota;
use App\Models\Tenant;
use App\Models\User;
use App\Services\AiTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AiTokenManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_super_admin_can_view_and_update_company_ai_token_limits(): void
    {
        $superAdmin = User::factory()->create([
            'is_super_admin' => true,
            'account_type' => 'super_admin',
            'status' => 'active',
        ]);

        $owner = User::factory()->create([
            'is_super_admin' => false,
            'account_type' => 'admin',
            'status' => 'active',
        ]);

        $tenant = Tenant::create([
            'owner_id' => $owner->id,
            'name' => 'Alpha Pharma',
            'slug' => 'alpha-pharma',
            'status' => 'active',
        ]);

        $this->actingAs($superAdmin)
            ->get('http://admin.localhost/admin/ai-tokens')
            ->assertOk();

        $this->actingAs($superAdmin)
            ->put("http://admin.localhost/admin/ai-tokens/{$tenant->id}", [
                'is_enabled' => true,
                'daily_token_limit' => 10000,
                'weekly_token_limit' => 50000,
                'monthly_token_limit' => 150000,
                'note' => 'Starter AI quota',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('ai_token_quotas', [
            'tenant_id' => $tenant->id,
            'is_enabled' => true,
            'daily_token_limit' => 10000,
            'weekly_token_limit' => 50000,
            'monthly_token_limit' => 150000,
        ]);
    }

    public function test_daily_and_weekly_token_limits_enforce_quota_per_company(): void
    {
        $owner = User::factory()->create(['status' => 'active']);
        $tenant = Tenant::create([
            'owner_id' => $owner->id,
            'name' => 'Beta Pharma',
            'slug' => 'beta-pharma',
            'status' => 'active',
        ]);

        $service = app(AiTokenService::class);

        AiTokenQuota::create([
            'tenant_id' => $tenant->id,
            'is_enabled' => true,
            'daily_token_limit' => 1000,
            'weekly_token_limit' => 2500,
            'monthly_token_limit' => 10000,
        ]);

        // Under daily limit -> passes
        $service->recordUsage($tenant, $owner, 'prescription_scan', 'gemini', 'gemini-3.5-flash', 400, 200, 600);
        $service->assertCanUse($tenant);

        // Hit daily limit -> throws
        $service->recordUsage($tenant, $owner, 'prescription_scan', 'gemini', 'gemini-3.5-flash', 300, 150, 450);

        $this->expectException(AiTokenLimitException::class);
        $service->assertCanUse($tenant);
    }

    public function test_disabled_ai_access_blocks_company(): void
    {
        $owner = User::factory()->create(['status' => 'active']);
        $tenant = Tenant::create([
            'owner_id' => $owner->id,
            'name' => 'Gamma Pharma',
            'slug' => 'gamma-pharma',
            'status' => 'active',
        ]);

        AiTokenQuota::create([
            'tenant_id' => $tenant->id,
            'is_enabled' => false,
            'daily_token_limit' => 50000,
            'weekly_token_limit' => 250000,
        ]);

        $this->expectException(AiTokenLimitException::class);
        app(AiTokenService::class)->assertCanUse($tenant);
    }
}

