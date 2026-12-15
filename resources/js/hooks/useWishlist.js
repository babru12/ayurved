import { useEffect, useState } from 'react';

const STORAGE_KEY = 'ayurveda-wishlist';

export default function useWishlist() {
    const [items, setItems] = useState([]);

    useEffect(() => {
        try {
            setItems(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]'));
        } catch {
            setItems([]);
        }
    }, []);

    useEffect(() => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }, [items]);

    const toggle = (product) => setItems((current) => current.some((item) => item.id === product.id)
        ? current.filter((item) => item.id !== product.id)
        : [...current, product]);

    return { items, toggle, contains: (id) => items.some((item) => item.id === id) };
}
