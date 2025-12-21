/**
 * Business Details - Display and edit business information
 */
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import FlashMessage from '../FlashMessage';
import '../../styles/BusinessDetails.css';

const BusinessDetails = () => {
  const { user } = useAuth();
  const [businessData, setBusinessData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [flashMessage, setFlashMessage] = useState(null);
  const [formData, setFormData] = useState({
    businessName: '',
    tagline: '',
    category: '',
    address: '',
    latitude: '',
    longitude: '',
    phone: '',
    email: ''
  });

  useEffect(() => {
    fetchBusinessDetails();
  }, []);

  const fetchBusinessDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/business/details');
      setBusinessData(response.data);
      setFormData({
        businessName: response.data.businessName || user?.business_name || '',
        tagline: response.data.tagline || '',
        category: response.data.category || '',
        address: response.data.address || '',
        latitude: response.data.latitude || '',
        longitude: response.data.longitude || '',
        phone: response.data.phone || user?.mobile || '',
        email: response.data.email || user?.email || ''
      });
    } catch (error) {
      console.error('Error fetching business details:', error);
      // Initialize with user data if API fails
      setFormData({
        businessName: user?.business_name || '',
        tagline: '',
        category: '',
        address: '',
        latitude: '',
        longitude: '',
        phone: user?.mobile || '',
        email: user?.email || ''
      });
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

  const handleSave = async () => {
    try {
      setLoading(true);
      await api.post('/api/business/update', formData);
      setFlashMessage({ type: 'success', message: 'Business details updated successfully!' });
      setIsEditing(false);
      fetchBusinessDetails();
    } catch (error) {
      console.error('Error updating business details:', error);
      setFlashMessage({ type: 'error', message: 'Failed to update business details. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const openInMaps = () => {
    if (formData.latitude && formData.longitude) {
      const url = `https://www.google.com/maps?q=${formData.latitude},${formData.longitude}`;
      window.open(url, '_blank');
    } else if (formData.address) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formData.address)}`;
      window.open(url, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <i className="fas fa-spinner fa-spin"></i>
        <p>Loading business details...</p>
      </div>
    );
  }

  return (
    <div className="business-details">
      {flashMessage && (
        <FlashMessage
          message={flashMessage.message}
          type={flashMessage.type}
          onClose={() => setFlashMessage(null)}
        />
      )}

      <div className="business-card">
        <div className="business-header">
          <div className="business-logo">
            <i className="fas fa-store"></i>
          </div>
          <div className="business-info">
            <h2>{formData.businessName || 'Your Business'}</h2>
            {formData.tagline && <p className="tagline">{formData.tagline}</p>}
            {formData.category && <span className="category-badge">{formData.category}</span>}
          </div>
        </div>

        {!isEditing ? (
          <div className="business-view">
            <div className="info-section">
              <div className="info-item">
                <i className="fas fa-building"></i>
                <div>
                  <label>Business Name</label>
                  <p>{formData.businessName || 'Not set'}</p>
                </div>
              </div>

              {formData.tagline && (
                <div className="info-item">
                  <i className="fas fa-quote-left"></i>
                  <div>
                    <label>Tagline</label>
                    <p>{formData.tagline}</p>
                  </div>
                </div>
              )}

              {formData.category && (
                <div className="info-item">
                  <i className="fas fa-tag"></i>
                  <div>
                    <label>Category</label>
                    <p>{formData.category}</p>
                  </div>
                </div>
              )}

              <div className="info-item">
                <i className="fas fa-phone"></i>
                <div>
                  <label>Phone</label>
                  <p>{formData.phone || 'Not set'}</p>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-envelope"></i>
                <div>
                  <label>Email</label>
                  <p>{formData.email || 'Not set'}</p>
                </div>
              </div>

              {formData.address && (
                <div className="info-item">
                  <i className="fas fa-map-marker-alt"></i>
                  <div>
                    <label>Address</label>
                    <p>{formData.address}</p>
                    <button className="map-button" onClick={openInMaps}>
                      <i className="fas fa-map"></i> Open in Maps
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button className="edit-button" onClick={() => setIsEditing(true)}>
              <i className="fas fa-edit"></i> Edit Details
            </button>
          </div>
        ) : (
          <div className="business-edit">
            <div className="form-group">
              <label>Business Name *</label>
              <input
                type="text"
                name="businessName"
                value={formData.businessName}
                onChange={handleInputChange}
                placeholder="Enter your business name"
                required
              />
            </div>

            <div className="form-group">
              <label>Tagline</label>
              <input
                type="text"
                name="tagline"
                value={formData.tagline}
                onChange={handleInputChange}
                placeholder="E.g., Quality products at best prices"
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select name="category" value={formData.category} onChange={handleInputChange}>
                <option value="">Select category</option>
                <option value="Retail">Retail</option>
                <option value="Restaurant">Restaurant</option>
                <option value="Services">Services</option>
                <option value="Grocery">Grocery</option>
                <option value="Fashion">Fashion</option>
                <option value="Electronics">Electronics</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Contact number"
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Business email"
              />
            </div>

            <div className="form-group">
              <label>Address</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Business address"
                rows="3"
              />
            </div>

            <div className="button-group">
              <button className="cancel-button" onClick={() => setIsEditing(false)}>
                <i className="fas fa-times"></i> Cancel
              </button>
              <button className="save-button" onClick={handleSave} disabled={loading}>
                <i className="fas fa-check"></i> {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BusinessDetails;
