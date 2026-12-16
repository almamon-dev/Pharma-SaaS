<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Middleware\IdentifyTenantFromDomain;
use App\Models\SaasPlan;
use App\Models\Tenant;
use App\Models\User;
use App\Notifications\Auth\RegistrationConfirmedNotification;
use App\Notifications\Auth\VerifyRegistrationEmailNotification;
use App\Services\TenantProvisioningService;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class EmailVerificationController extends Controller
{
    public static function sendVerificationLink(User $user, string $businessName = ''): void
    {
        try {
            $user->notify(new VerifyRegistrationEmailNotification($businessName));
        } catch (\Throwable $e) {
            Log::warning('Failed to send registration verification email: '.$e->getMessage(), [
                'user_id' => $user->id,
                'email' => $user->email,
            ]);
        }
    }

    public function notice(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return $this->redirectAfterVerification($request, $user);
        }

        return Inertia::render('Auth/VerifyEmail', [
            'email' => $user->email,
            'status' => session('status'),
        ]);
    }

    public function verifyLink(Request $request, int $id, string $hash): RedirectResponse
    {
        $user = User::query()->findOrFail($id);

        if (! hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            abort(403, 'Invalid verification link.');
        }

        $justVerified = false;
        if (! $user->hasVerifiedEmail()) {
            if ($user->markEmailAsVerified()) {
                event(new Verified($user));
            }
            $justVerified = true;
        }

        if ($request->user() && $request->user()->id === $user->id) {
            return $this->redirectAfterVerification($request, $user, $justVerified);
        }

        if ($justVerified) {
            $this->activatePendingTrialIfPresent($request, $user);
            $this->sendConfirmedOrTrialEmail($user);
        }

        $isSubdomainPortal = (bool) $request->attributes->get(IdentifyTenantFromDomain::ADMIN_ATTRIBUTE)
            || $request->attributes->has(IdentifyTenantFromDomain::REQUEST_ATTRIBUTE);

        return redirect()
            ->route($isSubdomainPortal ? 'login' : 'workspace.signin')
            ->with('success', 'Email verified and confirmed! Please sign in to access your pharmacy workspace.');
    }

    public function resend(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return $this->redirectAfterVerification($request, $user);
        }

        $tenantName = (string) ($user->currentTenant?->name ?? '');
        self::sendVerificationLink($user, $tenantName);

        return back()->with('status', 'verification-link-sent');
    }

    private function sendConfirmedOrTrialEmail(User $user): void
    {
        $tenant = $user->current_tenant_id
            ? Tenant::query()->find($user->current_tenant_id)
            : $user->ownedTenants()->orderBy('id')->first();

        $businessName = (string) ($tenant?->name ?? '');
        $subscription = $user->activeSubscription()->with('plan')->first();

        $planName = $subscription?->plan?->name;
        $trialDays = (int) ($subscription?->plan?->trial_days ?: 14);
        $trialEndsAt = $subscription?->trial_ends_at?->format('d M Y');

        try {
            $user->notify(new RegistrationConfirmedNotification(
                businessName: $businessName,
                planName: $planName,
                trialDays: $trialDays,
                trialEndsAt: $trialEndsAt,
            ));
        } catch (\Throwable $e) {
            Log::warning('Failed to send registration/trial confirmation email: '.$e->getMessage(), [
                'user_id' => $user->id,
                'email' => $user->email,
            ]);
        }
    }

    private function activatePendingTrialIfPresent(Request $request, User $user): ?SaasPlan
    {
        $tenant = $user->current_tenant_id
            ? Tenant::query()->find($user->current_tenant_id)
            : $user->ownedTenants()->orderBy('id')->first();

        $pendingPlanKey = $request->session()->pull('pending_registration_plan')
            ?: ($tenant?->settings['pending_trial_plan_key'] ?? null);

        if (empty($pendingPlanKey) || ! $tenant) {
            return null;
        }

        $plan = SaasPlan::query()->where('key', $pendingPlanKey)->first();
        if (! $plan || $user->hasUsableSubscription()) {
            return null;
        }

        app(TenantProvisioningService::class)->activateSubscriptionForAdmin(
            admin: $user,
            plan: $plan,
            billingCycle: 'monthly',
            paymentMethod: 'trial',
            primaryTenant: $tenant,
        );

        $settings = $tenant->settings ?? [];
        if (array_key_exists('pending_trial_plan_key', $settings)) {
            unset($settings['pending_trial_plan_key']);
            $tenant->update(['settings' => $settings]);
        }

        return $plan;
    }

    private function redirectAfterVerification(Request $request, User $user, bool $justVerified = false): RedirectResponse
    {
        $tenant = $user->current_tenant_id
            ? Tenant::query()->find($user->current_tenant_id)
            : $user->ownedTenants()->orderBy('id')->first();

        $hasMatchedQuotation = (bool) $request->session()->pull('pending_registration_quotation', false);

        if ($hasMatchedQuotation) {
            if ($justVerified) {
                $this->sendConfirmedOrTrialEmail($user);
            }

            return redirect()
                ->route('plans.index')
                ->with('success', 'ইমেইল ভেরিফাই ও কনফার্ম হয়েছে! আপনার কাস্টম কোটেশনটি নিচে যুক্ত করা হয়েছে।');
        }

        $activatedPlan = $this->activatePendingTrialIfPresent($request, $user);
        if ($activatedPlan && $tenant) {
            if ($justVerified) {
                $this->sendConfirmedOrTrialEmail($user);
            }

            return redirect()
                ->route('dashboard')
                ->with('success', "ইমেইল ভেরিফাই ও কনফার্ম হয়েছে! \"{$tenant->name}\"-এর জন্য {$activatedPlan->name} প্ল্যানের ১৪ দিনের ফ্রি ট্রায়াল সক্রিয় হয়েছে।");
        }

        if ($justVerified) {
            $this->sendConfirmedOrTrialEmail($user);
        }

        return redirect()
            ->route($user->hasUsableSubscription() ? 'dashboard' : 'plans.index')
            ->with('success', 'ইমেইল ভেরিফাই ও কনফার্মেশন সম্পন্ন হয়েছে!');
    }
}
