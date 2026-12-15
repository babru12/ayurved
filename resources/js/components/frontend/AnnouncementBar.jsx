export default function AnnouncementBar({ children = 'FREE SHIPPING ON ORDERS ABOVE ₹499' }) {
    return <div className="bg-[#254C38] px-4 py-2 text-center text-xs tracking-wider text-white">{children}</div>;
}
