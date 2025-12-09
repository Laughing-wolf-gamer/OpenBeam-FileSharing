import React, { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { Provider } from 'react-redux'
import store from './store';
import { ToastProvider } from './contexts/ToastingContext';
import { UploadingProvider } from './contexts/UploadingContext';
import { SocketProvider } from './contexts/SocketContext';
import { ToastContainer } from "react-fox-toast"
import { SettingsProvider } from './contexts/SettingContext';
import { FolderUploadProvider } from './contexts/FolderUploadContext';
import { DataContextProvider } from './contexts/DataContext';
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <StrictMode>
		<Provider store={store}>
			<BrowserRouter>
				<ThemeProvider>
					<DataContextProvider>
						<ToastProvider>
							<SettingsProvider>
								<AuthProvider>
									<UploadingProvider>
										<FolderUploadProvider>
											<App />
											
										</FolderUploadProvider>
									</UploadingProvider>
								</AuthProvider>
							</SettingsProvider>
						</ToastProvider>
					</DataContextProvider>
					<ToastContainer 
						gap={12}
						position="top-center"
						isPausedOnHover
						duration={3500}
						iconClassName="text-xl"
						expandedContent={<div className="text-sm text-gray-700 dark:text-gray-200">Tap for details</div>}
						expandedContentClassName="bg-gray-50 dark:bg-gray-800/60 p-3 rounded"
						expandedContentStyle={{ maxHeight: '120px', overflowY: 'auto' }}
						closeBtnStyle={{ backgroundColor: 'transparent', color: 'inherit' }}
						aria={{ role: 'status', label: 'Notification' }}
						toastTypeTheming={{
							success: { style: { borderColor: '#10B981', backgroundColor: '#ECFDF5', color: '#065F46' }, className: 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200', icon: '🎉' },
							error:   { style: { borderColor: '#EF4444', backgroundColor: '#FEF2F2', color: '#7F1D1D' }, className: 'border border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-900/40 dark:text-rose-200', icon: '🚫' },
							info:    { style: { borderColor: '#3B82F6', backgroundColor: '#EFF6FF', color: '#1E3A8A' }, className: 'border border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-700 dark:bg-blue-900/40 dark:text-blue-200', icon: '🔔' },
							warning: { style: { borderColor: '#F59E0B', backgroundColor: '#FFFBEB', color: '#92400E' }, className: 'border border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200', icon: '⚡' },
							custom:  { style: { borderColor: '#8B5CF6', backgroundColor: '#F5F3FF', color: '#4C1D95' }, className: 'border border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-700 dark:bg-violet-900/40 dark:text-violet-200', icon: '🦊' },
						}}
					/>
				</ThemeProvider>
			</BrowserRouter>
		</Provider>
  </StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
