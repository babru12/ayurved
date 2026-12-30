<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#254C38">
    <link rel="icon" href="{{ asset('favicon.ico') }}" sizes="48x48">
    <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('favicon-32x32.png') }}">
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('apple-touch-icon.png') }}">
    <link rel="manifest" href="{{ asset('site.webmanifest') }}">
    <title>Shipping Label - {{ $shipment->tracking_number }}</title>
    <style>
        * { box-sizing: border-box; }
        body {
            font-family: Arial, Helvetica, sans-serif;
            background: #f3f4f6;
            margin: 0;
            padding: 24px 12px;
            color: #111827;
        }
        .no-print {
            text-align: center;
            margin-bottom: 18px;
            display: flex;
            justify-content: center;
            gap: 10px;
        }
        .btn {
            border: 0;
            border-radius: 8px;
            padding: 10px 20px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
        }
        .btn-primary { background: #254C38; color: #fff; }
        .btn-secondary { background: #e5e7eb; color: #111827; }
        .label {
            width: 420px;
            max-width: 100%;
            background: #fff;
            border: 2px solid #000;
            margin: 0 auto;
            padding: 14px;
            font-size: 12px;
            line-height: 1.4;
        }
        .row-between {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .header {
            border-bottom: 2px solid #000;
            padding-bottom: 8px;
            margin-bottom: 10px;
        }
        .carrier { font-size: 18px; font-weight: 900; letter-spacing: 0.6px; }
        .sub { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #374151; }
        .pin-box {
            border: 2px solid #000;
            padding: 3px 8px;
            font-size: 18px;
            font-weight: 900;
            font-family: monospace;
        }
        .barcode-wrap {
            text-align: center;
            padding: 10px 0;
            border-bottom: 1px dashed #000;
            margin-bottom: 10px;
        }
        .awb {
            font-family: monospace;
            font-size: 14px;
            font-weight: 800;
            letter-spacing: 1.6px;
            margin-top: 6px;
        }
        .section-label {
            font-size: 10px;
            text-transform: uppercase;
            font-weight: 700;
            color: #4b5563;
            margin-bottom: 2px;
        }
        .box {
            padding-bottom: 8px;
            margin-bottom: 8px;
            border-bottom: 1px solid #d1d5db;
        }
        .payment-banner {
            border: 2px solid #000;
            padding: 6px;
            text-align: center;
            font-weight: 900;
            font-size: 13px;
            margin-bottom: 10px;
        }
        .payment-prepaid { background: #111827; color: #fff; }
        .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            border-top: 1px solid #000;
            padding-top: 8px;
            margin-top: 8px;
        }
        table.items {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            font-size: 11px;
        }
        table.items th, table.items td {
            border: 1px solid #d1d5db;
            padding: 4px 6px;
            text-align: left;
        }
        table.items th { background: #f9fafb; font-size: 10px; text-transform: uppercase; }
        .footer {
            margin-top: 10px;
            padding-top: 6px;
            border-top: 1px dashed #000;
            text-align: center;
            font-size: 10px;
            color: #4b5563;
        }
        @media print {
            body { background: #fff; padding: 0; }
            .no-print { display: none; }
            .label { border: 2px solid #000; page-break-inside: avoid; }
        }
    </style>
</head>
<body>
    <div class="no-print">
        <button class="btn btn-primary" onclick="window.print()">Print Thermal Label</button>
        <button class="btn btn-secondary" onclick="window.close()">Close</button>
    </div>

    <div class="label">
        <div class="header row-between">
            <div>
                <div class="carrier">{{ strtoupper($shipment->delivery_partner_code ?: 'EKART') }}</div>
                <div class="sub">{{ $shipment->carrier_name }} · {{ strtoupper($shipment->service_type) }}</div>
            </div>
            <div class="pin-box">
                {{ substr($order->shipping_pincode, 0, 3) }}-{{ substr($order->shipping_pincode, 3, 3) }}
            </div>
        </div>

        <div class="barcode-wrap">
            @php
                $seed = md5($shipment->tracking_number);
            @endphp
            <svg width="320" height="48" viewBox="0 0 320 48" xmlns="http://www.w3.org/2000/svg" aria-label="Tracking barcode">
                @for($i = 0; $i < 64; $i++)
                    @php
                        $val = hexdec($seed[$i % 32]);
                        $w = ($val % 3) + 1;
                    @endphp
                    @if($i % 2 === 0)
                        <rect x="{{ 10 + $i * 4.7 }}" y="2" width="{{ $w }}" height="44" fill="#000" />
                    @endif
                @endfor
            </svg>
            <div class="awb">AWB: {{ $shipment->tracking_number }}</div>
        </div>

        <div class="box">
            <div class="section-label">Deliver To</div>
            <div style="font-size: 14px; font-weight: 800;">{{ $order->customer_name }}</div>
            <div>{{ $order->shipping_address_line_1 }}</div>
            @if($order->shipping_address_line_2)
                <div>{{ $order->shipping_address_line_2 }}</div>
            @endif
            <div>{{ $order->shipping_city }}, {{ $order->shipping_state }} - <strong>{{ $order->shipping_pincode }}</strong></div>
            @if($order->shipping_landmark)
                <div style="font-size: 11px; color: #4b5563;">Landmark: {{ $order->shipping_landmark }}</div>
            @endif
            <div style="margin-top: 3px;"><strong>Phone:</strong> +91 {{ $order->customer_phone }}</div>
        </div>

        @if($shipment->is_cod)
            <div class="payment-banner">
                CASH ON DELIVERY · COLLECT ₹{{ number_format((float) $shipment->cod_amount, 2) }}
            </div>
        @else
            <div class="payment-banner payment-prepaid">
                PREPAID ORDER · DO NOT COLLECT CASH
            </div>
        @endif

        <div class="box" style="font-size: 11px;">
            <div class="section-label">Shipper / Return If Undelivered</div>
            <strong>{{ $merchantName }}</strong><br>
            {{ $pickupAddress }}<br>
            PIN: {{ $pickupPincode }} @if($partner->pickup_phone) · Ph: {{ $partner->pickup_phone }} @endif
        </div>

        <table class="items">
            <thead>
                <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Qty</th>
                </tr>
            </thead>
            <tbody>
                @foreach($order->items as $item)
                    <tr>
                        <td>{{ $item->product_name }}</td>
                        <td>{{ $item->sku ?: '—' }}</td>
                        <td>{{ $item->quantity }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <div class="grid">
            <div>
                <div class="section-label">Order Ref</div>
                <strong>#{{ $order->order_number }}</strong>
            </div>
            <div>
                <div class="section-label">Date</div>
                <span>{{ ($shipment->dispatched_at ?: now())->format('d M Y') }}</span>
            </div>
            <div>
                <div class="section-label">Weight / Dim</div>
                <span>{{ $shipment->package_weight_kg }} kg ({{ $shipment->length_cm }}×{{ $shipment->width_cm }}×{{ $shipment->height_cm }} cm)</span>
            </div>
            <div>
                <div class="section-label">Invoice Total</div>
                <span>₹{{ number_format((float) $order->total_amount, 2) }}</span>
            </div>
        </div>

        <div class="footer">
            tijocity45 · Track at {{ url('/track-order?tracking_number=' . urlencode($shipment->tracking_number)) }}
        </div>
    </div>
</body>
</html>
