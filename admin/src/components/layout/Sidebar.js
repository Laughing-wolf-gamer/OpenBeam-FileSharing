import React, { useEffect } from 'react';
import { 
    LayoutDashboard, 
    Files, 
    Users, 
    Settings, 
    LogOut,
    FileText,
    Globe,
    Scale,
    Phone,
	IndianRupee,
	Camera,
	Radio,
	Rss,
	Mail,
	Folder,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar = ({ currentPage, setCurrentPage }) => {
	const { logout, user } = useAuth();

    // Listen to global navigation events dispatched from Header command palette
    useEffect(() => {
        const handler = (e) => {
            const target = e.detail?.page;
            if(!target) return;
            setCurrentPage(target);
        };
        window.addEventListener('admin:navigate', handler);
        return () => window.removeEventListener('admin:navigate', handler);
    }, [setCurrentPage]);
	const navItems = [
		{ id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
		{ id: 'files', name: 'Files', icon: Files },
		{ id: 'folders', name: 'Folders', icon: Folder },
		{ id: 'users', name: 'Users', icon: Users },
        { id: 'home-content', name: 'Home Content', icon: Globe },
        { id: 'upload-attempts', name: 'Upload Attempts', icon: Files },
		{ id: 'website-pages', name: 'Website Pages', icon: Scale },
        { id: 'analytics', name: 'Analytics', icon: LayoutDashboard },
        { id: 'live-shares', name: 'Live Shares', icon: Radio },
		{ id: 'admin-blogs', name: 'Admin Blogs', icon: Rss },
		{ id: 'pricing-plans', name: 'Pricing Plans', icon: IndianRupee },
		{ id: 'media', name: 'Media', icon: Camera },
		{ id: 'contact-management', name: 'Contact Management', icon: Phone },
		{ id: 'settings', name: 'Settings', icon: Settings },
		{ id: 'email-management', name: 'Email Management', icon: Mail },
		{ id: 'branding', name: 'Branding', icon: Mail },
	];

	return (
		<div className="hidden md:flex md:flex-shrink-0">
			<div className="flex flex-col w-64">
				<div className="flex flex-col h-0 flex-1 bg-indigo-800">
					<div className="flex items-center h-16 flex-shrink-0 px-4 bg-indigo-900">
						<div className="flex items-center space-x-2">
                            <FileText className="h-8 w-8 text-white" />
                            <span className="text-white text-lg font-semibold">Bean Share Admin</span>
						</div>
					</div>
					<div className="flex-1 flex flex-col overflow-y-auto">
						<nav className="flex-1 px-2 py-4 space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.id}
                                        onClick={() => setCurrentPage(item.id)}
                                        className={`${
                                        currentPage === item.id
                                            ? 'bg-indigo-900 text-white'
                                            : 'text-indigo-100 hover:bg-indigo-700'
                                        } group flex items-center px-2 py-2 text-sm font-medium rounded-md w-full`}
                                    >
                                        <Icon className="mr-3 h-5 w-5" />
                                        {item.name}
                                    </button>
                                );
                            })}
						</nav>
						
						<div className="p-4 border-t border-indigo-700">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold">
                                        {user?.name?.charAt(0).toUpperCase() || 'A'}
                                    </div>
                                </div>
                                <div className="ml-3">
                                    <p className="text-sm font-medium text-white">{user?.name || 'Admin User'}</p>
                                    <p className="text-xs font-medium text-indigo-200">{user?.email || 'admin@example.com'}</p>
                                </div>
                            </div>
                            <button
                                onClick={logout}
                                className="mt-4 flex items-center text-sm font-medium text-indigo-100 hover:text-white w-full"
                            >
                                <LogOut className="mr-3 h-5 w-5" />
                                Sign out
                            </button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};