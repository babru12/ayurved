import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import ProductForm from './ProductForm';

export default function ProductCreate({ categories = [] }) {
    const { data, setData, post, processing, errors } = useForm({
        category_id: '',
        name: '',
        slug: '',
        subtitle: '',
        description: '',
        ingredients: '',
        benefits: '',
        how_to_use: '',
        storage_instructions: 'Store in a cool, dry place away from direct sunlight.',
        sku: '',
        net_quantity: '',
        unit: 'ml',
        weight_grams: '',
        price: '',
        compare_at_price: '',
        stock: 0,
        low_stock_threshold: 10,
        manufactured_at: '',
        expires_at: '',
        shelf_life: '24 months',
        batch_number: '',
        mfg_license_no: '',
        dosha_type: 'Tridoshic',
        origin: 'India',
        tag: '',
        is_active: true,
        is_featured: false,
        is_organic: true,
        is_vegan: true,
        is_cruelty_free: true,
        is_gmp_certified: false,
        uploaded_images: [],
        image_urls: [],
        removed_image_ids: [],
        primary_image_key: '',
    });

    const handleSubmit = (event) => {
        event.preventDefault();
        post(route('admin.products.store'), { forceFormData: true });
    };

    return (
        <AdminLayout title="Add Product" description="Create a new Ayurvedic product in your catalog">
            <Head title="Add Product" />
            <ProductForm
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                categories={categories}
                onSubmit={handleSubmit}
                submitLabel="Create Product"
            />
        </AdminLayout>
    );
}
