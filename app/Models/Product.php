<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'subtitle',
        'description',
        'ingredients',
        'benefits',
        'how_to_use',
        'storage_instructions',
        'sku',
        'net_quantity',
        'unit',
        'weight_grams',
        'price',
        'compare_at_price',
        'stock',
        'low_stock_threshold',
        'manufactured_at',
        'expires_at',
        'shelf_life',
        'batch_number',
        'mfg_license_no',
        'dosha_type',
        'origin',
        'tag',
        'image',
        'is_active',
        'is_featured',
        'is_organic',
        'is_vegan',
        'is_cruelty_free',
        'is_gmp_certified',
    ];

    protected function casts(): array
    {
        return [
            'net_quantity' => 'decimal:2',
            'weight_grams' => 'integer',
            'price' => 'decimal:2',
            'compare_at_price' => 'decimal:2',
            'stock' => 'integer',
            'low_stock_threshold' => 'integer',
            'manufactured_at' => 'date:Y-m-d',
            'expires_at' => 'date:Y-m-d',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'is_organic' => 'boolean',
            'is_vegan' => 'boolean',
            'is_cruelty_free' => 'boolean',
            'is_gmp_certified' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order')->orderBy('id');
    }
}
