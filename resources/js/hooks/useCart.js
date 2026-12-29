import { router, usePage } from '@inertiajs/react';

export default function useCart() {
    const cart = usePage().props.cart || { items: [], count: 0, subtotal: 0 };
    const items = cart.items || [];

    const addItem = (product, quantity = 1) => router.post(
        route('cart.items.store'),
        { product_id: product.id, quantity },
        { preserveScroll: true }
    );

    const updateQuantity = (cartItemId, quantity) => router.patch(
        route('cart.items.update', cartItemId),
        { quantity },
        { preserveScroll: true }
    );

    const removeItem = (cartItemId) => router.delete(
        route('cart.items.destroy', cartItemId),
        { preserveScroll: true }
    );

    const clearCart = () => router.delete(
        route('cart.clear'),
        { preserveScroll: true }
    );

    const quantityFor = (productId) => items.find(
        (item) => Number(item.product_id) === Number(productId)
    )?.quantity || 0;

    const setProductQuantity = (productId, quantity) => {
        const cartItem = items.find((item) => Number(item.product_id) === Number(productId));
        if (!cartItem) {
            if (quantity > 0) {
                return router.post(route('cart.items.store'), { product_id: productId, quantity }, { preserveScroll: true });
            }
            return;
        }

        if (quantity <= 0) {
            return removeItem(cartItem.id);
        }

        return updateQuantity(cartItem.id, quantity);
    };

    return {
        items,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        quantityFor,
        setProductQuantity,
        count: Number(cart.count) || 0,
        unavailableCount: Number(cart.unavailableCount) || 0,
        subtotal: Number(cart.subtotal) || 0,
        discount: Number(cart.discount) || 0,
        coupon: cart.coupon || null,
    };
}
