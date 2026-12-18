<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->decimal('net_quantity', 10, 2)->nullable()->after('sku');
            $table->string('unit', 30)->nullable()->after('net_quantity');
            $table->integer('weight_grams')->nullable()->after('unit');
            $table->date('manufactured_at')->nullable()->after('stock');
            $table->date('expires_at')->nullable()->after('manufactured_at');
            $table->string('shelf_life', 80)->nullable()->after('expires_at');
            $table->string('batch_number', 80)->nullable()->after('shelf_life');
            $table->string('dosha_type', 40)->nullable()->after('batch_number');
            $table->string('origin', 120)->nullable()->after('dosha_type');
            $table->text('ingredients')->nullable()->after('description');
            $table->text('benefits')->nullable()->after('ingredients');
            $table->text('how_to_use')->nullable()->after('benefits');
            $table->text('storage_instructions')->nullable()->after('how_to_use');
            $table->boolean('is_organic')->default(true)->after('is_featured');
            $table->boolean('is_vegan')->default(true)->after('is_organic');
            $table->boolean('is_cruelty_free')->default(true)->after('is_vegan');
            $table->boolean('is_gmp_certified')->default(false)->after('is_cruelty_free');
            $table->integer('low_stock_threshold')->default(10)->after('stock');
        });

        Schema::create('product_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->boolean('is_primary')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_images');

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn([
                'net_quantity',
                'unit',
                'weight_grams',
                'manufactured_at',
                'expires_at',
                'shelf_life',
                'batch_number',
                'dosha_type',
                'origin',
                'ingredients',
                'benefits',
                'how_to_use',
                'storage_instructions',
                'is_organic',
                'is_vegan',
                'is_cruelty_free',
                'is_gmp_certified',
                'low_stock_threshold',
            ]);
        });
    }
};
