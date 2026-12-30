<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'label',
    ];

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $setting = self::query()->where('key', $key)->first();

        return $setting !== null ? $setting->value : $default;
    }

    public static function setValue(string $key, mixed $value, ?string $label = null): self
    {
        return self::query()->updateOrCreate(
            ['key' => $key],
            array_filter([
                'value' => $value !== null ? (string) $value : null,
                'label' => $label,
            ], fn ($v) => $v !== null || $key !== '')
        );
    }

    /**
     * Resolve effective shipping fee and free-shipping threshold.
     *
     * @return array{shipping_charge: float, free_shipping_threshold: float, auto_create_shipment: bool, default_service_type: string}
     */
    public static function shippingConfig(): array
    {
        return [
            'shipping_charge' => max(0, (float) self::getValue('shipping_charge', '49.00')),
            'free_shipping_threshold' => max(0, (float) self::getValue('free_shipping_threshold', '499.00')),
            'auto_create_shipment' => (string) self::getValue('ekart_auto_create_shipment', '1') === '1',
            'default_service_type' => strtoupper((string) self::getValue('default_service_type', config('services.ekart.default_service_type', 'SURFACE'))),
        ];
    }

    public static function calculateShipping(float $subtotal): float
    {
        if ($subtotal <= 0) {
            return 0.0;
        }

        $config = self::shippingConfig();
        if ($config['free_shipping_threshold'] > 0 && $subtotal >= $config['free_shipping_threshold']) {
            return 0.0;
        }

        return round($config['shipping_charge'], 2);
    }
}
