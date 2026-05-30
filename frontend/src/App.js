import { Routes, Route, useLocation } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { Layout } from './components/layouts/Layout';
import { useEffect, useRef, lazy, useState, Suspense } from 'react';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { trackPageView, trackClick } from './utils/analytics';
import ScrollToTop from './components/ScrollToTop';
import { BlogPage } from './pages/BlogPage';
import { BlogDetailsPage } from './pages/BlogDetailsPage';
import LoadingSpinner from './components/overlays/LoadingSpinner';
import { useVisitorEngagement } from './hooks/useVisitorEngagement';
import { useUploadEvents } from './hooks/useUploadEvents';
import { UploadEvents } from './utils/uploadEvents';
import logger from './utils/logger.utils';
import useEngagementTracker from './hooks/useEngagementTracker';
import { SocketProvider } from './contexts/SocketContext';
import { useToast } from './hooks/use-toast';

import { AuthOverlayProvider } from './components/overlays/AuthOverlay';
import { PricingModalOverlayProvider } from './components/overlays/PricingModalOverlay';
import { HomePage } from './pages/HomePage';
import { UploadPage } from './pages/UploadPage';
import { FolderUploadPage } from './pages/FolderUploadPage';
import { SharePage } from './pages/SharePage';
import { LiveSharePage } from './pages/LiveSharePage';
import LiveRoomPage from './pages/LiveRoomPage';
import CookieConsentModal from './components/cookie/CookieConsentModal';
import DownloadPage from './pages/DownloadPage';
import { HomeDataContextProvider } from './contexts/HomeDataContext';
import LoginPromptCard from './components/auth/LoginPromptCard';

const WorkspacePage = lazy(()=> import('./pages/WorkspacePage').then(m=>({ default: m.WorkspacePage })));
const DropZonePage = lazy(()=> import('./pages/DropZonePage').then(m=>({ default: m.DropZonePage })));
const DashboardPage = lazy(()=> import('./pages/DashboardPage').then(m=>({ default: m.DashboardPage })));
const MyFilesPage = lazy(()=> import('./pages/MyFilesPage').then(m=>({ default: m.MyFilesPage })));
const FileSettingsPage = lazy(()=> import('./pages/FileSettingsPage').then(m=>({ default: m.FileSettingsPage })));
const SettingsPage = lazy(()=> import('./pages/SettingsPage').then(m=>({ default: m.SettingsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const GitHubCallbackPage = lazy(()=> import('./pages/GitHubCallbackPage').then(m=>({ default: m.GitHubCallbackPage })));
const FolderHistoryPage = lazy(()=> import('./pages/FolderHistoryPage').then(m=>({ default: m.FolderHistoryPage })));
const FolderPreviewPage = lazy(()=> import('./pages/FolderPreviewPage').then(m=>({ default: m.FolderPreviewPage })));
const FAQPage = lazy(()=> import('./pages/FAQPages').then(m=>({ default: m.FAQPage })));
const PrivacyPolicyPage = lazy(()=> import('./pages/PrivacyPolicyPage').then(m=>({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(()=> import('./pages/TermsPage').then(m=>({ default: m.TermsPage })));
const ContactUsPage = lazy(()=> import('./pages/ContactUsPage').then(m=>({ default: m.ContactUsPage })));
const CookieSettingsPage = lazy(()=> import('./pages/CookieSettingsPage').then(m=>({ default: m.CookieSettingsPage })));
const RecentUploadsPage = lazy(()=> import('./pages/RecentUploadsPage').then(m=>({ default: m.RecentUploadsPage })));
const SideBannerAd = lazy(()=> import('./components/home/SideBannerAd').then(m=>({ default: m.default })));
const LiveShareBannerAd = lazy(()=> import('./components/home/LiveShareBannerAd').then(m=>({ default: m.default })));
const PricingPage = lazy(() => import('./pages/PricingPage').then(m => ({ default: m.PricingPage })));

const ProtectedRoute = ({ children }) => {
    const { user, isLoading } = useAuth();
    if (isLoading) return <LoadingSpinner/>;
    if (!user) {
		return (
			<LoginPromptCard
				badgeLabel="Account Required"
				title="Login to continue"
				description="Sign in to access your uploads, history, and personalized settings across all your devices."
				features={[
					'Secure access to your uploads and shares',
					'Sync your activity and preferences',
					'Unlock dashboard, history, and more',
				]}
			/>
		);
    }
    return <>{children}</>;
};

function RouteChangeTracker(){
	const location = useLocation();
	const prevRef = useRef({ path: null, ts: Date.now() });
	useEffect(()=>{
		const prev = prevRef.current.path;
		const meta = { prevPath: prev, ts: Date.now() };
		trackPageView(meta);
		prevRef.current.path = location.pathname + location.search + location.hash;
	}, [location,prevRef]);
	useEffect(()=>{ 
		if(!prevRef.current.path){ 
			prevRef.current.path = location.pathname + location.search + location.hash; 
			trackPageView({ initial:true }); 
		} 
	}, [location,prevRef]);
	return null;
}

function App() {
    const { toast } = useToast();
	const [showSideBanner, setShowSideBanner] = useState(false);
	const [showLiveShareBanner, setShowLiveShareBanner] = useState(false);

	const handleDismissBanner = () => {
		setShowSideBanner(false);
	};
	const handleDismissLiveShareBanner = () => {
		setShowLiveShareBanner(false);
	};
	useEffect(() => {
		const timer = setTimeout(() => {
			setShowSideBanner(true);
		}, 3000);
		return () => clearTimeout(timer);
	}, []);
	useEffect(() => {
		const timer = setTimeout(() => {
			setShowLiveShareBanner(true);
		}, 6000);
		return () => clearTimeout(timer);
	}, []);
	useEffect(()=>{
		const handler = (e)=>{
			const target = e.target.closest('[data-analytics-click]');
			if(target){
				const name = target.getAttribute('data-analytics-click') || target.tagName;
				trackClick(name);
			}
		};
		document.addEventListener('click', handler);
		return ()=> document.removeEventListener('click', handler);
	},[]);
	useEngagementTracker();
	useVisitorEngagement();


    useUploadEvents({
        [UploadEvents.Attempt]: ({ attempt }) => {

        },
        [UploadEvents.Success]: ({ attempt }) => {
            toast({
                title: 'Upload completed',
                description: 'Your upload was successful!',
                variant: 'success',
            });
        },
        [UploadEvents.Fail]: ({ attempt }) => {
			logger.error('Upload failed:', attempt?.errorMessage || 'Unknown error');
        },
    });
	useEffect(() => {
		const handleError = (message, source, lineno, colno, error) => {
			logger.error("JS ERROR:", { message, source, lineno, colno, error });
		};

		const handleRejection = (event) => {
			logger.error("PROMISE ERROR:", event.reason);
		};

		window.addEventListener("error", handleError);
		window.addEventListener("unhandledrejection", handleRejection);

		return () => {
			window.removeEventListener("error", handleError);
			window.removeEventListener("unhandledrejection", handleRejection);
		};
	}, []);
	return (
		<AuthOverlayProvider>
			<PricingModalOverlayProvider>
				<SocketProvider>
					<Layout>
						<ScrollToTop/>
						<RouteChangeTracker />
						<Routes>
							<Route path="/" element={
								<HomeDataContextProvider>
									<HomePage />
								</HomeDataContextProvider>
							} />
							<Route path="/upload" element={<UploadPage />} />
							<Route path="/folder-upload" element={<FolderUploadPage />} />
							<Route path="/folder-preview/:folderId" element={<FolderPreviewPage />} />
							<Route path="/share/:id" element={<SharePage />} />
							<Route path="/download/:id" element={<DownloadPage />} />
							<Route path="/forgot-password" element={<ForgotPasswordPage />} />
							<Route path="/github/callback" element={<GitHubCallbackPage />} />
							<Route path="/blog" element={<BlogPage />} />
							<Route path="/blog/:id" element={<BlogDetailsPage />} />
							<Route path="/cookies" element={<CookieSettingsPage />} />
							<Route path="/recent-file" element={<RecentUploadsPage />} />
							<Route path="/profile" element={
								<ProtectedRoute>
									<DashboardPage/>
								</ProtectedRoute>
							} />
							<Route path="/files" element={
								<ProtectedRoute>
									<MyFilesPage />
								</ProtectedRoute>
							} />
							<Route path="/files/:id/settings" element={
								<ProtectedRoute>
									<FileSettingsPage />
								</ProtectedRoute>
							} />
							<Route path="/folder-history" element={
								<ProtectedRoute>
									<FolderHistoryPage />
								</ProtectedRoute>
							} />
							<Route path="/settings" element={
								<ProtectedRoute>
									<SettingsPage />
								</ProtectedRoute>
							} />

							<Route
								path="/live-share"
								element={
									<ProtectedRoute>
										<LiveSharePage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/live-room/:roomId"
								element={
									<ProtectedRoute>
										<LiveRoomPage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/workspace"
								element={
									<ProtectedRoute>
										<WorkspacePage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/workspace/:workspaceId"
								element={
									<ProtectedRoute>
										<WorkspacePage />
									</ProtectedRoute>
								}
							/>
							<Route
								path="/workspace/join/:token"
								element={
									<ProtectedRoute>
										<WorkspacePage />
									</ProtectedRoute>
								}
							/>

							<Route path='/drop-zone' element={
								<ProtectedRoute>
									<DropZonePage />
								</ProtectedRoute>
							} />
							<Route path="/drop-zone/:ownerId" element={<DropZonePage />} />
							<Route path="/about" element={<AboutPage />} />
							<Route path="/faq" element={<FAQPage />} />
							<Route path="/pricing" element={<PricingPage />} />
							<Route path="/contact" element={<ContactUsPage />} />
							<Route path="/terms-of-service" element={<TermsPage />} />
							<Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
							<Route path="*" element={<NotFoundPage />} />
						</Routes>
						<CookieConsentModal />
					</Layout>
				</SocketProvider>
			</PricingModalOverlayProvider>
		</AuthOverlayProvider>
	);
}

export default App;