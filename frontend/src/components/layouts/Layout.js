import { Header } from './Header';
import { Footer } from './Footer';
import MaintenanceCountdownBanner from './MaintenanceCountdownBanner';
import { BottomNav } from './BottomNav';

export const Layout = ({ children }) => {
    return (
        <div className="flex flex-col min-h-screen">
            <MaintenanceCountdownBanner />
            <Header />
            {/* add bottom padding so content isn't hidden behind bottom nav on mobile */}
            <main className="flex-grow pb-16 sm:pb-0">{children}</main>
            <Footer />
            {/* Permanent bottom nav for small screens */}
            <BottomNav />
        </div>
    );
};