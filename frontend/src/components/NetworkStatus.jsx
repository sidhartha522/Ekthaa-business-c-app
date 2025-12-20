import React, { useState, useEffect } from 'react';
import { Network } from '@capacitor/network';
import syncService from '../services/syncService';
import '../styles/NetworkStatus.css';

export default function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSync, setLastSync] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Initial network status
    checkNetworkStatus();
    checkPendingCount();

    // Set up network listener
    const networkListener = Network.addListener('networkStatusChange', (status) => {
      setIsOnline(status.connected);
      if (status.connected) {
        // Auto-sync when coming back online
        handleSync();
      }
    });

    // Set up sync listeners
    const handleSyncStarted = () => setIsSyncing(true);
    const handleSyncCompleted = (data) => {
      setIsSyncing(false);
      setLastSync(new Date());
      checkPendingCount();
    };
    const handleSyncFailed = () => setIsSyncing(false);
    const handleActionQueued = () => checkPendingCount();

    syncService.addSyncListener((event, data) => {
      switch (event) {
        case 'sync-started':
          handleSyncStarted();
          break;
        case 'sync-completed':
          handleSyncCompleted(data);
          break;
        case 'sync-failed':
          handleSyncFailed();
          break;
        case 'action-queued':
          handleActionQueued();
          break;
      }
    });

    // Check pending count periodically
    const interval = setInterval(checkPendingCount, 30000); // Every 30 seconds

    return () => {
      networkListener.remove();
      clearInterval(interval);
    };
  }, []);

  const checkNetworkStatus = async () => {
    try {
      const status = await Network.getStatus();
      setIsOnline(status.connected);
    } catch (error) {
      console.error('Error checking network status:', error);
    }
  };

  const checkPendingCount = async () => {
    try {
      const count = await syncService.getPendingCount();
      setPendingCount(count);
    } catch (error) {
      console.error('Error checking pending count:', error);
    }
  };

  const handleSync = async () => {
    if (!isOnline || isSyncing) return;
    
    try {
      await syncService.syncAll();
    } catch (error) {
      console.error('Error syncing:', error);
    }
  };

  if (!showDetails && isOnline && pendingCount === 0) {
    return null; // Hide when everything is fine
  }

  return (
    <div className={`network-status ${isOnline ? 'online' : 'offline'}`}>
      <div className="status-bar" onClick={() => setShowDetails(!showDetails)}>
        <div className="status-indicator">
          <span className={`status-dot ${isOnline ? 'online' : 'offline'}`}></span>
          <span className="status-text">
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {pendingCount > 0 && (
          <div className="pending-badge">
            <span>{pendingCount} pending</span>
          </div>
        )}

        {isSyncing && (
          <div className="syncing-indicator">
            <div className="spinner"></div>
            <span>Syncing...</span>
          </div>
        )}

        <button 
          className="expand-btn"
          onClick={(e) => {
            e.stopPropagation();
            setShowDetails(!showDetails);
          }}
        >
          {showDetails ? '▼' : '▲'}
        </button>
      </div>

      {showDetails && (
        <div className="status-details">
          <div className="detail-row">
            <span className="detail-label">Connection:</span>
            <span className="detail-value">{isOnline ? '✓ Connected' : '✗ Disconnected'}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Pending Actions:</span>
            <span className="detail-value">{pendingCount}</span>
          </div>

          {lastSync && (
            <div className="detail-row">
              <span className="detail-label">Last Sync:</span>
              <span className="detail-value">{lastSync.toLocaleTimeString()}</span>
            </div>
          )}

          {isOnline && pendingCount > 0 && !isSyncing && (
            <button 
              className="sync-button"
              onClick={handleSync}
            >
              Sync Now
            </button>
          )}

          {!isOnline && (
            <div className="offline-message">
              <p>You're offline. Changes will be synced when you're back online.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
