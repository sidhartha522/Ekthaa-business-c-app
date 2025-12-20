import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ekthaa.kathape',
  appName: 'Kathape Business',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Production: Load from Vercel
    url: 'https://ekthaa-react-business.vercel.app',
    // Development: Uncomment to load from local server
    // url: 'http://192.168.29.156:5003',
    // cleartext: true
    
    // Allow navigation to Vercel and backend
    allowNavigation: [
      'ekthaa-react-business.vercel.app',
      'kathape-react-business.onrender.com',
      'fonts.googleapis.com',
      'fonts.gstatic.com'
    ]
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#6366f1',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
