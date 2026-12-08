<?php

namespace App\Services\Security;

use App\Models\TenantSubscription;
use App\Models\User;

class TrialSecurityGuard
{
    /**
     * Common disposable/temporary email domains blocked from free trial signups.
     *
     * @var list<string>
     */
    private const DISPOSABLE_DOMAINS = [
        'mailinator.com',
        'tempmail.com',
        'temp-mail.org',
        '10minutemail.com',
        'guerrillamail.com',
        'yopmail.com',
        'trashmail.com',
        'sharklasers.com',
        'getnada.com',
        'dispostable.com',
        'maildrop.cc',
        'fakeinbox.com',
        'throwawaymail.com',
    ];

    public function isDisposableEmail(string $email): bool
    {
        $domain = strtolower(trim((string) strrchr($email, '@'), '@'));
        if ($domain === '') {
            return false;
        }

        return in_array($domain, self::DISPOSABLE_DOMAINS, true);
    }

    public function normalizePhone(?string $phone): string
    {
        if ($phone === null) {
            return '';
        }

        return preg_replace('/\D+/', '', $phone) ?? '';
    }

    public function hasPhoneUsedTrial(?string $phone, ?int $excludeUserId = null): bool
    {
        $normalized = $this->normalizePhone($phone);
        if (strlen($normalized) < 8) {
            return false;
        }

        $candidateUsers = User::query()
            ->whereNotNull('phone')
            ->when($excludeUserId !== null, fn ($q) => $q->where('id', '!=', $excludeUserId))
            ->whereHas('subscriptions')
            ->get(['id', 'phone']);

        foreach ($candidateUsers as $candidate) {
            if ($this->normalizePhone($candidate->phone) === $normalized) {
                return true;
            }
        }

        return false;
    }

    public function hasUsedFreeTrial(User $user): bool
    {
        $hasPriorSubscription = TenantSubscription::query()
            ->where('user_id', $user->id)
            ->where(function ($q): void {
                $q->where('payment_method', 'trial')
                    ->orWhereNotNull('trial_ends_at')
                    ->orWhereIn('status', ['trialing', 'active', 'expired', 'cancelled']);
            })
            ->exists();

        if ($hasPriorSubscription) {
            return true;
        }

        return $this->hasPhoneUsedTrial($user->phone, $user->id);
    }
}
