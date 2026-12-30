<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'address_id' => ['nullable', 'integer', 'exists:addresses,id'],
            'save_address' => ['nullable', 'boolean'],
            'address_label' => ['nullable', 'string', 'max:40'],
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'customer_phone' => ['required', 'string', 'regex:/^[6-9][0-9]{9}$/'],
            'shipping_address_line_1' => ['required', 'string', 'max:255'],
            'shipping_address_line_2' => ['nullable', 'string', 'max:255'],
            'shipping_city' => ['required', 'string', 'max:100'],
            'shipping_state' => ['required', 'string', 'max:100'],
            'shipping_pincode' => ['required', 'string', 'regex:/^[1-9][0-9]{5}$/'],
            'shipping_country' => ['nullable', 'string', 'max:100'],
            'shipping_landmark' => ['nullable', 'string', 'max:160'],
            'payment_method' => ['required', 'in:online'],
            'order_notes' => ['nullable', 'string', 'max:500'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'customer_phone.regex' => 'Please enter a valid 10-digit Indian mobile number.',
            'shipping_pincode.regex' => 'Please enter a valid 6-digit Indian PIN code.',
            'payment_method.in' => 'Only online payment is available for checkout.',
        ];
    }
}
