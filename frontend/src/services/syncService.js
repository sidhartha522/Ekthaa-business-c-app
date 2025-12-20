import { Network } from '@capacitor/network';
import {
  syncQueue,
  metadata,
  localCustomers,
  localProducts,
  localTransactions,
  localRecurringTransactions
} from './localDatabase';
import api from './api';

class SyncService {
  constructor() {
    this.isSyncing = false;
    this.syncListeners = [];
  }

  // Check if device is online
  async isOnline() {
    try {
      const status = await Network.getStatus();
      return status.connected;
    } catch (error) {
      console.error('Error checking network status:', error);
      // Fallback to navigator.onLine
      return navigator.onLine;
    }
  }

  // Add listener for sync events
  addSyncListener(callback) {
    this.syncListeners.push(callback);
  }

  // Remove listener
  removeSyncListener(callback) {
    this.syncListeners = this.syncListeners.filter(cb => cb !== callback);
  }

  // Notify all listeners
  notifyListeners(event, data) {
    this.syncListeners.forEach(callback => {
      try {
        callback(event, data);
      } catch (error) {
        console.error('Error in sync listener:', error);
      }
    });
  }

  // Queue an action for later sync
  async queueAction(action, entity, data) {
    try {
      await syncQueue.add(action, entity, data);
      console.log(`Queued ${action} for ${entity}:`, data);
      this.notifyListeners('action-queued', { action, entity, data });
      
      // Try to sync immediately if online
      if (await this.isOnline()) {
        await this.syncAll();
      }
    } catch (error) {
      console.error('Error queueing action:', error);
      throw error;
    }
  }

  // Sync all queued actions
  async syncAll() {
    if (this.isSyncing) {
      console.log('Sync already in progress, skipping...');
      return;
    }

    const online = await this.isOnline();
    if (!online) {
      console.log('Device is offline, skipping sync');
      return;
    }

    this.isSyncing = true;
    this.notifyListeners('sync-started', {});

    try {
      const queue = await syncQueue.getAll();
      console.log(`Syncing ${queue.length} queued actions...`);

      let successCount = 0;
      let failureCount = 0;

      for (const item of queue) {
        try {
          await this.syncItem(item);
          await syncQueue.remove(item.id);
          successCount++;
        } catch (error) {
          console.error(`Failed to sync item ${item.id}:`, error);
          await syncQueue.incrementRetry(item.id);
          failureCount++;
          
          // Remove items that have failed too many times
          if (item.retryCount >= 5) {
            console.error(`Removing item ${item.id} after 5 failed attempts`);
            await syncQueue.remove(item.id);
          }
        }
      }

      // After syncing queued actions, fetch latest data from server
      await this.fetchAllData();
      
      await metadata.setLastSyncTime();
      
      this.notifyListeners('sync-completed', {
        success: successCount,
        failed: failureCount
      });

      console.log(`Sync completed: ${successCount} success, ${failureCount} failed`);
    } catch (error) {
      console.error('Error during sync:', error);
      this.notifyListeners('sync-failed', { error: error.message });
    } finally {
      this.isSyncing = false;
    }
  }

  // Sync a single queued item
  async syncItem(item) {
    const { action, entity, data } = item;

    switch (entity) {
      case 'customer':
        await this.syncCustomer(action, data);
        break;
      case 'product':
        await this.syncProduct(action, data);
        break;
      case 'transaction':
        await this.syncTransaction(action, data);
        break;
      case 'recurringTransaction':
        await this.syncRecurringTransaction(action, data);
        break;
      default:
        throw new Error(`Unknown entity type: ${entity}`);
    }
  }

  // Sync customer actions
  async syncCustomer(action, data) {
    switch (action) {
      case 'create':
        const newCustomer = await api.addCustomer(data);
        // Update local record with server ID
        if (data.tempId) {
          await localCustomers.delete(data.tempId);
          await localCustomers.add(newCustomer);
        }
        break;
      case 'update':
        await api.updateCustomer(data.$id, data);
        await localCustomers.markSynced(data.$id);
        break;
      case 'delete':
        await api.deleteCustomer(data.$id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  // Sync product actions
  async syncProduct(action, data) {
    switch (action) {
      case 'create':
        const newProduct = await api.addProduct(data);
        if (data.tempId) {
          await localProducts.delete(data.tempId);
          await localProducts.add(newProduct);
        }
        break;
      case 'update':
        await api.updateProduct(data.$id, data);
        await localProducts.markSynced(data.$id);
        break;
      case 'delete':
        await api.deleteProduct(data.$id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  // Sync transaction actions
  async syncTransaction(action, data) {
    switch (action) {
      case 'create':
        const newTransaction = await api.addTransaction(data);
        if (data.tempId) {
          await localTransactions.delete(data.tempId);
          await localTransactions.add(newTransaction);
        }
        break;
      case 'update':
        await api.updateTransaction(data.$id, data);
        await localTransactions.markSynced(data.$id);
        break;
      case 'delete':
        await api.deleteTransaction(data.$id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  // Sync recurring transaction actions
  async syncRecurringTransaction(action, data) {
    switch (action) {
      case 'create':
        const newTransaction = await api.addRecurringTransaction(data);
        if (data.tempId) {
          await localRecurringTransactions.delete(data.tempId);
          await localRecurringTransactions.add(newTransaction);
        }
        break;
      case 'update':
        await api.updateRecurringTransaction(data.$id, data);
        await localRecurringTransactions.markSynced(data.$id);
        break;
      case 'delete':
        await api.deleteRecurringTransaction(data.$id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  // Fetch all data from server and update local database
  async fetchAllData() {
    try {
      console.log('Fetching latest data from server...');
      
      // Fetch all data in parallel
      const [customers, products, transactions] = await Promise.all([
        api.getCustomers().catch(err => {
          console.error('Error fetching customers:', err);
          return null;
        }),
        api.getProducts().catch(err => {
          console.error('Error fetching products:', err);
          return null;
        }),
        api.getTransactions().catch(err => {
          console.error('Error fetching transactions:', err);
          return null;
        })
      ]);

      // Update local database
      if (customers) {
        await localCustomers.bulkSync(customers);
        console.log(`Synced ${customers.length} customers`);
      }

      if (products) {
        await localProducts.bulkSync(products);
        console.log(`Synced ${products.length} products`);
      }

      if (transactions) {
        await localTransactions.bulkSync(transactions);
        console.log(`Synced ${transactions.length} transactions`);
      }

      this.notifyListeners('data-fetched', {
        customers: customers?.length || 0,
        products: products?.length || 0,
        transactions: transactions?.length || 0
      });

      return true;
    } catch (error) {
      console.error('Error fetching data:', error);
      return false;
    }
  }

  // Get pending sync count
  async getPendingCount() {
    const queue = await syncQueue.getAll();
    return queue.length;
  }

  // Clear all sync queue (use with caution)
  async clearQueue() {
    await syncQueue.clear();
    this.notifyListeners('queue-cleared', {});
  }
}

// Create singleton instance
const syncService = new SyncService();

// Set up network listener
Network.addListener('networkStatusChange', async (status) => {
  console.log('Network status changed:', status);
  
  if (status.connected) {
    console.log('Device is online, triggering sync...');
    await syncService.syncAll();
  }
});

export default syncService;
