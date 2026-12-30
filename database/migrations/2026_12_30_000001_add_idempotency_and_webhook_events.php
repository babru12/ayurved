<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('idempotency_key', 100)->nullable()->unique()->after('order_number');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('razorpay_order_id', 120)->nullable()->unique()->after('transaction_id');
            $table->dropIndex(['transaction_id']);
            $table->unique('transaction_id');
        });

        // Backfill razorpay_order_id from existing payment payloads without failing on legacy duplicates.
        $seen = [];
        DB::table('payments')
            ->select(['id', 'payload'])
            ->where('gateway', 'razorpay')
            ->whereNull('razorpay_order_id')
            ->orderBy('id')
            ->chunkById(100, function ($rows) use (&$seen) {
                foreach ($rows as $row) {
                    $payload = is_string($row->payload) ? json_decode($row->payload, true) : null;
                    $rzpOrderId = is_array($payload) ? ($payload['razorpay_order_id'] ?? null) : null;
                    if (! is_string($rzpOrderId) || $rzpOrderId === '' || isset($seen[$rzpOrderId])) {
                        continue;
                    }
                    $seen[$rzpOrderId] = true;
                    DB::table('payments')->where('id', $row->id)->update(['razorpay_order_id' => $rzpOrderId]);
                }
            });

        Schema::create('webhook_events', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 40)->default('razorpay');
            $table->string('event_id', 120);
            $table->string('event_type', 80)->nullable();
            $table->string('payload_hash', 64)->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->unique(['provider', 'event_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_events');

        Schema::table('payments', function (Blueprint $table) {
            $table->dropUnique(['transaction_id']);
            $table->index('transaction_id');
            $table->dropUnique(['razorpay_order_id']);
            $table->dropColumn('razorpay_order_id');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['idempotency_key']);
            $table->dropColumn('idempotency_key');
        });
    }
};
