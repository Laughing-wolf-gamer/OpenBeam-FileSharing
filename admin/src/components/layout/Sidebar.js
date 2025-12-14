import React, { useEffect } from 'react';
import * as LucideIcons from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavLink } from 'react-router-dom';

export const Sidebar = () => {
    const { logout, user } = useAuth();

    const navItems = [
        { id: 'dashboard', name: 'Dashboard', icon: LucideIcons.LayoutDashboard },
        { id: 'upload-attempts', name: 'Upload Attempts', icon: LucideIcons.Upload },
        { id: 'newsletter', name: 'NewsLetters', icon: LucideIcons.Newspaper },
        { id: 'files', name: 'Files', icon: LucideIcons.Files },
        { id: 'folders', name: 'Folders', icon: LucideIcons.Folder },
        { id: 'users', name: 'Users', icon: LucideIcons.Users },
        { id: 'home-content', name: 'Home Content', icon: LucideIcons.Globe },
        // { id: 'error-logs', name: 'Error Logs', icon: LucideIcons.Bug },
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

    return (
        <div className="hidden md:flex md:flex-shrink-0">
            <div className="flex flex-col w-64">
                <div className="flex flex-col h-0 flex-1 bg-indigo-800">
                    <div className="flex items-center h-16 flex-shrink-0 px-4 bg-indigo-900">
                        <div className="flex items-center space-x-2">
                            <LucideIcons.FileText className="h-8 w-8 text-white" />
                            <span className="text-white text-lg font-semibold">Bean Share Admin</span>
                        </div>
                    </div>
                    <div className="flex-1 flex flex-col overflow-y-auto">
                        <nav className="flex-1 px-2 py-4 space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <NavLink
                                        key={item.id}
                                        to={`/${item.id}`}
                                        className={({ isActive }) =>
                                            `${isActive ? 'bg-indigo-900 text-white' : 'text-indigo-100 hover:bg-indigo-700'} group flex items-center px-2 py-2 text-sm font-medium rounded-md w-full`
                                        }
                                    >
                                        <Icon className="mr-3 h-5 w-5" />
                                        {item.name}
                                    </NavLink>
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
                                <LucideIcons.LogOut className="mr-3 h-5 w-5" />
                                Sign out
                            </button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};