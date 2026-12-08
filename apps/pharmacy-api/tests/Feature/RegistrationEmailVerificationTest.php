<?php

namespace Tests\Feature;

use App\Models\SaasPlan;
use App\Models\User;
use App\Notifications\Auth\RegistrationConfirmedNotification;
use App\Notifications\Auth\VerifyRegistrationEmailNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class RegistrationEmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_sends_verification_link_and_redirects_to_verify_notice(): void
    {
        Notification::fake();

        $response = $this->post('/register', [
            'business_name' => 'GreenCare Pharmacy',
            'name' => 'Tariqul Islam',
            'email' => 'tariq@greencare.test',
            'phone' => '01711000111',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ]);

        $response->assertRedirect(route('verification.notice'));

        $user = User::where('email', 'tariq@greencare.test')->firstOrFail();
        $this->assertNull($user->email_verified_at);

        Notification::assertSentTo($user, VerifyRegistrationEmailNotification::class);

        // Unverified users cannot access plans or dashboard
        $this->actingAs($user)
            ->get(route('plans.index'))
            ->assertRedirect(route('verification.notice'));
    }

    public function test_signed_verification_link_activates_selected_plan_trial_and_sends_confirmation_email(): void
    {
        Notification::fake();

        $plan = SaasPlan::query()->create([
            'key' => 'starter-trial',
            'name' => 'Starter',
            'monthly_price' => 999,
            'annual_price' => 9990,
            'trial_days' => 14,
            'max_pharmacies' => 1,
            'max_branches' => 1,
            'max_users' => 5,
            'max_medicines' => 5000,
            'is_active' => true,
            'is_public' => true,
        ]);

        $this->post('/register', [
            'business_name' => 'Al-Shifa Pharma',
            'name' => 'Nadia Karim',
            'email' => 'nadia@alshifa.test',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
            'plan' => $plan->key,
        ])->assertRedirect(route('verification.notice'));

        $user = User::where('email', 'nadia@alshifa.test')->firstOrFail();

        $signedUrl = URL::temporarySignedRoute(
            'verification.verify',
            Carbon::now()->addMinutes((int) Config::get('auth.verification.expire', 60)),
            [
                'id' => $user->id,
                'hash' => sha1($user->getEmailForVerification()),
            ]
        );

        $this->actingAs($user)
            ->get($signedUrl)
            ->assertRedirect(route('dashboard'));

        $this->assertNotNull($user->fresh()->email_verified_at);
        Notification::assertSentTo($user, RegistrationConfirmedNotification::class, function (RegistrationConfirmedNotification $notification) use ($user): bool {
            $html = $notification->toMail($user)->render();

            return str_contains($html, 'Starter')
                && str_contains($html, '14-Day Free Trial Active')
                && str_contains($html, 'Al-Shifa Pharma');
        });
    }

    public function test_signed_verification_link_without_plan_redirects_to_plans_and_sends_confirmation_email(): void
    {
        Notification::fake();

        $this->post('/register', [
            'business_name' => 'City Medico',
            'name' => 'Kamal Hasan',
            'email' => 'kamal@citymedico.test',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])->assertRedirect(route('verification.notice'));

        $user = User::where('email', 'kamal@citymedico.test')->firstOrFail();

        $signedUrl = URL::temporarySignedRoute(
            'verification.verify',
            Carbon::now()->addMinutes((int) Config::get('auth.verification.expire', 60)),
            [
                'id' => $user->id,
                'hash' => sha1($user->getEmailForVerification()),
            ]
        );

        $this->actingAs($user)
            ->get($signedUrl)
            ->assertRedirect(route('plans.index'));

        $this->assertNotNull($user->fresh()->email_verified_at);
        Notification::assertSentTo($user, RegistrationConfirmedNotification::class, function (RegistrationConfirmedNotification $notification) use ($user): bool {
            $html = $notification->toMail($user)->render();

            return str_contains($html, 'Email Verified')
                && str_contains($html, 'City Medico');
        });
    }

    public function test_resend_verification_notification_sends_new_link(): void
    {
        Notification::fake();

        $this->post('/register', [
            'business_name' => 'CarePlus Pharmacy',
            'name' => 'Sadia Rahman',
            'email' => 'sadia@careplus.test',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ]);

        $user = User::where('email', 'sadia@careplus.test')->firstOrFail();

        $this->actingAs($user)
            ->post(route('verification.send'))
            ->assertSessionHas('status', 'verification-link-sent');

        Notification::assertSentToTimes($user, VerifyRegistrationEmailNotification::class, 2);
    }
}
