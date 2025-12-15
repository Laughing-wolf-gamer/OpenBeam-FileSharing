import { Header } from './Header';
import { Footer } from './Footer';
import MaintenanceCountdownBanner from './MaintenanceCountdownBanner';
import { BottomNav } from './BottomNav';

export const Layout = ({ children }) => {
    return (
        <div className="flex flex-col min-h-screen">
            <MaintenanceCountdownBanner />
            <Header />
			<main className="flex-grow">{children}</main>
            <Footer />
            <BottomNav />
        </div>
    );
};