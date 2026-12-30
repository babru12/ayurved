<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Shipment extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'delivery_partner_id',
        'delivery_partner_code',
        'carrier_name',
        'tracking_number',
        'waybill',
        'client_id',
        'service_type',
        'pickup_pincode',
        'destination_pincode',
        'package_weight_kg',
        'length_cm',
        'width_cm',
        'height_cm',
        'is_cod',
        'cod_amount',
        'estimated_shipping_charge',
        'status',
        'expected_delivery_date',
        'dispatched_at',
        'delivered_at',
        'cancelled_at',
        'last_synced_at',
        'label_url',
        'public_tracking_url',
        'tracking_history',
        'ndr_details',
        'api_request',
        'api_response',
        'last_error',
    ];

    protected function casts(): array
    {
        return [
            'package_weight_kg' => 'decimal:3',
            'length_cm' => 'integer',
            'width_cm' => 'integer',
            'height_cm' => 'integer',
            'is_cod' => 'boolean',
            'cod_amount' => 'decimal:2',
            'estimated_shipping_charge' => 'decimal:2',
            'expected_delivery_date' => 'datetime',
            'dispatched_at' => 'datetime',
            'delivered_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'last_synced_at' => 'datetime',
            'tracking_history' => 'array',
            'ndr_details' => 'array',
            'api_request' => 'array',
            'api_response' => 'array',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function partner(): BelongsTo
    {
        return $this->belongsTo(DeliveryPartner::class, 'delivery_partner_id');
    }

    public function isCancellable(): bool
    {
        return ! empty($this->tracking_number)
            && ! in_array($this->status, ['delivered', 'cancelled', 'rto_initiated', 'failed'], true);
    }
}
