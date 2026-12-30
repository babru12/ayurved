import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import Breadcrumb from '@/components/common/Breadcrumb';
import Seo from '@/components/common/Seo';
import ProductCard from '@/components/frontend/ProductCard';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import useCart from '@/hooks/useCart';
import useWishlist from '@/hooks/useWishlist';

export default function CategoryProducts({ categories: categoryCards = [], products = [] }) {
    const [selectedCategory, setSelectedCategory] = useState('All');
    const { addItem, quantityFor, setProductQuantity } = useCart();
    const { toggle: toggleWishlist, contains: isWishlisted } = useWishlist();

    const filteredProducts = selectedCategory === 'All'
        ? products
        : products.filter((item) => item.category === selectedCategory);

    return (
        <FrontendLayout>
            <Seo
                title="Categories"
                description="Explore Ayurvedic hair care, skin care, oral care, and herbal wellness collections by category at tijocity45."
                canonical="/categories"
            />

            <main className="mx-auto min-h-[60vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
                <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Categories' }]} />

                <div className="mt-8 flex flex-col justify-between gap-6 border-b border-[#E8E5D9] pb-8 md:flex-row md:items-end">
                    <div>
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#A47C45]">
                            Curated Collections
                        </p>
                        <h1 className="font-lora text-4xl font-medium tracking-tight text-[#254C38] md:text-5xl">
                            Shop by category
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#697467] md:text-base">
                            Explore our Ayurvedic essentials organized by your daily wellness rituals.
                        </p>
                    </div>

                    <Link
                        href="/products"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#254C38] transition hover:text-[#A47C45]"
                    >
                        View all products <ArrowRight size={16} />
                    </Link>
                </div>

                <section className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
                    {categoryCards.map((category) => {
                        const active = selectedCategory === category.name;
                        return (
                            <button
                                key={category.name}
                                type="button"
                                onClick={() => setSelectedCategory(active ? 'All' : category.name)}
                                className={`group rounded-2xl border p-3 text-left transition ${active ? 'border-[#254C38] bg-white shadow-md shadow-[#243B2D]/5' : 'border-transparent hover:border-[#E8E5D9] hover:bg-white'}`}
                            >
                                <div className="overflow-hidden rounded-xl bg-[#EAECDD] p-2">
                                    <img
                                        src={category.image}
                                        alt={category.name}
                                        loading="lazy"
                                        className="h-32 w-full object-contain transition duration-700 group-hover:scale-105 md:h-48"
                                    />
                                </div>
                                <h2 className="mt-4 font-lora text-lg font-medium text-[#254C38]">
                                    {category.name}
                                </h2>
                                <p className="mt-1 text-xs leading-5 text-[#697467]">
                                    {category.desc}
                                </p>
                            </button>
                        );
                    })}
                </section>

                <section className="mt-12 border-t border-[#E8E5D9] pt-10">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                        <h2 className="font-lora text-2xl font-medium text-[#254C38]">
                            {selectedCategory === 'All' ? 'All category essentials' : selectedCategory}
                        </h2>
                        {selectedCategory !== 'All' && (
                            <button
                                type="button"
                                onClick={() => setSelectedCategory('All')}
                                className="text-sm font-semibold text-[#254C38] underline underline-offset-4 hover:text-[#A47C45]"
                            >
                                Show all categories
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onAdd={addItem}
                                quantity={quantityFor(product.id)}
                                onQuantityChange={setProductQuantity}
                                onToggleWishlist={toggleWishlist}
                                isWishlisted={isWishlisted(product.id)}
                            />
                        ))}
                    </div>
                </section>
            </main>
        </FrontendLayout>
    );
}
