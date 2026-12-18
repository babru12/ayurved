import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { FolderTree, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import InputError from '@/components/InputError';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

export default function CategoryList({ categories = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        slug: '',
        description: '',
        image: '',
        sort_order: 0,
        is_active: true,
    });

    const openCreate = () => {
        setEditingCategory(null);
        reset();
        clearErrors();
        setDialogOpen(true);
    };

    const openEdit = (category) => {
        setEditingCategory(category);
        clearErrors();
        setData({
            name: category.name || '',
            slug: category.slug || '',
            description: category.description || '',
            image: category.image || '',
            sort_order: category.sort_order ?? 0,
            is_active: Boolean(category.is_active),
        });
        setDialogOpen(true);
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setDialogOpen(false);
                reset();
            },
        };

        if (editingCategory) {
            put(route('admin.categories.update', editingCategory.id), options);
        } else {
            post(route('admin.categories.store'), options);
        }
    };

    const handleSearch = (event) => {
        event.preventDefault();
        router.get(route('admin.categories.index'), { search }, { preserveState: true, replace: true });
    };

    const handleDelete = (category) => {
        if (!window.confirm(`Delete category "${category.name}"? Products in this category will become uncategorized.`)) {
            return;
        }
        router.delete(route('admin.categories.destroy', category.id), { preserveScroll: true });
    };

    return (
        <AdminLayout
            title="Categories"
            description="Organize your Ayurvedic catalog into collections"
            actions={
                <Button size="sm" onClick={openCreate}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    New Category
                </Button>
            }
        >
            <Head title="Admin Categories" />

            <Card>
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <CardTitle>Product Categories</CardTitle>
                        <CardDescription>{categories.length} total categories</CardDescription>
                    </div>

                    <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
                        <div className="relative flex-1 sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search categories..."
                                className="pl-9"
                            />
                        </div>
                        <Button type="submit" variant="outline">Search</Button>
                    </form>
                </CardHeader>

                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Category</TableHead>
                                <TableHead>Slug</TableHead>
                                <TableHead>Products</TableHead>
                                <TableHead>Order</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {categories.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-12 text-center">
                                        <FolderTree className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                                        <p className="text-sm font-medium text-foreground">No categories found</p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Create a category to group your products.
                                        </p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                categories.map((category) => (
                                    <TableRow key={category.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                {category.image ? (
                                                    <img
                                                        src={category.image}
                                                        alt={category.name}
                                                        className="h-10 w-10 rounded-lg border border-border object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                        <FolderTree className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="font-medium text-foreground">{category.name}</p>
                                                    {category.description && (
                                                        <p className="max-w-xs truncate text-xs text-muted-foreground">
                                                            {category.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">/{category.slug}</TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">{category.products_count ?? 0}</Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{category.sort_order}</TableCell>
                                        <TableCell>
                                            <Badge variant={category.is_active ? 'default' : 'outline'}>
                                                {category.is_active ? 'Active' : 'Hidden'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => openEdit(category)}
                                                    aria-label={`Edit ${category.name}`}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(category)}
                                                    aria-label={`Delete ${category.name}`}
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

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editingCategory ? 'Edit Category' : 'Create Category'}</DialogTitle>
                        <DialogDescription>
                            {editingCategory
                                ? 'Update category details and storefront visibility.'
                                : 'Add a new product category to your store.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="cat-name">Category Name</Label>
                            <Input
                                id="cat-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. Hair Care"
                                className="mt-1.5"
                                required
                            />
                            <InputError message={errors.name} className="mt-1" />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label htmlFor="cat-slug">Slug (optional)</Label>
                                <Input
                                    id="cat-slug"
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    placeholder="auto-generated"
                                    className="mt-1.5"
                                />
                                <InputError message={errors.slug} className="mt-1" />
                            </div>
                            <div>
                                <Label htmlFor="cat-order">Sort Order</Label>
                                <Input
                                    id="cat-order"
                                    type="number"
                                    min="0"
                                    value={data.sort_order}
                                    onChange={(e) => setData('sort_order', Number(e.target.value))}
                                    className="mt-1.5"
                                />
                                <InputError message={errors.sort_order} className="mt-1" />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="cat-image">Image URL (optional)</Label>
                            <Input
                                id="cat-image"
                                value={data.image}
                                onChange={(e) => setData('image', e.target.value)}
                                placeholder="https://..."
                                className="mt-1.5"
                            />
                            <InputError message={errors.image} className="mt-1" />
                        </div>

                        <div>
                            <Label htmlFor="cat-desc">Description</Label>
                            <Textarea
                                id="cat-desc"
                                rows={3}
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="Short description for this collection..."
                                className="mt-1.5"
                            />
                            <InputError message={errors.description} className="mt-1" />
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3">
                            <div>
                                <p className="text-sm font-medium">Visible in store</p>
                                <p className="text-xs text-muted-foreground">Show this category on the storefront</p>
                            </div>
                            <Switch
                                checked={data.is_active}
                                onCheckedChange={(checked) => setData('is_active', checked)}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {editingCategory ? 'Save Changes' : 'Create Category'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}
