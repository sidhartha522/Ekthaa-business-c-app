/**
 * OfferList - Display and manage offers
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import FlashMessage from '../FlashMessage';
import '../../styles/OfferList.css';

const OfferList = () => {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flashMessage, setFlashMessage] = useState(null);
  const [filter, setFilter] = useState('all'); // all, active, expired

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/offers');
      setOffers(response.data.offers || []);
    } catch (error) {
      console.error('Error fetching offers:', error);
      setFlashMessage({ type: 'error', message: 'Failed to load offers' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (offerId) => {
    if (!confirm('Are you sure you want to delete this offer?')) return;

    try {
      await api.delete(`/api/offers/${offerId}`);
      setFlashMessage({ type: 'success', message: 'Offer deleted successfully' });
      fetchOffers();
    } catch (error) {
      console.error('Error deleting offer:', error);
      setFlashMessage({ type: 'error', message: 'Failed to delete offer' });
    }
  };

  const handleToggleStatus = async (offerId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
    try {
      await api.patch(`/api/offers/${offerId}/status`, { status: newStatus });
      setFlashMessage({ 
        type: 'success', 
        message: `Offer ${newStatus === 'active' ? 'activated' : 'disabled'} successfully` 
      });
      fetchOffers();
    } catch (error) {
      console.error('Error updating offer status:', error);
      setFlashMessage({ type: 'error', message: 'Failed to update offer status' });
    }
  };

  const getStatusBadge = (offer) => {
    if (offer.status === 'disabled') {
      return <span className="status-badge disabled">Disabled</span>;
    }
    if (new Date(offer.endDate) < new Date()) {
      return <span className="status-badge expired">Expired</span>;
    }
    if (offer.status === 'active') {
      return <span className="status-badge active">Active</span>;
    }
    return <span className="status-badge draft">Draft</span>;
  };

  const getOfferTypeDisplay = (offer) => {
    switch (offer.offerType) {
      case 'flat_discount':
        return `₹${offer.discountValue} OFF`;
      case 'percentage_discount':
        return `${offer.discountValue}% OFF`;
      case 'buy_x_get_y':
        return `Buy ${offer.buyQuantity} Get ${offer.getQuantity} Free`;
      case 'special_price':
        return `₹${offer.specialPrice}`;
      default:
        return 'Offer';
    }
  };

  const filteredOffers = offers.filter(offer => {
    if (filter === 'all') return true;
    if (filter === 'active') return offer.status === 'active' && new Date(offer.endDate) >= new Date();
    if (filter === 'expired') return new Date(offer.endDate) < new Date();
    return true;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <i className="fas fa-spinner fa-spin"></i>
        <p>Loading offers...</p>
      </div>
    );
  }

  return (
    <div className="offer-list">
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
        </div>
        <button className="add-button" onClick={() => navigate('/business/offers/add')}>
          <i className="fas fa-plus"></i> Add Offer
        </button>
      </div>

      {filteredOffers.length === 0 ? (
        <div className="empty-state">
          <i className="fas fa-tags"></i>
          <h3>No Offers Found</h3>
          <p>Create your first offer to promote discounts and special deals</p>
          <button className="add-button" onClick={() => navigate('/business/offers/add')}>
            <i className="fas fa-plus"></i> Create Offer
          </button>
        </div>
      ) : (
        <div className="offers-grid">
          {filteredOffers.map(offer => (
            <div key={offer.$id} className="offer-card">
              <div className="offer-header">
                <div className="offer-discount">{getOfferTypeDisplay(offer)}</div>
                {getStatusBadge(offer)}
              </div>
              
              <div className="offer-content">
                <h3>{offer.name}</h3>
                {offer.description && <p className="description">{offer.description}</p>}
                
                <div className="offer-details">
                  {offer.minPurchase > 0 && (
                    <div className="detail-item">
                      <i className="fas fa-shopping-cart"></i>
                      <span>Min Purchase: ₹{offer.minPurchase}</span>
                    </div>
                  )}
                  {offer.maxDiscount > 0 && offer.offerType === 'percentage_discount' && (
                    <div className="detail-item">
                      <i className="fas fa-hand-holding-usd"></i>
                      <span>Max Discount: ₹{offer.maxDiscount}</span>
                    </div>
                  )}
                  <div className="detail-item">
                    <i className="fas fa-calendar"></i>
                    <span>Valid till: {new Date(offer.endDate).toLocaleDateString()}</span>
                  </div>
                  <div className="detail-item">
                    <i className="fas fa-store"></i>
                    <span>{offer.applicableOn === 'entire_store' ? 'Entire Store' : 'Selected Products'}</span>
                  </div>
                </div>
              </div>

              <div className="offer-actions">
                <button 
                  className="action-button edit"
                  onClick={() => navigate(`/business/offers/edit/${offer.$id}`)}
                >
                  <i className="fas fa-edit"></i>
                </button>
                <button 
                  className={`action-button ${offer.status === 'active' ? 'disable' : 'enable'}`}
                  onClick={() => handleToggleStatus(offer.$id, offer.status)}
                >
                  <i className={`fas fa-${offer.status === 'active' ? 'ban' : 'check-circle'}`}></i>
                </button>
                <button 
                  className="action-button delete"
                  onClick={() => handleDelete(offer.$id)}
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

export default OfferList;
