/**
 * ViewAsCustomer - Preview how business appears to customers
 */
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../../styles/ViewAsCustomer.css';

const ViewAsCustomer = () => {
  const { user } = useAuth();
  const [businessData, setBusinessData] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [offers, setOffers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      
      // Fetch business details
      const businessResponse = await api.get('/api/business/details');
      const business = businessResponse.data;
      // Map backend field names to frontend
      setBusinessData({
        businessName: business.business_name,
        tagline: business.tagline,
        category: business.category,
        address: business.address,
        latitude: business.latitude,
        longitude: business.longitude,
        phone: business.mobile,
        email: business.email
      });

      // Fetch active vouchers
      const vouchersResponse = await api.get('/api/vouchers');
      const activeVouchers = (vouchersResponse.data.vouchers || []).filter(
        v => v.status === 'active' && v.quantity > 0 && new Date(v.validUntil) >= new Date()
      );
      setVouchers(activeVouchers);

      // Fetch active offers
      const offersResponse = await api.get('/api/offers');
      const activeOffers = (offersResponse.data.offers || []).filter(
        o => o.status === 'active' && new Date(o.endDate) >= new Date()
      );
      setOffers(activeOffers);

      // Fetch products
      const productsResponse = await api.get('/api/products');
      setProducts(productsResponse.data.products || []);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const openInMaps = () => {
    if (businessData?.latitude && businessData?.longitude) {
      const url = `https://www.google.com/maps?q=${businessData.latitude},${businessData.longitude}`;
      window.open(url, '_blank');
    } else if (businessData?.address) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(businessData.address)}`;
      window.open(url, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <i className="fas fa-spinner fa-spin"></i>
        <p>Loading preview...</p>
      </div>
    );
  }

  return (
    <div className="view-as-customer">
      <div className="preview-banner">
        <i className="fas fa-eye"></i>
        <span>Customer View Preview</span>
      </div>

      {/* Business Header */}
      <div className="customer-business-header">
        <div className="business-logo-large">
          <i className="fas fa-store"></i>
        </div>
        <h1>{businessData?.businessName || user?.business_name || 'Your Business'}</h1>
        {businessData?.tagline && <p className="tagline">{businessData.tagline}</p>}
        {businessData?.category && (
          <span className="category-badge">{businessData.category}</span>
        )}
        
        <div className="business-contact-info">
          {businessData?.phone && (
            <a href={`tel:${businessData.phone}`} className="contact-button">
              <i className="fas fa-phone"></i>
              <span>{businessData.phone}</span>
            </a>
          )}
          {businessData?.address && (
            <button className="contact-button" onClick={openInMaps}>
              <i className="fas fa-map-marker-alt"></i>
              <span>View Location</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Vouchers Section */}
      {vouchers.length > 0 && (
        <div className="customer-section">
          <div className="section-header">
            <h2><i className="fas fa-ticket-alt"></i> Available Vouchers</h2>
          </div>
          <div className="customer-vouchers-grid">
            {vouchers.map(voucher => (
              <div key={voucher.$id} className="customer-voucher-card">
                <div className="voucher-badge">VOUCHER</div>
                <div className="voucher-amount">₹{voucher.amount}</div>
                {voucher.title && <h3>{voucher.title}</h3>}
                {voucher.description && <p>{voucher.description}</p>}
                <div className="voucher-info">
                  <span><i className="fas fa-shopping-cart"></i> Min: ₹{voucher.minPurchase || 0}</span>
                  <span><i className="fas fa-calendar"></i> Valid till {new Date(voucher.validUntil).toLocaleDateString()}</span>
                </div>
                <button className="buy-button">
                  <i className="fas fa-shopping-bag"></i> Buy with Ekthaa Cash
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Offers Section */}
      {offers.length > 0 && (
        <div className="customer-section">
          <div className="section-header">
            <h2><i className="fas fa-tags"></i> Active Offers</h2>
          </div>
          <div className="customer-offers-grid">
            {offers.map(offer => (
              <div key={offer.$id} className="customer-offer-card">
                <div className="offer-badge-cust">
                  {offer.offerType === 'flat_discount' && `₹${offer.discountValue} OFF`}
                  {offer.offerType === 'percentage_discount' && `${offer.discountValue}% OFF`}
                  {offer.offerType === 'buy_x_get_y' && `Buy ${offer.buyQuantity} Get ${offer.getQuantity}`}
                  {offer.offerType === 'special_price' && `₹${offer.specialPrice}`}
                </div>
                <h3>{offer.name}</h3>
                {offer.description && <p>{offer.description}</p>}
                <div className="offer-conditions">
                  {offer.minPurchase > 0 && (
                    <span><i className="fas fa-shopping-cart"></i> Min purchase: ₹{offer.minPurchase}</span>
                  )}
                  <span><i className="fas fa-calendar"></i> Valid till {new Date(offer.endDate).toLocaleDateString()}</span>
                </div>
                <div className="available-badge">Available Now</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Products Section */}
      {products.length > 0 && (
        <div className="customer-section">
          <div className="section-header">
            <h2><i className="fas fa-box"></i> Products ({products.length})</h2>
          </div>
          <div className="customer-products-grid">
            {products.slice(0, 6).map(product => (
              <div key={product.$id} className="customer-product-card">
                <div className="product-image-placeholder">
                  <i className="fas fa-box"></i>
                </div>
                <h4>{product.name}</h4>
                <p className="product-price">₹{product.price}</p>
                {product.stock !== undefined && (
                  <span className="stock-info">
                    {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                  </span>
                )}
              </div>
            ))}
          </div>
          {products.length > 6 && (
            <p className="more-products">+ {products.length - 6} more products</p>
          )}
        </div>
      )}

      {/* Empty State */}
      {vouchers.length === 0 && offers.length === 0 && products.length === 0 && (
        <div className="empty-customer-view">
          <i className="fas fa-store-slash"></i>
          <h3>No Content Yet</h3>
          <p>Add vouchers, offers, or products to see how they appear to customers</p>
        </div>
      )}
    </div>
  );
};

export default ViewAsCustomer;
