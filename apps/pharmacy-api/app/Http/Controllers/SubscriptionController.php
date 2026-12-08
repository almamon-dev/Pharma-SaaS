<?php

namespace App\Http\Controllers;

use App\Models\Module;
use App\Models\SaasPlan;
use App\Models\SubscriptionLedger;
use App\Models\SubscriptionQuotation;
use App\Models\Tenant;
use App\Models\TenantModule;
use App\Models\TenantSubscription;
use App\Notifications\Auth\RegistrationConfirmedNotification;
use App\Services\Security\TrialSecurityGuard;
use App\Services\TenantProvisioningService;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionController extends Controller
{
    public function plans(Request $request): Response
    {
        $user = $request->user();
        $subscriberAdmin = $user->effectiveSubscriberAdmin() ?? $user;
        $businessName = $user->currentTenant?->name
            ?? $subscriberAdmin->ownedTenants()->orderBy('id')->value('name')
            ?? 'Your Business';

        $plans = SaasPlan::query()
            ->where('is_active', true)
            ->where('is_public', true)
            ->with('modules:id,key,name')
            ->orderBy('sort_order')
            ->get();

        $quotations = $this->quotationsForSubscriber($subscriberAdmin->id);
        $availableModules = Module::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'key', 'name']);

        return Inertia::render('Plans/Index', [
            'plans' => $plans,
            'businessName' => $businessName,
            'isAdminOwner' => $user->isSubscriberAdmin(),
            'usage' => $subscriberAdmin->subscriptionUsage(),
            'selectedPlanKey' => $request->query('plan'),
            'quotations' => $quotations,
            'availableModules' => $availableModules,
        ]);
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $subscriberAdmin = $user->effectiveSubscriberAdmin() ?? $user;
        $tenantIds = Tenant::query()->where('owner_id', $subscriberAdmin->id)->pluck('id');

        $subscriptions = $subscriberAdmin->subscriptions()
            ->with(['plan:id,name,key', 'tenant:id,name'])
            ->latest('id')
            ->get()
            ->map(fn ($sub) => [
                'id' => $sub->id,
                'transaction_ref' => $sub->transaction_ref ?? '-',
                'tenant_name' => $sub->tenant?->name ?? 'Business',
                'plan_name' => $sub->plan?->name ?? 'Plan',
                'plan_key' => $sub->plan?->key ?? '',
                'billing_cycle' => $sub->billing_cycle,
                'status' => $sub->status,
                'amount' => $sub->recurringAmount(),
                'payment_method' => $sub->payment_method ?? 'trial',
                'starts_at' => $sub->current_period_starts_at?->format('d M Y'),
                'ends_at' => ($sub->trial_ends_at ?? $sub->current_period_ends_at)?->format('d M Y'),
            ]);

        $ledgers = $tenantIds->isEmpty()
            ? []
            : SubscriptionLedger::query()
                ->whereIn('tenant_id', $tenantIds)
                ->with(['tenant:id,name', 'actor:id,name'])
                ->latest('id')
                ->limit(25)
                ->get()
                ->map(fn (SubscriptionLedger $entry) => [
                    'id' => $entry->id,
                    'event' => $entry->event,
                    'tenant_name' => $entry->tenant?->name ?? 'Tenant',
                    'actor_name' => $entry->actor?->name ?? 'System',
                    'idempotency_key' => $entry->idempotency_key,
                    'created_at' => $entry->created_at?->format('d M Y H:i'),
                ]);

        $quotations = $this->quotationsForSubscriber($subscriberAdmin->id);
        $availableModules = Module::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'key', 'name']);

        return Inertia::render('Subscription/Index', [
            'subscriptions' => $subscriptions,
            'ledgers' => $ledgers,
            'isAdminOwner' => $user->isSubscriberAdmin(),
            'usage' => $subscriberAdmin->subscriptionUsage(),
            'quotations' => $quotations,
            'availableModules' => $availableModules,
        ]);
    }

    public function store(Request $request, TenantProvisioningService $provisioning, TrialSecurityGuard $trialGuard): RedirectResponse
    {
        $user = $request->user();

        if (! $user->isSubscriberAdmin() && ! $user->isSuperAdmin()) {
            abort(403, 'Only a Business Admin can purchase or change a subscription plan.');
        }

        $validated = $request->validate([
            'plan_key' => ['required', 'string', Rule::exists('saas_plans', 'key')->where('is_active', true)],
            'billing_cycle' => ['required', Rule::in(['monthly', 'annual', 'yearly'])],
            'payment_method' => ['required', Rule::in(['trial', 'card', 'bkash', 'bank_transfer'])],
        ]);

        if ($validated['payment_method'] === 'trial' && $trialGuard->hasUsedFreeTrial($user)) {
            return back()->with('error', 'Your account has already used its 14-day free trial. Please choose Card, bKash, or Bank Transfer to subscribe.');
        }

        $plan = SaasPlan::query()->where('key', $validated['plan_key'])->firstOrFail();
        $usage = $user->subscriptionUsage();

        if ($usage['tenants'] > $plan->max_pharmacies) {
            return back()->with('error', "You currently operate {$usage['tenants']} pharmacy businesses, which exceeds {$plan->name}'s limit of {$plan->max_pharmacies}.");
        }
        if ($usage['branches'] > $plan->max_branches) {
            return back()->with('error', "You currently operate {$usage['branches']} branches, which exceeds {$plan->name}'s limit of {$plan->max_branches}.");
        }

        $subscription = $provisioning->activateSubscriptionForAdmin(
            admin: $user,
            plan: $plan,
            billingCycle: $validated['billing_cycle'],
            paymentMethod: $validated['payment_method'],
        );

        if ($validated['payment_method'] === 'trial') {
            $tenant = $user->currentTenant ?? $user->ownedTenants()->orderBy('id')->first();
            try {
                $user->notify(new RegistrationConfirmedNotification(
                    businessName: (string) ($tenant?->name ?? ''),
                    planName: $plan->name,
                    trialDays: (int) ($plan->trial_days ?: 14),
                    trialEndsAt: $subscription->trial_ends_at?->format('d M Y'),
                ));
            } catch (\Throwable) {
                // Non-blocking notification failure
            }
        }

        $actionLabel = $validated['payment_method'] === 'trial'
            ? "{$plan->trial_days}-day free trial activated"
            : 'Subscription purchased & activated';

        if ($user->ownedTenants()->doesntExist()) {
            return redirect()->route('tenants.index')
                ->with('success', "{$actionLabel} on {$plan->name}. Add your first business workspace below.");
        }

        return redirect()->route('dashboard')
            ->with('success', "{$actionLabel} on {$plan->name}. Your business workspace is active!");
    }

    public function acceptQuotation(
        Request $request,
        SubscriptionQuotation $quotation,
        TenantProvisioningService $provisioning
    ): RedirectResponse {
        $user = $request->user();
        $subscriberAdmin = $user->effectiveSubscriberAdmin() ?? $user;

        if (! $user->isSubscriberAdmin() && ! $user->isSuperAdmin()) {
            abort(403, 'Only a Business Owner can accept a custom quotation.');
        }

        if ((int) $quotation->subscriber_user_id !== (int) $subscriberAdmin->id && ! $user->isSuperAdmin()) {
            abort(403, 'You do not have access to this quotation.');
        }

        if (! $quotation->isActionable()) {
            return back()->with('error', 'This quotation is no longer active or has expired.');
        }

        if ($quotation->tenant === null && $subscriberAdmin->ownedTenants()->doesntExist()) {
            return redirect()->route('tenants.index')
                ->with('error', "Create your business workspace first, then accept quotation {$quotation->quotation_number}.");
        }

        $plan = $quotation->plan
            ?? SaasPlan::query()->where('is_active', true)->orderByDesc('monthly_price')->firstOrFail();

        DB::transaction(function () use ($quotation, $subscriberAdmin, $plan, $provisioning): void {
            $subscription = $provisioning->activateSubscriptionForAdmin(
                admin: $subscriberAdmin,
                plan: $plan,
                billingCycle: $quotation->billing_cycle,
                paymentMethod: 'quotation',
                primaryTenant: $quotation->tenant,
                forcedStatus: 'active',
            );

            $subscription->forceFill([
                'currency_code' => $quotation->currency_code ?: 'BDT',
                'unit_price' => $quotation->final_price,
                'discount_amount' => max(0, round((float) $quotation->base_price - (float) $quotation->final_price, 2)),
                'transaction_ref' => $quotation->quotation_number,
            ])->save();

            if (! empty($quotation->requested_module_keys)) {
                $requestedModules = Module::query()
                    ->whereIn('key', $quotation->requested_module_keys)
                    ->get();
                $targetTenants = $quotation->tenant
                    ? collect([$quotation->tenant])
                    : $subscriberAdmin->ownedTenants()->get();

                foreach ($targetTenants as $targetTenant) {
                    foreach ($requestedModules as $mod) {
                        TenantModule::query()->updateOrCreate(
                            ['tenant_id' => $targetTenant->id, 'module_id' => $mod->id],
                            ['is_enabled' => true, 'enabled_at' => now(), 'disabled_at' => null]
                        );
                    }
                }
            }

            $quotation->update([
                'status' => 'accepted',
                'responded_at' => now(),
            ]);
        });

        return redirect()->route('subscription.index')
            ->with('success', "Quotation {$quotation->quotation_number} accepted and activated!");
    }

    public function requestQuotation(Request $request): RedirectResponse
    {
        $user = $request->user();
        $subscriberAdmin = $user->effectiveSubscriberAdmin() ?? $user;

        if (! $user->isSubscriberAdmin() && ! $user->isSuperAdmin()) {
            abort(403, 'Only a Business Owner can request a custom quotation.');
        }

        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:160'],
            'billing_cycle' => ['required', Rule::in(['monthly', 'annual'])],
            'max_branches' => ['nullable', 'integer', 'min:1', 'max:999'],
            'max_users' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'requested_module_keys' => ['required', 'array', 'min:1'],
            'requested_module_keys.*' => ['string', 'max:60'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $tenant = $user->currentTenant ?? $subscriberAdmin->ownedTenants()->orderBy('id')->first();

        $quotation = SubscriptionQuotation::query()->create([
            'quotation_number' => 'QT-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
            'tenant_id' => $tenant?->id,
            'subscriber_user_id' => $subscriberAdmin->id,
            'prospect_name' => $tenant?->name ?? $subscriberAdmin->name,
            'prospect_email' => $subscriberAdmin->email,
            'title' => ! empty($validated['title'])
                ? trim($validated['title'])
                : (($tenant?->name ?? $subscriberAdmin->name).' — Custom Feature Request'),
            'billing_cycle' => $validated['billing_cycle'],
            'base_price' => 0,
            'discount_percent' => 0,
            'yearly_free_months' => 0,
            'final_price' => 0,
            'currency_code' => 'BDT',
            'max_branches' => $validated['max_branches'] ?? null,
            'max_users' => $validated['max_users'] ?? null,
            'requested_module_keys' => array_values(array_unique($validated['requested_module_keys'])),
            'notes' => ! empty($validated['notes']) ? trim($validated['notes']) : null,
            'status' => 'requested',
        ]);

        return back()->with('success', "Custom quote request {$quotation->quotation_number} sent to PharmaCore Admin!");
    }

    public function declineQuotation(Request $request, SubscriptionQuotation $quotation): RedirectResponse
    {
        $user = $request->user();
        $subscriberAdmin = $user->effectiveSubscriberAdmin() ?? $user;

        if (! $user->isSubscriberAdmin() && ! $user->isSuperAdmin()) {
            abort(403, 'Only a Business Owner can decline a custom quotation.');
        }

        if ((int) $quotation->subscriber_user_id !== (int) $subscriberAdmin->id && ! $user->isSuperAdmin()) {
            abort(403, 'You do not have access to this quotation.');
        }

        if ($quotation->status !== 'sent') {
            return back()->with('error', 'This quotation has already been processed.');
        }

        $quotation->update([
            'status' => 'declined',
            'responded_at' => now(),
        ]);

        return back()->with('success', "Quotation {$quotation->quotation_number} declined.");
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function quotationsForSubscriber(int $subscriberUserId): array
    {
        return SubscriptionQuotation::query()
            ->where('subscriber_user_id', $subscriberUserId)
            ->with(['tenant:id,name', 'plan:id,name,key'])
            ->orderByRaw("CASE WHEN status = 'sent' THEN 0 WHEN status = 'requested' THEN 1 ELSE 2 END")
            ->latest('id')
            ->limit(20)
            ->get()
            ->map(fn (SubscriptionQuotation $q) => [
                'id' => $q->id,
                'quotation_number' => $q->quotation_number,
                'tenant_name' => $q->tenant?->name ?? $q->prospect_name ?? 'Business',
                'plan_name' => $q->plan?->name ?? 'Custom Plan',
                'title' => $q->title,
                'billing_cycle' => $q->billing_cycle,
                'base_price' => (float) $q->base_price,
                'discount_percent' => (float) $q->discount_percent,
                'yearly_free_months' => (int) $q->yearly_free_months,
                'final_price' => (float) $q->final_price,
                'currency_code' => $q->currency_code ?: 'BDT',
                'max_pharmacies' => $q->max_pharmacies,
                'max_branches' => $q->max_branches,
                'max_users' => $q->max_users,
                'max_medicines' => $q->max_medicines,
                'requested_module_keys' => $q->requested_module_keys ?? [],
                'valid_until' => $q->valid_until?->format('d M Y'),
                'is_expired' => $q->status === 'sent' && $q->valid_until !== null && $q->valid_until->isPast(),
                'notes' => $q->notes,
                'status' => $q->status,
                'created_at' => $q->created_at?->format('d M Y'),
            ])
            ->all();
    }

    public function features(Request $request, TenantContext $tenantContext): Response
    {
        $tenant = $tenantContext->tenant();
        $user = $request->user();
        $subscriberAdmin = $user->effectiveSubscriberAdmin() ?? $user;

        $publicPlans = SaasPlan::query()
            ->where('is_active', true)
            ->where('is_public', true)
            ->with('modules:id,key,name')
            ->orderBy('sort_order')
            ->get(['id', 'name', 'key', 'monthly_price']);

        return Inertia::render('Features/Index', [
            'tenantFeatures' => $tenant?->featureCatalogStatus() ?? [],
            'plans' => $publicPlans,
            'usage' => $subscriberAdmin->subscriptionUsage(),
        ]);
    }
}
