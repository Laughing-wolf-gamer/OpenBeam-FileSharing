import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Upload, FolderUp, Users, Files, Home, LogIn, UserPlus, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';

export const BottomNav = () => {
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const { open } = useAuthOverlay();

    const items = [
        { to: '/', label: 'Home', icon: Home, type: 'link' },
        { to: '/upload', label: 'Upload', icon: Upload, type: 'link' },
        { to: '/folder-upload', label: 'Folder', icon: FolderUp, type: 'link' },
        { to: '/live-share', label: 'Live', icon: Users, type: 'link' },
        ...(user
            ? [
                { to: '/files', label: 'Files', icon: Files, type: 'link' },
                { label: 'Profile', icon: User, type: 'action', action: () => navigate('/profile') },
              ]
            : [
                { label: 'LogIn', icon: UserPlus, type: 'action', action: () => open('login') },
                // { label: 'SignUp', icon: LogIn, type: 'action', action: () => open('signup') },
              ]),
    ];

    // Show all items; compute grid columns dynamically
    const visibleItems = items;

    const gridColsClass = (() => {
        const count = visibleItems.length;
        switch (count) {
            case 1: return 'grid-cols-1';
            case 2: return 'grid-cols-2';
            case 3: return 'grid-cols-3';
            case 4: return 'grid-cols-4';
            case 5: return 'grid-cols-5';
            default: return 'grid-cols-6'; // cap at 6; adjust if you expect more
        }
    })();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 border-t border-gray-200 dark:border-gray-800 shadow-lg sm:hidden">
            <ul className={`grid ${gridColsClass} gap-1`}>
                {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.type === 'link' && location.pathname === item.to;

                    return (
                        <li key={item.label}>
                            {item.type === 'link' ? (
                                <Link
                                    to={item.to}
                                    className={`flex flex-col items-center justify-center py-2 text-xs ${
                                        active
                                            ? 'text-primary-600 dark:text-primary-400'
                                            : 'text-gray-700 dark:text-gray-300'
                                    }`}
                                    aria-label={item.label}
                                >
                                    <Icon size={20} />
                                    <span className="mt-0.5">{item.label}</span>
                                </Link>
                            ) : (
                                <button
                                    type="button"
                                    onClick={item.action}
                                    className="w-full flex flex-col items-center justify-center py-2 text-xs text-gray-700 dark:text-gray-300"
                                    aria-label={item.label}
                                >
                                    <Icon size={20} />
                                    <span className="mt-0.5">{item.label}</span>
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
};