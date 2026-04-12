import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { lazy } from 'react';
const MaintenanceCountdownBanner = lazy (()=> import('./MaintenanceCountdownBanner'));
const WhatsNewBanner = lazy (()=> import('../global/WhatsNewBanner'));

export const Layout = ({ children }) => {
    return (
        <div className="flex flex-col min-h-screen">
            <MaintenanceCountdownBanner />
            <Header />
			<WhatsNewBanner />
			<main className="flex-grow">{children}</main>
            <Footer />
            <BottomNav />
        </div>
    );
};