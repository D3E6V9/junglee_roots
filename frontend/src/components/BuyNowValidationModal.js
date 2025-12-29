import React, { useState } from 'react';
import { UserContext } from '../context/UserContext';
import './BuyNowValidationModal.css';

const BuyNowValidationModal = ({ isOpen, onClose, missingFields, onContinue, loading, buyError }) => {
  const { user, updateProfile } = React.useContext(UserContext);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: '',
    state: '',
    zipCode: ''
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Don't render modal if user is not authenticated or modal is not open
  if (!isOpen || !user) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const validateForm = () => {
    // Validate phone
    if (!formData.phone || formData.phone.trim().length < 10) {
      setError('Phone number must be at least 10 digits');
      return false;
    }

    // Validate address
    if (!formData.address || formData.address.trim().length < 10) {
      setError('Address must be at least 10 characters');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      console.log('Modal: Updating user profile with:', { name: formData.name, phone: formData.phone, address: formData.address });
      
      // Update user profile with new information
      await updateProfile({
        name: formData.name,
        phone: formData.phone,
        address: formData.address
      });

      console.log('Modal: Profile updated, calling onContinue with formData:', formData);
      
      // Call the parent's onContinue callback to proceed with buy now
      // Pass the formData so backend can use it for the order
      // Important: DON'T close modal until this completes - it handles navigation
      await onContinue(formData);
      
      // Only close modal if submission was successful
      // (If there was an error, onContinue will have set error state in parent)
      setIsSubmitting(false);
      // Don't close modal here - let parent component handle it via isOpen prop
    } catch (err) {
      console.error('Modal submission error:', err);
      setError(err.message || 'Failed to save information');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="buy-modal-backdrop" onClick={onClose}>
      <div className="buy-modal-content" onClick={e => e.stopPropagation()}>
        <button className="buy-modal-close" onClick={onClose}>×</button>

        <div className="buy-modal-header">
          <h2>Complete Your Information</h2>
          <p>We need your contact details to process your order</p>
        </div>

        {error && <div className="buy-modal-error">{error}</div>}
        {buyError && <div className="buy-modal-error">{buyError}</div>}

        <form onSubmit={handleSubmit} className="buy-modal-form">
          {missingFields?.name && (
            <div className="buy-form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                required
              />
            </div>
          )}

          {missingFields?.email && (
            <div className="buy-form-group">
              <label>Email Address *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email address"
                required
              />
            </div>
          )}

          {missingFields?.phone && (
            <div className="buy-form-group">
              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Enter your phone number (10+ digits)"
                required
              />
            </div>
          )}

          {missingFields?.address && (
            <>
              <div className="buy-form-group">
                <label>Address *</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Enter your street address"
                  rows="3"
                  required
                />
              </div>

              <div className="buy-form-row">
                <div className="buy-form-group">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="City"
                  />
                </div>
                <div className="buy-form-group">
                  <label>State</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    placeholder="State"
                  />
                </div>
                <div className="buy-form-group">
                  <label>Zip Code</label>
                  <input
                    type="text"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    placeholder="Zip Code"
                  />
                </div>
              </div>
            </>
          )}

          <div className="buy-form-actions">
            <button
              type="button"
              className="buy-cancel-btn"
              onClick={onClose}
              disabled={isSubmitting || loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="buy-continue-btn"
              disabled={isSubmitting || loading}
            >
              {isSubmitting || loading ? 'Processing...' : 'Continue to Purchase'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BuyNowValidationModal;
