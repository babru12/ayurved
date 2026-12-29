<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'user_id', 'number', 'status', 'payment_status', 'payment_method', 'coupon_id', 'razorpay_order_id',
        'razorpay_payment_id', 'coupon_code', 'subtotal', 'discount', 'shipping', 'total',
        'recipient_name', 'phone', 'address_line_1', 'address_line_2', 'city', 'state',
        'postal_code', 'country', 'paid_at',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2', 'discount' => 'decimal:2', 'shipping' => 'decimal:2',
            'total' => 'decimal:2', 'paid_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }
}
