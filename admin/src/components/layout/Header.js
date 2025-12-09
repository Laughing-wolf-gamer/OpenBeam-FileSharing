import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Menu, Search, X, Command, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import * as LucideIcons from 'lucide-react';
import { useNavigate, useLocation, NavLink } from 'react-router-dom';

export const Header = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { user } = useAuth();
    const [showSearch, setShowSearch] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    // Central index of admin settings/pages (id must match AppContent currentPage values)
    const searchableItems = [
        { id: 'dashboard', label: 'Dashboard Overview', keywords: 'home stats overview' },
        { id: 'files', label: 'File Management', keywords: 'uploads media storage files' },
        { id: 'users', label: 'User Management', keywords: 'accounts roles permissions' },
        { id: 'home-content', label: 'Homepage Content', keywords: 'landing hero banner marketing' },
        { id: 'contact-management', label: 'Contact Management', keywords: 'messages inquiries support contact' },
        { id: 'website-pages', label: 'Website Pages (Legal, FAQs, About)', keywords: 'privacy policy terms cookie about faq pages legal' },
        { id: 'pricing-plans', label: 'Pricing Plans', keywords: 'subscriptions billing plans tiers' },
        { id: 'media', label: 'Media Library', keywords: 'images videos assets media' },
        { id: 'settings', label: 'Platform Settings', keywords: 'site config email smtp limits security' },
    ];
	const navItems = [
		{ id: 'dashboard', name: 'Dashboard', icon: LucideIcons.LayoutDashboard },
		{ id: 'upload-attempts', name: 'Upload Attempts', icon: LucideIcons.Upload },
		{ id: 'files', name: 'Files', icon: LucideIcons.Files },
		{ id: 'newsletter', name: 'NewsLetters', icon: LucideIcons.Newspaper },
		{ id: 'folders', name: 'Folders', icon: LucideIcons.Folder },
		{ id: 'users', name: 'Users', icon: LucideIcons.Users },
		{ id: 'home-content', name: 'Home Content', icon: LucideIcons.Globe },
		{ id: 'website-pages', name: 'Website Pages', icon: LucideIcons.FileSearch },
		{ id: 'analytics', name: 'Analytics', icon: LucideIcons.BarChart3 },
		{ id: 'live-shares', name: 'Live Shares', icon: LucideIcons.Radio },
		{ id: 'admin-blogs', name: 'Admin Blogs', icon: LucideIcons.Rss },
		{ id: 'pricing-plans', name: 'Pricing Plans', icon: LucideIcons.IndianRupee },
		{ id: 'media', name: 'Media', icon: LucideIcons.Image },
		{ id: 'contact-management', name: 'Contact Management', icon: LucideIcons.PhoneCall },
		{ id: 'settings', name: 'Settings', icon: LucideIcons.Settings },
		{ id: 'email-management', name: 'Email Management', icon: LucideIcons.Mail },
		{ id: 'branding', name: 'Branding', icon: LucideIcons.Paintbrush },
	];

    const filtered = query.trim() === '' ? searchableItems : searchableItems.filter(i => {
        const q = query.toLowerCase();
        return i.label.toLowerCase().includes(q) || i.keywords.includes(q) || i.id.includes(q);
    });

    const dispatchNavigate = (targetId) => {
        navigate(`/${targetId}`);
        setShowSearch(false);
        setQuery('');
        setActiveIndex(0);
    };

    const handleKey = useCallback((e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            setShowSearch(s => !s);
            return;
        }
        if(!showSearch) return;
        if(e.key === 'Escape') { setShowSearch(false); return; }
        if(e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i+1, filtered.length-1)); }
        if(e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i-1, 0)); }
        if(e.key === 'Enter') { e.preventDefault(); const item = filtered[activeIndex]; if(item) dispatchNavigate(item.id); }
    },[showSearch, filtered, activeIndex]);

    useEffect(()=> {
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    },[handleKey]);

	return (
		<header className="bg-white shadow-sm z-10">
			<div className="px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between h-16">
                    <div className="flex">
                        <button
                            type="button"
                            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                        <span className="sr-only">Open main menu</span>
                            {isMobileMenuOpen ? (
                                <X className="block h-6 w-6" aria-hidden="true" />
                            ) : (
                                <Menu className="block h-6 w-6" aria-hidden="true" />
                            )}
                        </button>
                        <div className="hidden md:ml-6 md:flex md:items-center">
                            <button
                            type="button"
                            onClick={() => setShowSearch(true)}
                            className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-600 hover:bg-gray-100"
                            >
                                <Search className="h-4 w-4" />
                                <span className="hidden lg:inline">Search (Ctrl+K)</span>
                                <span className="lg:hidden">Search</span>
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center">
                        <button
                            type="button"
                            className="p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            <span className="sr-only">View notifications</span>
                            <Bell className="h-6 w-6" aria-hidden="true" />
                        </button>

                        <div className="ml-3 relative">
                            <div className="flex items-center">
                                <span className="hidden md:block mr-3 text-sm font-medium text-gray-700">
                                    {user?.name || 'Admin User'}
                                </span>
                                <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                                    {user?.name?.charAt(0).toUpperCase() || 'A'}
                                </div>
                            </div>
                        </div>
                    </div>
				</div>
			</div>

			{/* Mobile menu, show/hide based on menu state */}
			{isMobileMenuOpen && (
				<div className="md:hidden">
                    <div className="pt-2 pb-3 space-y-1 max-h-[calc(100vh-80px)] overflow-y-auto">
						{navItems.map(item => {
							const Icon = item.icon;
							return (
								<NavLink
									key={item.id}
									to={`/${item.id}`}
									onClick={() => setIsMobileMenuOpen(false)}
									className={({ isActive }) =>
										`border-transparent text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-700 block pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
											isActive ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : ''
										}`
									}
								>
									<Icon className="mr-3 h-5 w-5 inline-block" />
									{item.name}
								</NavLink>
							);
						})}
                    </div>
				</div>
			)}
        {showSearch && (
            <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
                <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={()=> setShowSearch(false)} />
                <div className="absolute top-20 left-1/2 -translate-x-1/2 w-full max-w-xl mx-auto px-4">
                    <div className="bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden">
                        <div className="flex items-center px-3 border-b border-gray-200">
                            <Search className="h-4 w-4 text-gray-400" />
                            <input
                                autoFocus
                                value={query}
                                onChange={e=> { setQuery(e.target.value); setActiveIndex(0);} }
                                placeholder="Search settings, pages..."
                                className="w-full px-3 py-3 outline-none text-sm"
                            />
                            <button onClick={()=> setShowSearch(false)} className="p-2 text-gray-400 hover:text-gray-600">
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <ul className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                            {filtered.length === 0 && (
                                <li className="p-4 text-sm text-gray-500">No matches found</li>
                            )}
                            {filtered.map((item,i)=>(
                                <li key={item.id}>
                                    <button
                                        onClick={()=> dispatchNavigate(item.id)}
                                        className={`w-full flex items-center justify-between px-4 py-3 text-left text-sm ${i===activeIndex ? 'bg-indigo-50 text-indigo-700':'hover:bg-gray-50 text-gray-700'}`}
                                    >
                                        <span>{item.label}</span>
                                        <ArrowUpRight className="h-3 w-3" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 text-[11px] text-gray-500">
                            <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1"><Command className="h-3 w-3" />K Open/Close</span>
                                <span>↑↓ Navigate</span>
                                <span>Enter Select</span>
                                <span>Esc Close</span>
                            </div>
                            <span className="text-gray-400">{filtered.length} results</span>
                        </div>
                    </div>
                </div>
            </div>
        )}
        </header>
	);
};