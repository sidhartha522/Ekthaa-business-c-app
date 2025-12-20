# Hybrid Offline-First Mobile App Setup

This app is now configured as a hybrid mobile app that:
- Loads the React frontend from Vercel (or locally for development)
- Stores critical business data locally using IndexedDB
- Works offline with automatic sync when online
- Caches frontend assets using Service Worker
- Queues offline actions for later sync

## Architecture Overview

### Frontend Hosting
- **Production**: React app hosted on Vercel
- **Development**: Can run locally or on Vercel preview
- **Mobile App**: Capacitor WebView loads the hosted URL

### Data Storage
- **Local Storage**: IndexedDB (via Dexie.js) for:
  - Customers
  - Products
  - Transactions
  - Recurring Transactions
  - Sync Queue
- **Backend**: Python Flask API (hosted on Render)

### Offline Support
1. **Service Worker**: Caches frontend assets (HTML, CSS, JS, images)
2. **Local Database**: Stores business data locally
3. **Sync Queue**: Queues offline actions (create, update, delete)
4. **Auto Sync**: Syncs when connection is restored

## Setup Instructions

### 1. Deploy Frontend to Vercel

```bash
cd frontend
npm run build
```

**Deploy to Vercel:**
1. Connect your GitHub repo to Vercel
2. Configure build settings:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

3. Set environment variables in Vercel:
   ```
   VITE_API_URL=https://kathape-react-business.onrender.com/api
   ```

4. Get your Vercel URL (e.g., `https://your-app.vercel.app`)

### 2. Configure Capacitor for Production

Update `frontend/capacitor.config.ts`:

```typescript
const config: CapacitorConfig = {
  appId: 'com.ekthaa.kathape',
  appName: 'Kathape Business',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Production: Load from Vercel
    url: 'https://your-app.vercel.app',  // Replace with your Vercel URL
    
    allowNavigation: [
      'your-app.vercel.app',  // Replace with your domain
      'kathape-react-business.onrender.com',
      'fonts.googleapis.com',
      'fonts.gstatic.com'
    ]
  },
  // ... rest of config
};
```

### 3. Build and Sync Capacitor

```bash
cd frontend

# Build the web app
npm run build

# Sync with Capacitor
npx cap sync android

# Open in Android Studio
npx cap open android
```

### 4. For Development (Local Testing)

**Option A: Load from Local Server**

1. Update `capacitor.config.ts`:
```typescript
server: {
  url: 'http://YOUR_LOCAL_IP:5173',  // Get your IP: ipconfig (Windows) or ifconfig (Mac/Linux)
  cleartext: true
}
```

2. Start dev server:
```bash
npm run dev -- --host
```

3. Sync and run:
```bash
npx cap sync android
npx cap run android
```

**Option B: Load from Vercel Preview**
- Use Vercel preview URL in capacitor config
- No need for local server

### 5. Production Build for Play Store

1. **Update capacitor.config.ts** with production Vercel URL

2. **Build web app**:
```bash
npm run build
```

3. **Sync Capacitor**:
```bash
npx cap sync android
```

4. **Open Android Studio**:
```bash
npx cap open android
```

5. **Build APK/AAB**:
   - In Android Studio: Build > Generate Signed Bundle / APK
   - Choose Release build
   - Sign with your keystore

## How It Works

### On First Load (With Internet)
1. WebView loads React app from Vercel
2. Service Worker caches frontend assets
3. App fetches data from backend API
4. Data is stored in local IndexedDB
5. User can now use the app

### On Subsequent Loads (With Internet)
1. WebView loads cached React app (instant)
2. Service Worker updates cache in background
3. App loads data from local database (instant)
4. Syncs with backend to get latest updates
5. UI updates with fresh data

### On Load (Without Internet)
1. WebView loads cached React app from Service Worker
2. App loads data from local IndexedDB
3. All features work offline (read/write)
4. Actions are queued in sync queue
5. NetworkStatus shows offline indicator

### When Connection Restored
1. NetworkStatus detects connectivity
2. Sync service automatically starts
3. Queued actions sent to backend
4. Local database updated with server data
5. UI shows sync completed

### User Actions Offline
- **Add Customer**: Saved locally, queued for sync
- **Add Transaction**: Updates local balance, queued for sync
- **Add Product**: Saved locally, queued for sync
- **Edit/Delete**: Saved locally, queued for sync

## Key Features

### Offline-First API (`offlineAPI.js`)
Wraps all API calls with offline support:
```javascript
import offlineAPI from './services/offlineAPI';

// Automatically uses local data when offline
const customers = await offlineAPI.getCustomers();

// Queues for sync when offline
await offlineAPI.addCustomer(data);
```

### Sync Service (`syncService.js`)
- Auto-syncs when online
- Retries failed syncs
- Notifies UI of sync status
- Background sync on app resume

### Local Database (`localDatabase.js`)
- IndexedDB via Dexie.js
- Structured storage for all entities
- Sync status tracking
- Query capabilities

### Network Status Component
- Shows online/offline status
- Displays pending sync count
- Manual sync trigger
- Expandable details panel

## Usage in Code

### Import Offline API Instead of Regular API

**Before:**
```javascript
import { customerAPI } from './services/api';
const customers = await customerAPI.getCustomers();
```

**After:**
```javascript
import offlineAPI from './services/offlineAPI';
const customers = await offlineAPI.getCustomers();
```

### Listen to Sync Events

```javascript
import syncService from './services/syncService';

syncService.addSyncListener((event, data) => {
  switch (event) {
    case 'sync-started':
      console.log('Syncing...');
      break;
    case 'sync-completed':
      console.log('Sync completed', data);
      break;
    case 'sync-failed':
      console.error('Sync failed', data);
      break;
  }
});
```

## Testing Offline Mode

### In Browser
1. Open DevTools > Application > Service Workers
2. Check "Offline" checkbox
3. Or: DevTools > Network > Throttling > Offline

### On Device
1. Enable Airplane Mode
2. App should still work
3. Disable Airplane Mode
4. Watch NetworkStatus auto-sync

## File Structure

```
frontend/
├── src/
│   ├── services/
│   │   ├── localDatabase.js      # IndexedDB schema & helpers
│   │   ├── syncService.js        # Sync queue & network sync
│   │   ├── offlineAPI.js         # Offline-enabled API wrapper
│   │   └── api.js                # Original API (still used)
│   ├── components/
│   │   └── NetworkStatus.jsx     # Network status indicator
│   ├── service-worker.js         # Service worker for caching
│   └── serviceWorkerRegistration.js  # SW registration
├── capacitor.config.ts            # Capacitor configuration
└── vite.config.js                # Vite + PWA config
```

## Environment Variables

### Vercel (Frontend)
```
VITE_API_URL=https://kathape-react-business.onrender.com/api
```

### Render (Backend)
```
# Your existing backend env vars
```

## Benefits

1. **Fast UI Updates**: Deploy to Vercel, no Play Store approval needed
2. **Offline Support**: App works without internet
3. **Reliable**: Local data never lost
4. **Scalable**: Backend can be updated independently
5. **Better UX**: Instant load times with cached assets
6. **Cost-Effective**: Free hosting on Vercel

## Important Notes

- Images (profile photos, product images) are NOT stored offline (would require too much storage)
- Auth operations (login/register) require internet
- First-time users must have internet for initial setup
- Sync queue has max 5 retry attempts per action
- Service Worker caches update automatically in background

## Troubleshooting

### App doesn't work offline
- Check if Service Worker is registered: DevTools > Application > Service Workers
- Check IndexedDB has data: DevTools > Application > IndexedDB
- Verify NetworkStatus component shows offline indicator

### Sync not working
- Check network permissions in AndroidManifest.xml
- Check console for sync errors
- Verify backend API is accessible
- Check pending count in NetworkStatus

### WebView not loading Vercel URL
- Verify URL in capacitor.config.ts
- Check allowNavigation includes your domain
- Clear Capacitor cache: `npx cap sync android`
- Check Android logs: `adb logcat`

## Next Steps

1. Replace `your-app.vercel.app` with your actual Vercel URL
2. Test offline mode thoroughly
3. Update all API calls to use `offlineAPI` instead of `api`
4. Add proper error handling for sync failures
5. Consider implementing:
   - Background sync for better reliability
   - Periodic sync for data freshness
   - Conflict resolution for simultaneous edits
   - Data compression for large datasets
