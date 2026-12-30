<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', '/auth/google/callback'),
    ],

    'ekart' => [
        'base_url' => env('EKART_BASE_URL', 'https://app.elite.ekartlogistics.in'),
        'client_id' => env('EKART_CLIENT_ID'),
        'username' => env('EKART_USERNAME'),
        'password' => env('EKART_PASSWORD'),
        'bearer_token' => env('EKART_BEARER_TOKEN'),
        'webhook_secret' => env('EKART_WEBHOOK_SECRET'),
        'pickup_alias' => env('EKART_PICKUP_ALIAS', 'Bhubaneswar'),
        'pickup_name' => env('EKART_PICKUP_NAME', 'AyurVeda Central Dispatch'),
        'pickup_pincode' => env('EKART_PICKUP_PINCODE', '751012'),
        'pickup_address' => env('EKART_PICKUP_ADDRESS', 'Krisna tower, Bhubaneswar, Odisha'),
        'pickup_city' => env('EKART_PICKUP_CITY', 'Bhubaneshwar'),
        'pickup_state' => env('EKART_PICKUP_STATE', 'Orissa'),
        'pickup_phone' => env('EKART_PICKUP_PHONE', '9853009996'),
        'seller_gst_tin' => env('EKART_SELLER_GST', '21CSQPM0662Q3Z5'),
        'default_service_type' => env('EKART_SERVICE_TYPE', 'SURFACE'),
        'sandbox' => filter_var(env('EKART_SANDBOX', true), FILTER_VALIDATE_BOOLEAN),
    ],

    'razorpay' => [
        'key_id' => env('RAZORPAY_KEY_ID'),
        'key_secret' => env('RAZORPAY_KEY_SECRET'),
        'webhook_secret' => env('RAZORPAY_WEBHOOK_SECRET'),
        'order_expiry_minutes' => max(5, (int) env('RAZORPAY_ORDER_EXPIRY_MINUTES', 30)),
    ],

    'social' => [
        'twitter_handle' => env('SEO_TWITTER_HANDLE'),
    ],

];
