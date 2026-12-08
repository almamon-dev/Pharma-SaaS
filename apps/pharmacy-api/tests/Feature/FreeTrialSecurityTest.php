<?php

namespace Tests\Feature;

use App\Models\SaasPlan;
use App\Models\Tenant;
use App\Models\TenantSubscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class FreeTrialSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_disposable_email_cannot_register_for_free_trial(): void
    {
        Notification::fake();

        $this->post('/register', [
            'business_name' => 'Temp Medico',
            'name' => 'Bot User',
            'email' => 'bot@mailinator.com',
            'phone' => '01711223344',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])->assertSessionHasErrors('email');

        $this->assertDatabaseMissing('users', ['email' => 'bot@mailinator.com']);
    }

    public function test_honeypot_blocks_automated_registration_bots(): void
    {
        $this->post('/register', [
            'business_name' => 'Bot Pharma',
            'name' => 'Spammer',
            'email' => 'spammer@example.com',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
            'website_url' => 'https://spam.example.com',
        ])->assertStatus(422);

        $this->assertDatabaseMissing('users', ['email' => 'spammer@example.com']);
    }

    public function test_weak_password_is_rejected_on_registration(): void
    {
        $this->post('/register', [
            'business_name' => 'Weak Pass Pharmacy',
            'name' => 'Test User',
            'email' => 'weak@pharmacy.test',
            'password' => 'simplepass',
            'password_confirmation' => 'simplepass',
        ])->assertSessionHasErrors('password');
    }

    public function test_duplicate_phone_number_cannot_claim_second_free_trial(): void
    {
        Notification::fake();

        $plan = SaasPlan::query()->create([
            'key' => 'starter',
            'name' => 'Starter',
            'monthly_price' => 499,
            'annual_price' => 4990,
            'trial_days' => 14,
            'max_pharmacies' => 1,
            'max_branches' => 1,
            'max_users' => 5,
            'max_medicines' => 5000,
            'is_active' => true,
            'is_public' => true,
        ]);

        $existingUser = User::factory()->create([
            'phone' => '+880 1711-998877',
            'account_type' => 'admin',
            'email_verified_at' => now(),
        ]);
        $tenant = Tenant::query()->create(['owner_id' => $existingUser->id, 'name' => 'First Pharmacy']);
        TenantSubscription::query()->create([
            'user_id' => $existingUser->id,
            'tenant_id' => $tenant->id,
            'saas_plan_id' => $plan->id,
            'billing_cycle' => 'monthly',
            'payment_method' => 'trial',
            'status' => 'trialing',
            'trial_ends_at' => now()->addDays(14),
            'current_period_starts_at' => now(),
            'current_period_ends_at' => now()->addDays(14),
        ]);

        $this->post('/register', [
            'business_name' => 'Second Pharmacy',
            'name' => 'Second Owner',
            'email' => 'second@pharmacy.test',
            'phone' => '8801711998877',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])->assertSessionHasErrors('phone');
    }

    public function test_user_who_already_used_free_trial_cannot_activate_another_trial(): void
    {
        $plan = SaasPlan::query()->create([
            'key' => 'starter',
            'name' => 'Starter',
            'monthly_price' => 499,
            'annual_price' => 4990,
            'trial_days' => 14,
            'max_pharmacies' => 1,
            'max_branches' => 1,
            'max_users' => 5,
            'max_medicines' => 5000,
            'is_active' => true,
            'is_public' => true,
        ]);

        $user = User::factory()->create([
            'account_type' => 'admin',
            'email_verified_at' => now(),
        ]);
        $tenant = Tenant::query()->create(['owner_id' => $user->id, 'name' => 'My Pharmacy']);

        TenantSubscription::query()->create([
            'user_id' => $user->id,
            'tenant_id' => $tenant->id,
            'saas_plan_id' => $plan->id,
            'billing_cycle' => 'monthly',
            'payment_method' => 'trial',
            'status' => 'expired',
            'trial_ends_at' => now()->subDay(),
            'current_period_starts_at' => now()->subDays(15),
            'current_period_ends_at' => now()->subDay(),
        ]);

        $this->actingAs($user)
            ->post(route('subscription.store'), [
                'plan_key' => 'starter',
                'billing_cycle' => 'monthly',
                'payment_method' => 'trial',
            ])
            ->assertSessionHas('error');

        $this->assertSame(1, TenantSubscription::query()->where('user_id', $user->id)->count());
    }
}
