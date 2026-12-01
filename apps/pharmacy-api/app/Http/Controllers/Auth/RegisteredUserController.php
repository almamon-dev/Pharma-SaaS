<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Tenancy\RegisterBusiness;
use App\Http\Controllers\Controller;
use App\Http\Middleware\IdentifyTenantFromDomain;
use App\Models\SaasPlan;
use App\Models\SubscriptionQuotation;
use App\Models\TenantDomain;
use App\Services\TenantProvisioningService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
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
        TenantProvisioningService $provisioning,
    ): RedirectResponse {
        if (
            $request->attributes->get(IdentifyTenantFromDomain::ADMIN_ATTRIBUTE)
            || $request->attributes->has(IdentifyTenantFromDomain::REQUEST_ATTRIBUTE)
        ) {
            abort(404);
        }

        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:150'],
            'domain' => ['nullable', 'string', 'max:253'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'plan' => ['nullable', 'string', 'exists:saas_plans,key'],
            'quotation' => ['nullable', 'string', 'max:40'],
        ]);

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

        if ($matchedQuotations->isNotEmpty()) {
            return redirect()
                ->route('plans.index')
                ->with('success', "স্বাগতম! \"{$provisioned['tenant']->name}\" তৈরি হয়েছে এবং আপনার কাস্টম কোটেশনটি নিচে যুক্ত করা হয়েছে।");
        }

        $selectedPlanKey = $validated['plan'] ?? $request->query('plan');

        if (! empty($selectedPlanKey)) {
            $plan = SaasPlan::query()->where('key', $selectedPlanKey)->first();
            if ($plan) {
                $provisioning->activateSubscriptionForAdmin(
                    admin: $provisioned['user'],
                    plan: $plan,
                    billingCycle: 'monthly',
                    paymentMethod: 'trial',
                    primaryTenant: $provisioned['tenant'],
                );

                return redirect()
                    ->route('dashboard')
                    ->with('success', "স্বাগতম! \"{$provisioned['tenant']->name}\"-এর জন্য {$plan->name} প্ল্যানের ১৪ দিনের ফ্রি ট্রায়াল সক্রিয় হয়েছে! সকল ফিচার আনলক করা আছে।");
            }
        }

        return redirect()
            ->route('plans.index')
            ->with('success', "Business \"{$provisioned['tenant']->name}\" created! Now choose a subscription plan below.");
    }
}
