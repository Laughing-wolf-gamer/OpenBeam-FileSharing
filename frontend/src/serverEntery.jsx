import React from "react";

import App from './App';
import { StaticRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store';
import { ThemeProvider } from './contexts/ThemeContext';
import { DataContextProvider } from './contexts/DataContext';
import { Toaster as Sonner } from './components/ui/sonnar';
import { Toaster } from './components/ui/toaster';
import { SettingsProvider } from './contexts/SettingContext';
import { AuthProvider } from './contexts/AuthContext';
import { UploadingProvider } from './contexts/UploadingContext';
import { FolderUploadProvider } from './contexts/FolderUploadContext';
import { TooltipProvider } from './components/ui/tooltip'; // fix path if needed

export function render(url, context = {}) {
  return (
    <Provider store={store}>
      <StaticRouter location={url} context={context}>
        <Toaster />
        <Sonner />
        <ThemeProvider>
          <TooltipProvider>
            <DataContextProvider>
              <SettingsProvider>
                <AuthProvider>
                  <UploadingProvider>
                    <FolderUploadProvider>
                      <App />
                    </FolderUploadProvider>
                  </UploadingProvider>
                </AuthProvider>
              </SettingsProvider>
            </DataContextProvider>
          </TooltipProvider>
        </ThemeProvider>
      </StaticRouter>
    </Provider>
  );
}