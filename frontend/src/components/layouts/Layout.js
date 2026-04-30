import { lazy, Suspense } from 'react';
import Footer from './Footer';
import Header from './Header';
import MaintenanceCountdownBanner from './MaintenanceCountdownBanner'
import WhatsNewBanner from "../global/WhatsNewBanner";
import BottomNav from "./BottomNav";
import logger from '../../utils/logger.utils';

export const Layout = ({ children }) => {
	logger.error("ROUTE LOADED");
    return (
        <div className="flex flex-col min-h-screen">
			<Header />
			<MaintenanceCountdownBanner />
			<WhatsNewBanner />
			<main className="flex-grow">{children}</main>
            <Footer />
            <BottomNav />
        </div>
    );
};