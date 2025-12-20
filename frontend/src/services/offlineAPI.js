/**
 * Offline API Service - Wrapper around api.js with offline support
 * Uses local database when offline and syncs when online
 */
import { Network } from '@capacitor/network';
import {
  localCustomers,
  localProducts,
  localTransactions,
  localRecurringTransactions
} from './localDatabase';
import syncService from './syncService';
import { 
  customerAPI,
  transactionAPI,
  productsAPI,
  recurringAPI,
  authAPI,
  profileAPI,
  dashboardAPI,
  locationAPI
} from './api';

// Helper to check network status
async function isOnline() {
  try {
    const status = await Network.getStatus();
    return status.connected;
  } catch (error) {
    return navigator.onLine;
  }
}

// Generate temporary ID for offline records
function generateTempId() {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Offline-enabled API wrapper
export const offlineAPI = {
  // ==================== CUSTOMERS ====================
  
  async getCustomers() {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await customerAPI.getCustomers();
        const customers = response.data;
        // Update local database
        await localCustomers.bulkSync(customers);
        return customers;
      } catch (error) {
        console.error('Error fetching customers from server, using local:', error);
        return await localCustomers.getAll();
      }
    } else {
      // Offline: return from local database
      return await localCustomers.getAll();
    }
  },

  async getCustomer(id) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await customerAPI.getCustomer(id);
        return response.data;
      } catch (error) {
        console.error('Error fetching customer from server, using local:', error);
        return await localCustomers.getById(id);
      }
    } else {
      return await localCustomers.getById(id);
    }
  },

  async addCustomer(data) {
    const tempId = generateTempId();
    const customerData = {
      ...data,
      $id: tempId,
      tempId,
      credit_balance: data.credit_balance || 0,
      created_at: new Date().toISOString()
    };

    // Add to local database immediately
    await localCustomers.add(customerData);

    const online = await isOnline();
    
    if (online) {
      try {
        const response = await customerAPI.addCustomer(data);
        const newCustomer = response.data;
        // Replace temp record with real one
        await localCustomers.delete(tempId);
        await localCustomers.add(newCustomer);
        return newCustomer;
      } catch (error) {
        console.error('Error adding customer to server, queuing for sync:', error);
        await syncService.queueAction('create', 'customer', customerData);
        return customerData;
      }
    } else {
      // Offline: queue for sync
      await syncService.queueAction('create', 'customer', customerData);
      return customerData;
    }
  },

  async updateCustomer(id, data) {
    const updates = {
      ...data,
      $id: id,
      updated_at: new Date().toISOString()
    };

    // Update local database immediately
    await localCustomers.update(id, updates);

    const online = await isOnline();
    
    if (online) {
      try {
        const response = await customerAPI.updateCustomer(id, data);
        await localCustomers.markSynced(id);
        return response.data;
      } catch (error) {
        console.error('Error updating customer on server, queuing for sync:', error);
        await syncService.queueAction('update', 'customer', updates);
        return updates;
      }
    } else {
      // Offline: queue for sync
      await syncService.queueAction('update', 'customer', updates);
      return updates;
    }
  },

  async deleteCustomer(id) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await customerAPI.deleteCustomer(id);
        await localCustomers.delete(id);
        return response.data;
      } catch (error) {
        console.error('Error deleting customer on server, queuing for sync:', error);
        await syncService.queueAction('delete', 'customer', { $id: id });
        await localCustomers.delete(id);
        throw error;
      }
    } else {
      // Offline: queue for sync and delete locally
      await syncService.queueAction('delete', 'customer', { $id: id });
      await localCustomers.delete(id);
      return { success: true };
    }
  },

  // ==================== PRODUCTS ====================

  async getProducts(params) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await productsAPI.getProducts(params);
        const products = response.data;
        await localProducts.bulkSync(products);
        return products;
      } catch (error) {
        console.error('Error fetching products from server, using local:', error);
        return await localProducts.getAll();
      }
    } else {
      return await localProducts.getAll();
    }
  },

  async getProduct(id) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await productsAPI.getProduct(id);
        return response.data;
      } catch (error) {
        console.error('Error fetching product from server, using local:', error);
        return await localProducts.getById(id);
      }
    } else {
      return await localProducts.getById(id);
    }
  },

  async addProduct(data) {
    const tempId = generateTempId();
    const productData = {
      ...data,
      $id: tempId,
      tempId,
      created_at: new Date().toISOString()
    };

    // Note: Images can't be stored in IndexedDB easily, so we skip product_image for offline
    const localData = { ...productData };
    delete localData.product_image;

    await localProducts.add(localData);

    const online = await isOnline();
    
    if (online) {
      try {
        const response = await productsAPI.addProduct(data);
        const newProduct = response.data;
        await localProducts.delete(tempId);
        await localProducts.add(newProduct);
        return newProduct;
      } catch (error) {
        console.error('Error adding product to server, queuing for sync:', error);
        await syncService.queueAction('create', 'product', localData);
        return localData;
      }
    } else {
      await syncService.queueAction('create', 'product', localData);
      return localData;
    }
  },

  async updateProduct(id, data) {
    const updates = {
      ...data,
      $id: id,
      updated_at: new Date().toISOString()
    };

    const localData = { ...updates };
    delete localData.product_image;

    await localProducts.update(id, localData);

    const online = await isOnline();
    
    if (online) {
      try {
        const response = await productsAPI.updateProduct(id, data);
        await localProducts.markSynced(id);
        return response.data;
      } catch (error) {
        console.error('Error updating product on server, queuing for sync:', error);
        await syncService.queueAction('update', 'product', localData);
        return localData;
      }
    } else {
      await syncService.queueAction('update', 'product', localData);
      return localData;
    }
  },

  async deleteProduct(id) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await productsAPI.deleteProduct(id);
        await localProducts.delete(id);
        return response.data;
      } catch (error) {
        console.error('Error deleting product on server, queuing for sync:', error);
        await syncService.queueAction('delete', 'product', { $id: id });
        await localProducts.delete(id);
        throw error;
      }
    } else {
      await syncService.queueAction('delete', 'product', { $id: id });
      await localProducts.delete(id);
      return { success: true };
    }
  },

  // ==================== TRANSACTIONS ====================

  async getTransactions() {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await transactionAPI.getTransactions();
        const transactions = response.data;
        await localTransactions.bulkSync(transactions);
        return transactions;
      } catch (error) {
        console.error('Error fetching transactions from server, using local:', error);
        return await localTransactions.getAll();
      }
    } else {
      return await localTransactions.getAll();
    }
  },

  async getCustomerTransactions(customerId) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await transactionAPI.getCustomerTransactions(customerId);
        return response.data;
      } catch (error) {
        console.error('Error fetching customer transactions from server, using local:', error);
        return await localTransactions.getByCustomerId(customerId);
      }
    } else {
      return await localTransactions.getByCustomerId(customerId);
    }
  },

  async createTransaction(data) {
    const tempId = generateTempId();
    const transactionData = {
      ...data,
      $id: tempId,
      tempId,
      type: data.transaction_type || data.type,
      date: new Date().toISOString()
    };

    // Remove file from local storage
    const localData = { ...transactionData };
    delete localData.bill_photo;
    delete localData.bill_image;

    await localTransactions.add(localData);

    // Update customer credit balance locally
    if (data.customer_id) {
      const customer = await localCustomers.getById(data.customer_id);
      if (customer) {
        const amount = parseFloat(data.amount);
        const newBalance = data.transaction_type === 'credit' 
          ? customer.credit_balance + amount
          : customer.credit_balance - amount;
        await localCustomers.update(data.customer_id, { credit_balance: newBalance });
      }
    }

    const online = await isOnline();
    
    if (online) {
      try {
        const response = await transactionAPI.createTransaction(data);
        const newTransaction = response.data;
        await localTransactions.delete(tempId);
        await localTransactions.add(newTransaction);
        return newTransaction;
      } catch (error) {
        console.error('Error creating transaction on server, queuing for sync:', error);
        await syncService.queueAction('create', 'transaction', localData);
        return localData;
      }
    } else {
      await syncService.queueAction('create', 'transaction', localData);
      return localData;
    }
  },

  async deleteTransaction(id) {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await transactionAPI.deleteTransaction(id);
        await localTransactions.delete(id);
        return response.data;
      } catch (error) {
        console.error('Error deleting transaction on server, queuing for sync:', error);
        await syncService.queueAction('delete', 'transaction', { $id: id });
        await localTransactions.delete(id);
        throw error;
      }
    } else {
      await syncService.queueAction('delete', 'transaction', { $id: id });
      await localTransactions.delete(id);
      return { success: true };
    }
  },

  // ==================== AUTH (Always requires online) ====================
  
  async login(data) {
    const response = await authAPI.login(data);
    return response.data;
  },

  async register(data) {
    const response = await authAPI.register(data);
    return response.data;
  },

  async getCurrentUser() {
    const response = await authAPI.getCurrentUser();
    return response.data;
  },

  // ==================== PROFILE (Always requires online) ====================
  
  async getProfile() {
    const response = await profileAPI.getProfile();
    return response.data;
  },

  async updateProfile(data) {
    const response = await profileAPI.updateProfile(data);
    return response.data;
  },

  async updateBusinessProfile(formData) {
    const response = await profileAPI.updateBusinessProfile(formData);
    return response.data;
  },

  // ==================== DASHBOARD ====================
  
  async getDashboard() {
    const online = await isOnline();
    
    if (online) {
      try {
        const response = await dashboardAPI.getDashboard();
        return response.data;
      } catch (error) {
        console.error('Error fetching dashboard from server, calculating locally:', error);
        return await this.calculateLocalDashboard();
      }
    } else {
      return await this.calculateLocalDashboard();
    }
  },

  async calculateLocalDashboard() {
    // Calculate dashboard stats from local data
    const customers = await localCustomers.getAll();
    const transactions = await localTransactions.getAll();
    const products = await localProducts.getAll();

    const totalCredit = customers.reduce((sum, c) => sum + (c.credit_balance || 0), 0);
    const totalCustomers = customers.length;
    const totalProducts = products.length;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTransactions = transactions.filter(t => 
      new Date(t.date) >= today
    );
    const todayRevenue = todayTransactions
      .filter(t => t.type === 'payment')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    return {
      total_credit: totalCredit,
      total_customers: totalCustomers,
      total_products: totalProducts,
      today_revenue: todayRevenue,
      recent_transactions: transactions.slice(0, 10),
      offline: true
    };
  },

  // ==================== LOCATION ====================
  
  async updateLocation(data) {
    const response = await locationAPI.updateLocation(data);
    return response.data;
  },

  async getLocation() {
    const response = await locationAPI.getLocation();
    return response.data;
  },

  // ==================== SYNC STATUS ====================
  
  async syncAll() {
    return await syncService.syncAll();
  },

  async getPendingCount() {
    return await syncService.getPendingCount();
  },

  isOnline
};

export default offlineAPI;
