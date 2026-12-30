<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Shipment;
use App\Services\Delivery\DeliveryManager;

class EkartService
{
    public function checkPincodeServiceability(string $pincode, bool $isCod = false, array $package = []): array
    {
        return DeliveryManager::getService()->checkPincodeServiceability($pincode, $isCod, $package);
    }

    public function createShipment(Order $order, ?string $serviceType = null, ?string $partnerCode = null): Shipment
    {
        return DeliveryManager::getService($partnerCode)->createShipment($order, $serviceType);
    }

    public function trackShipment(Shipment|string $trackingOrShipment): array
    {
        if ($trackingOrShipment instanceof Shipment) {
            return DeliveryManager::getService($trackingOrShipment->delivery_partner_code)->trackShipment($trackingOrShipment);
        }

        $shipment = Shipment::query()
            ->where('tracking_number', trim($trackingOrShipment))
            ->orWhereHas('order', fn ($q) => $q->where('order_number', trim($trackingOrShipment)))
            ->first();

        $partnerCode = $shipment?->delivery_partner_code;

        return DeliveryManager::getService($partnerCode)->trackShipment($shipment ?: $trackingOrShipment);
    }

    public function cancelShipment(Shipment $shipment, ?string $reason = null): bool
    {
        return DeliveryManager::getService($shipment->delivery_partner_code)->cancelShipment($shipment, $reason);
    }

    public function getShippingLabel(Shipment $shipment): ?array
    {
        return DeliveryManager::getService($shipment->delivery_partner_code)->getShippingLabel($shipment);
    }
}
