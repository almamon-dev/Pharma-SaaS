<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('saas_plans', function (Blueprint $table): void {
            $table->decimal('discount_percent', 5, 2)->default(0)->after('annual_price');
            $table->unsignedTinyInteger('yearly_free_months')->default(2)->after('discount_percent');
        });
    }

    public function down(): void
    {
        Schema::table('saas_plans', function (Blueprint $table): void {
            $table->dropColumn(['discount_percent', 'yearly_free_months']);
        });
    }
};

