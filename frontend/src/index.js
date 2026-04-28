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
import { UploadingProvider } from './contexts/UploadingContext';
import {Toaster as Sonner} from './components/ui/sonnar';
import { Toaster } from './components/ui/toaster';
import { SettingsProvider } from './contexts/SettingContext';
import { FolderUploadProvider } from './contexts/FolderUploadContext';
import { DataContextProvider } from './contexts/DataContext';
import { TooltipProvider } from './components/ui/tooltip';
import { HelmetProvider } from "react-helmet-async";
import { CookieConsentProvider } from './contexts/CookieConsentContext';
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <StrictMode>
		<Provider store={store}>
			<BrowserRouter>
				<Toaster />
				<Sonner />
				<HelmetProvider>
					<ThemeProvider>
						<TooltipProvider>
							<DataContextProvider>
									<SettingsProvider>
										<AuthProvider>
											<UploadingProvider>
												<FolderUploadProvider>
													<CookieConsentProvider>
														<App />
													</CookieConsentProvider>
												</FolderUploadProvider>
											</UploadingProvider>
										</AuthProvider>
									</SettingsProvider>
							</DataContextProvider>
						</TooltipProvider>
					</ThemeProvider>
				</HelmetProvider>
			</BrowserRouter>
		</Provider>
  </StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
