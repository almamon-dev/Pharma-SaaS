<?php

use App\Modules\Core\Services\AccessService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Permanently remove CRM & Loyalty Specialist role and clean references
        $crmRoleIds = DB::table('roles')
            ->where('slug', 'crm_specialist')
            ->orWhere('name', 'CRM & Loyalty Specialist')
            ->pluck('id')
            ->all();

        if (! empty($crmRoleIds)) {
            DB::table('users')
                ->whereIn('role_id', $crmRoleIds)
                ->update(['role_id' => null]);

            if (DB::getSchemaBuilder()->hasTable('role_permissions')) {
                DB::table('role_permissions')->whereIn('role_id', $crmRoleIds)->delete();
            }
            if (DB::getSchemaBuilder()->hasTable('role_limits')) {
                DB::table('role_limits')->whereIn('role_id', $crmRoleIds)->delete();
            }

            DB::table('roles')->whereIn('id', $crmRoleIds)->delete();
        }

        // Ensure tenants in Small Pharmacy (simple) mode have enterprise roles paused
        $tenants = \App\Models\Tenant::query()->get();
        foreach ($tenants as $tenant) {
            if (AccessService::isSimpleMode($tenant)) {
                AccessService::syncRolesForOperationMode($tenant, 'simple');
            }
        }
    }

    public function down(): void
    {
        // Irreversible cleanup of deprecated role
    }
};

