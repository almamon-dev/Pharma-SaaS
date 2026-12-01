<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('saas_plans', function (Blueprint $table): void {
            $table->unsignedBigInteger('ai_daily_token_limit')->default(50000)->after('storage_limit_mb');
            $table->unsignedBigInteger('ai_weekly_token_limit')->default(250000)->after('ai_daily_token_limit');
            $table->unsignedBigInteger('ai_monthly_token_limit')->default(1000000)->after('ai_weekly_token_limit');
        });
    }

    public function down(): void
    {
        Schema::table('saas_plans', function (Blueprint $table): void {
            $table->dropColumn([
                'ai_daily_token_limit',
                'ai_weekly_token_limit',
                'ai_monthly_token_limit',
            ]);
        });
    }
};

