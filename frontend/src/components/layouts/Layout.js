import { lazy, Suspense } from 'react';
import Footer from './Footer';
import Header from './Header';
import MaintenanceCountdownBanner from './MaintenanceCountdownBanner'
import WhatsNewBanner from "../global/WhatsNewBanner";
import BottomNav from "./BottomNav";

export const Layout = ({ children }) => {
    return (
        <div>
			<Header />
			<MaintenanceCountdownBanner />
			<WhatsNewBanner />
			<main className="flex-grow">{children}</main>
            <Footer />
            <BottomNav />
        </div>
    );
};