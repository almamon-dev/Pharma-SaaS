<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_quotations', function (Blueprint $table): void {
            $table->jsonb('requested_module_keys')->nullable()->after('max_medicines');
        });
    }

    public function down(): void
    {
        Schema::table('subscription_quotations', function (Blueprint $table): void {
            $table->dropColumn('requested_module_keys');
        });
    }
};

