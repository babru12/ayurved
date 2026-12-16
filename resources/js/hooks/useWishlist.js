import { useEffect, useState } from 'react';

const STORAGE_KEY = 'ayurveda-wishlist';
const WISHLIST_EVENT = 'ayurveda-wishlist-updated';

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
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: items }));
}

export default function useWishlist() {
    const [items, setItems] = useState(readStorage);

    useEffect(() => {
        const sync = (event) => {
            if (event.type === WISHLIST_EVENT) {
                setItems(Array.isArray(event.detail) ? event.detail : readStorage());
            } else if (event.key === STORAGE_KEY) {
                setItems(readStorage());
            }
        };

        window.addEventListener(WISHLIST_EVENT, sync);
        window.addEventListener('storage', sync);
        return () => {
            window.removeEventListener(WISHLIST_EVENT, sync);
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

    const toggle = (product) => updateItems((current) => (
        current.some((item) => item.id === product.id)
            ? current.filter((item) => item.id !== product.id)
            : [...current, product]
    ));

    const removeItem = (id) => updateItems((current) => current.filter((item) => item.id !== id));
    const clearWishlist = () => updateItems([]);

    return {
        items,
        toggle,
        removeItem,
        clearWishlist,
        contains: (id) => items.some((item) => item.id === id),
        count: items.length,
    };
}
