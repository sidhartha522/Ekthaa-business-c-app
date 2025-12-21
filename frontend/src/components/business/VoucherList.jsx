/**
 * VoucherList - Display and manage vouchers
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import FlashMessage from '../FlashMessage';
import '../../styles/VoucherList.css';

const VoucherList = () => {
  const navigate = useNavigate();
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flashMessage, setFlashMessage] = useState(null);
  const [filter, setFilter] = useState('all'); // all, active, expired, disabled

  useEffect(() => {
    fetchVouchers();
  }, []);

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/vouchers');
      setVouchers(response.data.vouchers || []);
    } catch (error) {
      console.error('Error fetching vouchers:', error);
      setFlashMessage({ type: 'error', message: 'Failed to load vouchers' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (voucherId) => {
    if (!confirm('Are you sure you want to delete this voucher?')) return;

    try {
      await api.delete(`/api/vouchers/${voucherId}`);
      setFlashMessage({ type: 'success', message: 'Voucher deleted successfully' });
      fetchVouchers();
    } catch (error) {
      console.error('Error deleting voucher:', error);
      setFlashMessage({ type: 'error', message: 'Failed to delete voucher' });
    }
  };

  const handleToggleStatus = async (voucherId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
    try {
      await api.patch(`/api/vouchers/${voucherId}/status`, { status: newStatus });
      setFlashMessage({ 
        type: 'success', 
        message: `Voucher ${newStatus === 'active' ? 'activated' : 'disabled'} successfully` 
      });
      fetchVouchers();
    } catch (error) {
      console.error('Error updating voucher status:', error);
      setFlashMessage({ type: 'error', message: 'Failed to update voucher status' });
    }
  };

  const getStatusBadge = (voucher) => {
    if (voucher.quantity <= 0) {
      return <span className="status-badge sold-out">Sold Out</span>;
    }
    if (voucher.status === 'disabled') {
      return <span className="status-badge disabled">Disabled</span>;
    }
    if (new Date(voucher.validUntil) < new Date()) {
      return <span className="status-badge expired">Expired</span>;
    }
    if (voucher.status === 'active') {
      return <span className="status-badge active">Active</span>;
    }
    return <span className="status-badge draft">Draft</span>;
  };

  const filteredVouchers = vouchers.filter(voucher => {
    if (filter === 'all') return true;
    if (filter === 'active') return voucher.status === 'active' && voucher.quantity > 0 && new Date(voucher.validUntil) >= new Date();
    if (filter === 'expired') return new Date(voucher.validUntil) < new Date();
    if (filter === 'disabled') return voucher.status === 'disabled';
    return true;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <i className="fas fa-spinner fa-spin"></i>
        <p>Loading vouchers...</p>
      </div>
    );
  }

  return (
    <div className="voucher-list">
      {flashMessage && (
        <FlashMessage
          message={flashMessage.message}
          type={flashMessage.type}
          onClose={() => setFlashMessage(null)}
        />
      )}

      <div className="list-header">
        <div className="filter-buttons">
          <button 
            className={filter === 'all' ? 'active' : ''} 
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button 
            className={filter === 'active' ? 'active' : ''} 
            onClick={() => setFilter('active')}
          >
            Active
          </button>
          <button 
            className={filter === 'expired' ? 'active' : ''} 
            onClick={() => setFilter('expired')}
          >
            Expired
          </button>
          <button 
            className={filter === 'disabled' ? 'active' : ''} 
            onClick={() => setFilter('disabled')}
          >
            Disabled
          </button>
        </div>
        <button className="add-button" onClick={() => navigate('/business/vouchers/add')}>
          <i className="fas fa-plus"></i> Add Voucher
        </button>
      </div>

      {filteredVouchers.length === 0 ? (
        <div className="empty-state">
          <i className="fas fa-ticket-alt"></i>
          <h3>No Vouchers Found</h3>
          <p>Create your first voucher to start selling prepaid offers to customers</p>
          <button className="add-button" onClick={() => navigate('/business/vouchers/add')}>
            <i className="fas fa-plus"></i> Create Voucher
          </button>
        </div>
      ) : (
        <div className="vouchers-grid">
          {filteredVouchers.map(voucher => (
            <div key={voucher.$id} className="voucher-card">
              <div className="voucher-header">
                <div className="voucher-amount">₹{voucher.amount}</div>
                {getStatusBadge(voucher)}
              </div>
              
              <div className="voucher-content">
                {voucher.title && <h3>{voucher.title}</h3>}
                {voucher.description && <p className="description">{voucher.description}</p>}
                
                <div className="voucher-details">
                  <div className="detail-item">
                    <i className="fas fa-shopping-cart"></i>
                    <span>Min Purchase: ₹{voucher.minPurchase || 0}</span>
                  </div>
                  <div className="detail-item">
                    <i className="fas fa-calendar"></i>
                    <span>Valid till: {new Date(voucher.validUntil).toLocaleDateString()}</span>
                  </div>
                  <div className="detail-item">
                    <i className="fas fa-boxes"></i>
                    <span>{voucher.quantity} remaining</span>
                  </div>
                </div>
              </div>

              <div className="voucher-actions">
                <button 
                  className="action-button edit"
                  onClick={() => navigate(`/business/vouchers/edit/${voucher.$id}`)}
                >
                  <i className="fas fa-edit"></i>
                </button>
                <button 
                  className={`action-button ${voucher.status === 'active' ? 'disable' : 'enable'}`}
                  onClick={() => handleToggleStatus(voucher.$id, voucher.status)}
                >
                  <i className={`fas fa-${voucher.status === 'active' ? 'ban' : 'check-circle'}`}></i>
                </button>
                <button 
                  className="action-button delete"
                  onClick={() => handleDelete(voucher.$id)}
                >
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VoucherList;
