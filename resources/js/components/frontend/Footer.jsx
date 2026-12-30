import { Link } from '@inertiajs/react';
import Logo from '@/components/common/Logo';

const groups = [
    { title: 'Quick Links', links: [['Shop All', '/products'], ['Categories', '/categories'], ['Track Order', '/track-order'], ['About Us', '/about']] },
    { title: 'Customer Care', links: [['Contact Us', '/contact'], ['Shipping & Returns', '/shipping'], ['Privacy Policy', '/privacy'], ['Terms & Conditions', '/terms']] },
];

export default function Footer() {
    return (
        <footer className="bg-[#192E22] px-5 py-12 text-white lg:px-8">
            <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 md:grid-cols-4">
                <div><Logo className="text-white" /><p className="mt-4 max-w-xs text-sm leading-7 text-white/60">Thoughtfully selected products inspired by nature and Ayurveda.</p></div>
                {groups.map((group) => (
                    <div key={group.title}>
                        <h2 className="mb-5 font-semibold">{group.title}</h2>
                        {group.links.map(([label, href]) => <Link key={label} href={href} className="mb-3 block text-sm text-white/60 hover:text-white">{label}</Link>)}
                    </div>
                ))}
                <div><h2 className="mb-5 font-semibold">Get in Touch</h2><a className="text-sm text-white/60" href="mailto:agp@tijocity45.net">agp@tijocity45.net</a></div>
            </div>
            <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-white/50">© {new Date().getFullYear()} tijocity45. All rights reserved.</div>
        </footer>
    );
}
