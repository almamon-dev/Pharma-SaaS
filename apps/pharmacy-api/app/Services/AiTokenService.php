<?php

namespace App\Services;

use App\Exceptions\AiTokenLimitException;
use App\Models\AiTokenQuota;
use App\Models\AiTokenUsage;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;

class AiTokenService
{
    public const DEFAULT_DAILY_LIMIT = 50000;
    public const DEFAULT_WEEKLY_LIMIT = 250000;
    public const DEFAULT_MONTHLY_LIMIT = 1000000;

    public function getQuotaForTenant(Tenant $tenant): AiTokenQuota
    {
        $existing = AiTokenQuota::query()->where('tenant_id', $tenant->id)->first();
        if ($existing) {
            return $existing;
        }

        $plan = $tenant->subscriberSubscription()?->plan;

        return AiTokenQuota::query()->create([
            'tenant_id' => $tenant->id,
            'is_enabled' => true,
            'daily_token_limit' => (int) ($plan?->ai_daily_token_limit ?? self::DEFAULT_DAILY_LIMIT),
            'weekly_token_limit' => (int) ($plan?->ai_weekly_token_limit ?? self::DEFAULT_WEEKLY_LIMIT),
            'monthly_token_limit' => (int) ($plan?->ai_monthly_token_limit ?? self::DEFAULT_MONTHLY_LIMIT),
            'note' => $plan ? "Plan: {$plan->name}" : null,
        ]);
    }

    /**
     * Get live daily, weekly, and monthly AI token usage & remaining quotas for a tenant.
     *
     * @return array<string, mixed>
     */
    public function getUsageSummary(Tenant $tenant): array
    {
        $quota = $this->getQuotaForTenant($tenant);
        $tz = $tenant->timezone ?: 'Asia/Dhaka';
        $now = Carbon::now($tz);

        $dayStart = $now->copy()->startOfDay()->utc();
        $weekStart = $now->copy()->startOfWeek()->utc();
        $monthStart = $now->copy()->startOfMonth()->utc();

        $base = AiTokenUsage::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'success');

        $todayTokens = (int) (clone $base)->where('created_at', '>=', $dayStart)->sum('total_tokens');
        $weekTokens = (int) (clone $base)->where('created_at', '>=', $weekStart)->sum('total_tokens');
        $monthTokens = (int) (clone $base)->where('created_at', '>=', $monthStart)->sum('total_tokens');

        $todayRequests = (int) (clone $base)->where('created_at', '>=', $dayStart)->count();
        $weekRequests = (int) (clone $base)->where('created_at', '>=', $weekStart)->count();
        $monthRequests = (int) (clone $base)->where('created_at', '>=', $monthStart)->count();

        return [
            'is_enabled' => (bool) $quota->is_enabled,
            'daily_limit' => $quota->daily_token_limit,
            'weekly_limit' => $quota->weekly_token_limit,
            'monthly_limit' => $quota->monthly_token_limit,
            'today_tokens' => $todayTokens,
            'week_tokens' => $weekTokens,
            'month_tokens' => $monthTokens,
            'today_requests' => $todayRequests,
            'week_requests' => $weekRequests,
            'month_requests' => $monthRequests,
            'daily_remaining' => $quota->daily_token_limit !== null ? max(0, $quota->daily_token_limit - $todayTokens) : null,
            'weekly_remaining' => $quota->weekly_token_limit !== null ? max(0, $quota->weekly_token_limit - $weekTokens) : null,
            'monthly_remaining' => $quota->monthly_token_limit !== null ? max(0, $quota->monthly_token_limit - $monthTokens) : null,
            'note' => $quota->note,
        ];
    }

    /**
     * Ensure the tenant has remaining AI token quota for today, this week, and this month.
     *
     * @throws AiTokenLimitException
     */
    public function assertCanUse(Tenant $tenant): void
    {
        $summary = $this->getUsageSummary($tenant);

        if (! $summary['is_enabled']) {
            throw new AiTokenLimitException(
                'AI token access has been disabled for your company by the Platform Admin.',
                'disabled'
            );
        }

        if ($summary['daily_limit'] !== null && $summary['today_tokens'] >= $summary['daily_limit']) {
            throw new AiTokenLimitException(
                sprintf(
                    'Daily AI token limit (%s tokens) reached for today (%s used). Please try again tomorrow or request a higher quota.',
                    number_format((int) $summary['daily_limit']),
                    number_format((int) $summary['today_tokens'])
                ),
                'daily'
            );
        }

        if ($summary['weekly_limit'] !== null && $summary['week_tokens'] >= $summary['weekly_limit']) {
            throw new AiTokenLimitException(
                sprintf(
                    'Weekly AI token limit (%s tokens) reached (%s used). Please request a higher weekly quota from Platform Admin.',
                    number_format((int) $summary['weekly_limit']),
                    number_format((int) $summary['week_tokens'])
                ),
                'weekly'
            );
        }

        if ($summary['monthly_limit'] !== null && $summary['month_tokens'] >= $summary['monthly_limit']) {
            throw new AiTokenLimitException(
                sprintf(
                    'Monthly AI token limit (%s tokens) reached (%s used).',
                    number_format((int) $summary['monthly_limit']),
                    number_format((int) $summary['month_tokens'])
                ),
                'monthly'
            );
        }
    }

    public function recordUsage(
        Tenant $tenant,
        ?User $user,
        string $feature,
        string $provider,
        ?string $model,
        int $promptTokens,
        int $completionTokens,
        int $totalTokens,
        string $status = 'success'
    ): AiTokenUsage {
        $computedTotal = $totalTokens > 0 ? $totalTokens : ($promptTokens + $completionTokens);

        return AiTokenUsage::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $user?->id,
            'feature' => $feature,
            'provider' => $provider,
            'model' => $model,
            'prompt_tokens' => max(0, $promptTokens),
            'completion_tokens' => max(0, $completionTokens),
            'total_tokens' => max(0, $computedTotal),
            'status' => $status,
        ]);
    }
}

