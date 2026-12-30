<?php

namespace App\Services\Delivery;

use App\Models\Order;
use App\Models\Shipment;

interface DeliveryPartnerInterface
{
    public function checkPincodeServiceability(string $pincode, bool $isCod = false, array $package = []): array;

    public function createShipment(Order $order, ?string $serviceType = null): Shipment;

    public function trackShipment(Shipment|string $trackingOrShipment): array;

    public function cancelShipment(Shipment $shipment, ?string $reason = null): bool;

    public function getShippingLabel(Shipment $shipment): ?array;

    public function fetchPickupAddresses(): array;
}
