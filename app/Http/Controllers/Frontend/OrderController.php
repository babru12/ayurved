<?php

namespace App\Http\Controllers\Frontend;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('frontend/orders/OrderList', [
            'orders' => $request->user()->orders()
                ->withCount('items')
                ->latest()
                ->get(['id', 'number', 'status', 'payment_status', 'total', 'created_at'])
                ->map(fn ($order) => [
                    'id' => $order->id,
                    'number' => $order->number,
                    'status' => $order->status === 'review_required' ? 'Payment received · order needs review' : ucfirst($order->status),
                    'payment_status' => ucfirst($order->payment_status),
                    'total' => (float) $order->total,
                    'item_count' => $order->items_count,
                    'created_at' => $order->created_at->format('M j, Y'),
                ]),
        ]);
    }
}
