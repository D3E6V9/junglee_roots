import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import './ProductForm.css';
import './ProductFormImages.css';

export default function ProductForm({ product, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    stock: '',
    status: 'active',
    badges: [],
    featured: false,
    isNew: false,
    age: '',
    careInstructions: '',
    image_url: '',
    sizeOptions: [],
    planterOptions: [],
    planterColors: [],
    notification: {
      message: '',
      type: 'info',
      active: false
    }
  });

  const [images, setImages] = useState([]);
  const [badgeInput, setBadgeInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [primaryImageIndex, setPrimaryImageIndex] = useState(0);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageTitleInput, setImageTitleInput] = useState('');
  const [imageAltInput, setImageAltInput] = useState('');



  useEffect(() => {
    if (product) {
      setFormData(prev => ({
        ...prev,
        ...product,
        sizeOptions: product.sizeOptions || prev.sizeOptions,
        planterOptions: product.planterOptions || prev.planterOptions,
        planterColors: product.planterColors || prev.planterColors,
      }));

      // Load existing images
      if (product.images && product.images.length > 0) {
        setImages(product.images);
        setPrimaryImageIndex(product.primaryImageIndex || 0);
      } else if (product.image_url) {
        // Migrate legacy single image to new format
        setImages([{
          url: product.image_url,
          thumbnail: product.image_url,
          title: 'Primary Image',
          alt: '',
          sourceType: 'url',
          order: 0,
          uploadedAt: new Date().toISOString()
        }]);
      }
    }
  }, [product]);

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: e.target.checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleBadgeInput = (e) => {
    setBadgeInput(e.target.value);
  };

  const handleBadgeKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && badgeInput.trim()) {
      e.preventDefault();
      if (!formData.badges.includes(badgeInput.trim())) {
        setFormData(prev => ({ ...prev, badges: [...prev.badges, badgeInput.trim()] }));
      }
      setBadgeInput('');
    }
  };

  const removeBadge = (badge) => {
    setFormData(prev => ({ ...prev, badges: prev.badges.filter(b => b !== badge) }));
  };

  // Size management state and functions
  const [sizeInput, setSizeInput] = useState('');

  const addSize = () => {
    if (!sizeInput.trim()) return;
    if (formData.sizeOptions.some(s => s.size?.toLowerCase() === sizeInput.trim().toLowerCase())) {
      setError('This size already exists');
      return;
    }
    setFormData(prev => ({
      ...prev,
      sizeOptions: [...prev.sizeOptions, { size: sizeInput.trim(), onSale: false, stock: 0 }]
    }));
    setSizeInput('');
    setError('');
  };

  const removeSize = (index) => {
    setFormData(prev => ({
      ...prev,
      sizeOptions: prev.sizeOptions.filter((_, i) => i !== index)
    }));
  };

  const updateSizeOption = (index, field, value) => {
    setFormData(prev => {
      const newSizes = [...prev.sizeOptions];
      newSizes[index] = { ...newSizes[index], [field]: value };
      return { ...prev, sizeOptions: newSizes };
    });
  };

  // Image management functions
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      if (images.length >= 8) {
        setError('Maximum 8 images allowed');
        break;
      }

      // Create preview
      const reader = new FileReader();
      reader.onload = (event) => {
        const newImage = {
          url: event.target.result,
          thumbnail: event.target.result,
          title: imageTitleInput || file.name,
          alt: imageAltInput || '',
          sourceType: 'upload',
          file: file,
          order: images.length,
          uploadedAt: new Date().toISOString(),
          isNew: true
        };
        setImages(prev => [...prev, newImage]);
      };
      reader.readAsDataURL(file);
    }

    // Reset file input
    e.target.value = '';
    setImageTitleInput('');
    setImageAltInput('');
  };

  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) {
      setError('Please enter an image URL');
      return;
    }

    if (images.length >= 8) {
      setError('Maximum 8 images allowed');
      return;
    }

    const newImage = {
      url: imageUrlInput,
      thumbnail: imageUrlInput,
      title: imageTitleInput || 'Image',
      alt: imageAltInput || '',
      sourceType: 'url',
      order: images.length,
      uploadedAt: new Date().toISOString(),
      isNew: true
    };

    setImages(prev => [...prev, newImage]);
    setImageUrlInput('');
    setImageTitleInput('');
    setImageAltInput('');
    setError('');
  };

  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    newImages.forEach((img, i) => img.order = i);
    setImages(newImages);

    if (primaryImageIndex >= newImages.length) {
      setPrimaryImageIndex(Math.max(0, newImages.length - 1));
    }
  };

  const moveImage = (index, direction) => {
    if ((direction === -1 && index === 0) || (direction === 1 && index === images.length - 1)) {
      return;
    }

    const newImages = [...images];
    const newIndex = index + direction;
    [newImages[index], newImages[newIndex]] = [newImages[newIndex], newImages[index]];
    newImages.forEach((img, i) => img.order = i);
    setImages(newImages);

    if (primaryImageIndex === index) {
      setPrimaryImageIndex(newIndex);
    }
  };

  const setPrimary = (index) => {
    setPrimaryImageIndex(index);
  };

  const validateForm = () => {
    if (!formData.name || !formData.price) {
      setError('Please fill in all required fields (Name and Price)');
      return false;
    }
    if (formData.status === 'on-sale' && !formData.originalPrice) {
      setError('Original price is required when product status is On Sale');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      // If editing existing product
      if (product) {
        // Update product metadata
        const data = {
          ...formData,
          image_url: images[primaryImageIndex]?.url || formData.image_url,
          price: parseFloat(formData.price) || 0,
          originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
          stock: parseInt(formData.stock) || 0
        };

        const response = await axios.put(`/api/admin/products/${product._id}`, data);

        // Upload new images
        for (const img of images) {
          if (img.isNew && img.sourceType === 'upload') {
            const formDataUpload = new FormData();
            formDataUpload.append('image', img.file);
            formDataUpload.append('title', img.title);
            formDataUpload.append('alt', img.alt);
            console.log('Uploading image:', img.title, 'File:', img.file);
            await axios.post(`/api/admin/products/${product._id}/images`, formDataUpload, {
              headers: {
                'Content-Type': 'multipart/form-data'
              }
            });
          } else if (img.isNew && img.sourceType === 'url') {
            await axios.post(`/api/admin/products/${product._id}/images/url`, {
              url: img.url,
              title: img.title,
              alt: img.alt
            });
          }
        }

        // Update primary image index
        if (primaryImageIndex !== product.primaryImageIndex) {
          await axios.put(`/api/admin/products/${product._id}/images/${primaryImageIndex}`, {
            isPrimary: true
          });
        }

        if (typeof onSave === 'function') {
          onSave(response.data);
        }
      } else {
        // Create new product
        const data = {
          ...formData,
          image_url: images[primaryImageIndex]?.url || 'https://via.placeholder.com/300',
          price: parseFloat(formData.price) || 0,
          originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
          stock: parseInt(formData.stock) || 0
        };

        const response = await axios.post('/api/admin/products', data);

        // Upload images
        for (const img of images) {
          if (img.sourceType === 'upload') {
            const formDataUpload = new FormData();
            formDataUpload.append('image', img.file);
            formDataUpload.append('title', img.title);
            formDataUpload.append('alt', img.alt);
            console.log('Uploading image to new product:', img.title, 'File:', img.file);
            await axios.post(`/api/admin/products/${response.data._id}/images`, formDataUpload, {
              headers: {
                'Content-Type': 'multipart/form-data'
              }
            });
          } else if (img.sourceType === 'url') {
            await axios.post(`/api/admin/products/${response.data._id}/images/url`, {
              url: img.url,
              title: img.title,
              alt: img.alt
            });
          }
        }

        // Set primary image
        if (primaryImageIndex > 0) {
          await axios.put(`/api/admin/products/${response.data._id}/images/${primaryImageIndex}`, {
            isPrimary: true
          });
        }

        if (typeof onSave === 'function') {
          onSave(response.data);
        }
      }

      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (error) {
      console.error('Error saving product:', error);

      if (error.response?.status === 401 || error.response?.status === 403) {
        setError('Authentication failed. Please log in again.');
        setTimeout(() => {
          window.location.href = '/admin/login';
        }, 2000);
        return;
      }

      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Failed to save product. Please try again.';
      setError(typeof errorMessage === 'object' ? JSON.stringify(errorMessage) : errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="product-form">
      <div>
        {/* Error Message */}
        {error && <div className="error-message">{error}</div>}

        {/* BASIC INFORMATION SECTION */}
        <div className="form-section">
          <h3 className="form-section-title">Basic Information</h3>
          
          <div className="form-group">
            <label htmlFor="name">Product Title <span className="required">*</span></label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              placeholder="Enter product name..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="3"
              placeholder="Describe your bonsai product..."
            />
          </div>
        </div>

        {/* MEDIA SECTION */}
        <div className="form-section">
          <h3 className="form-section-title">Product Images</h3>
          
          <div className="form-group">
            <div className="image-gallery-section">
              {images.length > 0 && (
                <div className="current-images">
                  <h4>Current Images ({images.length}/8)</h4>
                  <div className="image-grid">
                    {images.map((image, index) => (
                      <div key={index} className="image-item">
                        <img src={image.thumbnail} alt={image.title} />
                        {index === primaryImageIndex && <div className="primary-badge">Primary</div>}
                        <div className="image-controls">
                          {index > 0 && (
                            <button type="button" onClick={() => moveImage(index, -1)} title="Move up">
                              ▲
                            </button>
                          )}
                          {index < images.length - 1 && (
                            <button type="button" onClick={() => moveImage(index, 1)} title="Move down">
                              ▼
                            </button>
                          )}
                          <button type="button" onClick={() => setPrimary(index)} title="Set as primary">
                            ★
                          </button>
                          <button type="button" onClick={() => removeImage(index)} title="Remove">
                            ✕
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Image title"
                          value={image.title}
                          onChange={(e) => {
                            const newImages = [...images];
                            newImages[index].title = e.target.value;
                            setImages(newImages);
                          }}
                          className="image-title-input"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {images.length === 0 && (
                <div className="no-images">No images added yet. Add some below to get started!</div>
              )}

              {images.length < 8 && (
                <div className="image-upload-section">
                  <div className="upload-option">
                    <h4>Upload Files</h4>
                    <input
                      type="file"
                      id="image-upload"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileUpload}
                      className="hidden-input"
                    />
                    <label htmlFor="image-upload" className="upload-label">
                      Click to select images or drag and drop
                    </label>
                  </div>

                  <div className="url-option">
                    <h4>Add Image URL</h4>
                    <input
                      type="url"
                      placeholder="https://example.com/image.jpg"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Title (optional)"
                      value={imageTitleInput}
                      onChange={(e) => setImageTitleInput(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Alt text (optional)"
                      value={imageAltInput}
                      onChange={(e) => setImageAltInput(e.target.value)}
                    />
                    <button type="button" onClick={handleAddImageUrl} className="button-small">
                      Add URL
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PRICING & INVENTORY SECTION */}
        <div className="form-section">
          <h3 className="form-section-title">Pricing & Inventory</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">Price (Rs.) <span className="required">*</span></label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
                placeholder="0.00"
              />
            </div>

            <div className="form-group">
              <label htmlFor="originalPrice">Original Price (Rs.)</label>
              <input
                type="number"
                id="originalPrice"
                name="originalPrice"
                value={formData.originalPrice}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="stock">Stock</label>
              <input
                type="number"
                id="stock"
                name="stock"
                value={formData.stock}
                onChange={handleInputChange}
                min="0"
                placeholder="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="active">Active</option>
                <option value="on-sale">On Sale</option>
              </select>
            </div>
          </div>
        </div>

        {/* SIZE OPTIONS SECTION */}
        <div className="form-section">
          <h3 className="form-section-title">Size Options</h3>
          
          <div className="form-group">
            <label>Available Sizes</label>
            {formData.sizeOptions?.length > 0 && (
              <div className="size-options-list">
                {formData.sizeOptions.map((sizeOption, index) => (
                  <div key={index} className="size-option-item">
                    <div className="size-option-inputs">
                      <input
                        type="text"
                        placeholder="Size (e.g., Small, Medium, Large)"
                        value={sizeOption.size || ''}
                        onChange={(e) => updateSizeOption(index, 'size', e.target.value)}
                        className="size-input"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={sizeOption.stock || 0}
                        onChange={(e) => updateSizeOption(index, 'stock', parseInt(e.target.value) || 0)}
                        min="0"
                        className="stock-input"
                      />
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={sizeOption.onSale || false}
                          onChange={(e) => updateSizeOption(index, 'onSale', e.target.checked)}
                        />
                        On Sale
                      </label>
                    </div>
                    <button 
                      type="button" 
                      className="badge-remove"
                      onClick={() => removeSize(index)}
                      title="Remove size"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div className="size-input-group">
              <input
                type="text"
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter') && sizeInput.trim()) {
                    e.preventDefault();
                    addSize();
                  }
                }}
                placeholder="Enter new size (e.g., Small, Medium, Large)..."
                className="size-add-input"
              />
              <button 
                type="button" 
                onClick={addSize}
                className="btn-add-size"
              >
                + Add Size
              </button>
            </div>
          </div>
        </div>

        {/* PRODUCT DETAILS SECTION */}
        <div className="form-section">
          <h3 className="form-section-title">Product Details</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="age">Age (years)</label>
              <input
                type="number"
                id="age"
                name="age"
                value={formData.age}
                onChange={handleInputChange}
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="careInstructions">Care Instructions</label>
            <textarea
              id="careInstructions"
              name="careInstructions"
              value={formData.careInstructions}
              onChange={handleInputChange}
              rows="4"
              placeholder="Enter care instructions for the bonsai..."
            />
          </div>

          <div className="form-group">
            <label>Badges</label>
            <div className="badge-container">
              {formData.badges.map(badge => (
                <span key={badge} className="badge">
                  {badge}
                  <button 
                    type="button" 
                    className="badge-remove"
                    onClick={() => removeBadge(badge)}
                    title="Remove badge"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
            <div className="badge-input-group">
              <input
                type="text"
                value={badgeInput}
                onChange={handleBadgeInput}
                onKeyDown={handleBadgeKeyDown}
                placeholder="Type and press Enter..."
              />
            </div>
          </div>

          <div className="form-group">
            <label>Product Features</label>
            <div className="checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="featured"
                  checked={formData.featured}
                  onChange={(e) => handleInputChange({
                    target: { name: 'featured', value: e.target.checked }
                  })}
                />
                Featured Product
              </label>
              
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="isNew"
                  checked={formData.isNew}
                  onChange={(e) => handleInputChange({
                    target: { name: 'isNew', value: e.target.checked }
                  })}
                />
                New Arrival
              </label>
            </div>
          </div>
        </div>

        {/* NOTIFICATIONS SECTION */}
        <div className="form-section">
          <h3 className="form-section-title">Promotion Notification</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="notificationType">Notification Type</label>
              <select
                id="notificationType"
                value={formData.notification?.type || 'info'}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  notification: { ...prev.notification, type: e.target.value }
                }))}
              >
                <option value="info">ℹ️ Info</option>
                <option value="offer">🎁 Offer</option>
                <option value="discount">🏷️ Discount</option>
                <option value="warning">⚠️ Warning</option>
              </select>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.notification?.active || false}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    notification: { ...prev.notification, active: e.target.checked }
                  }))}
                />
                Activate Notification
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="notificationMessage">Notification Message (Max 200 characters)</label>
            <textarea
              id="notificationMessage"
              value={formData.notification?.message || ''}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                notification: { ...prev.notification, message: e.target.value.slice(0, 200) }
              }))}
              rows="3"
              placeholder="e.g., Get a FREE ceramic planter with this product!"
              maxLength="200"
            />
            <small>{(formData.notification?.message || '').length}/200 characters</small>
          </div>
        </div>
      </div>

      {/* Form Actions Footer */}
      <div className="form-actions">
        <button type="button" onClick={onClose} className="btn-cancel">
          Cancel
        </button>
        <button type="submit" className="btn-save" disabled={loading}>
          {loading ? '⏳ Saving...' : (product ? '💾 Update Product' : '✨ Add Product')}
        </button>
      </div>
    </form>
  );
}
