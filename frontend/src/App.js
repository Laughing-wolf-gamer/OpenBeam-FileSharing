import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { UploadPage } from './pages/UploadPage';
import { SharePage } from './pages/SharePage';
import { DownloadPage } from './pages/DownloadPage';
import { LoginPage, SignUpPage } from './pages/AuthPage';
import { useAuth } from './contexts/AuthContext';
import { Layout } from './components/layouts/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { MyFilesPage } from './pages/MyFilesPage';
import { MyInboxPage } from './pages/MyInboxPage';
import { SettingsPage } from './pages/SettingsPage';
import { PricingPage } from './pages/PricingPage';
import AboutPage from './pages/AboutPage';
import { LiveSharePage } from './pages/LiveSharePage';
import { LiveRoomPage } from './pages/LiveRoomPage';
import { GitHubCallbackPage } from './pages/GitHubCallbackPage';
import { FolderUploadPage } from './pages/FolderUploadPage';
import { FolderHistoryPage } from './pages/FolderHistoryPage';
import { FolderPreviewPage } from './pages/FolderPreviewPage';
import { FAQPage } from './pages/FAQPages';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { ContactUsPage } from './pages/ContactUsPage';
import { CookieSettingsPage } from './pages/CookieSettingsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import useSEO from './hooks/useSEO';
import { trackPageView, trackClick } from './utils/analytics';
import React, { useEffect, useRef } from 'react';


// Protected route component
const ProtectedRoute = ({ children }) => {
	const { user, isLoading } = useAuth();
	
	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
			</div>
		);
	}
	
	if (!user) {
		return <Navigate to="/login" replace />;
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
	// initial mount fire (if not already fired above)
	useEffect(()=>{ if(!prevRef.current.path){ prevRef.current.path = location.pathname + location.search + location.hash; trackPageView({ initial:true }); } }, []);
	return null;
}

function App() {
	useSEO();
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
	return (
		<Layout>
			<RouteChangeTracker />
			<Routes>
				<Route path="/" element={<HomePage />} />
				<Route path="/upload" element={<UploadPage />} />
				<Route path="/share/:id" element={<SharePage />} />
				<Route path="/d/:id" element={<DownloadPage />} />
				<Route path="/login" element={<LoginPage />} />
				<Route path="/signup" element={<SignUpPage />} />
				<Route path="/forgot-password" element={<ForgotPasswordPage />} />
				<Route path="/github/callback" element={<GitHubCallbackPage />} />
				<Route path="/pricing" element={<PricingPage />} />
				<Route path="/cookies" element={<CookieSettingsPage />} />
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
				<Route path="/folder-upload" element={
					<ProtectedRoute>
						<FolderUploadPage />
					</ProtectedRoute>
				} />
				{/* Folder History and Preview Routes */}
				<Route path="/folder-history" element={
					<ProtectedRoute>
						<FolderHistoryPage />
					</ProtectedRoute>
				} />
				
				<Route path="/folder-preview/:folderId" element={
					<ProtectedRoute>
						<FolderPreviewPage />
					</ProtectedRoute>
				} />
				<Route path="/inbox" element={
					<ProtectedRoute>
						<MyInboxPage />
					</ProtectedRoute>
				} />

				<Route path="/settings" element={
					<ProtectedRoute>
						<SettingsPage />
					</ProtectedRoute>
				} />
                <Route path="/live-share" element={
					<ProtectedRoute>
						<LiveSharePage />
					</ProtectedRoute>
				} />
				
				<Route path="/live-room/:roomId" element={
					<ProtectedRoute>
						<LiveRoomPage />
					</ProtectedRoute>
				} />
                
                <Route path="/about" element={<AboutPage />} />
                <Route path="/faq" element={<FAQPage />} />
                <Route path="/contact" element={<ContactUsPage />} />
				<Route path="/terms" element={<TermsPage />} />
				<Route path="/privacy" element={<PrivacyPolicyPage />} />
				{/* Catch all route */}
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
		</Layout>
	);
}

export default App;