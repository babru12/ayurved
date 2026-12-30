<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('delivery_partners', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('code', 60)->unique();
            $table->string('client_id', 160)->nullable();
            $table->string('api_key', 255)->nullable();
            $table->text('api_secret')->nullable();
            $table->text('bearer_token')->nullable();
            $table->string('api_base_url', 255)->default('https://app.elite.ekartlogistics.in');
            $table->string('tracking_url_template', 255)->nullable();
            $table->string('webhook_secret', 255)->nullable();
            $table->string('pickup_alias', 120)->nullable();
            $table->string('pickup_name', 160)->nullable();
            $table->string('pickup_pincode', 10)->default('751012');
            $table->text('pickup_address')->nullable();
            $table->string('pickup_city', 100)->nullable();
            $table->string('pickup_state', 100)->nullable();
            $table->string('pickup_phone', 20)->nullable();
            $table->string('seller_gst_tin', 30)->nullable();
            $table->string('default_service_type', 20)->default('SURFACE');
            $table->boolean('is_sandbox')->default(true);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('store_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->text('value')->nullable();
            $table->string('label', 160)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_settings');
        Schema::dropIfExists('delivery_partners');
    }
};
