<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->string('search'));
        $categoryId = $request->integer('category_id');

        $products = Product::with('category')
            ->withCount('images')
            ->when($search !== '', fn ($q) => $q->where(fn ($sub) => $sub
                ->where('name', 'like', "%{$search}%")
                ->orWhere('sku', 'like', "%{$search}%")
                ->orWhere('batch_number', 'like', "%{$search}%")))
            ->when($categoryId > 0, fn ($q) => $q->where('category_id', $categoryId))
            ->latest()
            ->get()
            ->each(fn (Product $product) => $product->image = $this->imageUrl($product->image));

        return Inertia::render('admin/products/ProductList', [
            'products' => $products,
            'categories' => Category::orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'search' => $search,
                'category_id' => $categoryId > 0 ? (string) $categoryId : '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/products/ProductCreate', [
            'categories' => Category::where('is_active', true)->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateProduct($request);
        $validated['slug'] = $this->uniqueSlug(($validated['slug'] ?? '') ?: $validated['name']);

        $product = Product::create($validated);
        $this->syncImages($request, $product);

        return redirect()->route('admin.products.index')->with('success', 'Product created.');
    }

    public function edit(Product $product): Response
    {
        $product->load('images');
        $product->image = $this->imageUrl($product->image);
        $product->images->each(fn (ProductImage $image) => $image->path = $this->imageUrl($image->path));

        return Inertia::render('admin/products/ProductEdit', [
            'product' => $product,
            'categories' => Category::orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $this->validateProduct($request, $product->id);
        $validated['slug'] = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : $this->uniqueSlug($validated['name'], $product->id);

        $product->update($validated);
        $this->syncImages($request, $product);

        return redirect()->route('admin.products.index')->with('success', 'Product updated.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        foreach ($product->images as $img) {
            $this->deleteLocalFile($img->path);
        }
        $product->delete();

        return back()->with('success', 'Product deleted.');
    }

    private function validateProduct(Request $request, ?int $productId = null): array
    {
        $validated = $request->validate([
            'category_id' => ['nullable', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:180', Rule::unique('products', 'slug')->ignore($productId)],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'ingredients' => ['nullable', 'string'],
            'benefits' => ['nullable', 'string'],
            'how_to_use' => ['nullable', 'string'],
            'storage_instructions' => ['nullable', 'string'],
            'sku' => ['nullable', 'string', 'max:80', Rule::unique('products', 'sku')->ignore($productId)],
            'net_quantity' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['nullable', 'string', 'max:30'],
            'weight_grams' => ['nullable', 'integer', 'min:0'],
            'price' => ['required', 'numeric', 'min:0'],
            'compare_at_price' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0'],
            'manufactured_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:manufactured_at'],
            'shelf_life' => ['nullable', 'string', 'max:80'],
            'batch_number' => ['nullable', 'string', 'max:80'],
            'mfg_license_no' => ['nullable', 'string', 'max:100'],
            'dosha_type' => ['nullable', 'string', 'max:40'],
            'origin' => ['nullable', 'string', 'max:120'],
            'tag' => ['nullable', 'string', 'max:40'],
            'image' => ['nullable', 'string', 'max:500'],
            'is_active' => ['boolean'],
            'is_featured' => ['boolean'],
            'is_organic' => ['boolean'],
            'is_vegan' => ['boolean'],
            'is_cruelty_free' => ['boolean'],
            'is_gmp_certified' => ['boolean'],
            'uploaded_images' => ['nullable', 'array', 'max:10'],
            'uploaded_images.*' => ['image', 'mimes:jpeg,jpg,png,webp', 'max:4096'],
            'image_urls' => ['nullable', 'array', 'max:10'],
            'image_urls.*' => ['nullable', 'string', 'max:500'],
            'removed_image_ids' => ['nullable', 'array'],
            'removed_image_ids.*' => ['integer'],
            'primary_image_key' => ['nullable', 'string', 'max:100'],
        ]);

        unset(
            $validated['uploaded_images'],
            $validated['image_urls'],
            $validated['removed_image_ids'],
            $validated['primary_image_key'],
        );

        $validated['category_id'] = ($validated['category_id'] ?? '') ?: null;
        $validated['net_quantity'] = ($validated['net_quantity'] ?? '') !== '' ? $validated['net_quantity'] : null;
        $validated['weight_grams'] = ($validated['weight_grams'] ?? '') !== '' ? $validated['weight_grams'] : null;
        $validated['compare_at_price'] = ($validated['compare_at_price'] ?? '') !== '' ? $validated['compare_at_price'] : null;
        $validated['low_stock_threshold'] = $validated['low_stock_threshold'] ?? 10;
        $validated['is_active'] = $request->boolean('is_active', true);
        $validated['is_featured'] = $request->boolean('is_featured', false);
        $validated['is_organic'] = $request->boolean('is_organic', true);
        $validated['is_vegan'] = $request->boolean('is_vegan', true);
        $validated['is_cruelty_free'] = $request->boolean('is_cruelty_free', true);
        $validated['is_gmp_certified'] = $request->boolean('is_gmp_certified', false);

        return $validated;
    }

    private function syncImages(Request $request, Product $product): void
    {
        $removedIds = collect($request->input('removed_image_ids', []))
            ->map(fn ($id) => (int) $id)
            ->filter()
            ->all();

        if (! empty($removedIds)) {
            $toDelete = $product->images()->whereIn('id', $removedIds)->get();
            foreach ($toDelete as $img) {
                $this->deleteLocalFile($img->path);
                $img->delete();
            }
        }

        $product->images()->get()->each(function (ProductImage $image): void {
            $normalizedPath = $this->imageUrl($image->path);
            if ($normalizedPath !== $image->path) {
                $image->update(['path' => $normalizedPath]);
            }
        });

        $nextOrder = (int) $product->images()->max('sort_order') + 1;
        $createdByKey = [];

        foreach ($request->file('uploaded_images', []) as $index => $file) {
            $storedPath = $file->store('products', 'public');
            $createdByKey["file:{$index}"] = $product->images()->create([
                'path' => '/storage/'.ltrim($storedPath, '/'),
                'is_primary' => false,
                'sort_order' => $nextOrder++,
            ]);
        }

        foreach ($request->input('image_urls', []) as $index => $url) {
            $cleanUrl = trim((string) $url);
            if ($cleanUrl === '') {
                continue;
            }
            $createdByKey["url:{$index}"] = $product->images()->create([
                'path' => $cleanUrl,
                'is_primary' => false,
                'sort_order' => $nextOrder++,
            ]);
        }

        $allImages = $product->images()->get();
        if ($allImages->isEmpty()) {
            if (! empty($removedIds)) {
                $product->update(['image' => null]);
                return;
            }

            if (filled($product->image)) {
                $product->images()->create([
                    'path' => $this->imageUrl($product->image),
                    'is_primary' => true,
                    'sort_order' => 0,
                ]);
            }
            return;
        }

        $primaryKey = (string) $request->input('primary_image_key', '');
        $primaryImage = null;

        if (str_starts_with($primaryKey, 'existing:')) {
            $existingId = (int) substr($primaryKey, 9);
            $primaryImage = $allImages->firstWhere('id', $existingId);
        } elseif (isset($createdByKey[$primaryKey])) {
            $primaryImage = $createdByKey[$primaryKey];
        }

        if (! $primaryImage) {
            $primaryImage = $allImages->firstWhere('is_primary', true) ?? $allImages->first();
        }

        $product->images()->update(['is_primary' => false]);
        $primaryImage->update(['is_primary' => true]);
        $product->update(['image' => $primaryImage->path]);
    }

    private function deleteLocalFile(?string $path): void
    {
        if (! $path) {
            return;
        }

        $host = parse_url($path, PHP_URL_HOST);
        $urlPath = parse_url($path, PHP_URL_PATH) ?: $path;
        if ($host && ! in_array($host, ['localhost', '127.0.0.1', '::1'], true)) {
            return;
        }
        if (! str_starts_with($urlPath, '/storage/')) {
            return;
        }

        $relative = substr($urlPath, strlen('/storage/'));
        if (Storage::disk('public')->exists($relative)) {
            Storage::disk('public')->delete($relative);
        }
    }

    private function imageUrl(?string $path): ?string
    {
        if (! filled($path)) {
            return null;
        }

        $host = parse_url($path, PHP_URL_HOST);
        $urlPath = parse_url($path, PHP_URL_PATH) ?: $path;
        if ($host && ! in_array($host, ['localhost', '127.0.0.1', '::1'], true)) {
            return $path;
        }

        if (str_starts_with($urlPath, '/storage/')) {
            return $urlPath;
        }

        if (! $host) {
            return '/storage/'.ltrim($urlPath, '/');
        }

        return $path;
    }

    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'product';
        $slug = $base;
        $counter = 1;

        while (Product::where('slug', $slug)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
