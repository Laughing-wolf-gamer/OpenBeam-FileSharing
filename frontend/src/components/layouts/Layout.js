import { lazy, Suspense } from 'react';
const MaintenanceCountdownBanner = lazy (()=> import('./MaintenanceCountdownBanner'));
const WhatsNewBanner = lazy (()=> import('../global/WhatsNewBanner'));
const BottomNav = lazy(() => import('./BottomNav'));
const Footer = lazy(()=> import('./Footer'));
const Header = lazy(()=> import('./Header'));

export const Layout = ({ children }) => {
    return (
        <div className="flex flex-col min-h-screen">
            <MaintenanceCountdownBanner />
            <Header />
			<WhatsNewBanner />
				<main className="flex-grow">{children}</main>
            <Footer />
            <Suspense fallback={null}>
				<BottomNav />
			</Suspense>
        </div>
    );
};