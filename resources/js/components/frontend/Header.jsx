import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';

export default function Header() {
    return (
        <>
            <AnnouncementBar />
            <header className="sticky top-0 z-50 border-b border-[#E8E5D9] bg-[#FAF9F4]/95 backdrop-blur-md">
                <Navbar />
            </header>
        </>
    );
}
