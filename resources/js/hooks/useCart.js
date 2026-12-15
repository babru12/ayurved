import { useEffect, useState } from 'react';

const STORAGE_KEY = 'ayurveda-cart';

export default function useCart() {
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

    const addItem = (product, quantity = 1) => setItems((current) => {
        const existing = current.find((item) => item.id === product.id);
        return existing
            ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item)
            : [...current, { ...product, quantity }];
    });
    const removeItem = (id) => setItems((current) => current.filter((item) => item.id !== id));
    const clearCart = () => setItems([]);

    return { items, addItem, removeItem, clearCart, count: items.reduce((total, item) => total + item.quantity, 0) };
}
