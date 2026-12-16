import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import ProductCard from '@/components/frontend/ProductCard';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';

const products = [
    {
        id: 1,
        name: 'Amla Herbal Juice',
        subtitle: 'A refreshing daily wellness ritual',
        category: 'Daily Nutrition',
        price: 399,
        oldPrice: 499,
        rating: '4.8',
        image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=800&q=85',
        tag: 'BESTSELLER',
    },
    {
        id: 2,
        name: 'Pure Herbal Hair Oil',
        subtitle: 'Traditional care for your hair',
        category: 'Hair Care',
        price: 299,
        oldPrice: 399,
        rating: '4.7',
        image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&q=85',
        tag: 'POPULAR',
    },
    {
        id: 3,
        name: 'Turmeric Herbal Powder',
        subtitle: 'A versatile botanical essential',
        category: 'Herbal Wellness',
        price: 249,
        oldPrice: 299,
        rating: '4.9',
        image: '/herobanner/haldi.png',
        tag: 'NATURAL',
    },
    {
        id: 4,
        name: 'Herbal Skin Cream',
        subtitle: 'Gentle care for your daily routine',
        category: 'Skin Care',
        price: 349,
        oldPrice: 449,
        rating: '4.8',
        image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=800&q=85',
        tag: 'NEW',
    },
    {
        id: 5,
        name: 'Amla Zing Blast',
        subtitle: 'Amla and herbs in a convenient blend',
        category: 'Daily Nutrition',
        price: 299,
        oldPrice: 349,
        rating: '4.9',
        image: '/herobanner/amlazing.png',
        tag: 'FAN FAVORITE',
    },
    {
        id: 6,
        name: 'Haldi Chandan Soap',
        subtitle: 'A gentle turmeric and sandalwood ritual',
        category: 'Skin Care',
        price: 149,
        oldPrice: 199,
        rating: '4.8',
        image: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=800&q=85',
        tag: 'BOTANICAL',
    },
];

const categories = ['All Products', 'Hair Care', 'Skin Care', 'Herbal Wellness', 'Daily Nutrition'];

export default function ProductList() {
    const [activeCategory, setActiveCategory] = useState('All Products');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('featured');
    const { addItem } = useCart();
    const { toggle: toggleWishlist, contains: isWishlisted } = useWishlist();

    const visibleProducts = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();
        const result = products.filter((product) => {
            const matchesCategory = activeCategory === 'All Products' || product.category === activeCategory;
            const matchesSearch = !normalizedSearch || `${product.name} ${product.subtitle} ${product.category}`.toLowerCase().includes(normalizedSearch);
            return matchesCategory && matchesSearch;
        });

        if (sort === 'price-low') result.sort((a, b) => a.price - b.price);
        if (sort === 'price-high') result.sort((a, b) => b.price - a.price);
        if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));

        return result;
    }, [activeCategory, search, sort]);

    return (
        <FrontendLayout>
            <main className="mx-auto min-h-[60vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Shop All' }]} />

                <div className="mt-8 flex flex-col justify-between gap-6 border-b border-[#E8E5D9] pb-8 md:flex-row md:items-end">
                    <div>
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">Thoughtfully chosen</p>
                        <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">Shop all products</h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#697467] md:text-base">
                            Explore everyday essentials inspired by Ayurveda and the goodness of nature.
                        </p>
                    </div>

                    <label className="relative block w-full md:max-w-sm">
                        <span className="sr-only">Search products</span>
                        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search the collection"
                            className="w-full rounded-xl border border-[#E8E5D9] bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#254C38] focus:ring-2 focus:ring-[#254C38]/10"
                        />
                    </label>
                </div>

                <div className="mt-7 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <nav aria-label="Filter by category" className="flex gap-2 overflow-x-auto pb-1">
                        {categories.map((category) => (
                            <button
                                key={category}
                                type="button"
                                onClick={() => setActiveCategory(category)}
                                aria-pressed={activeCategory === category}
                                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${activeCategory === category ? 'bg-[#254C38] text-white' : 'bg-white text-[#536155] ring-1 ring-inset ring-[#E8E5D9] hover:ring-[#254C38]/40'}`}
                            >
                                {category}
                            </button>
                        ))}
                    </nav>

                    <div className="flex items-center justify-between gap-3 text-sm text-[#697467] lg:justify-end">
                        <p aria-live="polite">{visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}</p>
                        <label className="flex items-center gap-2">
                            <SlidersHorizontal size={16} aria-hidden="true" />
                            <span className="sr-only">Sort products</span>
                            <select
                                value={sort}
                                onChange={(event) => setSort(event.target.value)}
                                className="rounded-lg border border-[#E8E5D9] bg-white px-3 py-2 text-sm text-[#243B2D] outline-none focus:border-[#254C38]"
                            >
                                <option value="featured">Featured</option>
                                <option value="price-low">Price: low to high</option>
                                <option value="price-high">Price: high to low</option>
                                <option value="name">Name: A to Z</option>
                            </select>
                        </label>
                    </div>
                </div>

                {visibleProducts.length > 0 ? (
                    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                        {visibleProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onAdd={addItem}
                                onToggleWishlist={toggleWishlist}
                                isWishlisted={isWishlisted(product.id)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="my-16 rounded-2xl border border-dashed border-[#D8D8C9] bg-white px-6 py-14 text-center">
                        <h2 className="font-lora text-2xl text-[#254C38]">No products found</h2>
                        <p className="mt-2 text-sm text-[#697467]">Try another search or choose a different category.</p>
                        <button
                            type="button"
                            onClick={() => { setSearch(''); setActiveCategory('All Products'); }}
                            className="mt-5 text-sm font-semibold text-[#254C38] underline underline-offset-4"
                        >
                            Clear filters
                        </button>
                    </div>
                )}
            </main>
        </FrontendLayout>
    );
}
