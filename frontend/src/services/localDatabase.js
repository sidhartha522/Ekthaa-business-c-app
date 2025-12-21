import Dexie from 'dexie';

// Initialize Dexie database
export const db = new Dexie('KathapeBusinessDB');

// Define database schema
db.version(2).stores({
  customers: '++id, $id, name, phone, email, address, credit_balance, lastModified, syncStatus',
  products: '++id, $id, name, category, price, stock, unit, lastModified, syncStatus',
  transactions: '++id, $id, customer_id, type, amount, description, date, lastModified, syncStatus',
  recurringTransactions: '++id, $id, customer_id, amount, frequency, next_due_date, lastModified, syncStatus',
  vouchers: '++id, $id, title, amount, minPurchase, validFrom, validUntil, quantity, status, lastModified, syncStatus',
  offers: '++id, $id, name, offerType, discountValue, startDate, endDate, status, lastModified, syncStatus',
  syncQueue: '++id, action, entity, data, timestamp, retryCount',
  metadata: 'key, value, timestamp'
});

// Helper functions for local database operations

// Customers
export const localCustomers = {
  async getAll() {
    return await db.customers.toArray();
  },
  
  async getById(id) {
    return await db.customers.where('$id').equals(id).first();
  },
  
  async add(customer) {
    const timestamp = new Date().toISOString();
    return await db.customers.add({
      ...customer,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async update(id, updates) {
    const timestamp = new Date().toISOString();
    return await db.customers.where('$id').equals(id).modify({
      ...updates,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async delete(id) {
    return await db.customers.where('$id').equals(id).delete();
  },
  
  async bulkSync(customers) {
    const timestamp = new Date().toISOString();
    const customersWithMeta = customers.map(c => ({
      ...c,
      lastModified: timestamp,
      syncStatus: 'synced'
    }));
    await db.customers.clear();
    return await db.customers.bulkAdd(customersWithMeta);
  },
  
  async markSynced(id) {
    return await db.customers.where('$id').equals(id).modify({
      syncStatus: 'synced'
    });
  }
};

// Products
export const localProducts = {
  async getAll() {
    return await db.products.toArray();
  },
  
  async getById(id) {
    return await db.products.where('$id').equals(id).first();
  },
  
  async add(product) {
    const timestamp = new Date().toISOString();
    return await db.products.add({
      ...product,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async update(id, updates) {
    const timestamp = new Date().toISOString();
    return await db.products.where('$id').equals(id).modify({
      ...updates,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async delete(id) {
    return await db.products.where('$id').equals(id).delete();
  },
  
  async bulkSync(products) {
    const timestamp = new Date().toISOString();
    const productsWithMeta = products.map(p => ({
      ...p,
      lastModified: timestamp,
      syncStatus: 'synced'
    }));
    await db.products.clear();
    return await db.products.bulkAdd(productsWithMeta);
  },
  
  async markSynced(id) {
    return await db.products.where('$id').equals(id).modify({
      syncStatus: 'synced'
    });
  }
};

// Transactions
export const localTransactions = {
  async getAll() {
    return await db.transactions.orderBy('date').reverse().toArray();
  },
  
  async getByCustomerId(customerId) {
    return await db.transactions.where('customer_id').equals(customerId).toArray();
  },
  
  async getById(id) {
    return await db.transactions.where('$id').equals(id).first();
  },
  
  async add(transaction) {
    const timestamp = new Date().toISOString();
    return await db.transactions.add({
      ...transaction,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async update(id, updates) {
    const timestamp = new Date().toISOString();
    return await db.transactions.where('$id').equals(id).modify({
      ...updates,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async delete(id) {
    return await db.transactions.where('$id').equals(id).delete();
  },
  
  async bulkSync(transactions) {
    const timestamp = new Date().toISOString();
    const transactionsWithMeta = transactions.map(t => ({
      ...t,
      lastModified: timestamp,
      syncStatus: 'synced'
    }));
    await db.transactions.clear();
    return await db.transactions.bulkAdd(transactionsWithMeta);
  },
  
  async markSynced(id) {
    return await db.transactions.where('$id').equals(id).modify({
      syncStatus: 'synced'
    });
  }
};

// Recurring Transactions
export const localRecurringTransactions = {
  async getAll() {
    return await db.recurringTransactions.toArray();
  },
  
  async getById(id) {
    return await db.recurringTransactions.where('$id').equals(id).first();
  },
  
  async add(transaction) {
    const timestamp = new Date().toISOString();
    return await db.recurringTransactions.add({
      ...transaction,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async update(id, updates) {
    const timestamp = new Date().toISOString();
    return await db.recurringTransactions.where('$id').equals(id).modify({
      ...updates,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async delete(id) {
    return await db.recurringTransactions.where('$id').equals(id).delete();
  },
  
  async bulkSync(transactions) {
    const timestamp = new Date().toISOString();
    const transactionsWithMeta = transactions.map(t => ({
      ...t,
      lastModified: timestamp,
      syncStatus: 'synced'
    }));
    await db.recurringTransactions.clear();
    return await db.recurringTransactions.bulkAdd(transactionsWithMeta);
  },
  
  async markSynced(id) {
    return await db.recurringTransactions.where('$id').equals(id).modify({
      syncStatus: 'synced'
    });
  }
};

// Sync Queue
export const syncQueue = {
  async add(action, entity, data) {
    return await db.syncQueue.add({
      action, // 'create', 'update', 'delete'
      entity, // 'customer', 'product', 'transaction', etc.
      data,
      timestamp: new Date().toISOString(),
      retryCount: 0
    });
  },
  
  async getAll() {
    return await db.syncQueue.toArray();
  },
  
  async remove(id) {
    return await db.syncQueue.delete(id);
  },
  
  async incrementRetry(id) {
    const item = await db.syncQueue.get(id);
    if (item) {
      return await db.syncQueue.update(id, {
        retryCount: item.retryCount + 1
      });
    }
  },
  
  async clear() {
    return await db.syncQueue.clear();
  }
};

// Metadata
export const metadata = {
  async get(key) {
    const item = await db.metadata.get(key);
    return item ? item.value : null;
  },
  
  async set(key, value) {
    return await db.metadata.put({
      key,
      value,
      timestamp: new Date().toISOString()
    });
  },
  
  async getLastSyncTime() {
    return await this.get('lastSyncTime');
  },
  
  async setLastSyncTime() {
    return await this.set('lastSyncTime', new Date().toISOString());
  }
};

// Vouchers
export const localVouchers = {
  async getAll() {
    return await db.vouchers.toArray();
  },
  
  async getById(id) {
    return await db.vouchers.where('$id').equals(id).first();
  },
  
  async add(voucher) {
    const timestamp = new Date().toISOString();
    return await db.vouchers.add({
      ...voucher,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async update(id, updates) {
    const timestamp = new Date().toISOString();
    return await db.vouchers.where('$id').equals(id).modify({
      ...updates,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async delete(id) {
    return await db.vouchers.where('$id').equals(id).delete();
  },
  
  async bulkSync(vouchers) {
    const timestamp = new Date().toISOString();
    const vouchersWithMeta = vouchers.map(v => ({
      ...v,
      lastModified: timestamp,
      syncStatus: 'synced'
    }));
    await db.vouchers.clear();
    return await db.vouchers.bulkAdd(vouchersWithMeta);
  },
  
  async markSynced(id) {
    return await db.vouchers.where('$id').equals(id).modify({
      syncStatus: 'synced'
    });
  }
};

// Offers
export const localOffers = {
  async getAll() {
    return await db.offers.toArray();
  },
  
  async getById(id) {
    return await db.offers.where('$id').equals(id).first();
  },
  
  async add(offer) {
    const timestamp = new Date().toISOString();
    return await db.offers.add({
      ...offer,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async update(id, updates) {
    const timestamp = new Date().toISOString();
    return await db.offers.where('$id').equals(id).modify({
      ...updates,
      lastModified: timestamp,
      syncStatus: 'pending'
    });
  },
  
  async delete(id) {
    return await db.offers.where('$id').equals(id).delete();
  },
  
  async bulkSync(offers) {
    const timestamp = new Date().toISOString();
    const offersWithMeta = offers.map(o => ({
      ...o,
      lastModified: timestamp,
      syncStatus: 'synced'
    }));
    await db.offers.clear();
    return await db.offers.bulkAdd(offersWithMeta);
  },
  
  async markSynced(id) {
    return await db.offers.where('$id').equals(id).modify({
      syncStatus: 'synced'
    });
  }
};

// Initialize database
export const initializeDatabase = async () => {
  try {
    await db.open();
    console.log('Local database initialized successfully');
    return true;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    return false;
  }
};

export default db;
