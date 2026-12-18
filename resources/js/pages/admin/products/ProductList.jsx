import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/utils/currency';

export default function ProductList({ products = [], categories = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || 'all');

    const selectedCategoryLabel = categoryId === 'all'
        ? 'All Categories'
        : categories.find((cat) => String(cat.id) === String(categoryId))?.name || 'All Categories';

    const applyFilters = (nextSearch = search, nextCategory = categoryId) => {
        router.get(
            route('admin.products.index'),
            {
                search: nextSearch,
                category_id: nextCategory === 'all' ? '' : nextCategory,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleSearchSubmit = (event) => {
        event.preventDefault();
        applyFilters(search, categoryId);
    };

    const handleCategoryChange = (value) => {
        setCategoryId(value);
        applyFilters(search, value);
    };

    const handleDelete = (product) => {
        if (!window.confirm(`Delete product "${product.name}"?`)) return;
        router.delete(route('admin.products.destroy', product.id), { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Products"
            description="Manage inventory, pricing, batch expiry, and product details"
            actions={
                <Button size="sm" nativeButton={false} render={<Link href={route('admin.products.create')} />}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    New Product
                </Button>
            }
        >
            <Head title="Admin Products" />

            <Card>
                <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <CardTitle>Catalog Products</CardTitle>
                        <CardDescription>{products.length} products listed</CardDescription>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Select value={categoryId} onValueChange={handleCategoryChange}>
                            <SelectTrigger className="w-full sm:w-48">
                                <SelectValue>{selectedCategoryLabel}</SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                {categories.map((cat) => (
                                    <SelectItem key={cat.id} value={String(cat.id)}>
                                        {cat.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <form onSubmit={handleSearchSubmit} className="flex gap-2">
                            <div className="relative flex-1 sm:w-60">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search name, SKU, batch..."
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="outline">Filter</Button>
                        </form>
                    </div>
                </CardHeader>

                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Pack / Expiry</TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead>Stock</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="py-12 text-center">
                                        <Package className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                                        <p className="text-sm font-medium text-foreground">No products found</p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Add a product or adjust your filters.
                                        </p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map((product) => (
                                    <TableRow key={product.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                {product.image ? (
                                                    <img
                                                        src={product.image}
                                                        alt={product.name}
                                                        className="h-11 w-11 rounded-lg border border-border object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                        <Package className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="font-medium text-foreground">{product.name}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {product.sku ? `SKU: ${product.sku}` : `/${product.slug}`}
                                                        {product.images_count > 1 ? ` · ${product.images_count} photos` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {product.category?.name || 'Uncategorized'}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            <div>
                                                {product.net_quantity ? `${Number(product.net_quantity)} ${product.unit || ''}` : '—'}
                                            </div>
                                            {product.expires_at && (
                                                <div className="mt-0.5">Exp: {product.expires_at}</div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">{formatCurrency(product.price)}</div>
                                            {product.compare_at_price && (
                                                <div className="text-xs text-muted-foreground line-through">
                                                    {formatCurrency(product.compare_at_price)}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={product.stock <= (product.low_stock_threshold ?? 10) ? 'destructive' : 'secondary'}>
                                                {product.stock} in stock
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1.5">
                                                <Badge variant={product.is_active ? 'default' : 'outline'}>
                                                    {product.is_active ? 'Active' : 'Draft'}
                                                </Badge>
                                                {product.is_featured && (
                                                    <Badge variant="secondary">Featured</Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    nativeButton={false}
                                                    aria-label={`Edit ${product.name}`}
                                                    render={<Link href={route('admin.products.edit', product.id)} />}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(product)}
                                                    aria-label={`Delete ${product.name}`}
                                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </AdminLayout>
    );
}
