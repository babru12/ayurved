import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import ProductForm from './ProductForm';

export default function ProductEdit({ product, categories = [] }) {
    const existingImages = product.images || [];
    const initialPrimary = existingImages.find((img) => img.is_primary) || existingImages[0];

    const { data, setData, processing, errors } = useForm({
        category_id: product.category_id ? String(product.category_id) : '',
        name: product.name || '',
        slug: product.slug || '',
        subtitle: product.subtitle || '',
        description: product.description || '',
        ingredients: product.ingredients || '',
        benefits: product.benefits || '',
        how_to_use: product.how_to_use || '',
        storage_instructions: product.storage_instructions || '',
        sku: product.sku || '',
        net_quantity: product.net_quantity ?? '',
        unit: product.unit || 'ml',
        weight_grams: product.weight_grams ?? '',
        price: product.price ?? '',
        compare_at_price: product.compare_at_price ?? '',
        stock: product.stock ?? 0,
        low_stock_threshold: product.low_stock_threshold ?? 10,
        manufactured_at: product.manufactured_at || '',
        expires_at: product.expires_at || '',
        shelf_life: product.shelf_life || '',
        batch_number: product.batch_number || '',
        mfg_license_no: product.mfg_license_no || '',
        dosha_type: product.dosha_type || '',
        origin: product.origin || '',
        tag: product.tag || '',
        is_active: Boolean(product.is_active),
        is_featured: Boolean(product.is_featured),
        is_organic: Boolean(product.is_organic),
        is_vegan: Boolean(product.is_vegan),
        is_cruelty_free: Boolean(product.is_cruelty_free),
        is_gmp_certified: Boolean(product.is_gmp_certified),
        uploaded_images: [],
        image_urls: [],
        removed_image_ids: [],
        primary_image_key: initialPrimary ? `existing:${initialPrimary.id}` : '',
    });

    const handleSubmit = (event) => {
        event.preventDefault();
        router.post(
            route('admin.products.update', product.id),
            { ...data, _method: 'put' },
            { forceFormData: true }
        );
    };

    return (
        <AdminLayout title={`Edit: ${product.name}`} description="Update product details, pricing, batch, and images">
            <Head title={`Edit ${product.name}`} />
            <ProductForm
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                categories={categories}
                existingImages={existingImages}
                onSubmit={handleSubmit}
                submitLabel="Save Changes"
            />
        </AdminLayout>
    );
}
