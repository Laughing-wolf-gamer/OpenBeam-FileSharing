import { Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/layouts/Layout';
import { useEffect, useRef, lazy, Suspense } from 'react';
import { trackPageView, trackClick } from './utils/analytics';
import ScrollToTop from './components/ScrollToTop';
import LoadingSpinner from './components/overlays/LoadingSpinner';
import { useUploadEvents } from './hooks/useUploadEvents';
import { UploadEvents } from './utils/uploadEvents';
import logger from './utils/logger.utils';
import { SocketProvider } from './contexts/SocketContext';
import { useToast } from './hooks/use-toast';

import { AuthOverlayProvider } from './components/overlays/AuthOverlay';
import { PricingModalOverlayProvider } from './components/overlays/PricingModalOverlay';
import CookieConsentModal from './components/cookie/CookieConsentModal';
import { HomeDataContextProvider } from './contexts/HomeDataContext';
import LoginPromptCard from './components/auth/LoginPromptCard';
import { TooltipProvider } from './components/ui/tooltip';
import { UploadingProvider } from './contexts/UploadingContext';
import { FolderUploadProvider } from './contexts/FolderUploadContext';
import { CookieConsentProvider } from './contexts/CookieConsentContext';
import { Helmet } from 'react-helmet-async';

const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.default })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const BlogPage = lazy(() => import('./pages/BlogPage').then(m => ({ default: m.BlogPage })));
const BlogDetailsPage = lazy(() => import('./pages/BlogDetailsPage').then(m => ({ default: m.BlogDetailsPage })));
const UploadPage = lazy(() => import('./pages/UploadPage').then(m => ({ default: m.UploadPage })));
const FolderUploadPage = lazy(() => import('./pages/FolderUploadPage').then(m => ({ default: m.FolderUploadPage })));
const SharePage = lazy(() => import('./pages/SharePage').then(m => ({ default: m.SharePage })));
const DownloadPage = lazy(() => import('./pages/DownloadPage').then(m => ({ default: m.default })));
const LiveSharePage = lazy(() => import('./pages/LiveSharePage').then(m => ({ default: m.LiveSharePage })));
const LiveRoomPage = lazy(() => import('./pages/LiveRoomPage').then(m => ({ default: m.default })));
const CookieSettingsPage = lazy(() => import('./pages/CookieSettingsPage').then(m => ({ default: m.CookieSettingsPage })));
const RecentUploadsPage = lazy(() => import('./pages/RecentUploadsPage').then(m => ({ default: m.RecentUploadsPage })));
const ContactUsPage = lazy(() => import('./pages/ContactUsPage').then(m => ({ default: m.ContactUsPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const PricingPage = lazy(() => import('./pages/PricingPage').then(m => ({ default: m.PricingPage })));
const ToolsPage = lazy(() => import('./pages/ToolsPage').then(m => ({ default: m.ToolsPage })));
const WorkspacePage = lazy(()=> import('./pages/WorkspacePage').then(m=>({ default: m.WorkspacePage })));
const DropZonePage = lazy(()=> import('./pages/DropZonePage').then(m=>({ default: m.DropZonePage })));
const DashboardPage = lazy(()=> import('./pages/DashboardPage').then(m=>({ default: m.DashboardPage })));
const MyFilesPage = lazy(()=> import('./pages/MyFilesPage').then(m=>({ default: m.MyFilesPage })));
const FileSettingsPage = lazy(()=> import('./pages/FileSettingsPage').then(m=>({ default: m.FileSettingsPage })));
const SettingsPage = lazy(()=> import('./pages/SettingsPage').then(m=>({ default: m.SettingsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const LocalTransferPage = lazy(() => import('./pages/LocalTransferPage').then(m => ({ default: m.LocalTransferPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const GitHubCallbackPage = lazy(()=> import('./pages/GitHubCallbackPage').then(m=>({ default: m.GitHubCallbackPage })));
const FolderHistoryPage = lazy(()=> import('./pages/FolderHistoryPage').then(m=>({ default: m.FolderHistoryPage })));
const FolderPreviewPage = lazy(()=> import('./pages/FolderPreviewPage').then(m=>({ default: m.FolderPreviewPage })));
const FAQPage = lazy(()=> import('./pages/FAQPages').then(m=>({ default: m.FAQPage })));

const ProtectedRoute = ({ children, reason }) => {
    const { user, isLoading } = useAuth();
    if (isLoading) return <LoadingSpinner/>;
    if (!user) {
		return (
			<LoginPromptCard
				badgeLabel="Account Required"
				title="Login to continue"
				description={reason}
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

function RouteChangeTracker() {
	const location = useLocation();
	const prevPathRef = useRef(null);

	useEffect(() => {
		const currentPath =
			location.pathname + location.search + location.hash;

		trackPageView({
			initial: prevPathRef.current === null,
			prevPath: prevPathRef.current,
			path: currentPath,
			ts: Date.now(),
		});

		prevPathRef.current = currentPath;
	}, [location.pathname, location.search, location.hash]);

	return null;
}

function RouteIndexing() {
	const { pathname } = useLocation();
	const noIndexPrefixes = [
        '/admin', '/dashboard', '/login', '/register',
		'/profile',
		'/files',
		'/folder-history',
		'/settings',
		'/workspace',
		'/drop-zone',
		'/live-share',
		'/live-room',
		'/folder-preview',
		'/github/callback',
		'/forgot-password',
		'/share',
		'/download',
		'/cookies',
		'/recent-file',
	];
	const shouldNoIndex = noIndexPrefixes.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);

	return shouldNoIndex ? (
		<Helmet>
			<meta name="robots" content="noindex, nofollow" />
		</Helmet>
	) : null;
}

function App() {
    const { toast } = useToast();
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
	


    useUploadEvents({
        [UploadEvents.Attempt]: ({ attempt }) => {
			logger.info('Upload attempt started:', { id: attempt?.id, fileName: attempt?.file?.name, fileSize: attempt?.file?.size });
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
	<AuthProvider>
		<UploadingProvider>
			<FolderUploadProvider>
				<CookieConsentProvider>
					<AuthOverlayProvider>
						<PricingModalOverlayProvider>
							
							<Layout>
								<ScrollToTop/>
								<RouteChangeTracker />
							<RouteIndexing />
								<Suspense fallback={<LoadingSpinner />}>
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
										<ProtectedRoute reason="Sign in to view your profile and account dashboard.">
											<DashboardPage/>
										</ProtectedRoute>
									} />
									<Route path="/files" element={
										<ProtectedRoute reason="Sign in to view and manage your uploaded files.">
											<MyFilesPage />
										</ProtectedRoute>
									} />
									<Route path="/files/:id/settings" element={
										<ProtectedRoute reason="Sign in to manage this file?s expiration and access settings.">
											<FileSettingsPage />
										</ProtectedRoute>
									} />
									<Route path="/folder-history" element={
										<ProtectedRoute reason="Sign in to view your folder upload history.">
											<FolderHistoryPage />
										</ProtectedRoute>
									} />
									<Route path="/settings" element={
										<ProtectedRoute reason="Sign in to manage your account settings.">
											<SettingsPage />
										</ProtectedRoute>
									} />

									<Route
										path="/live-share"
										element={
											<ProtectedRoute reason="Sign in to start a live sharing session.">
												<SocketProvider>
													<LiveSharePage />
												</SocketProvider>
											</ProtectedRoute>
										}
									/>
									<Route
										path="/live-room/:roomId"
										element={
											<ProtectedRoute reason="Sign in to join this live sharing room.">
												<SocketProvider>
													<LiveRoomPage />
												</SocketProvider>
											</ProtectedRoute>
										}
									/>
									<Route
										path="/workspace"
										element={
											<ProtectedRoute reason="Sign in to view your workspaces. Creating a workspace requires a premium subscription.">
												<SocketProvider>
													<WorkspacePage />
												</SocketProvider>
											</ProtectedRoute>
										}
									/>
									<Route
										path="/workspace/:workspaceId"
										element={
											<ProtectedRoute reason="Sign in to open this workspace.">
												<SocketProvider>
													<WorkspacePage />
												</SocketProvider>
											</ProtectedRoute>
										}
									/>
									<Route
										path="/workspace/join/:token"
										element={
											<ProtectedRoute reason="Sign in to accept this workspace invitation.">
												<SocketProvider>
													<WorkspacePage />
												</SocketProvider>
											</ProtectedRoute>
										}
									/>

									<Route path='/drop-zone' element={
										<ProtectedRoute reason="Sign in to manage your Drop Zone and view files people send you.">
											<DropZonePage />
										</ProtectedRoute>
									} />
									<Route path="/drop-zone/:ownerId" element={<DropZonePage />} />
									<Route path="/about" element={<AboutPage />} />
									<Route path="/local-transfer" element={<LocalTransferPage />} />
									<Route path="/faq" element={<FAQPage />} />
									<Route path="/pricing" element={<PricingPage />} />                                    
									<Route path="/tools" element={<ToolsPage />} />
									<Route path="/contact" element={<ContactUsPage />} />
									<Route path="/terms-of-service" element={<TermsPage />} />
									<Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
									<Route path="*" element={<NotFoundPage />} />
								</Routes>
								</Suspense>
								<CookieConsentModal />

							</Layout>
						</PricingModalOverlayProvider>
					</AuthOverlayProvider>
					
				</CookieConsentProvider>
			</FolderUploadProvider>
		</UploadingProvider>
	</AuthProvider>	
);
}
export default App;