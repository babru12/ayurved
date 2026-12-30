import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowLeft, Check, Image as ImageIcon } from 'lucide-react';
import Seo from '@/components/common/Seo';
import FrontendLayout from '@/layouts/frontend/FrontendLayout';
import CartQuantityControl from '@/components/frontend/CartQuantityControl';
import PincodeChecker from '@/components/common/PincodeChecker';
import useCart from '@/hooks/useCart';
import { formatCurrency } from '@/utils/currency';

export default function ProductDetails({ product }) {
    const { addItem, quantityFor, setProductQuantity } = useCart();
    const images = product.images?.length
        ? product.images
        : product.image
            ? [{ id: 'primary', path: product.image, is_primary: true }]
            : [];
    const primaryImage = images.find((image) => image.is_primary) || images[0];
    const [selectedImageId, setSelectedImageId] = useState(primaryImage?.id);
    const selectedImage = images.find((image) => image.id === selectedImageId) || primaryImage;

    const seoDescription = (product.description || product.subtitle || `Buy ${product.name} online at tijocity45.`).slice(0, 158);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const productUrl = `${origin}/products/${product.slug}`;
    const absoluteImg = product.image && !/^https?:\/\//i.test(product.image) ? `${origin}${product.image}` : product.image;

    return (
        <FrontendLayout>
            <Seo
                title={product.name}
                description={seoDescription}
                canonical={`/products/${product.slug}`}
                image={product.image || '/og-default.jpg'}
                imageAlt={`${product.name} — tijocity45`}
                type="product"
                jsonLd={{
                    '@context': 'https://schema.org',
                    '@graph': [
                        {
                            '@type': 'Product',
                            name: product.name,
                            description: seoDescription,
                            image: absoluteImg ? [absoluteImg] : [],
                            brand: { '@type': 'Brand', name: 'tijocity45' },
                            category: product.category,
                            offers: {
                                '@type': 'Offer',
                                url: productUrl,
                                priceCurrency: 'INR',
                                price: Number(product.price).toFixed(2),
                                availability: product.stock > 0
                                    ? 'https://schema.org/InStock'
                                    : 'https://schema.org/OutOfStock',
                            },
                        },
                        {
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                                { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
                                { '@type': 'ListItem', position: 2, name: 'Products', item: `${origin}/products` },
                                { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
                            ],
                        },
                    ],
                }}
            />
            <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
                <Link href={route('products.index')} className="inline-flex items-center gap-2 text-sm font-medium text-[#536155] hover:text-[#254C38]">
                    <ArrowLeft size={16} /> Back to products
                </Link>

                <div className="mt-7 grid gap-10 lg:grid-cols-2 lg:gap-16">
                    <section aria-label={`${product.name} photos`}>
                        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl bg-[#F0EFE5]">
                            {selectedImage?.path ? (
                                <img
                                    key={selectedImage.id}
                                    src={selectedImage.path}
                                    alt={`${product.name}${selectedImage.is_primary ? ' primary image' : ' alternate view'}`}
                                    className="h-full w-full object-contain p-5"
                                />
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-[#899286]">
                                    <ImageIcon size={36} />
                                    <span className="text-sm">No product photos yet</span>
                                </div>
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="mt-4 grid grid-cols-5 gap-3 sm:grid-cols-6" aria-label="Choose a product photo">
                                {images.map((image, index) => (
                                    <button
                                        key={image.id}
                                        type="button"
                                        onClick={() => setSelectedImageId(image.id)}
                                        aria-label={image.is_primary ? 'Show primary product photo' : `Show product angle ${index + 1}`}
                                        aria-pressed={selectedImage?.id === image.id}
                                        className={`aspect-square overflow-hidden rounded-xl bg-[#F0EFE5] ring-offset-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#254C38] ${selectedImage?.id === image.id ? 'ring-2 ring-[#254C38]' : 'hover:ring-1 hover:ring-[#AAB6A4]'}`}
                                    >
                                        <img src={image.path} alt="" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="lg:py-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9B7847]">{product.category}</p>
                        {product.tag && <span className="mt-4 inline-flex rounded-full bg-[#EAECDD] px-3 py-1 text-xs font-semibold text-[#254C38]">{product.tag}</span>}
                        <h1 className="mt-3 font-lora text-3xl font-medium leading-tight text-[#254C38] sm:text-4xl">{product.name}</h1>
                        {product.subtitle && <p className="mt-3 text-base leading-7 text-[#697467]">{product.subtitle}</p>}

                        <div className="mt-6 flex items-baseline gap-3">
                            <span className="text-2xl font-semibold text-[#243B2D]">{formatCurrency(product.price)}</span>
                            {product.oldPrice && <span className="text-base text-gray-400 line-through">{formatCurrency(product.oldPrice)}</span>}
                            {product.netQuantity && <span className="text-sm text-[#697467]">{product.netQuantity} {product.unit}</span>}
                        </div>

                        <CartQuantityControl
                            productName={product.name}
                            quantity={quantityFor(product.id)}
                            stock={product.stock}
                            onAdd={() => addItem(product)}
                            onChange={(nextQuantity) => setProductQuantity(product.id, nextQuantity)}
                            className="max-w-sm"
                        />

                        <PincodeChecker
                            invoiceAmount={product.price}
                            weightGrams={product.weight_grams || 250}
                            className="mt-6 max-w-md"
                        />

                        {product.description && <p className="mt-7 whitespace-pre-line leading-7 text-[#536155]">{product.description}</p>}

                        {product.benefits && (
                            <div className="mt-7">
                                <h2 className="font-semibold text-[#254C38]">Benefits</h2>
                                <p className="mt-2 whitespace-pre-line leading-7 text-[#536155]">{product.benefits}</p>
                            </div>
                        )}

                        {product.ingredients && (
                            <div className="mt-6 rounded-2xl bg-[#F5F4EC] p-5">
                                <h2 className="font-semibold text-[#254C38]">Ingredients</h2>
                                <p className="mt-2 whitespace-pre-line leading-7 text-[#536155]">{product.ingredients}</p>
                            </div>
                        )}

                        {product.how_to_use && (
                            <div className="mt-6 flex gap-3 text-sm leading-6 text-[#536155]">
                                <Check size={18} className="mt-1 shrink-0 text-[#39724F]" />
                                <p><span className="font-semibold text-[#254C38]">How to use: </span>{product.how_to_use}</p>
                            </div>
                        )}
                    </section>
                </div>
            </main>
        </FrontendLayout>
    );
}
