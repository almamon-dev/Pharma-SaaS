<?php

namespace App\Casts;

use App\Tenancy\CurrentTenant;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Encryption\Encrypter;
use Illuminate\Support\Facades\Crypt;

/**
 * Encrypts sensitive attribute values at rest using a key derived from APP_KEY + tenant_id.
 * Backward-compatible on read: if a legacy plaintext value is encountered, returns it safely.
 */
class TenantEncrypted implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null || $value === '') {
            return $value;
        }

        $tenantId = $this->resolveTenantId($model, $attributes);

        try {
            if ($tenantId !== null) {
                return $this->tenantEncrypter($tenantId)->decryptString((string) $value);
            }

            return Crypt::decryptString((string) $value);
        } catch (DecryptException) {
            return (string) $value;
        }
    }

    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null || $value === '') {
            return $value;
        }

        $tenantId = $this->resolveTenantId($model, $attributes);

        if ($tenantId !== null) {
            return $this->tenantEncrypter($tenantId)->encryptString((string) $value);
        }

        return Crypt::encryptString((string) $value);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function resolveTenantId(Model $model, array $attributes): ?int
    {
        $raw = $attributes['tenant_id'] ?? $model->getAttribute('tenant_id');
        if ($raw !== null && (int) $raw > 0) {
            return (int) $raw;
        }

        $context = app(CurrentTenant::class);

        return $context->has() ? $context->id() : null;
    }

    private function tenantEncrypter(int $tenantId): Encrypter
    {
        $rawKey = (string) config('app.key');
        if (str_starts_with($rawKey, 'base64:')) {
            $decoded = base64_decode(substr($rawKey, 7), true);
            $masterKey = $decoded !== false ? $decoded : $rawKey;
        } else {
            $masterKey = $rawKey;
        }

        $cipher = (string) config('app.cipher', 'AES-256-CBC');
        $keyLength = strtolower($cipher) === 'aes-128-cbc' ? 16 : 32;
        $derivedKey = hash_hkdf('sha256', $masterKey, $keyLength, "tenant:{$tenantId}");

        return new Encrypter($derivedKey, $cipher);
    }
}

