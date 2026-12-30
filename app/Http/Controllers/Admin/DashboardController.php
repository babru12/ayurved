<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Shipment;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/dashboard/Dashboard', [
            'stats' => [
                'products' => Product::count(),
                'activeProducts' => Product::where('is_active', true)->count(),
                'categories' => Category::count(),
                'customers' => User::where('role', 'customer')->count(),
                'lowStock' => Product::where('stock', '<=', 10)->count(),
                'orders' => Order::count(),
                'shipped' => Shipment::whereIn('status', ['manifested', 'picked_up', 'in_transit', 'out_for_delivery'])->count(),
            ],
            'recentProducts' => Product::with('category')
                ->latest()
                ->take(5)
                ->get(),
            'categories' => Category::withCount('products')
                ->orderBy('sort_order')
                ->get(),
        ]);
    }
}
