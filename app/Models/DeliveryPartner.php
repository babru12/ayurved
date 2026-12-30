<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DeliveryPartner extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'client_id',
        'api_key',
        'api_secret',
        'bearer_token',
        'api_base_url',
        'tracking_url_template',
        'webhook_secret',
        'pickup_alias',
        'pickup_name',
        'pickup_pincode',
        'pickup_address',
        'pickup_city',
        'pickup_state',
        'pickup_phone',
        'seller_gst_tin',
        'default_service_type',
        'is_sandbox',
        'is_default',
        'is_active',
    ];

    protected $hidden = [
        'api_secret',
        'bearer_token',
        'webhook_secret',
    ];

    protected function casts(): array
    {
        return [
            'is_sandbox' => 'boolean',
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    public static function getDefaultPartner(): ?self
    {
        return self::query()->where('is_active', true)->where('is_default', true)->first()
            ?: self::query()->where('is_active', true)->orderBy('id')->first();
    }
}
