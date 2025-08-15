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
				<DataContextProvider>
					<ToastProvider>
						<SettingsProvider>
							<ThemeProvider>
								<AuthProvider>
									<UploadingProvider>
										<FolderUploadProvider>
											<SocketProvider>
												<App />
											</SocketProvider>
										</FolderUploadProvider>
									</UploadingProvider>
								</AuthProvider>
							</ThemeProvider>
						</SettingsProvider>
					</ToastProvider>
				</DataContextProvider>
				<ToastContainer 
					gap = {10}
					position='top-center'
					isPausedOnHover={true} // Add this to pause the toast on hover (optional)
				/> 
			</BrowserRouter>
		</Provider>
  </StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
