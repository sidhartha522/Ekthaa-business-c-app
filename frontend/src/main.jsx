import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { App as CapApp } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { initializeDatabase } from './services/localDatabase';
import { registerServiceWorker } from './serviceWorkerRegistration';
import syncService from './services/syncService';
import './styles/mobile-fixes.css';

// Initialize Capacitor plugins and offline features
const initializeApp = async () => {
  try {
    // Initialize local database
    await initializeDatabase();
    console.log('Local database initialized');

    // Register service worker for offline caching
    registerServiceWorker();
    console.log('Service worker registered');

    // Do initial sync if online
    const online = await syncService.isOnline();
    if (online) {
      console.log('Device is online, fetching data...');
      await syncService.fetchAllData();
    } else {
      console.log('Device is offline, using local data');
    }

    // Set status bar to not overlay web view
    await StatusBar.setOverlaysWebView({ overlay: false });
    
    // Set status bar style
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#7c3aed' });
    
    // Hide splash screen after app is ready
    await SplashScreen.hide();
    
    // Handle back button on Android
    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (!canGoBack) {
        CapApp.exitApp();
      } else {
        window.history.back();
      }
    });
    
    // Configure keyboard behavior
    Keyboard.setAccessoryBarVisible({ isVisible: true });
  } catch (error) {
    console.log('Running in browser mode');
  }
};

initializeApp();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
