/**
 * AddEditVoucher - Create or edit vouchers
 */
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import FlashMessage from '../components/FlashMessage';
import PageHeader from '../components/PageHeader';
import '../styles/AddEditVoucher.css';

const AddEditVoucher = () => {
  const navigate = useNavigate();
  const { voucherId } = useParams();
  const isEditMode = Boolean(voucherId);

  const [loading, setLoading] = useState(false);
  const [flashMessage, setFlashMessage] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    amount: '',
    customAmount: '',
    minPurchase: '',
    noMinPurchase: false,
    validFrom: new Date().toISOString().split('T')[0],
    validUntil: '',
    quantity: '',
    status: 'draft'
  });

  const presetAmounts = [50, 100, 200, 500];

  useEffect(() => {
    if (isEditMode) {
      fetchVoucher();
    }
  }, [voucherId]);

  const fetchVoucher = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/vouchers/${voucherId}`);
      const voucher = response.data;
      setFormData({
        title: voucher.title || '',
        description: voucher.description || '',
        amount: presetAmounts.includes(voucher.amount) ? voucher.amount : 'custom',
        customAmount: presetAmounts.includes(voucher.amount) ? '' : voucher.amount,
        minPurchase: voucher.minPurchase || '',
        noMinPurchase: voucher.minPurchase === 0,
        validFrom: voucher.validFrom?.split('T')[0] || '',
        validUntil: voucher.validUntil?.split('T')[0] || '',
        quantity: voucher.quantity || '',
        status: voucher.status || 'draft'
      });
    } catch (error) {
      console.error('Error fetching voucher:', error);
      setFlashMessage({ type: 'error', message: 'Failed to load voucher details' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAmountSelect = (amount) => {
    setFormData(prev => ({
      ...prev,
      amount: amount,
      customAmount: ''
    }));
  };

  const validateForm = () => {
    const finalAmount = formData.amount === 'custom' ? formData.customAmount : formData.amount;
    
    if (!finalAmount || parseFloat(finalAmount) <= 0) {
      setFlashMessage({ type: 'error', message: 'Please enter a valid voucher amount' });
      return false;
    }

    if (!formData.noMinPurchase && (!formData.minPurchase || parseFloat(formData.minPurchase) < 0)) {
      setFlashMessage({ type: 'error', message: 'Please enter a valid minimum purchase amount' });
      return false;
    }

    if (!formData.validUntil) {
      setFlashMessage({ type: 'error', message: 'Please select a valid until date' });
      return false;
    }

    if (new Date(formData.validFrom) >= new Date(formData.validUntil)) {
      setFlashMessage({ type: 'error', message: 'Valid until date must be greater than valid from date' });
      return false;
    }

    if (!formData.quantity || parseInt(formData.quantity) <= 0) {
      setFlashMessage({ type: 'error', message: 'Please enter a valid quantity' });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const finalAmount = formData.amount === 'custom' ? formData.customAmount : formData.amount;
    const finalMinPurchase = formData.noMinPurchase ? 0 : formData.minPurchase;

    const voucherData = {
      title: formData.title,
      description: formData.description,
      amount: parseFloat(finalAmount),
      minPurchase: parseFloat(finalMinPurchase),
      validFrom: formData.validFrom,
      validUntil: formData.validUntil,
      quantity: parseInt(formData.quantity),
      status: formData.status
    };

    try {
      setLoading(true);
      if (isEditMode) {
        await api.put(`/api/vouchers/${voucherId}`, voucherData);
        setFlashMessage({ type: 'success', message: 'Voucher updated successfully!' });
      } else {
        await api.post('/api/vouchers', voucherData);
        setFlashMessage({ type: 'success', message: 'Voucher created successfully!' });
      }
      setTimeout(() => navigate('/business'), 1500);
    } catch (error) {
      console.error('Error saving voucher:', error);
      setFlashMessage({ 
        type: 'error', 
        message: error.response?.data?.error || 'Failed to save voucher. Please try again.' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-edit-voucher">
      <PageHeader 
        title={isEditMode ? 'Edit Voucher' : 'Create Voucher'}
        subtitle={isEditMode ? 'Update voucher details' : 'Create a new prepaid voucher for customers'}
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

      <form onSubmit={handleSubmit} className="voucher-form">
        <div className="form-section">
          <h3>Basic Details</h3>
          
          <div className="form-group">
            <label>Voucher Title (Optional)</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="E.g., ₹50 Store Voucher"
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="E.g., Use this voucher in-store on minimum purchase"
              rows="3"
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Voucher Amount *</h3>
          
          <div className="amount-selector">
            {presetAmounts.map(amount => (
              <button
                key={amount}
                type="button"
                className={`amount-button ${formData.amount === amount ? 'selected' : ''}`}
                onClick={() => handleAmountSelect(amount)}
              >
                ₹{amount}
              </button>
            ))}
            <button
              type="button"
              className={`amount-button ${formData.amount === 'custom' ? 'selected' : ''}`}
              onClick={() => handleAmountSelect('custom')}
            >
              Custom
            </button>
          </div>

          {formData.amount === 'custom' && (
            <div className="form-group">
              <label>Enter Custom Amount *</label>
              <input
                type="number"
                name="customAmount"
                value={formData.customAmount}
                onChange={handleInputChange}
                placeholder="Enter amount"
                min="1"
                required
              />
            </div>
          )}
        </div>

        <div className="form-section">
          <h3>Purchase Requirements</h3>
          
          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                name="noMinPurchase"
                checked={formData.noMinPurchase}
                onChange={handleInputChange}
              />
              <span>No minimum purchase required</span>
            </label>
          </div>

          {!formData.noMinPurchase && (
            <div className="form-group">
              <label>Minimum Purchase Amount *</label>
              <input
                type="number"
                name="minPurchase"
                value={formData.minPurchase}
                onChange={handleInputChange}
                placeholder="E.g., 500"
                min="0"
                required
              />
            </div>
          )}
        </div>

        <div className="form-section">
          <h3>Validity Period *</h3>
          
          <div className="date-group">
            <div className="form-group">
              <label>Valid From *</label>
              <input
                type="date"
                name="validFrom"
                value={formData.validFrom}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Valid Until *</label>
              <input
                type="date"
                name="validUntil"
                value={formData.validUntil}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Inventory *</h3>
          
          <div className="form-group">
            <label>Total Quantity *</label>
            <input
              type="number"
              name="quantity"
              value={formData.quantity}
              onChange={handleInputChange}
              placeholder="E.g., 100"
              min="1"
              required
            />
            <small>Number of vouchers available for purchase</small>
          </div>
        </div>

        <div className="form-section">
          <h3>Status</h3>
          
          <div className="form-group">
            <label>Voucher Status</label>
            <select name="status" value={formData.status} onChange={handleInputChange}>
              <option value="draft">Draft</option>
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
            {loading ? 'Saving...' : (isEditMode ? 'Update Voucher' : 'Create Voucher')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddEditVoucher;
