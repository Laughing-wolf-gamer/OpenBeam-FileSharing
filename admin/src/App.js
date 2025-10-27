import React, { useState, useEffect, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Dashboard } from './pages/Dashboard';
import { Files } from './pages/Files';
import { Users } from './pages/Users';
import { Settings } from './pages/Settings';
import LogInFrom from './components/auth/LogInFrom';
import { Provider } from 'react-redux';
import store from './store';
import { Register } from './components/auth/RegisterForm';
import { HomeContent } from './pages/HomeContent';
import { ContactManagement } from './pages/ContactManagement';
import { WebsitePages } from './pages/WebsitePages';
import { PricingPlans } from './pages/PricingPlans';
import { Media } from './pages/Media';
import { AnalyticsPage } from './pages/Analytics';
import { LiveShares } from './pages/LiveShares';
import { DataProvider } from './context/DataContext';
import { EmailManagement } from './pages/EmailManagment';
import BrandingPresetsPage from './pages/BrandingPresetsPage';
import { FoldersPage } from './pages/FoldersPage';
import UploadAttemptsPage from './pages/UploadAttemptsPage';
import NewsletterAdmin from './pages/NewsletterAdmin';

const AdminBlogsList = lazy(() =>
	import('./pages/AdminBlogsList').then((m) => ({ default: m.AdminBlogsList }))
);

function AppContent() {
	const [currentPage, setCurrentPage] = useState(() => {
		// Load from localStorage or default to 'dashboard'
		return sessionStorage.getItem('currentPage') || 'dashboard';
	});

	const { isLoading, isAuthenticated, isRegistering } = useAuth();

	useEffect(() => {
		sessionStorage.setItem('currentPage', currentPage);
	}, [currentPage]);

	if (!isAuthenticated) {
		return isRegistering ? <Register /> : <LogInFrom />;
	}

	return (
		<div className="flex h-screen bg-gray-50">
			<Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} />
			<div className="flex-1 flex flex-col overflow-hidden">
				<Header currentPage={currentPage} setCurrentPage={setCurrentPage} />
				<main className="flex-1 overflow-y-auto bg-gray-50 p-4">
					{currentPage === 'dashboard' && (
						<Dashboard moveToView={(value) => setCurrentPage(value)} />
					)}
					{currentPage === 'files' && <Files />}
					{currentPage === 'folders' && <FoldersPage />}
					{currentPage === 'users' && <Users />}
					{currentPage === 'home-content' && <HomeContent />}
					{currentPage === 'contact-management' && <ContactManagement />}
					{currentPage === 'website-pages' && <WebsitePages />}
					{currentPage === 'pricing-plans' && <PricingPlans />}
					{currentPage === 'media' && <Media />}
					{currentPage === 'analytics' && <AnalyticsPage />}
					{currentPage === 'live-shares' && <LiveShares />}
					{currentPage === 'settings' && <Settings />}
					{currentPage === 'email-management' && <EmailManagement />}
					{/* Admin Routes */}
					{currentPage === 'admin-blogs' && <AdminBlogsList />}
					{currentPage === 'branding' && <BrandingPresetsPage />}
					{currentPage === 'upload-attempts' && <UploadAttemptsPage />}
					{currentPage === 'newsletter' && <NewsletterAdmin />}
				</main>
			</div>
		</div>
	);
}

function App() {
	return (
		<Provider store={store}>
			<AuthProvider>
				<DataProvider>
					<AppContent />
				</DataProvider>
			</AuthProvider>
		</Provider>
	);
}

export default App;
