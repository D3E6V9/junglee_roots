import React, { useState, useRef, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import styles from './ProductDetail.module.css';
import Analytics from '../analytics/ZenBonsaiAnalytics';
import { UserContext } from '../context/UserContext';
import { AuthModalContext } from '../context/AuthModalContext';
import ImageGallery from '../components/ImageGallery';
import BuyNowValidationModal from '../components/BuyNowValidationModal';
// NotificationButton removed from Product Detail page to avoid duplicate floating logo

export default function ProductDetail() {
  const { id } = useParams();
  const { user, addToCart } = useContext(UserContext);
  const { setShowAuthModal, setPendingAction } = useContext(AuthModalContext);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mainImage, setMainImage] = useState(0);
  const [size, setSize] = useState(0);
  const [planter, setPlanter] = useState(0);
  const [color, setColor] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addCartFeedback, setAddCartFeedback] = useState(false);
  const [wishlistFeedback, setWishlistFeedback] = useState('');
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [missingFields, setMissingFields] = useState({});
  const [buyLoading, setBuyLoading] = useState(false);
  const [buyError, setBuyError] = useState('');
  const navigate = useNavigate();
  const colorLabelRef = useRef();

  // Fetch product data and track view
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/products/${id}`);
        const productData = response.data;
        
        // Transform the data to match the UI requirements
        const transformedProduct = {
          ...productData,
          badges: [
            ...(productData.status === 'on-sale' ? [{ label: 'Sale', type: 'sale' }] : []),
            ...(productData.featured ? [{ label: 'Featured', type: 'featured' }] : []),
            ...(productData.newArrival ? [{ label: 'New Arrival', type: 'new' }] : []),
            ...(productData.badges?.map(badge => ({ label: badge, type: badge.toLowerCase() })) || [])
          ],
          sizes: productData.sizeOptions?.map(size => ({
            label: size.size,
            sale: size.onSale
          })) || [],
          planters: productData.planterOptions?.map(planter => ({
            label: planter.type,
            free: planter.isFree
          })) || [],
          colors: productData.planterColors?.map(color => ({
            label: color,
            className: `color-${color.toLowerCase().replace(/\s+/g, '-')}`
          })) || [],
          description: productData.description?.split('\n\n') || [],
          care: productData.careInstructions?.split('\n') || [],
          // Handle both new images array and legacy image_url
          images: productData.images && productData.images.length > 0 
            ? productData.images.map(img => ({
                url: img.url || img,
                thumbnail: img.thumbnail || img.url || img,
                title: img.title || 'Product Image',
                alt: img.alt || '',
                sourceType: img.sourceType || 'url'
              }))
            : (productData.image_url 
              ? [{ 
                  url: productData.image_url, 
                  thumbnail: productData.image_url,
                  title: 'Product Image',
                  alt: '',
                  sourceType: 'url'
                }]
              : []),
          primaryImageIndex: productData.primaryImageIndex || 0
        };

        console.log('Product Data:', productData);
        console.log('Transformed Product Images:', transformedProduct.images);
        console.log('Images Length:', transformedProduct.images.length);
        setProduct(transformedProduct);
        setLoading(false);

        // Track product view
        Analytics.track('product_view', {
          product_id: productData._id,
          product_name: productData.name,
          price: productData.price,
          category: productData.category || 'Bonsai Trees'
        });
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    if (id) {
      fetchProduct();
    }
  }, [id]);

  // Close validation modal when user is not logged in
  // This prevents showing contact details form to unauthenticated users
  useEffect(() => {
    if (!user && showValidationModal) {
      setShowValidationModal(false);
      setMissingFields({});
    }
  }, [user]);

  // Interactive actions
  const handleSelectSize = (i) => setSize(i);
  const handleSelectPlanter = (i) => setPlanter(i);
  const handleSelectColor = (i) => setColor(i);

  // Add to cart with proper database sync
  const handleAddToCart = async (e) => {
    if (e) e.preventDefault();

    // Show feedback immediately
    setAddCartFeedback(true);
    setTimeout(() => setAddCartFeedback(false), 2000);

    // Track analytics
    Analytics.track('add_to_cart', {
      product_id: product._id,
      product_name: product.name,
      price: product.price,
      category: product.category || 'Bonsai Trees',
      quantity: quantity
    });

    // If not logged in, show auth modal
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    try {
      // Call the addToCart method from UserContext
      // This will sync with backend database
      await addToCart(product._id, quantity, {
        size: product.sizes?.[size]?.label || null,
        planter_type: product.planters?.[planter]?.label || null,
        color: product.colors?.[color]?.label || null
      });
      setError(''); // Clear any previous errors
    } catch (err) {
      console.error('Error adding to cart:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to add to cart';
      setError(errorMsg);
    }
  };

  // Buy Now: add product to cart and navigate to checkout
  const handleBuyNow = () => {
    // If not logged in, show auth modal and set pending action
    if (!user) {
      setPendingAction(() => {
        // This callback will be called after successful login
        // We need to defer the check to allow UserContext to update
        setTimeout(() => {
          // Re-fetch user data to check updated profile
          axios.get('/api/auth/me')
            .then(res => {
              if (res.status === 401) {
                // Authentication failed
                setBuyError('Authentication failed. Please try again.');
                setShowValidationModal(false);
                setShowAuthModal(true);
                return;
              }
              
              const updatedUser = res.data?.user || res.data;
              const missingFields = {
                phone: !updatedUser?.phone || updatedUser?.phone.trim() === '',
                address: !updatedUser?.address || updatedUser?.address.trim() === ''
              };

              if (!missingFields.phone && !missingFields.address) {
                submitBuyNow();
              } else {
                setMissingFields(missingFields);
                setShowValidationModal(true);
              }
            })
            .catch((err) => {
              console.error('Error fetching user after registration:', err);
              // If can't fetch user, show validation modal to let user provide info
              setShowValidationModal(true);
              setMissingFields({ phone: true, address: true });
              
              // But also show an error message
              if (err.response?.status === 401) {
                setBuyError('Your session expired. Please log in again.');
              }
            });
        }, 100);
      });
      return setShowAuthModal(true);
    }

    // Check which required fields are missing
    const missingFields = {
      name: !user.name || user.name.trim() === '',
      email: !user.email || user.email.trim() === '',
      phone: !user.phone || user.phone.trim() === '',
      address: !user.address || user.address.trim() === ''
    };

    // If all required fields present, proceed directly
    if (!missingFields.name && !missingFields.email && !missingFields.phone && !missingFields.address) {
      // All fields present, can submit directly
      submitBuyNow();
      return;
    }

    // Show validation modal with missing fields
    setMissingFields(missingFields);
    setShowValidationModal(true);
  };

  const submitBuyNow = async (contactData) => {
    setBuyLoading(true);
    setBuyError('');
    try {
      const payload = {
        productId: product._id,
        quantity,
        selectedSize: product.sizes?.[size]?.label || null,
        selectedPlanter: product.planters?.[planter]?.label || null,
        selectedPlanterColor: product.colors?.[color]?.label || null,
        // Include contact and shipping information from the modal
        contact: {
          name: contactData?.name || user?.name || '',
          phone: contactData?.phone || user?.phone || '',
          email: contactData?.email || user?.email || ''
        },
        shipping: {
          address: contactData?.address || user?.address || '',
          city: contactData?.city || '',
          state: contactData?.state || '',
          zipCode: contactData?.zipCode || '',
          country: 'Nepal'
        }
      };

      console.log('Submitting Buy Now payload:', payload);
      const res = await axios.post('/api/orders/buynow', payload);
      
      console.log('Buy Now response status:', res.status);
      console.log('Buy Now response data:', res.data);
      
      // Check for authentication failure (401)
      if (res.status === 401) {
        const msg = 'Authentication failed. Please log in again and try to place your order.';
        console.error('Auth failure:', msg);
        setBuyError(msg);
        setBuyLoading(false);
        // Clear invalid token and force re-login
        localStorage.removeItem('token');
        return;
      }
      
      if (res.data && res.data._id) {
        console.log('Order created successfully. Order ID:', res.data._id);
        setShowValidationModal(false);
        // Navigate to the order confirmation page
        console.log('Navigating to order:', res.data._id);
        navigate(`/orders/${res.data._id}`, { replace: true });
        return; // Important: return to prevent further execution
      } else {
        const msg = `Order response received but missing _id. Status: ${res.status}. Response keys: ${Object.keys(res.data).join(', ')}`;
        console.error('Response issue:', { msg, data: res.data });
        setBuyError(msg);
        setBuyLoading(false);
      }
    } catch (err) {
      console.error('Buy Now failed - Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        fullError: err
      });
      
      let errorMsg = 'Failed to place order';
      
      // Handle authentication errors specifically
      if (err.response?.status === 401) {
        errorMsg = 'Authentication failed. Please log in again and try to place your order.';
        localStorage.removeItem('token');
      } else if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      // Show detailed error for debugging
      if (err.response?.data?.userDetails) {
        console.error('userDetails on backend:', err.response.data.userDetails);
      }
      
      setBuyError(errorMsg);
      setBuyLoading(false);
    }
  };

  return (
    <div className={styles.productDetailPage}>
          <div className={styles.navbarSpacer}></div>
          <main className={styles.mainContent}>
        {loading && (
          <div className={styles.loading}>
            <div className={styles.spinner}>Loading...</div>
          </div>
        )}
        {error && (
          <div className={styles.error}>
            <p>Error loading product: {error}</p>
            <button onClick={() => window.location.reload()}>Try Again</button>
          </div>
        )}
        {product && !loading && !error && (
          <section className={styles.productSection}>
        <div className="container">
          <button 
            className={styles.backToCollections}
            onClick={() => {
              const collectionsElement = document.getElementById('collections');
              if (collectionsElement) {
                collectionsElement.scrollIntoView({ behavior: 'smooth' });
              } else {
                window.location.href = '/#collections';
              }
            }}
            title="Back to Collections"
          >
            <i className="fas fa-arrow-left"></i>
            <span>Back to Collections</span>
          </button>
          <div className={`${styles.productContainer} fade-in`}>
            {/* Left Column: Image and Care Instructions */}
            <div className={styles.leftColumn}>
              {/* Use new ImageGallery component with professional zoom and navigation */}
              <div className={styles.imageGallery}>
                <ImageGallery 
                  images={product.images || []} 
                  primaryImageIndex={product.primaryImageIndex || 0}
                />
              </div>
              
              {/* Care Instructions - Below Image */}
              {product.care?.length > 0 && (
                <div className={styles.careTipsSection}>
                  <h4>Care Instructions:</h4>
                  <ul>
                    {product.care.map((tip, i) => <li key={i}>{tip}</li>)}
                  </ul>
                </div>
              )}
            </div>
            <div className={styles.productInfo}>
              <h1 className={styles.productTitle}>
                {product.name}
                {product.style && <span className={styles.styleTag}> ({product.style})</span>}
              </h1>
              <div className={styles.productBadges}>
                {product.badges.map(b => (
                  <span key={b.label} className={`${styles.badge} ${styles[b.type]}`}>{b.label}</span>
                ))}
              </div>
              <div className={styles.priceSection}>
                <span className={styles.priceCurrent}>Rs. {product.price}</span>
                {product.status === 'on-sale' && product.originalPrice && (
                  <>
                    <span className={styles.priceOriginal}>Rs. {product.originalPrice}</span>
                    <span className={styles.savings}>Save Rs. {(product.originalPrice - product.price).toFixed(2)}</span>
                  </>
                )}</div>
              <div className={styles.productOptions}>
                {product.sizes && product.sizes.length > 0 ? (
                  <div className={styles.optionGroup}>
                    <label className={styles.optionLabel}>Size:</label>
                    <div className={styles.sizeOptions}>
                      {product.sizes.map((s, i) => (
                        <div
                          key={s.label || i}
                          className={`${styles.sizeOption} ${size === i ? styles.active : ''}`}
                          onClick={() => handleSelectSize(i)}
                          tabIndex={0}
                          aria-label={s.label}
                          onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleSelectSize(i)}
                        >
                          {s.label}
                          {s.sale && <span className={styles.saleTag}>Sale</span>}
                        </div>
                      ))}
                    </div>
                    {product.sizes[size] && (
                      <div className={styles.selectedSizeDisplay}>
                        Selected: <strong>{product.sizes[size].label}</strong>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={styles.optionGroup}>
                    <label className={styles.optionLabel}>Size:</label>
                    <div className={styles.noOptionsMessage}>No size options available for this product</div>
                  </div>
                )}
                {product.sizes && product.sizes.length > 0 && product.planters && product.planters.length > 0 && (
                  <div className={styles.optionGroup}>
                    <label className={styles.optionLabel}>Planter Type:</label>
                    <div className={styles.planterOptions}>
                      {product.planters.map((p, i) => (
                        <div
                          key={p.label}
                          className={`${styles.planterOption} ${planter === i ? styles.active : ''}`}
                          onClick={() => handleSelectPlanter(i)}
                          tabIndex={0}
                          aria-label={p.label}
                          onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleSelectPlanter(i)}
                        >
                          {p.label}
                          {p.free && <span className={styles.freeTag}>Free</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {product.sizes && product.sizes.length > 0 && product.colors && product.colors.length > 0 && (
                  <div className={styles.optionGroup}>
                    <label className={styles.optionLabel}>Planter Color:</label>
                    <div className={styles.colorOptions}>
                      {product.colors.map((c, i) => (
                        <div
                          key={c.label}
                          className={`${styles.colorOption} ${styles[c.className]} ${color === i ? styles.active : ''}`}
                          onClick={() => handleSelectColor(i)}
                          tabIndex={0}
                          aria-label={c.label}
                          onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleSelectColor(i)}
                        />
                      ))}
                      <span className={styles.colorLabel} ref={colorLabelRef}>
                        {product.colors[color]?.label || ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <div className={styles.quantitySection}>
                <label className={styles.optionLabel}>
                  Quantity:
                  {product.stock > 0 && (
                    <span className={styles.stockIndicator}>
                      ({product.stock} available)
                    </span>
                  )}
                </label>
                <div className={styles.quantitySelector}>
                  <div className={styles.quantityControls}>
                    <button
                      className={styles.quantityBtn}
                      onClick={() => setQuantity(q => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      disabled={product.stock === 0}
                    >−</button>
                    <input
                      type="number"
                      className={styles.quantityInput}
                      value={quantity}
                      min={1}
                      max={product.stock}
                      onChange={e => setQuantity(Math.max(1, Math.min(product.stock, Number(e.target.value))))}
                      aria-label="Quantity"
                      disabled={product.stock === 0}
                    />
                    <button
                      className={styles.quantityBtn}
                      onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                      aria-label="Increase quantity"
                      disabled={product.stock === 0}
                    >+</button>
                  </div>
                  {product.stock === 0 && (
                    <span className={styles.outOfStock}>Out of Stock</span>
                  )}
                </div>
              </div>
              <div className={styles.actionButtons}>
                <button
                  className={styles.btnSecondary}
                  onClick={handleAddToCart}
                  aria-label="Add to Cart"
                  style={addCartFeedback ? { background: '#76b820' } : {}}
                >{addCartFeedback ? 'Added! ✓' : 'Add to Cart'}</button>
                {/* Wishlist feature removed */}
                <button className={styles.btnPrimary} aria-label="Buy Now" onClick={handleBuyNow}>🛍️ Buy Now</button>
              </div>
              <div className={styles.productDescription}>
                <h3>About This Plant</h3>
                {product.description.map((p, i) => <p key={i}>{p}</p>)}
                
                {/* Product Details */}
                <div className={styles.productDetails}>
                  {product.age && <p>Age: {product.age} years</p>}
                </div>

                {/* How to Use section if available */}
                {product.howToUse && (
                  <div className={styles.howToUse}>
                    <h4>How to Use:</h4>
                    <p>{product.howToUse}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
          </section>
        )}
        {/* Buy Now validation modal */}
        <BuyNowValidationModal 
          isOpen={showValidationModal}
          onClose={() => setShowValidationModal(false)}
          missingFields={missingFields}
          onContinue={submitBuyNow}
          loading={buyLoading}
          buyError={buyError}
        />

        {/* Floating chat button removed from Product Detail — global ChatWidget handles chat */}
      </main>
    </div>
  );
}
