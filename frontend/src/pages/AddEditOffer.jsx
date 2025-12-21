/**
 * AddEditOffer - Create or edit offers
 */
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import FlashMessage from '../components/FlashMessage';
import PageHeader from '../components/PageHeader';
import '../styles/AddEditOffer.css';

const AddEditOffer = () => {
  const navigate = useNavigate();
  const { offerId } = useParams();
  const isEditMode = Boolean(offerId);

  const [loading, setLoading] = useState(false);
  const [flashMessage, setFlashMessage] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    offerType: 'flat_discount',
    discountValue: '',
    buyQuantity: '',
    getQuantity: '',
    specialPrice: '',
    originalPrice: '',
    applicableOn: 'entire_store',
    minPurchase: '',
    maxDiscount: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    status: 'active'
  });

  useEffect(() => {
    if (isEditMode) {
      fetchOffer();
    }
  }, [offerId]);

  const fetchOffer = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/offers/${offerId}`);
      const offer = response.data;
      setFormData({
        name: offer.name || '',
        description: offer.description || '',
        offerType: offer.offerType || 'flat_discount',
        discountValue: offer.discountValue || '',
        buyQuantity: offer.buyQuantity || '',
        getQuantity: offer.getQuantity || '',
        specialPrice: offer.specialPrice || '',
        originalPrice: offer.originalPrice || '',
        applicableOn: offer.applicableOn || 'entire_store',
        minPurchase: offer.minPurchase || '',
        maxDiscount: offer.maxDiscount || '',
        startDate: offer.startDate?.split('T')[0] || '',
        endDate: offer.endDate?.split('T')[0] || '',
        status: offer.status || 'active'
      });
    } catch (error) {
      console.error('Error fetching offer:', error);
      setFlashMessage({ type: 'error', message: 'Failed to load offer details' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setFlashMessage({ type: 'error', message: 'Please enter offer name' });
      return false;
    }

    if (formData.offerType === 'flat_discount' || formData.offerType === 'percentage_discount') {
      if (!formData.discountValue || parseFloat(formData.discountValue) <= 0) {
        setFlashMessage({ type: 'error', message: 'Please enter a valid discount value' });
        return false;
      }
      if (formData.offerType === 'percentage_discount' && parseFloat(formData.discountValue) > 100) {
        setFlashMessage({ type: 'error', message: 'Percentage discount cannot exceed 100%' });
        return false;
      }
    }

    if (formData.offerType === 'buy_x_get_y') {
      if (!formData.buyQuantity || parseInt(formData.buyQuantity) <= 0) {
        setFlashMessage({ type: 'error', message: 'Please enter a valid buy quantity' });
        return false;
      }
      if (!formData.getQuantity || parseInt(formData.getQuantity) <= 0) {
        setFlashMessage({ type: 'error', message: 'Please enter a valid get quantity' });
        return false;
      }
    }

    if (formData.offerType === 'special_price') {
      if (!formData.specialPrice || parseFloat(formData.specialPrice) <= 0) {
        setFlashMessage({ type: 'error', message: 'Please enter a valid special price' });
        return false;
      }
    }

    if (!formData.endDate) {
      setFlashMessage({ type: 'error', message: 'Please select an end date' });
      return false;
    }

    if (new Date(formData.startDate) >= new Date(formData.endDate)) {
      setFlashMessage({ type: 'error', message: 'End date must be greater than start date' });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const offerData = {
      name: formData.name,
      description: formData.description,
      offerType: formData.offerType,
      discountValue: formData.discountValue ? parseFloat(formData.discountValue) : null,
      buyQuantity: formData.buyQuantity ? parseInt(formData.buyQuantity) : null,
      getQuantity: formData.getQuantity ? parseInt(formData.getQuantity) : null,
      specialPrice: formData.specialPrice ? parseFloat(formData.specialPrice) : null,
      originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : null,
      applicableOn: formData.applicableOn,
      minPurchase: formData.minPurchase ? parseFloat(formData.minPurchase) : 0,
      maxDiscount: formData.maxDiscount ? parseFloat(formData.maxDiscount) : 0,
      startDate: formData.startDate,
      endDate: formData.endDate,
      status: formData.status
    };

    try {
      setLoading(true);
      if (isEditMode) {
        await api.put(`/api/offers/${offerId}`, offerData);
        setFlashMessage({ type: 'success', message: 'Offer updated successfully!' });
      } else {
        await api.post('/api/offers', offerData);
        setFlashMessage({ type: 'success', message: 'Offer created successfully!' });
      }
      setTimeout(() => navigate('/business'), 1500);
    } catch (error) {
      console.error('Error saving offer:', error);
      setFlashMessage({ 
        type: 'error', 
        message: error.response?.data?.error || 'Failed to save offer. Please try again.' 
      });
    } finally {
      setLoading(false);
    }
  };

  const renderOfferTypeFields = () => {
    switch (formData.offerType) {
      case 'flat_discount':
        return (
          <div className="form-group">
            <label>Discount Amount (₹) *</label>
            <input
              type="number"
              name="discountValue"
              value={formData.discountValue}
              onChange={handleInputChange}
              placeholder="E.g., 100"
              min="1"
              required
            />
          </div>
        );
      
      case 'percentage_discount':
        return (
          <>
            <div className="form-group">
              <label>Discount Percentage (%) *</label>
              <input
                type="number"
                name="discountValue"
                value={formData.discountValue}
                onChange={handleInputChange}
                placeholder="E.g., 10"
                min="1"
                max="100"
                required
              />
            </div>
            <div className="form-group">
              <label>Maximum Discount Cap (₹)</label>
              <input
                type="number"
                name="maxDiscount"
                value={formData.maxDiscount}
                onChange={handleInputChange}
                placeholder="E.g., 500 (optional)"
                min="0"
              />
              <small>Leave empty for no limit</small>
            </div>
          </>
        );
      
      case 'buy_x_get_y':
        return (
          <div className="buy-get-group">
            <div className="form-group">
              <label>Buy Quantity *</label>
              <input
                type="number"
                name="buyQuantity"
                value={formData.buyQuantity}
                onChange={handleInputChange}
                placeholder="E.g., 2"
                min="1"
                required
              />
            </div>
            <div className="form-group">
              <label>Get Quantity *</label>
              <input
                type="number"
                name="getQuantity"
                value={formData.getQuantity}
                onChange={handleInputChange}
                placeholder="E.g., 1"
                min="1"
                required
              />
            </div>
          </div>
        );
      
      case 'special_price':
        return (
          <div className="price-group">
            <div className="form-group">
              <label>Special Price (₹) *</label>
              <input
                type="number"
                name="specialPrice"
                value={formData.specialPrice}
                onChange={handleInputChange}
                placeholder="E.g., 499"
                min="1"
                required
              />
            </div>
            <div className="form-group">
              <label>Original Price (₹)</label>
              <input
                type="number"
                name="originalPrice"
                value={formData.originalPrice}
                onChange={handleInputChange}
                placeholder="E.g., 699 (optional)"
                min="1"
              />
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="add-edit-offer">
      <PageHeader 
        title={isEditMode ? 'Edit Offer' : 'Create Offer'}
        subtitle={isEditMode ? 'Update offer details' : 'Create a new promotional offer'}
        showBack={true}
        onBack={() => navigate('/business')}
      />

      {flashMessage && (
        <FlashMessage
          message={flashMessage.message}
          type={flashMessage.type}
          onClose={() => setFlashMessage(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="offer-form">
        <div className="form-section">
          <h3>Basic Details</h3>
          
          <div className="form-group">
            <label>Offer Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="E.g., Flat 10% Off on Shirts"
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="E.g., Get flat 10% off on all shirts this weekend"
              rows="3"
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Offer Type *</h3>
          
          <div className="form-group">
            <label>Select Offer Type</label>
            <select name="offerType" value={formData.offerType} onChange={handleInputChange}>
              <option value="flat_discount">Flat Discount (₹)</option>
              <option value="percentage_discount">Percentage Discount (%)</option>
              <option value="buy_x_get_y">Buy X Get Y</option>
              <option value="special_price">Special Price</option>
            </select>
          </div>

          {renderOfferTypeFields()}
        </div>

        <div className="form-section">
          <h3>Conditions</h3>
          
          <div className="form-group">
            <label>Applicable On</label>
            <select name="applicableOn" value={formData.applicableOn} onChange={handleInputChange}>
              <option value="entire_store">Entire Store</option>
              <option value="selected_products">Selected Products/Categories</option>
            </select>
          </div>

          <div className="form-group">
            <label>Minimum Purchase Amount (₹)</label>
            <input
              type="number"
              name="minPurchase"
              value={formData.minPurchase}
              onChange={handleInputChange}
              placeholder="E.g., 1000 (optional)"
              min="0"
            />
            <small>Leave empty for no minimum</small>
          </div>
        </div>

        <div className="form-section">
          <h3>Validity Period *</h3>
          
          <div className="date-group">
            <div className="form-group">
              <label>Start Date *</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label>End Date *</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Status</h3>
          
          <div className="form-group">
            <label>Offer Status</label>
            <select name="status" value={formData.status} onChange={handleInputChange}>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="button" 
            className="cancel-button" 
            onClick={() => navigate('/business')}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="save-button"
            disabled={loading}
          >
            {loading ? 'Saving...' : (isEditMode ? 'Update Offer' : 'Create Offer')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddEditOffer;
