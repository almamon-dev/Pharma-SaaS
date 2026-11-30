<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('medicine_batches')) {
            Schema::table('medicine_batches', function (Blueprint $table): void {
                $table->index(['tenant_id', 'medicine_id', 'status', 'expiry_date'], 'batches_tenant_med_status_expiry_idx');
                $table->index(['medicine_id'], 'batches_med_id_idx');
            });
        }

        if (Schema::hasTable('sale_returns')) {
            Schema::table('sale_returns', function (Blueprint $table): void {
                $table->index(['tenant_id', 'branch_id', 'created_at'], 'sale_returns_tenant_branch_created_idx');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('medicine_batches')) {
            Schema::table('medicine_batches', function (Blueprint $table): void {
                $table->dropIndex('batches_tenant_med_status_expiry_idx');
                $table->dropIndex('batches_med_id_idx');
            });
        }

        if (Schema::hasTable('sale_returns')) {
            Schema::table('sale_returns', function (Blueprint $table): void {
                $table->dropIndex('sale_returns_tenant_branch_created_idx');
            });
        }
    }
};

