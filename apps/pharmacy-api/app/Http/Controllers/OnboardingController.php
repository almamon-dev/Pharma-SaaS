<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Role;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class OnboardingController extends Controller
{
    /**
     * Show the full-page BRTA-style workspace setup portal.
     */
    public function show(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $tenant = $tenantContext->tenant();

        $isOwner = (int) $tenant->owner_id === (int) $user->id || $user->isSubscriberAdmin();
        if (! $isOwner) {
            abort(403);
        }

        return Inertia::render('Onboarding/Setup', [
            'tenantName' => $tenant->name,
            'initialMode' => ($tenant->settings['operation_mode'] ?? 'standard') === 'simple' ? 'simple' : 'standard',
            'initialLicenseNumber' => $tenant->license_number,
            'initialCity' => $tenant->city,
            'initialAlertDays' => (string) ($tenant->settings['low_stock_alert_days'] ?? 30),
        ]);
    }

    /**
     * Save first-time workspace setup preferences (Small vs Large + enabled workflows).
     */
    public function store(Request $request, TenantContext $tenantContext): RedirectResponse
    {
        $user = $request->user();
        $tenant = $tenantContext->tenant();

        $isOwner = (int) $tenant->owner_id === (int) $user->id || $user->isSubscriberAdmin();
        if (! $isOwner) {
            abort(403);
        }

        $validated = $request->validate([
            'skip' => ['nullable', 'boolean'],
            'business_size' => ['required_unless:skip,true', 'nullable', 'string', 'in:small,large'],
            'active_roles' => ['nullable', 'array'],
            'active_roles.*' => ['string', 'in:co_admin,manager,pharmacist,salesman,cashier'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'in:pos,counters,credit_ledger,approvals,batch_expiry,multi_branch'],
            'license_number' => ['nullable', 'string', 'max:100'],
            'city' => ['nullable', 'string', 'max:100'],
            'low_stock_alert_days' => ['nullable', 'integer', 'min:7', 'max:180'],
        ]);

        $settings = $tenant->settings ?? [];

        if (! empty($validated['skip'])) {
            $settings['onboarding_completed'] = true;
            $tenant->update(['settings' => $settings]);

            return redirect()->route('dashboard')->with('success', 'Workspace setup skipped. You can customize preferences anytime in Business Settings.');
        }

        $isSmall = ($validated['business_size'] ?? 'large') === 'small';
        $selectedFeatures = $validated['features'] ?? ['pos'];
        $configurableRoleSlugs = ['co_admin', 'manager', 'pharmacist', 'salesman', 'cashier'];

        $defaultRoles = $isSmall
            ? (in_array('counters', $selectedFeatures, true) ? ['co_admin', 'cashier'] : ['co_admin'])
            : $configurableRoleSlugs;

        $activeRoles = array_key_exists('active_roles', $validated)
            ? array_values(array_intersect($configurableRoleSlugs, $validated['active_roles'] ?? []))
            : $defaultRoles;

        $settings['operation_mode'] = $isSmall ? 'simple' : 'standard';
        $settings['onboarding_features'] = array_values(array_unique($selectedFeatures));
        $settings['onboarding_roles'] = $activeRoles;
        $settings['onboarding_completed'] = true;
        if (! empty($validated['low_stock_alert_days'])) {
            $settings['low_stock_alert_days'] = (int) $validated['low_stock_alert_days'];
        }

        DB::transaction(function () use ($tenant, $settings, $configurableRoleSlugs, $activeRoles, $validated): void {
            $tenant->update([
                'license_number' => array_key_exists('license_number', $validated) && $validated['license_number'] !== null
                    ? trim((string) $validated['license_number'])
                    : $tenant->license_number,
                'city' => array_key_exists('city', $validated) && $validated['city'] !== null
                    ? trim((string) $validated['city'])
                    : $tenant->city,
                'settings' => $settings,
            ]);

            // Auto-configure system roles based on selected active_roles (unchecked roles are paused)
            $tenantRoles = Role::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('is_locked', false)
                ->whereIn('slug', $configurableRoleSlugs)
                ->get();

            $changedRoleIds = [];
            foreach ($tenantRoles as $role) {
                $shouldBeActive = in_array($role->slug, $activeRoles, true);
                if ((bool) ($role->is_active ?? true) !== $shouldBeActive) {
                    $role->is_active = $shouldBeActive;
                    $role->save();
                    $changedRoleIds[] = $role->id;
                }
            }

            if (! empty($changedRoleIds)) {
                User::whereIn('role_id', $changedRoleIds)->increment('permission_version');
            }
        });

        AuditLog::record(
            action: 'tenant.onboarding_completed',
            description: $isSmall
                ? "Configured \"{$tenant->name}\" for Small Business (Simple Direct Billing Mode)."
                : "Configured \"{$tenant->name}\" for Large / Team Business (Full Multi-Counter Mode).",
            subject: $tenant,
            metadata: [
                'business_size' => $validated['business_size'] ?? 'large',
                'features' => $selectedFeatures,
            ],
            tenantId: $tenant->id,
        );

        return redirect()->route('dashboard')->with(
            'success',
            $isSmall
                ? 'Workspace configured for Small Business (Direct Billing Mode).'
                : 'Workspace configured for Large / Team Business (Full Operations Mode).'
        );
    }
}

