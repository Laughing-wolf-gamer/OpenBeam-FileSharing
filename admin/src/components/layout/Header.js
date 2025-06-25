import React, { useState } from 'react';
import { Bell, Menu, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Header = () => {
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const { user } = useAuth();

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
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                                />
                            </div>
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
                    <div className="pt-2 pb-3 space-y-1">
                        <a
                            href="#"
                            className="bg-indigo-50 border-indigo-500 text-indigo-700 block pl-3 pr-4 py-2 border-l-4 text-base font-medium"
                        >
                            Dashboard
                        </a>
                        <a
                            href="#"
                            className="border-transparent text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-700 block pl-3 pr-4 py-2 border-l-4 text-base font-medium"
                        >
                            Files
                        </a>
                        <a
                            href="#"
                            className="border-transparent text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-700 block pl-3 pr-4 py-2 border-l-4 text-base font-medium"
                        >
                            Users
                        </a>
                        <a
                            href="#"
                            className="border-transparent text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-700 block pl-3 pr-4 py-2 border-l-4 text-base font-medium"
                        >
                            Settings
                        </a>
                    </div>
				</div>
			)}
		</header>
	);
};