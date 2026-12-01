<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionQuotation extends Model
{
    use HasFactory;

    protected $table = 'subscription_quotations';

    protected $fillable = [
        'quotation_number',
        'tenant_id',
        'subscriber_user_id',
        'prospect_name',
        'prospect_email',
        'prospect_phone',
        'saas_plan_id',
        'created_by',
        'title',
        'billing_cycle',
        'base_price',
        'discount_percent',
        'yearly_free_months',
        'final_price',
        'currency_code',
        'max_pharmacies',
        'max_branches',
        'max_users',
        'max_medicines',
        'requested_module_keys',
        'valid_until',
        'notes',
        'status',
        'responded_at',
    ];

    protected function casts(): array
    {
        return [
            'base_price' => 'decimal:2',
            'discount_percent' => 'decimal:2',
            'yearly_free_months' => 'integer',
            'final_price' => 'decimal:2',
            'max_pharmacies' => 'integer',
            'max_branches' => 'integer',
            'max_users' => 'integer',
            'max_medicines' => 'integer',
            'requested_module_keys' => 'array',
            'valid_until' => 'date',
            'responded_at' => 'datetime',
        ];
    }

    public function isActionable(): bool
    {
        if ($this->status !== 'sent') {
            return false;
        }

        return $this->valid_until === null || ! $this->valid_until->isPast();
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function subscriber(): BelongsTo
    {
        return $this->belongsTo(User::class, 'subscriber_user_id');
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(SaasPlan::class, 'saas_plan_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}

