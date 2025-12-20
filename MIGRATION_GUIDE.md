# Migration Guide: Converting to Offline-First API

This guide helps you update existing pages to use the new offline-first architecture.

## Quick Reference

### Import Changes

**Before:**
```javascript
import { customerAPI, transactionAPI, productsAPI } from '../services/api';
```

**After:**
```javascript
import offlineAPI from '../services/offlineAPI';
```

## API Method Mapping

### Customers

| Old Method | New Method | Notes |
|------------|------------|-------|
| `customerAPI.getCustomers()` | `offlineAPI.getCustomers()` | Returns Promise with array |
| `customerAPI.getCustomer(id)` | `offlineAPI.getCustomer(id)` | Returns Promise with object |
| `customerAPI.addCustomer(data)` | `offlineAPI.addCustomer(data)` | Queues if offline |
| `customerAPI.updateCustomer(id, data)` | `offlineAPI.updateCustomer(id, data)` | Queues if offline |
| `customerAPI.deleteCustomer(id)` | `offlineAPI.deleteCustomer(id)` | Queues if offline |

### Products

| Old Method | New Method | Notes |
|------------|------------|-------|
| `productsAPI.getProducts(params)` | `offlineAPI.getProducts(params)` | Returns Promise with array |
| `productsAPI.getProduct(id)` | `offlineAPI.getProduct(id)` | Returns Promise with object |
| `productsAPI.addProduct(data)` | `offlineAPI.addProduct(data)` | Note: images not stored offline |
| `productsAPI.updateProduct(id, data)` | `offlineAPI.updateProduct(id, data)` | Note: images not stored offline |
| `productsAPI.deleteProduct(id)` | `offlineAPI.deleteProduct(id)` | Queues if offline |

### Transactions

| Old Method | New Method | Notes |
|------------|------------|-------|
| `transactionAPI.getTransactions()` | `offlineAPI.getTransactions()` | Returns Promise with array |
| `transactionAPI.getCustomerTransactions(id)` | `offlineAPI.getCustomerTransactions(id)` | Returns Promise with array |
| `transactionAPI.createTransaction(data)` | `offlineAPI.createTransaction(data)` | Updates local balance |
| `transactionAPI.deleteTransaction(id)` | `offlineAPI.deleteTransaction(id)` | Queues if offline |

### Dashboard

| Old Method | New Method | Notes |
|------------|------------|-------|
| `dashboardAPI.getDashboard()` | `offlineAPI.getDashboard()` | Calculates locally if offline |

### Auth (No Change - Always requires online)

| Method | Usage |
|--------|-------|
| `offlineAPI.login(data)` | Login user |
| `offlineAPI.register(data)` | Register user |
| `offlineAPI.getCurrentUser()` | Get current user |

### Profile (No Change - Always requires online)

| Method | Usage |
|--------|-------|
| `offlineAPI.getProfile()` | Get profile |
| `offlineAPI.updateProfile(data)` | Update profile |

## Example Migrations

### Example 1: Customers Page

**Before:**
```javascript
import { customerAPI } from '../services/api';

const fetchCustomers = async () => {
  try {
    const response = await customerAPI.getCustomers();
    setCustomers(response.data);
  } catch (error) {
    console.error('Error fetching customers:', error);
    setError('Failed to load customers');
  }
};
```

**After:**
```javascript
import offlineAPI from '../services/offlineAPI';

const fetchCustomers = async () => {
  try {
    const customers = await offlineAPI.getCustomers();
    setCustomers(customers);
  } catch (error) {
    console.error('Error fetching customers:', error);
    setError('Failed to load customers');
  }
};
```

### Example 2: Add Customer

**Before:**
```javascript
import { customerAPI } from '../services/api';

const handleSubmit = async (data) => {
  try {
    const response = await customerAPI.addCustomer(data);
    console.log('Customer added:', response.data);
    navigate('/customers');
  } catch (error) {
    console.error('Error adding customer:', error);
  }
};
```

**After:**
```javascript
import offlineAPI from '../services/offlineAPI';

const handleSubmit = async (data) => {
  try {
    const customer = await offlineAPI.addCustomer(data);
    console.log('Customer added:', customer);
    
    // Show success message
    setMessage('Customer added successfully' + 
      (customer.tempId ? ' (will sync when online)' : ''));
    
    navigate('/customers');
  } catch (error) {
    console.error('Error adding customer:', error);
  }
};
```

### Example 3: Add Transaction with Offline Feedback

**Before:**
```javascript
import { transactionAPI } from '../services/api';

const handleSubmit = async (data) => {
  try {
    await transactionAPI.createTransaction(data);
    alert('Transaction added successfully');
    navigate(`/customer/${customerId}`);
  } catch (error) {
    alert('Error adding transaction');
  }
};
```

**After:**
```javascript
import offlineAPI from '../services/offlineAPI';

const handleSubmit = async (data) => {
  try {
    const transaction = await offlineAPI.createTransaction(data);
    
    // Check if it was queued for sync
    const isOffline = !(await offlineAPI.isOnline());
    const message = isOffline 
      ? 'Transaction saved locally and will sync when online'
      : 'Transaction added successfully';
    
    alert(message);
    navigate(`/customer/${customerId}`);
  } catch (error) {
    alert('Error adding transaction');
  }
};
```

### Example 4: Dashboard with Offline Indicator

**Before:**
```javascript
import { dashboardAPI } from '../services/api';

const fetchDashboard = async () => {
  try {
    const response = await dashboardAPI.getDashboard();
    setStats(response.data);
  } catch (error) {
    setError('Failed to load dashboard');
  }
};
```

**After:**
```javascript
import offlineAPI from '../services/offlineAPI';

const fetchDashboard = async () => {
  try {
    const stats = await offlineAPI.getDashboard();
    setStats(stats);
    
    // Show offline indicator if data is from local cache
    if (stats.offline) {
      setOfflineMode(true);
    }
  } catch (error) {
    setError('Failed to load dashboard');
  }
};
```

## Response Format Changes

### Before (Axios Response)
```javascript
const response = await customerAPI.getCustomers();
const customers = response.data;  // Data is in .data property
```

### After (Direct Data)
```javascript
const customers = await offlineAPI.getCustomers();
// Data is returned directly, no .data property
```

## Error Handling

The offline API handles most errors gracefully:

```javascript
try {
  // This won't throw an error if offline, it will use local data
  const customers = await offlineAPI.getCustomers();
  
  // This will queue the action if offline and return successfully
  await offlineAPI.addCustomer(newCustomer);
  
} catch (error) {
  // Only critical errors reach here
  console.error('Unexpected error:', error);
}
```

## Adding Offline Indicators

### Show Offline Badge on Pending Items

```javascript
import { useState, useEffect } from 'react';
import offlineAPI from '../services/offlineAPI';

function CustomerList() {
  const [customers, setCustomers] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    loadData();
    
    // Check pending sync count
    offlineAPI.getPendingCount().then(setPendingCount);
  }, []);

  const loadData = async () => {
    const data = await offlineAPI.getCustomers();
    setCustomers(data);
  };

  return (
    <div>
      <h1>
        Customers 
        {pendingCount > 0 && (
          <span className="pending-badge">
            {pendingCount} pending sync
          </span>
        )}
      </h1>
      {/* ... rest of component */}
    </div>
  );
}
```

### Manual Sync Button

```javascript
import offlineAPI from '../services/offlineAPI';

function SyncButton() {
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await offlineAPI.syncAll();
      alert('Sync completed successfully');
    } catch (error) {
      alert('Sync failed. Will retry automatically.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <button onClick={handleSync} disabled={syncing}>
      {syncing ? 'Syncing...' : 'Sync Now'}
    </button>
  );
}
```

## Best Practices

### 1. Always Provide Feedback for Offline Actions

```javascript
const handleSubmit = async (data) => {
  const isOnline = await offlineAPI.isOnline();
  
  await offlineAPI.addCustomer(data);
  
  if (isOnline) {
    showMessage('Customer added successfully');
  } else {
    showMessage('Customer saved locally. Will sync when online.');
  }
};
```

### 2. Handle Temporary IDs

Items created offline get temporary IDs (starting with `temp_`):

```javascript
const newCustomer = await offlineAPI.addCustomer(data);

// Check if it's a temporary ID
if (newCustomer.$id.startsWith('temp_')) {
  console.log('Customer created offline, has temporary ID');
  // Don't rely on this ID for critical operations
} else {
  console.log('Customer created online, has permanent server ID');
}
```

### 3. Refresh After Sync

Listen for sync events to refresh data:

```javascript
import { useEffect } from 'react';
import syncService from '../services/syncService';

function MyComponent() {
  useEffect(() => {
    const handleSyncComplete = (event) => {
      if (event === 'sync-completed') {
        // Refresh your data
        loadData();
      }
    };

    syncService.addSyncListener(handleSyncComplete);

    return () => {
      syncService.removeSyncListener(handleSyncComplete);
    };
  }, []);

  // ... rest of component
}
```

### 4. Show Loading States

```javascript
const [loading, setLoading] = useState(true);
const [isOnline, setIsOnline] = useState(true);

const loadData = async () => {
  setLoading(true);
  try {
    const online = await offlineAPI.isOnline();
    setIsOnline(online);
    
    const data = await offlineAPI.getCustomers();
    setCustomers(data);
  } finally {
    setLoading(false);
  }
};

// In render:
{!isOnline && <div className="offline-banner">Using cached data</div>}
```

## Files to Update

### High Priority (Core Functionality)
1. ✅ `src/pages/Customers.jsx` - List customers
2. ✅ `src/pages/CustomerDetails.jsx` - View customer
3. ✅ `src/pages/AddCustomer.jsx` - Add customer
4. ✅ `src/pages/AddTransaction.jsx` - Add transaction
5. ✅ `src/pages/Transactions.jsx` - List transactions
6. ✅ `src/pages/Products.jsx` - List products
7. ✅ `src/pages/AddEditProduct.jsx` - Add/edit product
8. ✅ `src/pages/Dashboard.jsx` - Dashboard

### Medium Priority (Additional Features)
9. `src/pages/RecurringTransactions.jsx` - Recurring transactions
10. `src/pages/BulkReminders.jsx` - Bulk reminders (requires online)

### Low Priority (Auth & Profile - Already require online)
11. `src/pages/Login.jsx` - Already uses direct API
12. `src/pages/Register.jsx` - Already uses direct API
13. `src/pages/Profile.jsx` - Can use offlineAPI but requires online
14. `src/pages/ProfileEdit.jsx` - Can use offlineAPI but requires online

## Testing Checklist

After migrating each page:

- [ ] Test with internet - should work normally
- [ ] Test without internet - should use cached data
- [ ] Test adding/editing offline - should queue for sync
- [ ] Test sync when connection restored
- [ ] Check NetworkStatus shows correct pending count
- [ ] Verify error messages are appropriate
- [ ] Check console for any errors

## Common Issues

### Issue: Response.data is undefined
**Cause:** offlineAPI returns data directly, not wrapped in response object
**Fix:** Remove `.data` from the result

### Issue: Images not showing offline
**Cause:** Images aren't stored in IndexedDB
**Solution:** This is expected behavior. Images require online connection.

### Issue: Duplicate items after sync
**Cause:** Not handling temporary IDs correctly
**Fix:** The sync service automatically replaces temp IDs with server IDs

### Issue: Sync not triggering
**Cause:** Network listener not working
**Fix:** Check that @capacitor/network is installed and AndroidManifest.xml has network permission

## Need Help?

Check the following files for implementation examples:
- `src/services/offlineAPI.js` - API wrapper implementation
- `src/services/syncService.js` - Sync logic
- `src/components/NetworkStatus.jsx` - Network status UI
- `OFFLINE_SETUP.md` - Complete setup guide
