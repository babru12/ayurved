<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('method', 30);
            $table->string('gateway', 60)->nullable();
            $table->string('transaction_id', 120)->nullable()->index();
            $table->decimal('amount', 10, 2);
            $table->string('currency', 10)->default('INR');
            $table->string('status', 30)->default('pending');
            $table->json('payload')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('shipments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('delivery_partner_id')->nullable()->constrained('delivery_partners')->nullOnDelete();
            $table->string('delivery_partner_code', 60)->default('ekart');
            $table->string('carrier_name', 120)->default('Ekart Logistics');
            $table->string('tracking_number', 120)->nullable()->index();
            $table->string('waybill', 120)->nullable();
            $table->string('client_id', 160)->nullable();
            $table->string('service_type', 20)->default('surface');
            $table->string('pickup_pincode', 10)->default('751012');
            $table->string('destination_pincode', 10);
            $table->decimal('package_weight_kg', 8, 3)->default(0.250);
            $table->unsignedInteger('length_cm')->default(20);
            $table->unsignedInteger('width_cm')->default(15);
            $table->unsignedInteger('height_cm')->default(10);
            $table->boolean('is_cod')->default(false);
            $table->decimal('cod_amount', 10, 2)->default(0);
            $table->decimal('estimated_shipping_charge', 10, 2)->nullable();
            $table->string('status', 40)->default('pending');
            $table->timestamp('expected_delivery_date')->nullable();
            $table->timestamp('dispatched_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamp('last_synced_at')->nullable();
            $table->string('label_url', 255)->nullable();
            $table->string('public_tracking_url', 255)->nullable();
            $table->json('tracking_history')->nullable();
            $table->json('ndr_details')->nullable();
            $table->json('api_request')->nullable();
            $table->json('api_response')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();

            $table->unique('order_id');
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipments');
        Schema::dropIfExists('payments');
    }
};
