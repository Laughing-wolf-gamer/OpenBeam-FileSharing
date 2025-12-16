import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { Layout } from './components/layouts/Layout';
import { useEffect, useRef, Suspense, lazy } from 'react';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { trackPageView, trackClick } from './utils/analytics';
import ScrollToTop from './components/ScrollToTop';
import { BlogPage } from './pages/BlogPage';
import { BlogDetailsPage } from './pages/BlogDetailsPage';
import LoadingSpinner from './components/overlays/LoadingSpinner';
import { useVisitorEngagement } from './hooks/useVisitorEngagement';
import { useUploadEvents } from './hooks/useUploadEvents';
import { UploadEvents } from './utils/uploadEvents';
import { useToast } from './contexts/ToastingContext';
import logger from './utils/logger.utils';
import useEngagementTracker from './hooks/useEngagementTracker';
import { SocketProvider } from './contexts/SocketContext';
import { AuthOverlayProvider, useAuthOverlay } from './components/overlays/AuthOverlay';
import CustomLinkDownloadPage from './pages/CustomLinkDownloadPage';

const HomePage = lazy(()=> import('./pages/HomePage').then(m=>({ default: m.HomePage })));
const CookieConsentModal = lazy(() => import('./components/cookie/CookieConsentModal'));

const DropZonePage = lazy(()=> import('./pages/DropZonePage').then(m=>({ default: m.DropZonePage })));
const UploadPage = lazy(()=> import('./pages/UploadPage').then(m=>({ default: m.UploadPage })));
const SharePage = lazy(()=> import('./pages/SharePage').then(m=>({ default: m.SharePage })));
const DownloadPage = lazy(()=> import('./pages/DownloadPage').then(m=>({ default: m.DownloadPage })));
const DashboardPage = lazy(()=> import('./pages/DashboardPage').then(m=>({ default: m.DashboardPage })));
const MyFilesPage = lazy(()=> import('./pages/MyFilesPage').then(m=>({ default: m.MyFilesPage })));
const SettingsPage = lazy(()=> import('./pages/SettingsPage').then(m=>({ default: m.SettingsPage })));
const PricingPage = lazy(()=> import('./pages/PricingPage').then(m=>({ default: m.PricingPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const LiveSharePage = lazy(()=> import('./pages/LiveSharePage').then(m=>({ default: m.LiveSharePage })));
const LiveRoomPage = lazy(()=> import('./pages/LiveRoomPage').then(m=>({ default: m.LiveRoomPage })));
const GitHubCallbackPage = lazy(()=> import('./pages/GitHubCallbackPage').then(m=>({ default: m.GitHubCallbackPage })));
const FolderUploadPage = lazy(()=> import('./pages/FolderUploadPage').then(m=>({ default: m.FolderUploadPage })));
const FolderHistoryPage = lazy(()=> import('./pages/FolderHistoryPage').then(m=>({ default: m.FolderHistoryPage })));
const FolderPreviewPage = lazy(()=> import('./pages/FolderPreviewPage').then(m=>({ default: m.FolderPreviewPage })));
const FAQPage = lazy(()=> import('./pages/FAQPages').then(m=>({ default: m.FAQPage })));
const PrivacyPolicyPage = lazy(()=> import('./pages/PrivacyPolicyPage').then(m=>({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(()=> import('./pages/TermsPage').then(m=>({ default: m.TermsPage })));
const ContactUsPage = lazy(()=> import('./pages/ContactUsPage').then(m=>({ default: m.ContactUsPage })));
const CookieSettingsPage = lazy(()=> import('./pages/CookieSettingsPage').then(m=>({ default: m.CookieSettingsPage })));
const RecentUploadsPage = lazy(()=> import('./pages/RecentUploadsPage').then(m=>({ default: m.RecentUploadsPage })));


const ProtectedRoute = ({ children }) => {
    const { user, isLoading } = useAuth();

	const navigate = useNavigate();
	const {open} = useAuthOverlay();
    if (isLoading) return <LoadingSpinner/>;

    if (!user) {
		// navigate('/');
		// open("login")

        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 max-w-md w-full text-center">
                    <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Authentication Required</h2>
                    <p className="mb-6 text-gray-600 dark:text-gray-300">
                        You must be logged in to access this page.
                    </p>
                    <button
                        onClick={() => open('login')}
                        className="px-6 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition"
                    >
                        Login
                    </button>
                </div>
            </div>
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
	}, [location.pathname, location.search, location.hash]);
	useEffect(()=>{ if(!prevRef.current.path){ prevRef.current.path = location.pathname + location.search + location.hash; trackPageView({ initial:true }); } }, []);
	return null;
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
	useEngagementTracker();
	useVisitorEngagement();


    useUploadEvents({
        [UploadEvents.Attempt]: ({ attempt }) => {
        },
        [UploadEvents.Success]: ({ attempt }) => {
            toast('success', 'Upload completed successfully.');
        },
        [UploadEvents.Fail]: ({ attempt }) => {
			logger.error('Upload failed:', attempt?.errorMessage || 'Unknown error');
        },
    });

	return (
		<AuthOverlayProvider>
			<Layout>
				<ScrollToTop/>
				<RouteChangeTracker />
				<Suspense fallback={<LoadingSpinner />}>
					<Routes>
						<Route path="/" element={<HomePage />} />
						{/* Removed /login and /signup routes; overlay handles them */}
						<Route path="/upload" element={<UploadPage />} />
						<Route path="/folder-upload" element={<FolderUploadPage />} />
						<Route path="/folder-preview/:folderId" element={<FolderPreviewPage />} />
						<Route path="/share/:id" element={<SharePage />} />
						<Route path="/d/:id" element={<DownloadPage />} />
						<Route path="/forgot-password" element={<ForgotPasswordPage />} />
						<Route path="/github/callback" element={<GitHubCallbackPage />} />
						<Route path="/pricing" element={<PricingPage />} />
						<Route path="/blog" element={<BlogPage />} />
						<Route path="/blog/:id" element={<BlogDetailsPage />} />
						<Route path="/cookies" element={<CookieSettingsPage />} />
						<Route path="/recent-file" element={<RecentUploadsPage />} />
						

						{/* Protected routes */}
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
									<SocketProvider>
										<LiveSharePage />
									</SocketProvider>
								</ProtectedRoute>
							}
						/>
						<Route
							path="/live-room/:roomId"
							element={
								<ProtectedRoute>
									<SocketProvider>
										<LiveRoomPage />
									</SocketProvider>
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
						<Route path="/contact" element={<ContactUsPage />} />
						<Route path="/terms" element={<TermsPage />} />
						<Route path="/privacy" element={<PrivacyPolicyPage />} />
						<Route path="/c/:slug" element={<CustomLinkDownloadPage />} />
						<Route path="*" element={<NotFoundPage />} />
					</Routes>

					<CookieConsentModal />
				</Suspense>
			</Layout>
		</AuthOverlayProvider>
    );
}

export default App;