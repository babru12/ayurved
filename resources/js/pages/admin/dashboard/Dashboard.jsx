import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, FolderTree, Package, ShoppingBag, Truck, Users } from 'lucide-react';
import AdminLayout from '@/layouts/admin/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/utils/currency';

export default function Dashboard({ stats, recentProducts = [], categories = [] }) {
    const statCards = [
        {
            title: 'Total Products',
            value: stats?.products ?? 0,
            subtitle: `${stats?.activeProducts ?? 0} active in catalog`,
            icon: Package,
        },
        {
            title: 'Categories',
            value: stats?.categories ?? 0,
            subtitle: 'Organized collections',
            icon: FolderTree,
        },
        {
            title: 'Customers',
            value: stats?.customers ?? 0,
            subtitle: 'Registered accounts',
            icon: Users,
        },
        {
            title: 'Orders',
            value: stats?.orders ?? 0,
            subtitle: `${stats?.shipped ?? 0} active Ekart shipments`,
            icon: ShoppingBag,
        },
        {
            title: 'Low Stock Alerts',
            value: stats?.lowStock ?? 0,
            subtitle: '10 or fewer units left',
            icon: AlertTriangle,
        },
    ];

    return (
        <AdminLayout
            title="Dashboard"
            description="Store catalog overview and quick metrics"
            actions={
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" nativeButton={false} render={<Link href={route('admin.delivery-partners.index')} />}>
                        <Truck className="mr-1.5 h-3.5 w-3.5" /> Ekart Settings
                    </Button>
                    <Button size="sm" nativeButton={false} render={<Link href={route('admin.orders.index')} />}>
                        <ShoppingBag className="mr-1.5 h-3.5 w-3.5" /> Orders
                    </Button>
                </div>
            }
        >
            <Head title="Admin Dashboard" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Card key={item.title}>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    {item.title}
                                </CardTitle>
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary">
                                    <Icon className="h-4 w-4" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-3xl font-bold tracking-tight text-foreground">{item.value}</p>
                                <p className="mt-1 text-xs text-muted-foreground">{item.subtitle}</p>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-8">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Recent Products</CardTitle>
                            <CardDescription>Latest additions to your store catalog</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={route('admin.products.index')} />}>
                            Manage all <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead>Stock</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentProducts.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                                            No products yet. Add your first product to get started.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    recentProducts.map((product) => (
                                        <TableRow key={product.id}>
                                            <TableCell className="font-medium">
                                                <Link
                                                    href={route('admin.products.edit', product.id)}
                                                    className="hover:text-primary hover:underline"
                                                >
                                                    {product.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {product.category?.name || 'Uncategorized'}
                                            </TableCell>
                                            <TableCell>{formatCurrency(product.price)}</TableCell>
                                            <TableCell>
                                                <Badge variant={product.stock <= 10 ? 'destructive' : 'secondary'}>
                                                    {product.stock}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={product.is_active ? 'default' : 'outline'}>
                                                    {product.is_active ? 'Active' : 'Draft'}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-4">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Categories</CardTitle>
                            <CardDescription>Products per collection</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={route('admin.categories.index')} />}>
                            Manage
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {categories.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                No categories created yet.
                            </p>
                        ) : (
                            categories.map((category) => (
                                <div
                                    key={category.id}
                                    className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-foreground">
                                            {category.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            /{category.slug}
                                        </p>
                                    </div>
                                    <Badge variant="secondary">
                                        {category.products_count ?? 0}
                                    </Badge>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
