import { useEffect, useState } from 'react';

const STORAGE_KEY = 'ayurveda-cart';
const CART_EVENT = 'ayurveda-cart-updated';

function readStorage() {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeStorage(items) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: items }));
}

export default function useCart() {
    const [items, setItems] = useState(readStorage);

    useEffect(() => {
        const sync = (event) => {
            if (event.type === CART_EVENT) {
                setItems(Array.isArray(event.detail) ? event.detail : readStorage());
            } else if (event.key === STORAGE_KEY) {
                setItems(readStorage());
            }
        };

        window.addEventListener(CART_EVENT, sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener(CART_EVENT, sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    const updateItems = (updater) => {
        setItems((current) => {
            const next = typeof updater === 'function' ? updater(current) : updater;
            writeStorage(next);
            return next;
        });
    };

    const addItem = (product, quantity = 1) => updateItems((current) => {
        const existing = current.find((item) => item.id === product.id);
        return existing
            ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item)
            : [...current, { ...product, quantity }];
    });

    const updateQuantity = (id, quantity) => updateItems((current) => {
        if (quantity <= 0) {
            return current.filter((item) => item.id !== id);
        }
        return current.map((item) => item.id === id ? { ...item, quantity } : item);
    });

    const removeItem = (id) => updateItems((current) => current.filter((item) => item.id !== id));
    const clearCart = () => updateItems([]);

    const count = items.reduce((total, item) => total + (Number(item.quantity) || 0), 0);
    const subtotal = items.reduce((total, item) => total + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);

    return { items, addItem, updateQuantity, removeItem, clearCart, count, subtotal };
}
