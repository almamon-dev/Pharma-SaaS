<?php

namespace App\Http\Controllers;

use App\Http\Middleware\IdentifyTenantFromDomain;
use App\Models\Module;
use App\Models\SaasPlan;
use App\Models\SubscriptionQuotation;
use App\Models\TenantDomain;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WelcomeController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        if ($request->attributes->get(IdentifyTenantFromDomain::ADMIN_ATTRIBUTE)) {
            $user = $request->user();

            if ($user) {
                if (! $user->isSuperAdmin()) {
                    abort(403, 'Only SaaS Business Owner (Super Admin) accounts can access the admin portal.');
                }

                return redirect()->route('admin.dashboard');
            }

            return redirect()->route('login');
        }

        if ($request->attributes->has(IdentifyTenantFromDomain::REQUEST_ATTRIBUTE)) {
            $user = $request->user();

            if ($user && ! $user->isSuperAdmin()) {
                return redirect()->route('dashboard');
            }

            return redirect()->route('login');
        }

        $plans = SaasPlan::query()
            ->where('is_active', true)
            ->where('is_public', true)
            ->with('modules:id,key,name')
            ->orderBy('sort_order')
            ->get();

        $demoRoles = \App\Models\DemoRole::query()
            ->where('is_active', true)
            ->whereNotIn('role_id', ['superadmin', 'super_admin'])
            ->whereNotIn('role_key', ['superadmin', 'super_admin'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $availableModules = Module::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'key', 'name']);

        return Inertia::render('Welcome', [
            'plans' => $plans,
            'demoRoles' => $demoRoles,
            'availableModules' => $availableModules,
        ]);
    }

    public function storeQuotationRequest(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'prospect_name' => ['required', 'string', 'max:150'],
            'prospect_email' => ['required', 'email', 'max:180'],
            'prospect_phone' => ['nullable', 'string', 'max:40'],
            'billing_cycle' => ['required', Rule::in(['monthly', 'annual'])],
            'max_branches' => ['nullable', 'integer', 'min:1', 'max:999'],
            'max_users' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'requested_module_keys' => ['required', 'array', 'min:1'],
            'requested_module_keys.*' => ['string', 'max:60'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $email = strtolower(trim($validated['prospect_email']));
        $existingUser = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();
        $tenant = $existingUser?->ownedTenants()->orderBy('id')->first();

        $quotation = SubscriptionQuotation::query()->create([
            'quotation_number' => 'QT-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
            'tenant_id' => $tenant?->id,
            'subscriber_user_id' => $existingUser?->id,
            'prospect_name' => trim($validated['prospect_name']),
            'prospect_email' => $email,
            'prospect_phone' => ! empty($validated['prospect_phone']) ? trim($validated['prospect_phone']) : null,
            'title' => trim($validated['prospect_name']).' — Custom Quote Request',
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

        return back()->with('success', "Quotation request {$quotation->quotation_number} submitted! Our team will send your custom offer shortly.");
    }

    /**
     * Resolve a bare subdomain or hostname to its active tenant or admin login URL.
     */
    public function lookupWorkspace(Request $request): JsonResponse
    {
        $host = TenantDomain::normalizeInput((string) $request->query('subdomain', ''));

        if ($host === null) {
            return response()->json([
                'message' => 'Enter your workspace subdomain (e.g. demo or admin).',
            ], 422);
        }

        if (TenantDomain::isAdminHost($host)) {
            return response()->json([
                'domain' => $host,
                'url' => TenantDomain::urlForHost($host, $request, '/login'),
            ]);
        }

        $tenantDomain = TenantDomain::query()
            ->whereRaw('LOWER(domain) = ?', [$host])
            ->where('is_verified', true)
            ->whereHas('tenant', fn ($q) => $q->where('status', 'active'))
            ->first();

        if (! $tenantDomain) {
            return response()->json([
                'message' => "No active workspace found for \"{$host}\".",
            ], 422);
        }

        return response()->json([
            'domain' => $tenantDomain->domain,
            'url' => TenantDomain::urlForHost($tenantDomain->domain, $request, '/login'),
        ]);
    }
}
