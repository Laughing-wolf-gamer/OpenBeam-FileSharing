import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  Shield, 
  FolderOpen, 
  Share2, 
  Settings, 
  LogOut, 
  Search, 
  Bell, 
  User, 
  Plus,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import FilesView from '../components/dashboard/FilesView';
import SharedView from '../components/dashboard/SharedView';
import SettingsView from '../components/dashboard/SettingsView';
import UploadModal from '../components/dashboard/UploadModal';

const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
  };

  const isActive = (path: string) => {
    return location.pathname === `/dashboard${path}` ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-20 bg-white shadow-sm p-4 flex items-center justify-between">
        <div className="flex items-center">
          <Shield className="h-8 w-8 text-primary-600" />
          <span className="ml-2 text-xl font-bold text-gray-900">SecureVault</span>
        </div>
        <button
          onClick={toggleMobileMenu}
          className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
        >
          {isMobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-10 bg-gray-800 bg-opacity-75" onClick={closeMobileMenu}>
          <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center">
                <Shield className="h-8 w-8 text-primary-600" />
                <span className="ml-2 text-xl font-bold text-gray-900">SecureVault</span>
              </div>
              <button
                onClick={closeMobileMenu}
                className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-1">
              <Link
                to="/dashboard"
                className={`group flex items-center px-2 py-2 text-base font-medium rounded-md ${isActive('')}`}
                onClick={closeMobileMenu}
              >
                <FolderOpen className="mr-3 h-6 w-6" />
                My Files
              </Link>
              <Link
                to="/dashboard/shared"
                className={`group flex items-center px-2 py-2 text-base font-medium rounded-md ${isActive('/shared')}`}
                onClick={closeMobileMenu}
              >
                <Share2 className="mr-3 h-6 w-6" />
                Shared
              </Link>
              <Link
                to="/dashboard/settings"
                className={`group flex items-center px-2 py-2 text-base font-medium rounded-md ${isActive('/settings')}`}
                onClick={closeMobileMenu}
              >
                <Settings className="mr-3 h-6 w-6" />
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="w-full group flex items-center px-2 py-2 text-base font-medium rounded-md text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              >
                <LogOut className="mr-3 h-6 w-6" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex h-screen pt-0 lg:pt-0">
        {/* Sidebar for desktop */}
        <div className="hidden lg:flex lg:flex-shrink-0">
          <div className="flex flex-col w-64 border-r border-gray-200 bg-white">
            <div className="flex flex-col flex-grow pt-5 pb-4 overflow-y-auto">
              <div className="flex items-center flex-shrink-0 px-4">
                <Shield className="h-8 w-8 text-primary-600" />
                <span className="ml-2 text-xl font-bold text-gray-900">SecureVault</span>
              </div>
              <div className="mt-8 flex-grow flex flex-col">
                <nav className="flex-1 px-2 space-y-1">
                  <Link
                    to="/dashboard"
                    className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${isActive('')}`}
                  >
                    <FolderOpen className="mr-3 h-6 w-6" />
                    My Files
                  </Link>
                  <Link
                    to="/dashboard/shared"
                    className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${isActive('/shared')}`}
                  >
                    <Share2 className="mr-3 h-6 w-6" />
                    Shared
                  </Link>
                  <Link
                    to="/dashboard/settings"
                    className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${isActive('/settings')}`}
                  >
                    <Settings className="mr-3 h-6 w-6" />
                    Settings
                  </Link>
                </nav>
              </div>
              <div className="mt-auto px-2 pb-2">
                <button
                  onClick={handleLogout}
                  className="w-full group flex items-center px-2 py-2 text-sm font-medium rounded-md text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                >
                  <LogOut className="mr-3 h-6 w-6" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex flex-col w-0 flex-1 mt-16 lg:mt-0">
          {/* Top navigation */}
          <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 bg-white shadow-sm">
            <div className="flex-1 px-4 flex justify-between">
              <div className="flex-1 flex items-center">
                <div className="max-w-lg w-full lg:max-w-xs">
                  <label htmlFor="search" className="sr-only">Search</label>
                  <div className="relative text-gray-400 focus-within:text-gray-600">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-5 w-5" />
                    </div>
                    <input
                      id="search"
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                      placeholder="Search files and folders"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="ml-4 flex items-center md:ml-6">
                <button className="p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                  <span className="sr-only">View notifications</span>
                  <Bell className="h-6 w-6" />
                </button>

                {/* Profile dropdown */}
                <div className="ml-3 relative">
                  <div>
                    <button className="max-w-xs bg-white flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                      <span className="sr-only">Open user menu</span>
                      <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600">
                        <User className="h-5 w-5" />
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main content area */}
          <main className="flex-1 relative overflow-y-auto focus:outline-none">
            <div className="py-6">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
                <div className="flex justify-between items-center mb-6">
                  <h1 className="text-2xl font-semibold text-gray-900">
                    {location.pathname === '/dashboard' && 'My Files'}
                    {location.pathname === '/dashboard/shared' && 'Shared Files'}
                    {location.pathname === '/dashboard/settings' && 'Settings'}
                  </h1>
                  {location.pathname !== '/dashboard/settings' && (
                    <button
                      onClick={() => setIsUploadModalOpen(true)}
                      className="btn btn-primary flex items-center"
                    >
                      <Plus className="h-5 w-5 mr-1" />
                      Upload
                    </button>
                  )}
                </div>
                
                <Routes>
                  <Route path="/" element={<FilesView searchQuery={searchQuery} />} />
                  <Route path="/shared" element={<SharedView searchQuery={searchQuery} />} />
                  <Route path="/settings" element={<SettingsView />} />
                </Routes>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <UploadModal onClose={() => setIsUploadModalOpen(false)} />
      )}
    </div>
  );
};

export default DashboardPage;