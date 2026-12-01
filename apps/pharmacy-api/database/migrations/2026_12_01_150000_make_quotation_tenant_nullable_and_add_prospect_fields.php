<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_quotations', function (Blueprint $table): void {
            $table->foreignId('tenant_id')->nullable()->change();
            $table->foreignId('subscriber_user_id')->nullable()->change();
            $table->string('prospect_name')->nullable()->after('subscriber_user_id');
            $table->string('prospect_email')->nullable()->index()->after('prospect_name');
            $table->string('prospect_phone', 40)->nullable()->after('prospect_email');
        });
    }

    public function down(): void
    {
        Schema::table('subscription_quotations', function (Blueprint $table): void {
            $table->dropColumn(['prospect_name', 'prospect_email', 'prospect_phone']);
        });
    }
};

