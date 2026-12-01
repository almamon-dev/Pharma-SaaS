<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiTokenQuota;
use App\Models\AiTokenUsage;
use App\Models\AuditLog;
use App\Services\AiTokenService;
use App\Models\Branch;
use App\Models\DemoRole;
use App\Models\Module;
use App\Models\SaasPlan;
use App\Models\Scopes\TenantScope;
use App\Models\SubscriptionQuotation;
use App\Models\Tenant;
use App\Models\TenantSubscription;
use App\Models\User;
use App\Modules\Billing\Events\OverrideChanged;
use App\Modules\Billing\Models\Feature;
use App\Modules\Billing\Models\TenantOverride;
use App\Services\Commercial\SubscriptionService;
use App\Services\TenantProvisioningService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SuperAdminController extends Controller
{
    public function dashboard(): Response
    {
        $subscriberAdminsCount = User::query()
            ->where('is_super_admin', false)
            ->where('account_type', 'admin')
            ->count();

        $activeSubscriptionsCount = TenantSubscription::query()
            ->whereIn('status', ['active', 'trialing'])
            ->count();

        $monthlyRevenue = (float) TenantSubscription::query()
            ->where('status', 'active')
            ->get()
            ->sum(function (TenantSubscription $sub): float {
                $base = $sub->billing_cycle === 'annual'
                    ? $sub->recurringAmount() / 12
                    : $sub->recurringAmount();

                return round($base, 2);
            });

        $totalTenants = Tenant::query()->count();
        $totalBranches = Branch::withoutGlobalScope(TenantScope::class)->count();
        $totalEmployees = (int) DB::table('tenant_user')->where('is_active', true)->count();

        $recentSubscriptions = TenantSubscription::query()
            ->with(['subscriber:id,name,email', 'tenant:id,name', 'plan:id,name,key'])
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn (TenantSubscription $sub) => [
                'id' => $sub->id,
                'owner_name' => $sub->subscriber?->name ?? 'Subscriber',
                'owner_email' => $sub->subscriber?->email ?? '',
                'tenant_name' => $sub->tenant?->name ?? 'Business',
                'plan_name' => $sub->plan?->name ?? 'Plan',
                'billing_cycle' => $sub->billing_cycle,
                'status' => $sub->status,
                'amount' => $sub->recurringAmount(),
                'payment_method' => $sub->payment_method ?? 'trial',
                'ends_at' => ($sub->trial_ends_at ?? $sub->current_period_ends_at)?->format('d M Y') ?? '-',
            ]);

        $tenants = Tenant::query()
            ->with('owner:id,name,email')
            ->withCount([
                'branches' => fn ($q) => $q->withoutGlobalScope(TenantScope::class),
                'users',
            ])
            ->latest('id')
            ->limit(12)
            ->get()
            ->map(fn (Tenant $tenant) => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'owner_name' => $tenant->owner?->name ?? 'Admin',
                'city' => $tenant->city ?? '-',
                'branches_count' => $tenant->branches_count,
                'users_count' => $tenant->users_count,
                'status' => $tenant->status,
            ]);

        return Inertia::render('Admin/Dashboard', [
            'metrics' => [
                'subscriberAdminsCount' => $subscriberAdminsCount,
                'activeSubscriptionsCount' => $activeSubscriptionsCount,
                'monthlyRevenue' => round($monthlyRevenue, 2),
                'totalTenants' => $totalTenants,
                'totalBranches' => $totalBranches,
                'totalEmployees' => $totalEmployees,
            ],
            'recentSubscriptions' => $recentSubscriptions,
            'tenants' => $tenants,
        ]);
    }

    public function plans(AiTokenService $aiTokenService): Response
    {
        $plans = SaasPlan::query()
            ->with('modules:id,key,name,description,category,is_core,is_active')
            ->withCount(['subscriptions as active_subscribers_count' => fn ($q) => $q->whereIn('status', ['active', 'trialing'])])
            ->orderBy('sort_order')
            ->get();

        $modules = Module::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'key', 'name', 'description', 'category', 'is_core', 'is_active']);

        $tenants = Tenant::query()
            ->with(['owner:id,name,email', 'domains'])
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'owner_id'])
            ->map(fn (Tenant $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'domain' => $t->domain,
                'owner' => $t->owner ? [
                    'id' => $t->owner->id,
                    'name' => $t->owner->name,
                    'email' => $t->owner->email,
                ] : null,
            ]);

        $quotations = SubscriptionQuotation::query()
            ->with(['tenant:id,name,slug', 'plan:id,name,key', 'subscriber:id,name,email'])
            ->orderByRaw("CASE WHEN status = 'requested' THEN 0 WHEN status = 'sent' THEN 1 ELSE 2 END")
            ->latest('id')
            ->limit(50)
            ->get();

        $aiTokenData = $this->buildAiTokenDashboardData($aiTokenService);

        return Inertia::render('Admin/Plans', [
            'plans' => $plans,
            'modules' => $modules,
            'tenants' => $tenants,
            'quotations' => $quotations,
            'aiTokenCompanies' => $aiTokenData['companies'],
            'aiTokenTotals' => $aiTokenData['totals'],
        ]);
    }

    public function storePlan(Request $request, SubscriptionService $subscriptionService): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'name_bn' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'description_bn' => ['nullable', 'string', 'max:500'],
            'monthly_price' => ['required', 'numeric', 'min:0'],
            'annual_price' => ['required', 'numeric', 'min:0'],
            'discount_percent' => ['nullable', 'numeric', 'min:0', 'max:95'],
            'yearly_free_months' => ['nullable', 'integer', 'min:0', 'max:6'],
            'trial_days' => ['nullable', 'integer', 'min:0', 'max:90'],
            'max_pharmacies' => ['required', 'integer', 'min:1'],
            'max_branches' => ['required', 'integer', 'min:1'],
            'max_users' => ['required', 'integer', 'min:1'],
            'max_medicines' => ['required', 'integer', 'min:50'],
            'ai_daily_token_limit' => ['nullable', 'integer', 'min:0'],
            'ai_weekly_token_limit' => ['nullable', 'integer', 'min:0'],
            'ai_monthly_token_limit' => ['nullable', 'integer', 'min:0'],
            'features_text' => ['nullable', 'string'],
            'features_bn_text' => ['nullable', 'string'],
            'module_ids' => ['nullable', 'array'],
            'module_ids.*' => ['integer', Rule::exists('modules', 'id')],
            'is_popular' => ['boolean'],
        ]);

        $baseKey = Str::slug($validated['name']);
        $key = $baseKey;
        $counter = 1;
        while (SaasPlan::query()->where('key', $key)->exists()) {
            $key = "{$baseKey}-{$counter}";
            $counter++;
        }

        $features = collect(explode("\n", (string) ($validated['features_text'] ?? '')))
            ->map(fn ($line) => trim($line))
            ->filter()
            ->values()
            ->all();

        $featuresBn = collect(explode("\n", (string) ($validated['features_bn_text'] ?? '')))
            ->map(fn ($line) => trim($line))
            ->filter()
            ->values()
            ->all();

        $plan = SaasPlan::query()->create([
            'key' => $key,
            'name' => trim($validated['name']),
            'name_bn' => ! empty($validated['name_bn']) ? trim($validated['name_bn']) : null,
            'description' => $validated['description'] ?? null,
            'description_bn' => $validated['description_bn'] ?? null,
            'currency_code' => 'BDT',
            'monthly_price' => $validated['monthly_price'],
            'annual_price' => $validated['annual_price'],
            'discount_percent' => round((float) ($validated['discount_percent'] ?? 0), 2),
            'yearly_free_months' => (int) ($validated['yearly_free_months'] ?? 2),
            'trial_days' => (int) ($validated['trial_days'] ?? 14),
            'max_pharmacies' => $validated['max_pharmacies'],
            'max_branches' => $validated['max_branches'],
            'max_users' => $validated['max_users'],
            'max_medicines' => $validated['max_medicines'],
            'ai_daily_token_limit' => (int) ($validated['ai_daily_token_limit'] ?? 50000),
            'ai_weekly_token_limit' => (int) ($validated['ai_weekly_token_limit'] ?? 250000),
            'ai_monthly_token_limit' => (int) ($validated['ai_monthly_token_limit'] ?? 1000000),
            'features' => $features,
            'features_bn' => ! empty($featuresBn) ? $featuresBn : null,
            'is_popular' => (bool) ($validated['is_popular'] ?? false),
            'is_active' => true,
            'is_public' => true,
            'sort_order' => (SaasPlan::query()->max('sort_order') ?? 0) + 1,
        ]);

        if (array_key_exists('module_ids', $validated)) {
            $plan->modules()->sync($validated['module_ids'] ?? []);
        }
        $subscriptionService->syncPlanEntitlementsToSubscribers($plan->fresh());

        return back()->with('success', "Subscription plan \"{$validated['name']}\" created with feature entitlements.");
    }

    public function updatePlan(Request $request, SaasPlan $plan, SubscriptionService $subscriptionService): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'name_bn' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'description_bn' => ['nullable', 'string', 'max:500'],
            'monthly_price' => ['required', 'numeric', 'min:0'],
            'annual_price' => ['required', 'numeric', 'min:0'],
            'discount_percent' => ['nullable', 'numeric', 'min:0', 'max:95'],
            'yearly_free_months' => ['nullable', 'integer', 'min:0', 'max:6'],
            'trial_days' => ['nullable', 'integer', 'min:0', 'max:90'],
            'max_pharmacies' => ['required', 'integer', 'min:1'],
            'max_branches' => ['required', 'integer', 'min:1'],
            'max_users' => ['required', 'integer', 'min:1'],
            'max_medicines' => ['required', 'integer', 'min:50'],
            'ai_daily_token_limit' => ['nullable', 'integer', 'min:0'],
            'ai_weekly_token_limit' => ['nullable', 'integer', 'min:0'],
            'ai_monthly_token_limit' => ['nullable', 'integer', 'min:0'],
            'features_text' => ['nullable', 'string'],
            'features_bn_text' => ['nullable', 'string'],
            'module_ids' => ['nullable', 'array'],
            'module_ids.*' => ['integer', Rule::exists('modules', 'id')],
            'is_popular' => ['boolean'],
        ]);

        $features = collect(explode("\n", (string) ($validated['features_text'] ?? '')))
            ->map(fn ($line) => trim($line))
            ->filter()
            ->values()
            ->all();

        $featuresBn = collect(explode("\n", (string) ($validated['features_bn_text'] ?? '')))
            ->map(fn ($line) => trim($line))
            ->filter()
            ->values()
            ->all();

        $plan->update([
            'name' => trim($validated['name']),
            'name_bn' => ! empty($validated['name_bn']) ? trim($validated['name_bn']) : null,
            'description' => $validated['description'] ?? null,
            'description_bn' => $validated['description_bn'] ?? null,
            'monthly_price' => $validated['monthly_price'],
            'annual_price' => $validated['annual_price'],
            'discount_percent' => round((float) ($validated['discount_percent'] ?? 0), 2),
            'yearly_free_months' => (int) ($validated['yearly_free_months'] ?? 2),
            'trial_days' => (int) ($validated['trial_days'] ?? $plan->trial_days),
            'max_pharmacies' => $validated['max_pharmacies'],
            'max_branches' => $validated['max_branches'],
            'max_users' => $validated['max_users'],
            'max_medicines' => $validated['max_medicines'],
            'ai_daily_token_limit' => (int) ($validated['ai_daily_token_limit'] ?? 50000),
            'ai_weekly_token_limit' => (int) ($validated['ai_weekly_token_limit'] ?? 250000),
            'ai_monthly_token_limit' => (int) ($validated['ai_monthly_token_limit'] ?? 1000000),
            'features' => $features,
            'features_bn' => ! empty($featuresBn) ? $featuresBn : null,
            'is_popular' => (bool) ($validated['is_popular'] ?? false),
        ]);

        if (array_key_exists('module_ids', $validated)) {
            $plan->modules()->sync($validated['module_ids'] ?? []);
        }
        $subscriptionService->syncPlanEntitlementsToSubscribers($plan->fresh());

        return back()->with('success', "Plan \"{$plan->name}\" and its feature entitlements updated.");
    }

    public function togglePlan(SaasPlan $plan): RedirectResponse
    {
        $plan->update(['is_active' => ! $plan->is_active]);

        return back()->with('success', "Plan \"{$plan->name}\" ".($plan->is_active ? 'activated' : 'disabled').'.');
    }

    public function storeQuotation(Request $request): RedirectResponse
    {
        $recipientType = $request->input('recipient_type', 'tenant');

        $validated = $request->validate([
            'quotation_id' => ['nullable', 'integer', Rule::exists('subscription_quotations', 'id')],
            'recipient_type' => ['nullable', Rule::in(['tenant', 'prospect'])],
            'tenant_id' => [Rule::requiredIf($recipientType === 'tenant' && ! $request->filled('quotation_id')), 'nullable', 'integer', Rule::exists('tenants', 'id')],
            'prospect_name' => [Rule::requiredIf($recipientType === 'prospect' && ! $request->filled('quotation_id')), 'nullable', 'string', 'max:150'],
            'prospect_email' => [Rule::requiredIf($recipientType === 'prospect' && ! $request->filled('quotation_id')), 'nullable', 'email', 'max:180'],
            'prospect_phone' => ['nullable', 'string', 'max:40'],
            'saas_plan_id' => ['nullable', 'integer', Rule::exists('saas_plans', 'id')],
            'title' => ['required', 'string', 'max:160'],
            'billing_cycle' => ['required', Rule::in(['monthly', 'annual'])],
            'base_price' => ['required', 'numeric', 'min:0'],
            'discount_percent' => ['nullable', 'numeric', 'min:0', 'max:95'],
            'yearly_free_months' => ['nullable', 'integer', 'min:0', 'max:6'],
            'final_price' => ['required', 'numeric', 'min:0'],
            'max_pharmacies' => ['nullable', 'integer', 'min:1'],
            'max_branches' => ['nullable', 'integer', 'min:1'],
            'max_users' => ['nullable', 'integer', 'min:1'],
            'max_medicines' => ['nullable', 'integer', 'min:50'],
            'requested_module_keys' => ['nullable', 'array'],
            'requested_module_keys.*' => ['string', 'max:60'],
            'valid_until' => ['nullable', 'date', 'after_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        if (! empty($validated['quotation_id'])) {
            $quotation = SubscriptionQuotation::query()->findOrFail($validated['quotation_id']);
            $quotation->update([
                'saas_plan_id' => $validated['saas_plan_id'] ?? $quotation->saas_plan_id,
                'created_by' => $request->user()->id,
                'title' => trim($validated['title']),
                'billing_cycle' => $validated['billing_cycle'],
                'base_price' => round((float) $validated['base_price'], 2),
                'discount_percent' => round((float) ($validated['discount_percent'] ?? 0), 2),
                'yearly_free_months' => (int) ($validated['yearly_free_months'] ?? 0),
                'final_price' => round((float) $validated['final_price'], 2),
                'max_branches' => $validated['max_branches'] ?? $quotation->max_branches,
                'max_users' => $validated['max_users'] ?? $quotation->max_users,
                'requested_module_keys' => $validated['requested_module_keys'] ?? $quotation->requested_module_keys,
                'valid_until' => $validated['valid_until'] ?? now()->addDays(14)->toDateString(),
                'notes' => ! empty($validated['notes']) ? trim($validated['notes']) : $quotation->notes,
                'status' => 'sent',
            ]);

            return back()->with('success', "Quotation {$quotation->quotation_number} priced and sent to customer!");
        }

        $tenant = null;
        $subscriberUserId = null;

        if ($recipientType === 'tenant' && ! empty($validated['tenant_id'])) {
            $tenant = Tenant::query()->with('owner')->findOrFail($validated['tenant_id']);
            $subscriberUserId = $tenant->owner_id ?? $request->user()->id;
        } elseif (! empty($validated['prospect_email'])) {
            $existingUser = User::query()
                ->whereRaw('LOWER(email) = ?', [strtolower(trim((string) $validated['prospect_email']))])
                ->first();
            if ($existingUser) {
                $subscriberUserId = $existingUser->id;
                $tenant = $existingUser->ownedTenants()->orderBy('id')->first();
            }
        }

        $quotation = SubscriptionQuotation::query()->create([
            'quotation_number' => 'QT-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
            'tenant_id' => $tenant?->id,
            'subscriber_user_id' => $subscriberUserId,
            'prospect_name' => ! empty($validated['prospect_name']) ? trim((string) $validated['prospect_name']) : null,
            'prospect_email' => ! empty($validated['prospect_email']) ? strtolower(trim((string) $validated['prospect_email'])) : null,
            'prospect_phone' => ! empty($validated['prospect_phone']) ? trim((string) $validated['prospect_phone']) : null,
            'saas_plan_id' => $validated['saas_plan_id'] ?? null,
            'created_by' => $request->user()->id,
            'title' => trim($validated['title']),
            'billing_cycle' => $validated['billing_cycle'],
            'base_price' => round((float) $validated['base_price'], 2),
            'discount_percent' => round((float) ($validated['discount_percent'] ?? 0), 2),
            'yearly_free_months' => (int) ($validated['yearly_free_months'] ?? 0),
            'final_price' => round((float) $validated['final_price'], 2),
            'currency_code' => 'BDT',
            'max_pharmacies' => $validated['max_pharmacies'] ?? null,
            'max_branches' => $validated['max_branches'] ?? null,
            'max_users' => $validated['max_users'] ?? null,
            'max_medicines' => $validated['max_medicines'] ?? null,
            'valid_until' => $validated['valid_until'] ?? now()->addDays(14)->toDateString(),
            'notes' => ! empty($validated['notes']) ? trim($validated['notes']) : null,
            'status' => 'sent',
        ]);

        $targetLabel = $tenant?->name ?? ($quotation->prospect_name ?: $quotation->prospect_email ?: 'Prospect');

        return back()->with('success', "Custom quotation {$quotation->quotation_number} created for {$targetLabel}.");
    }

    public function destroyQuotation(SubscriptionQuotation $quotation): RedirectResponse
    {
        if ($quotation->status === 'accepted') {
            return back()->with('error', 'Accepted quotations cannot be deleted.');
        }

        $number = $quotation->quotation_number;
        $quotation->delete();

        return back()->with('success', "Quotation {$number} removed.");
    }

    public function subscribers(): Response
    {
        $plans = SaasPlan::query()
            ->with('modules:id,key,name')
            ->orderBy('sort_order')
            ->get(['id', 'name', 'key', 'monthly_price', 'annual_price', 'max_pharmacies', 'max_branches', 'max_users']);

        $modules = Module::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'key', 'name', 'category', 'is_core']);

        $subscribers = User::query()
            ->where('is_super_admin', false)
            ->where('account_type', 'admin')
            ->with(['activeSubscription.plan.modules:id,key,name', 'currentTenant.modules'])
            ->orderBy('name')
            ->get()
            ->map(function (User $admin) {
                $subscription = $admin->activeSubscription;
                $plan = $subscription?->plan;
                $usage = $admin->subscriptionUsage();

                $enabledModuleIds = $admin->currentTenant
                    ? $admin->currentTenant->modules
                        ->where('is_active', true)
                        ->where('pivot.is_enabled', true)
                        ->pluck('id')
                        ->all()
                    : ($plan ? $plan->modules->pluck('id')->all() : []);

                return [
                    'id' => $admin->id,
                    'name' => $admin->name,
                    'email' => $admin->email,
                    'phone' => $admin->phone,
                    'business_name' => $admin->currentTenant?->name ?? 'Unassigned',
                    'account_status' => $admin->status,
                    'plan_id' => $plan?->id,
                    'plan_key' => $plan?->key ?? '',
                    'plan_name' => $plan?->name ?? 'No Plan',
                    'subscription_status' => $subscription?->status ?? 'none',
                    'billing_cycle' => $subscription?->billing_cycle ?? 'monthly',
                    'amount' => $subscription ? $subscription->recurringAmount() : 0,
                    'ends_at' => ($subscription?->trial_ends_at ?? $subscription?->current_period_ends_at)?->format('d M Y') ?? '-',
                    'tenants_used' => $usage['tenants'],
                    'max_tenants' => $usage['max_tenants'],
                    'branches_used' => $usage['branches'],
                    'max_branches' => $usage['max_branches'],
                    'employees_used' => $usage['employees'],
                    'max_users' => $usage['max_users'],
                    'enabled_module_ids' => $enabledModuleIds,
                ];
            });

        return Inertia::render('Admin/Subscribers', [
            'subscribers' => $subscribers,
            'plans' => $plans,
            'modules' => $modules,
        ]);
    }

    public function updateSubscriber(
        Request $request,
        User $user,
        TenantProvisioningService $provisioning
    ): RedirectResponse {
        if ($user->isSuperAdmin()) {
            abort(403);
        }

        $validated = $request->validate([
            'plan_key' => ['required', 'string', Rule::exists('saas_plans', 'key')],
            'status' => ['required', Rule::in(['active', 'trialing', 'suspended', 'cancelled'])],
            'billing_cycle' => ['required', Rule::in(['monthly', 'annual'])],
            'module_ids' => ['nullable', 'array'],
            'module_ids.*' => ['integer', Rule::exists('modules', 'id')],
        ]);

        $plan = SaasPlan::query()->where('key', $validated['plan_key'])->firstOrFail();

        if (! $user->currentTenant && $user->ownedTenants()->doesntExist()) {
            $provisioning->createTenantForUser($user, [
                'name' => "{$user->name} Pharmacy",
            ]);
        }

        $provisioning->activateSubscriptionForAdmin(
            admin: $user,
            plan: $plan,
            billingCycle: $validated['billing_cycle'],
            paymentMethod: $validated['status'] === 'trialing' ? 'trial' : 'admin_assigned',
            forcedStatus: $validated['status'],
        );

        if (array_key_exists('module_ids', $validated)) {
            $tenants = $user->ownedTenants()->get();
            if ($user->currentTenant && ! $tenants->contains('id', $user->currentTenant->id)) {
                $tenants->push($user->currentTenant);
            }

            $selectedModuleIds = collect($validated['module_ids'] ?? [])->map(fn ($id) => (int) $id);
            $allActiveModules = Module::query()->where('is_active', true)->get();
            $now = now();

            foreach ($tenants as $tenant) {
                foreach ($allActiveModules as $mod) {
                    $enabled = $mod->is_core || $selectedModuleIds->contains($mod->id);
                    DB::table('tenant_modules')->updateOrInsert(
                        ['tenant_id' => $tenant->id, 'module_id' => $mod->id],
                        [
                            'is_enabled' => $enabled,
                            'enabled_at' => $enabled ? $now : null,
                            'updated_at' => $now,
                            'created_at' => $now,
                        ]
                    );
                }
            }
        }

        return back()->with('success', "Updated subscription and module privileges for {$user->name} ({$plan->name} — {$validated['status']}).");
    }

    public function features(): Response
    {
        $plans = SaasPlan::query()
            ->orderBy('sort_order')
            ->get(['id', 'name', 'key', 'monthly_price', 'is_active']);

        $features = Module::query()
            ->with('plans:id,name,key')
            ->withCount(['tenants as enabled_tenants_count' => fn ($q) => $q->where('tenant_modules.is_enabled', true)])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Module $module) => [
                'id' => $module->id,
                'key' => $module->key,
                'name' => $module->name,
                'description' => $module->description,
                'category' => $module->category ?? 'operations',
                'is_core' => (bool) $module->is_core,
                'is_active' => (bool) $module->is_active,
                'plan_ids' => $module->plans->pluck('id')->all(),
                'plans' => $module->plans->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'key' => $p->key,
                ])->values()->all(),
                'enabled_tenants_count' => (int) $module->enabled_tenants_count,
            ]);

        return Inertia::render('Admin/Features', [
            'features' => $features,
            'plans' => $plans,
        ]);
    }

    public function storeFeature(Request $request, SubscriptionService $subscriptionService): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'key' => ['nullable', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['required', 'string', 'max:60'],
            'is_core' => ['boolean'],
            'plan_ids' => ['nullable', 'array'],
            'plan_ids.*' => ['integer', Rule::exists('saas_plans', 'id')],
        ]);

        $rawKey = trim((string) ($validated['key'] ?? ''));
        $baseKey = Str::slug($rawKey !== '' ? $rawKey : $validated['name'], '_');
        if ($baseKey === '') {
            $baseKey = 'feature_'.Str::lower(Str::random(5));
        }
        $key = $baseKey;
        $counter = 1;
        while (Module::query()->where('key', $key)->exists()) {
            $key = "{$baseKey}_{$counter}";
            $counter++;
        }

        $module = Module::query()->create([
            'key' => $key,
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
            'category' => $validated['category'],
            'is_core' => (bool) ($validated['is_core'] ?? false),
            'is_active' => true,
            'sort_order' => (Module::query()->max('sort_order') ?? 0) + 1,
        ]);

        if (! empty($validated['plan_ids'])) {
            $module->plans()->sync($validated['plan_ids']);
        }

        $subscriptionService->syncAllActiveTenants();

        return back()->with('success', "New feature \"{$module->name}\" ({$module->key}) added and synced to selected plans.");
    }

    public function updateFeature(
        Request $request,
        Module $module,
        SubscriptionService $subscriptionService
    ): RedirectResponse {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['required', 'string', 'max:60'],
            'is_core' => ['boolean'],
            'plan_ids' => ['nullable', 'array'],
            'plan_ids.*' => ['integer', Rule::exists('saas_plans', 'id')],
        ]);

        $module->update([
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
            'category' => $validated['category'],
            'is_core' => (bool) ($validated['is_core'] ?? false),
        ]);

        if (array_key_exists('plan_ids', $validated)) {
            $module->plans()->sync($validated['plan_ids'] ?? []);
        }

        $subscriptionService->syncAllActiveTenants();

        return back()->with('success', "Feature \"{$module->name}\" updated and plan access synced.");
    }

    public function toggleFeature(Module $module, SubscriptionService $subscriptionService): RedirectResponse
    {
        $module->update(['is_active' => ! $module->is_active]);
        $subscriptionService->syncAllActiveTenants();

        return back()->with('success', "Feature \"{$module->name}\" ".($module->is_active ? 'enabled' : 'disabled').'.');
    }

    public function demoRoles(): Response
    {
        $roles = DemoRole::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return Inertia::render('Admin/DemoRoles', [
            'roles' => $roles,
        ]);
    }

    public function updateDemoRole(Request $request, DemoRole $demoRole): RedirectResponse
    {
        $validated = $request->validate([
            'title_en' => ['required', 'string', 'max:120'],
            'title_bn' => ['nullable', 'string', 'max:120'],
            'subtitle_en' => ['required', 'string', 'max:160'],
            'subtitle_bn' => ['nullable', 'string', 'max:160'],
            'description_en' => ['nullable', 'string', 'max:1000'],
            'description_bn' => ['nullable', 'string', 'max:1000'],
            'email' => ['required', 'string', 'max:150'],
            'tags_en' => ['nullable'],
            'tags_bn' => ['nullable'],
            'features_en' => ['nullable'],
            'features_bn' => ['nullable'],
            'restrictions_en' => ['nullable'],
            'restrictions_bn' => ['nullable'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $parseList = function ($val): array {
            if (is_array($val)) {
                return array_values(array_filter(array_map('trim', $val)));
            }
            if (is_string($val)) {
                return array_values(array_filter(array_map('trim', preg_split('/[\r\n,]+/', $val))));
            }
            return [];
        };

        $demoRole->update([
            'title_en' => trim($validated['title_en']),
            'title_bn' => ! empty($validated['title_bn']) ? trim($validated['title_bn']) : null,
            'subtitle_en' => trim($validated['subtitle_en']),
            'subtitle_bn' => ! empty($validated['subtitle_bn']) ? trim($validated['subtitle_bn']) : null,
            'description_en' => ! empty($validated['description_en']) ? trim($validated['description_en']) : null,
            'description_bn' => ! empty($validated['description_bn']) ? trim($validated['description_bn']) : null,
            'email' => trim($validated['email']),
            'tags_en' => $parseList($validated['tags_en'] ?? []),
            'tags_bn' => $parseList($validated['tags_bn'] ?? []),
            'features_en' => $parseList($validated['features_en'] ?? []),
            'features_bn' => $parseList($validated['features_bn'] ?? []),
            'restrictions_en' => $parseList($validated['restrictions_en'] ?? []),
            'restrictions_bn' => $parseList($validated['restrictions_bn'] ?? []),
            'is_active' => (bool) ($validated['is_active'] ?? $demoRole->is_active),
        ]);

        return back()->with('success', "Demo role \"{$demoRole->title_en}\" updated successfully.");
    }

    public function toggleDemoRole(DemoRole $demoRole): RedirectResponse
    {
        $demoRole->update(['is_active' => ! $demoRole->is_active]);

        return back()->with('success', "Demo role \"{$demoRole->title_en}\" ".($demoRole->is_active ? 'activated' : 'deactivated').'.');
    }

    public function resetDemoRoles(): RedirectResponse
    {
        DemoRole::seedDefaults();

        return back()->with('success', 'Demo roles restored to default settings.');
    }

    // ─────────────────────────────────────────────────────────
    // Tenant Feature Access Management
    // ─────────────────────────────────────────────────────────

    /**
     * List all tenants for feature access management.
     */
    public function tenants(): Response
    {
        $tenants = Tenant::query()
            ->withoutGlobalScope(TenantScope::class)
            ->with('owner:id,name,email')
            ->withCount([
                'branches' => fn ($q) => $q->withoutGlobalScope(TenantScope::class),
                'users',
            ])
            ->latest('id')
            ->get()
            ->map(fn (Tenant $t) => [
                'id'             => $t->id,
                'name'           => $t->name,
                'slug'           => $t->slug,
                'owner_name'     => $t->owner?->name ?? '—',
                'owner_email'    => $t->owner?->email ?? '—',
                'city'           => $t->city ?? '—',
                'branches_count' => $t->branches_count,
                'users_count'    => $t->users_count,
                'status'         => $t->status,
                'overrides_count' => TenantOverride::withoutGlobalScopes()
                    ->where('tenant_id', $t->id)->count(),
            ]);

        return Inertia::render('Admin/Tenants', [
            'tenants' => $tenants,
        ]);
    }

    /**
     * Show feature access overrides for a specific tenant.
     */
    public function tenantAccess(Tenant $tenant): Response
    {
        $allFeatures = Feature::orderBy('group_name')->orderBy('key')->get();

        $overrides = TenantOverride::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->with('creator:id,name')
            ->get()
            ->keyBy('feature_key');

        $grouped = $allFeatures->groupBy('group_name')->map(function ($features) use ($overrides) {
            return $features->map(function (Feature $f) use ($overrides) {
                $ov = $overrides->get($f->key);
                return [
                    'key'         => $f->key,
                    'type'        => $f->type,
                    'group_name'  => $f->group_name,
                    'description' => $f->description,
                    'override'    => $ov ? [
                        'bool_value'  => $ov->bool_value,
                        'limit_value' => $ov->limit_value,
                        'level_value' => $ov->level_value,
                        'expires_at'  => $ov->expires_at?->toDateString(),
                        'note'        => $ov->note,
                        'created_by'  => $ov->creator?->name,
                        'is_expired'  => $ov->isExpired(),
                    ] : null,
                ];
            })->values();
        });

        return Inertia::render('Admin/TenantAccess', [
            'tenant'   => [
                'id'    => $tenant->id,
                'name'  => $tenant->name,
                'slug'  => $tenant->slug,
                'owner' => $tenant->owner?->name,
            ],
            'features' => $grouped,
        ]);
    }

    /**
     * Set or update a feature override for a tenant.
     */
    public function setTenantOverride(Request $request, Tenant $tenant): RedirectResponse
    {
        $validated = $request->validate([
            'feature_key' => ['required', 'string', 'exists:features,key'],
            'bool_value'  => ['nullable', 'boolean'],
            'limit_value' => ['nullable', 'integer', 'min:0'],
            'level_value' => ['nullable', 'string', 'max:60'],
            'expires_at'  => ['nullable', 'date', 'after:today'],
            'note'        => ['nullable', 'string', 'max:255'],
        ]);

        TenantOverride::withoutGlobalScopes()->updateOrCreate(
            ['tenant_id' => $tenant->id, 'feature_key' => $validated['feature_key']],
            [
                'bool_value'  => $validated['bool_value'] ?? null,
                'limit_value' => $validated['limit_value'] ?? null,
                'level_value' => $validated['level_value'] ?? null,
                'expires_at'  => $validated['expires_at'] ?? null,
                'note'        => $validated['note'] ?? null,
                'created_by'  => $request->user()->id,
            ]
        );

        AuditLog::record(
            action: 'admin.feature_override_set',
            description: "Super Admin set feature override '{$validated['feature_key']}' for tenant {$tenant->name}.",
            metadata: $validated,
            tenantId: $tenant->id,
        );

        OverrideChanged::dispatch($tenant->id, $validated['feature_key']);

        return back()->with('success', "Feature access updated for {$tenant->name}.");
    }

    /**
     * Remove a feature override for a tenant (reverts to plan default).
     */
    public function removeTenantOverride(Request $request, Tenant $tenant): RedirectResponse
    {
        $validated = $request->validate([
            'feature_key' => ['required', 'string'],
        ]);

        TenantOverride::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->where('feature_key', $validated['feature_key'])
            ->delete();

        AuditLog::record(
            action: 'admin.feature_override_removed',
            description: "Super Admin removed override '{$validated['feature_key']}' for tenant {$tenant->name}.",
            tenantId: $tenant->id,
        );

        OverrideChanged::dispatch($tenant->id, $validated['feature_key']);

        return back()->with('success', "Override for '{$validated['feature_key']}' removed. Tenant reverts to plan default.");
    }

    // ─────────────────────────────────────────────────────────
    // AI Token Management (Per-Company Daily & Weekly Limits)
    // ─────────────────────────────────────────────────────────

    public function aiTokens(AiTokenService $aiTokenService): Response
    {
        return Inertia::render('Admin/AiTokens', $this->buildAiTokenDashboardData($aiTokenService));
    }

    /**
     * @return array{companies: \Illuminate\Support\Collection<int, array<string, mixed>>, totals: array<string, int>}
     */
    private function buildAiTokenDashboardData(AiTokenService $aiTokenService): array
    {
        $tenants = Tenant::query()
            ->withoutGlobalScope(TenantScope::class)
            ->with('owner:id,name,email')
            ->orderBy('id')
            ->get();

        $rows = $tenants->map(function (Tenant $tenant) use ($aiTokenService) {
            $summary = $aiTokenService->getUsageSummary($tenant);
            $activeSub = $tenant->subscriberSubscription();

            return [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'plan_name' => $activeSub?->plan?->name ?? 'No Active Plan',
                'owner_name' => $tenant->owner?->name ?? '—',
                'owner_email' => $tenant->owner?->email ?? '—',
                'is_enabled' => $summary['is_enabled'],
                'daily_token_limit' => $summary['daily_limit'],
                'weekly_token_limit' => $summary['weekly_limit'],
                'monthly_token_limit' => $summary['monthly_limit'],
                'today_tokens' => $summary['today_tokens'],
                'week_tokens' => $summary['week_tokens'],
                'month_tokens' => $summary['month_tokens'],
                'today_requests' => $summary['today_requests'],
                'week_requests' => $summary['week_requests'],
                'note' => $summary['note'],
            ];
        })->values();

        return [
            'companies' => $rows,
            'totals' => [
                'today_tokens' => $rows->sum('today_tokens'),
                'week_tokens' => $rows->sum('week_tokens'),
                'month_tokens' => $rows->sum('month_tokens'),
                'enabled_companies' => $rows->where('is_enabled', true)->count(),
                'disabled_companies' => $rows->where('is_enabled', false)->count(),
            ],
        ];
    }

    public function updateAiTokenQuota(Request $request, Tenant $tenant): RedirectResponse
    {
        $validated = $request->validate([
            'is_enabled' => ['required', 'boolean'],
            'daily_token_limit' => ['nullable', 'integer', 'min:0'],
            'weekly_token_limit' => ['nullable', 'integer', 'min:0'],
            'monthly_token_limit' => ['nullable', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        AiTokenQuota::query()->updateOrCreate(
            ['tenant_id' => $tenant->id],
            [
                'is_enabled' => (bool) $validated['is_enabled'],
                'daily_token_limit' => $validated['daily_token_limit'] ?? null,
                'weekly_token_limit' => $validated['weekly_token_limit'] ?? null,
                'monthly_token_limit' => $validated['monthly_token_limit'] ?? null,
                'note' => $validated['note'] ?? null,
                'updated_by' => $request->user()->id,
            ]
        );

        AuditLog::record(
            action: 'admin.ai_token_quota_updated',
            description: "Super Admin updated AI token limits for {$tenant->name}.",
            metadata: $validated,
            tenantId: $tenant->id,
        );

        return back()->with('success', "AI token limits updated for {$tenant->name}.");
    }

    public function resetAiTokenUsage(Request $request, Tenant $tenant): RedirectResponse
    {
        $scope = $request->input('scope', 'today');
        $tz = $tenant->timezone ?: 'Asia/Dhaka';
        $since = $scope === 'week'
            ? now($tz)->startOfWeek()->utc()
            : now($tz)->startOfDay()->utc();

        AiTokenUsage::query()
            ->where('tenant_id', $tenant->id)
            ->where('created_at', '>=', $since)
            ->delete();

        AuditLog::record(
            action: 'admin.ai_token_usage_reset',
            description: "Super Admin reset {$scope} AI token usage for {$tenant->name}.",
            tenantId: $tenant->id,
        );

        return back()->with('success', "AI token usage ({$scope}) reset for {$tenant->name}.");
    }
}
