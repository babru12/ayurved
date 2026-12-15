import Footer from '@/components/frontend/Footer';
import Header from '@/components/frontend/Header';

export default function FrontendLayout({ children }) {
    return <div className="min-h-screen bg-[#FAF9F4] text-[#243B2D]"><Header />{children}<Footer /></div>;
}
