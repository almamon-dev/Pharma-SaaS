<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Tenancy\RegisterBusiness;
use App\Http\Controllers\Controller;
use App\Http\Middleware\IdentifyTenantFromDomain;
use App\Models\SaasPlan;
use App\Models\SubscriptionQuotation;
use App\Models\TenantDomain;
use App\Services\Security\TrialSecurityGuard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function create(Request $request): Response
    {
        if (
            $request->attributes->get(IdentifyTenantFromDomain::ADMIN_ATTRIBUTE)
            || $request->attributes->has(IdentifyTenantFromDomain::REQUEST_ATTRIBUTE)
        ) {
            abort(404);
        }

        $planKey = $request->query('plan');
        $plan = $planKey ? SaasPlan::query()->where('key', $planKey)->where('is_active', true)->first() : null;

        $quotationCode = $request->query('quotation');
        $quotation = $quotationCode
            ? SubscriptionQuotation::query()
                ->where('quotation_number', $quotationCode)
                ->where('status', 'sent')
                ->with('plan:id,name,key')
                ->first()
            : null;

        return Inertia::render('Auth/Register', [
            'initialPlan' => $plan ? [
                'key' => $plan->key,
                'name' => $plan->name,
                'name_bn' => $plan->name_bn,
                'trial_days' => $plan->trial_days ?: 14,
                'monthly_price' => $plan->monthly_price,
            ] : null,
            'initialQuotation' => $quotation && $quotation->isActionable() ? [
                'quotation_number' => $quotation->quotation_number,
                'title' => $quotation->title,
                'plan_name' => $quotation->plan?->name ?? 'Custom Plan',
                'billing_cycle' => $quotation->billing_cycle,
                'base_price' => (float) $quotation->base_price,
                'discount_percent' => (float) $quotation->discount_percent,
                'yearly_free_months' => (int) $quotation->yearly_free_months,
                'final_price' => (float) $quotation->final_price,
                'currency_code' => $quotation->currency_code ?: 'BDT',
                'prospect_name' => $quotation->prospect_name,
                'prospect_email' => $quotation->prospect_email,
                'prospect_phone' => $quotation->prospect_phone,
                'valid_until' => $quotation->valid_until?->format('d M Y'),
            ] : null,
        ]);
    }

    public function store(
        Request $request,
        RegisterBusiness $registerBusiness,
        TrialSecurityGuard $trialGuard,
    ): RedirectResponse {
        if (
            $request->attributes->get(IdentifyTenantFromDomain::ADMIN_ATTRIBUTE)
            || $request->attributes->has(IdentifyTenantFromDomain::REQUEST_ATTRIBUTE)
        ) {
            abort(404);
        }

        // Silent honeypot check against automated bot signups
        if ($request->filled('website_url')) {
            abort(422, 'Invalid registration submission.');
        }

        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:150'],
            'domain' => ['nullable', 'string', 'max:253'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
            'plan' => ['nullable', 'string', Rule::exists('saas_plans', 'key')->where('is_active', true)->where('is_public', true)],
            'quotation' => ['nullable', 'string', 'max:40'],
        ]);

        if ($trialGuard->isDisposableEmail($validated['email'])) {
            throw ValidationException::withMessages([
                'email' => 'Disposable or temporary email addresses cannot be used for a free trial. Please use your business or personal email.',
            ]);
        }

        if ($trialGuard->hasPhoneUsedTrial($validated['phone'] ?? null)) {
            throw ValidationException::withMessages([
                'phone' => 'This phone number is already associated with an existing free trial. Please sign in to your workspace.',
            ]);
        }

        $validated['domain'] = TenantDomain::validateForAssignment($validated['domain'] ?? null);

        $provisioned = $registerBusiness->execute($validated);

        Auth::login($provisioned['user']);

        $request->session()->regenerate();
        session([
            'active_tenant_id' => $provisioned['tenant']->id,
            'active_branch_id' => $provisioned['branch']->id,
        ]);

        $quotationCode = $validated['quotation'] ?? $request->query('quotation');
        $matchedQuotations = SubscriptionQuotation::query()
            ->where('status', 'sent')
            ->where(function ($q) use ($quotationCode, $validated): void {
                $q->whereRaw('LOWER(prospect_email) = ?', [strtolower($validated['email'])]);
                if (! empty($quotationCode)) {
                    $q->orWhere('quotation_number', $quotationCode);
                }
            })
            ->get();

        foreach ($matchedQuotations as $matchedQuotation) {
            $matchedQuotation->update([
                'subscriber_user_id' => $provisioned['user']->id,
                'tenant_id' => $matchedQuotation->tenant_id ?? $provisioned['tenant']->id,
            ]);
        }

        $selectedPlanKey = $validated['plan'] ?? $request->query('plan');
        if (! empty($selectedPlanKey)) {
            $tenantSettings = $provisioned['tenant']->settings ?? [];
            $tenantSettings['pending_trial_plan_key'] = $selectedPlanKey;
            $provisioned['tenant']->update(['settings' => $tenantSettings]);
        }

        session([
            'pending_registration_plan' => ! empty($selectedPlanKey) ? $selectedPlanKey : null,
            'pending_registration_quotation' => $matchedQuotations->isNotEmpty(),
        ]);

        EmailVerificationController::sendVerificationLink(
            user: $provisioned['user'],
            businessName: $provisioned['tenant']->name,
        );

        return redirect()
            ->route('verification.notice')
            ->with('status', 'verification-link-sent');
    }
}
