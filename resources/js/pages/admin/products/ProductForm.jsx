import { useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ImagePlus, Link2, Star, Trash2, UploadCloud } from 'lucide-react';
import InputError from '@/components/InputError';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

const UNIT_OPTIONS = [
    { value: 'ml', label: 'Milliliters (ml)' },
    { value: 'L', label: 'Liters (L)' },
    { value: 'g', label: 'Grams (g)' },
    { value: 'kg', label: 'Kilograms (kg)' },
    { value: 'capsules', label: 'Capsules' },
    { value: 'tablets', label: 'Tablets' },
    { value: 'pcs', label: 'Pieces (pcs)' },
    { value: 'drops', label: 'Drops' },
];

const DOSHA_OPTIONS = [
    { value: 'Tridoshic', label: 'Tridoshic (All Doshas)' },
    { value: 'Vata', label: 'Vata' },
    { value: 'Pitta', label: 'Pitta' },
    { value: 'Kapha', label: 'Kapha' },
    { value: 'Vata-Pitta', label: 'Vata-Pitta' },
    { value: 'Pitta-Kapha', label: 'Pitta-Kapha' },
    { value: 'Vata-Kapha', label: 'Vata-Kapha' },
];

export default function ProductForm({
    data,
    setData,
    errors,
    processing,
    categories = [],
    existingImages = [],
    onSubmit,
    submitLabel = 'Save Product',
}) {
    const fileInputRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [urlInput, setUrlInput] = useState('');

    const selectedCategoryName = data.category_id
        ? categories.find((cat) => String(cat.id) === String(data.category_id))?.name || 'Uncategorized'
        : 'Uncategorized';

    const selectedUnitLabel = data.unit
        ? UNIT_OPTIONS.find((u) => u.value === data.unit)?.label || data.unit
        : 'Select unit';

    const selectedDoshaLabel = data.dosha_type
        ? DOSHA_OPTIONS.find((d) => d.value === data.dosha_type)?.label || data.dosha_type
        : 'Select dosha suitability';

    const visibleExisting = existingImages.filter(
        (img) => !(data.removed_image_ids || []).includes(img.id)
    );

    const galleryItems = [
        ...visibleExisting.map((img) => ({
            key: `existing:${img.id}`,
            src: img.path,
            label: 'Saved',
            type: 'existing',
            id: img.id,
        })),
        ...(data.uploaded_images || []).map((file, index) => ({
            key: `file:${index}`,
            src: URL.createObjectURL(file),
            label: file.name,
            type: 'file',
            index,
        })),
        ...(data.image_urls || []).map((url, index) => ({
            key: `url:${index}`,
            src: url,
            label: 'External URL',
            type: 'url',
            index,
        })),
    ];

    const addFiles = (fileList) => {
        const validFiles = Array.from(fileList || []).filter((file) =>
            file.type.startsWith('image/')
        );
        if (validFiles.length === 0) return;

        const nextFiles = [...(data.uploaded_images || []), ...validFiles];
        setData((prev) => ({
            ...prev,
            uploaded_images: nextFiles,
            primary_image_key: prev.primary_image_key || `file:${(prev.uploaded_images || []).length}`,
        }));
    };

    const handleDrop = (event) => {
        event.preventDefault();
        setIsDragging(false);
        addFiles(event.dataTransfer.files);
    };

    const handleAddUrl = () => {
        const clean = urlInput.trim();
        if (!clean) return;
        const nextIndex = (data.image_urls || []).length;
        setData((prev) => ({
            ...prev,
            image_urls: [...(prev.image_urls || []), clean],
            primary_image_key: prev.primary_image_key || `url:${nextIndex}`,
        }));
        setUrlInput('');
    };

    const handleRemoveImage = (item) => {
        setData((prev) => {
            const next = { ...prev };
            if (item.type === 'existing') {
                next.removed_image_ids = [...(prev.removed_image_ids || []), item.id];
            } else if (item.type === 'file') {
                next.uploaded_images = (prev.uploaded_images || []).filter((_, i) => i !== item.index);
            } else if (item.type === 'url') {
                next.image_urls = (prev.image_urls || []).filter((_, i) => i !== item.index);
            }
            if (prev.primary_image_key === item.key) {
                next.primary_image_key = '';
            }
            return next;
        });
    };

    return (
        <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Product Information</CardTitle>
                        <CardDescription>Core details displayed on the storefront</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="prod-name">Product Name</Label>
                            <Input
                                id="prod-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. Amla Herbal Juice"
                                className="mt-1.5"
                                required
                            />
                            <InputError message={errors.name} className="mt-1" />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label htmlFor="prod-slug">Slug (optional)</Label>
                                <Input
                                    id="prod-slug"
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    placeholder="auto-generated"
                                    className="mt-1.5"
                                />
                                <InputError message={errors.slug} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-sku">SKU (optional)</Label>
                                <Input
                                    id="prod-sku"
                                    value={data.sku}
                                    onChange={(e) => setData('sku', e.target.value)}
                                    placeholder="AYU-001"
                                    className="mt-1.5"
                                />
                                <InputError message={errors.sku} className="mt-1" />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="prod-subtitle">Short Subtitle</Label>
                            <Input
                                id="prod-subtitle"
                                value={data.subtitle}
                                onChange={(e) => setData('subtitle', e.target.value)}
                                placeholder="A refreshing daily wellness ritual"
                                className="mt-1.5"
                            />
                            <InputError message={errors.subtitle} className="mt-1" />
                        </div>

                        <div>
                            <Label htmlFor="prod-desc">Full Description</Label>
                            <Textarea
                                id="prod-desc"
                                rows={4}
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="Overview of formulation, sourcing, and traditional preparation..."
                                className="mt-1.5"
                            />
                            <InputError message={errors.description} className="mt-1" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Product Gallery (Multiple Images)</CardTitle>
                        <CardDescription>
                            Drag and drop multiple product photos or add image URLs. Select one image as the cover.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => fileInputRef.current?.click()}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                                isDragging
                                    ? 'border-primary bg-secondary/60'
                                    : 'border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50'
                            }`}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/jpg"
                                multiple
                                className="hidden"
                                onChange={(e) => addFiles(e.target.files)}
                            />
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
                                <UploadCloud className="h-6 w-6" />
                            </div>
                            <p className="mt-3 text-sm font-semibold text-foreground">
                                Drag &amp; drop product images here, or click to browse
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Supports multiple JPG, PNG, or WEBP files (up to 4MB each)
                            </p>
                        </div>
                        <InputError message={errors.uploaded_images || errors['uploaded_images.0']} />

                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={urlInput}
                                    onChange={(e) => setUrlInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddUrl();
                                        }
                                    }}
                                    placeholder="Or paste an image URL and click Add..."
                                    className="pl-9"
                                />
                            </div>
                            <Button type="button" variant="outline" onClick={handleAddUrl}>
                                <ImagePlus className="mr-1.5 h-4 w-4" />
                                Add URL
                            </Button>
                        </div>

                        {galleryItems.length > 0 && (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                                {galleryItems.map((item, idx) => {
                                    const isPrimary = data.primary_image_key
                                        ? data.primary_image_key === item.key
                                        : idx === 0;

                                    return (
                                        <div
                                            key={item.key}
                                            className={`group relative overflow-hidden rounded-xl border bg-muted/20 ${
                                                isPrimary ? 'border-primary ring-2 ring-primary/20' : 'border-border'
                                            }`}
                                        >
                                            <img
                                                src={item.src}
                                                alt={item.label}
                                                className="aspect-square w-full object-cover"
                                            />
                                            {isPrimary && (
                                                <Badge className="absolute left-2 top-2 gap-1 px-2 py-0.5 text-[10px]">
                                                    <Star className="h-2.5 w-2.5 fill-current" />
                                                    Cover
                                                </Badge>
                                            )}
                                            <div className="flex items-center justify-between gap-1 border-t border-border bg-card px-2 py-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setData('primary_image_key', item.key)}
                                                    className="truncate text-[11px] font-medium text-primary hover:underline"
                                                >
                                                    {isPrimary ? 'Primary' : 'Set cover'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveImage(item)}
                                                    aria-label="Remove image"
                                                    className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Net Quantity, Pricing &amp; Inventory</CardTitle>
                        <CardDescription>Pack size, unit measurement, INR pricing, and stock control</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <Label htmlFor="prod-qty">Net Quantity</Label>
                                <Input
                                    id="prod-qty"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={data.net_quantity}
                                    onChange={(e) => setData('net_quantity', e.target.value)}
                                    placeholder="e.g. 200"
                                    className="mt-1.5"
                                />
                                <InputError message={errors.net_quantity} className="mt-1" />
                            </div>
                            <div>
                                <Label>Unit</Label>
                                <Select
                                    value={data.unit || ''}
                                    onValueChange={(value) => setData('unit', value)}
                                >
                                    <SelectTrigger className="mt-1.5 w-full">
                                        <SelectValue>{selectedUnitLabel}</SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {UNIT_OPTIONS.map((unit) => (
                                            <SelectItem key={unit.value} value={unit.value}>
                                                {unit.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.unit} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-weight">Gross Weight (grams)</Label>
                                <Input
                                    id="prod-weight"
                                    type="number"
                                    min="0"
                                    value={data.weight_grams}
                                    onChange={(e) => setData('weight_grams', e.target.value)}
                                    placeholder="e.g. 250"
                                    className="mt-1.5"
                                />
                                <InputError message={errors.weight_grams} className="mt-1" />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-4">
                            <div>
                                <Label htmlFor="prod-price">Price (INR)</Label>
                                <Input
                                    id="prod-price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={data.price}
                                    onChange={(e) => setData('price', e.target.value)}
                                    className="mt-1.5"
                                    required
                                />
                                <InputError message={errors.price} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-compare">MRP / Compare-at</Label>
                                <Input
                                    id="prod-compare"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={data.compare_at_price}
                                    onChange={(e) => setData('compare_at_price', e.target.value)}
                                    className="mt-1.5"
                                />
                                <InputError message={errors.compare_at_price} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-stock">Stock Quantity</Label>
                                <Input
                                    id="prod-stock"
                                    type="number"
                                    min="0"
                                    value={data.stock}
                                    onChange={(e) => setData('stock', e.target.value)}
                                    className="mt-1.5"
                                    required
                                />
                                <InputError message={errors.stock} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-low-stock">Low Stock Alert</Label>
                                <Input
                                    id="prod-low-stock"
                                    type="number"
                                    min="0"
                                    value={data.low_stock_threshold}
                                    onChange={(e) => setData('low_stock_threshold', e.target.value)}
                                    className="mt-1.5"
                                />
                                <InputError message={errors.low_stock_threshold} className="mt-1" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Batch, Manufacturing &amp; Expiry</CardTitle>
                        <CardDescription>Track batch freshness, manufacturing date, expiry date, and shelf life</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <div>
                            <Label htmlFor="prod-batch">Batch Number</Label>
                            <Input
                                id="prod-batch"
                                value={data.batch_number}
                                onChange={(e) => setData('batch_number', e.target.value)}
                                placeholder="e.g. TC45-2611A"
                                className="mt-1.5"
                            />
                            <InputError message={errors.batch_number} className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="prod-lic">Mfg. Lic. No.</Label>
                            <Input
                                id="prod-lic"
                                value={data.mfg_license_no}
                                onChange={(e) => setData('mfg_license_no', e.target.value)}
                                placeholder="e.g. 1283-ISM(HR)"
                                className="mt-1.5"
                            />
                            <InputError message={errors.mfg_license_no} className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="prod-mfg">Mfg. Date</Label>
                            <Input
                                id="prod-mfg"
                                type="date"
                                value={data.manufactured_at}
                                onChange={(e) => setData('manufactured_at', e.target.value)}
                                className="mt-1.5"
                            />
                            <InputError message={errors.manufactured_at} className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="prod-exp">Expiry Date</Label>
                            <Input
                                id="prod-exp"
                                type="date"
                                value={data.expires_at}
                                onChange={(e) => setData('expires_at', e.target.value)}
                                className="mt-1.5"
                            />
                            <InputError message={errors.expires_at} className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="prod-shelf">Shelf Life</Label>
                            <Input
                                id="prod-shelf"
                                value={data.shelf_life}
                                onChange={(e) => setData('shelf_life', e.target.value)}
                                placeholder="e.g. 24 months"
                                className="mt-1.5"
                            />
                            <InputError message={errors.shelf_life} className="mt-1" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Ayurvedic &amp; Botanical Details</CardTitle>
                        <CardDescription>Ingredients, benefits, dosage instructions, and storage guidance</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Dosha Suitability</Label>
                                <Select
                                    value={data.dosha_type || ''}
                                    onValueChange={(value) => setData('dosha_type', value)}
                                >
                                    <SelectTrigger className="mt-1.5 w-full">
                                        <SelectValue>{selectedDoshaLabel}</SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DOSHA_OPTIONS.map((dosha) => (
                                            <SelectItem key={dosha.value} value={dosha.value}>
                                                {dosha.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.dosha_type} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-origin">Origin / Sourced From</Label>
                                <Input
                                    id="prod-origin"
                                    value={data.origin}
                                    onChange={(e) => setData('origin', e.target.value)}
                                    placeholder="e.g. Pratapgarh, India"
                                    className="mt-1.5"
                                />
                                <InputError message={errors.origin} className="mt-1" />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="prod-ingredients">Key Ingredients / Botanicals</Label>
                            <Textarea
                                id="prod-ingredients"
                                rows={3}
                                value={data.ingredients}
                                onChange={(e) => setData('ingredients', e.target.value)}
                                placeholder="e.g. Wild Amla (Emblica officinalis), Cold-pressed Sesame Oil, Brahmi..."
                                className="mt-1.5"
                            />
                            <InputError message={errors.ingredients} className="mt-1" />
                        </div>

                        <div>
                            <Label htmlFor="prod-benefits">Key Benefits</Label>
                            <Textarea
                                id="prod-benefits"
                                rows={3}
                                value={data.benefits}
                                onChange={(e) => setData('benefits', e.target.value)}
                                placeholder="e.g. Supports immunity, nourishes scalp roots, promotes natural glow..."
                                className="mt-1.5"
                            />
                            <InputError message={errors.benefits} className="mt-1" />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label htmlFor="prod-usage">How to Use / Dosage</Label>
                                <Textarea
                                    id="prod-usage"
                                    rows={3}
                                    value={data.how_to_use}
                                    onChange={(e) => setData('how_to_use', e.target.value)}
                                    placeholder="e.g. Mix 20ml with warm water every morning..."
                                    className="mt-1.5"
                                />
                                <InputError message={errors.how_to_use} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="prod-storage">Storage Instructions</Label>
                                <Textarea
                                    id="prod-storage"
                                    rows={3}
                                    value={data.storage_instructions}
                                    onChange={(e) => setData('storage_instructions', e.target.value)}
                                    placeholder="e.g. Store in a cool, dry place away from direct sunlight."
                                    className="mt-1.5"
                                />
                                <InputError message={errors.storage_instructions} className="mt-1" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-6 lg:col-span-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Organization</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Category</Label>
                            <Select
                                value={data.category_id ? String(data.category_id) : 'none'}
                                onValueChange={(value) => setData('category_id', value === 'none' ? '' : value)}
                            >
                                <SelectTrigger className="mt-1.5 w-full">
                                    <SelectValue>{selectedCategoryName}</SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Uncategorized</SelectItem>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat.id} value={String(cat.id)}>
                                            {cat.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.category_id} className="mt-1" />
                        </div>

                        <div>
                            <Label htmlFor="prod-tag">Badge Tag (optional)</Label>
                            <Input
                                id="prod-tag"
                                value={data.tag}
                                onChange={(e) => setData('tag', e.target.value)}
                                placeholder="BESTSELLER, NEW, NATURAL"
                                className="mt-1.5"
                            />
                            <InputError message={errors.tag} className="mt-1" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Natural Certifications</CardTitle>
                        <CardDescription>Quality badges shown to shoppers</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">100% Organic</p>
                                <p className="text-xs text-muted-foreground">Cultivated without synthetic pesticides</p>
                            </div>
                            <Switch
                                checked={data.is_organic}
                                onCheckedChange={(checked) => setData('is_organic', checked)}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">Vegan</p>
                                <p className="text-xs text-muted-foreground">Plant-derived formulation</p>
                            </div>
                            <Switch
                                checked={data.is_vegan}
                                onCheckedChange={(checked) => setData('is_vegan', checked)}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">Cruelty-Free</p>
                                <p className="text-xs text-muted-foreground">Not tested on animals</p>
                            </div>
                            <Switch
                                checked={data.is_cruelty_free}
                                onCheckedChange={(checked) => setData('is_cruelty_free', checked)}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">GMP Certified</p>
                                <p className="text-xs text-muted-foreground">Good Manufacturing Practice</p>
                            </div>
                            <Switch
                                checked={data.is_gmp_certified}
                                onCheckedChange={(checked) => setData('is_gmp_certified', checked)}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Visibility</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">Active</p>
                                <p className="text-xs text-muted-foreground">Visible on storefront</p>
                            </div>
                            <Switch
                                checked={data.is_active}
                                onCheckedChange={(checked) => setData('is_active', checked)}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium">Featured</p>
                                <p className="text-xs text-muted-foreground">Highlight on home page</p>
                            </div>
                            <Switch
                                checked={data.is_featured}
                                onCheckedChange={(checked) => setData('is_featured', checked)}
                            />
                        </div>
                    </CardContent>
                </Card>

                <div className="flex items-center gap-3">
                    <Button type="submit" className="flex-1" disabled={processing}>
                        {submitLabel}
                    </Button>
                    <Button variant="outline" nativeButton={false} render={<Link href={route('admin.products.index')} />}>
                        Cancel
                    </Button>
                </div>
            </div>
        </form>
    );
}
