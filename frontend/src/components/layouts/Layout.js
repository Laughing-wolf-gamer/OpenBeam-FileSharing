import { lazy, Suspense } from 'react';
import Footer from './Footer';
import MaintenanceCountdownBanner from './MaintenanceCountdownBanner'
import WhatsNewBanner from "../global/WhatsNewBanner";
import BottomNav from "./BottomNav";
import logger from '../../utils/logger.utils';
import useEngagementTracker from '../../hooks/useEngagementTracker';
import { useVisitorEngagement } from '../../hooks/useVisitorEngagement';
const Header = lazy(() => import('./Header'));

export const Layout = ({ children }) => {
	useEngagementTracker();
	useVisitorEngagement();
    return (
        <div className="flex flex-col min-h-screen">
			<Suspense fallback={null}>
				<Header />
			</Suspense>
			<MaintenanceCountdownBanner />
			<WhatsNewBanner />
			<main className="flex-grow">{children}</main>
            <Footer />
            <BottomNav />
        </div>
    );
};