import React, { useEffect, useState, useRef, useContext } from 'react';
import axios from '../utils/axiosConfig';
import { Link } from 'react-router-dom';
import Analytics from '../analytics/ZenBonsaiAnalytics';
import socketService from '../services/socketService';
import ProductCard from '../components/ProductCard';
import HeroVideoPlayer from '../admin/HeroVideoPlayer';
import ServicesSection from '../components/ServicesSection';
import { UserContext } from '../context/UserContext';
import '../styles/Products.css';
import './Home.css';

function Home() {
  const [products, setProducts] = useState([]);
  const [heroContent, setHeroContent] = useState(null);
  const [heroLoading, setHeroLoading] = useState(true);
  const [socialLinks, setSocialLinks] = useState({});
  const [siteSettings, setSiteSettings] = useState({});
  const [aboutContact, setAboutContact] = useState(null);
  const gridRef = useRef(null);
  const collectionsRef = useRef(null);
  const { user, logout, googleLogin } = useContext(UserContext);

  // Scroll to collections section
  const scrollToCollections = () => {
    const element = document.getElementById('collections');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Helper for badge
  const getBadge = (tags) => {
    if (!tags) return null;
    if (tags.includes('featured')) return <span className="badge featured">Featured</span>;
    if (tags.includes('premium')) return <span className="badge premium">Premium</span>;
    if (tags.includes('new')) return <span className="badge new">New</span>;
    if (tags.includes('master')) return <span className="badge master">Master's Choice</span>;
    return null;
  };

  // Track search/newsletter submission
  const handleSearch = (e) => {
    e.preventDefault();
    const email = e.target.elements.search.value;
    Analytics.track('newsletter_signup', { email });
    // Add your newsletter signup logic here
    e.target.reset();
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get('/api/products');
      if (Array.isArray(res.data)) {
        // Transform the data to include featured and isNew flags
        const transformedProducts = res.data.map(product => ({
          ...product,
          featured: product.tags?.includes('featured') || false,
          isNew: product.tags?.includes('new') || false
        }));
        setProducts(transformedProducts);
      } else {
        console.error('Invalid data format received from API');
        setProducts([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  useEffect(() => {
    // Fetch initial products
    fetchProducts();

    // Set up Socket.IO listeners
    const socket = socketService.getSocket();

    socket.on('productCreated', (newProduct) => {
      setProducts(prevProducts => [...prevProducts, newProduct]);
    });

    socket.on('productUpdated', (updatedProduct) => {
      setProducts(prevProducts => 
        prevProducts.map(product => 
          product._id === updatedProduct._id ? updatedProduct : product
        )
      );
    });

    socket.on('productDeleted', (productId) => {
      setProducts(prevProducts => 
        prevProducts.filter(product => product._id !== productId)
      );
    });

    // Cleanup on unmount
    return () => {
      socket.off('productCreated');
      socket.off('productUpdated');
      socket.off('productDeleted');
    };
  }, []);

  // Fetch hero content
  useEffect(() => {
    const fetchHeroContent = async () => {
      try {
        setHeroLoading(true);
        const response = await axios.get(
          `/api/content/type/hero-video`
        );
        if (response.data) {
          console.log('✅ Hero video content loaded:', response.data);
          setHeroContent(response.data);
        }
      } catch (error) {
        console.log('ℹ️  No published hero video found. Using default:', error.response?.status);
        setHeroContent(null); // Will use default overlay text
      } finally {
        setHeroLoading(false);
      }
    };

    fetchHeroContent();

    // Listen for real-time content updates
    const socket = socketService.getSocket();
    if (socket) {
      socket.on('contentPublished', (data) => {
        console.log('🎬 Hero video updated via real-time:', data);
        if (data.contentType === 'hero-video') {
          setHeroContent(data);
        }
      });

      return () => {
        socket.off('contentPublished');
      };
    }
  }, []);

  // Fetch social links
  useEffect(() => {
    const fetchSocialLinks = async () => {
      try {
        const response = await axios.get(`/api/social-links`);
        setSocialLinks(response.data || {});
      } catch (error) {
        console.log('ℹ️  Social links not configured yet');
        // Use default links as fallback
        setSocialLinks({
          instagram: 'https://instagram.com',
          facebook: 'https://facebook.com',
          youtube: 'https://youtube.com',
          linkedin: 'https://linkedin.com',
          tiktok: 'https://tiktok.com'
        });
      }
    };

    fetchSocialLinks();
  }, []);

  // Fetch site settings (location, phone, CTA)
  useEffect(() => {
    const fetchSiteSettings = async () => {
      try {
        const response = await axios.get('/api/site-settings');
        setSiteSettings(response.data || {});
      } catch (err) {
        console.log('ℹ️  Site settings not configured yet, using defaults');
        setSiteSettings({});
      }
    };

    fetchSiteSettings();
    const socket = socketService.getSocket();
    if (socket) {
      socket.on('siteSettingsUpdated', (data) => {
        setSiteSettings(data || {});
      });
    }
    // Also listen for AboutUs updates so footer contact info updates automatically
    if (socket) {
      socket.on('aboutUsUpdated', () => {
        // Refresh AboutUs contact info when admin updates it
        (async () => {
          try {
            const resp = await axios.get(`/api/aboutus`);
            setAboutContact(resp.data?.contactInfo || null);
          } catch (err) {
            // ignore - keep existing contact info
          }
        })();
      });
    }
    return () => {
      if (socket) socket.off('siteSettingsUpdated');
      if (socket) socket.off('aboutUsUpdated');
    };
  }, []);

  // Fetch AboutUs contact info so admin updates propagate to the footer
  useEffect(() => {
    const fetchAboutContact = async () => {
      try {
        const resp = await axios.get(`/api/aboutus`);
        setAboutContact(resp.data?.contactInfo || null);
      } catch (err) {
        // no AboutUs configured yet
        setAboutContact(null);
      }
    };

    fetchAboutContact();
  }, []);

  // Track page view
  useEffect(() => {
    Analytics.track('page_view', { page: 'Home' });
  }, []);

  // Intersection Observer for scroll animations
  useEffect(() => {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, observerOptions);

    const elements = document.querySelectorAll('.scroll-animate');
    elements.forEach(el => observer.observe(el));

    return () => elements.forEach(el => observer.unobserve(el));
  }, [products]);

  const renderProductGrid = () => {
    return (
      <section className="featured-section" id="collections">
        <div className="container">
          <h2 className="section-title scroll-animate">Featured Collections</h2>
          <div className="bonsai-grid">
            {products.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    );
  };

  // Rest of your component code...
  // [Previous JSX and other functions remain the same]

  return (
    <div className="home-content-wrapper">
        {!heroLoading && (
          heroContent ? (
            <HeroVideoPlayer
              videoUrl={heroContent.video?.cloudinaryUrl}
              thumbnail={heroContent.video?.thumbnail}
              overlay={heroContent.overlay}
              playback={heroContent.playback}
              isAdmin={user?.isAdmin}
              onCtaClick={scrollToCollections}
            />
          ) : (
            <section className="hero" id="home">
              <div className="hero-content fade-in">
                <h1>Artistry in Miniature</h1>
                <p>Discover the timeless beauty of bonsai - where nature meets art in perfect harmony</p>
                <button onClick={scrollToCollections} className="cta-button">Explore Collection</button>
              </div>
            </section>
          )
        )}

        <section className="featured-section" id="collections">
          <div className="container">
            <h2 className="section-title scroll-animate">Featured Collections</h2>
            <div className="bonsai-grid" ref={gridRef}>
              {products.length > 0 ? (
                products.map(product => (
                  <Link
                    to={`/product/${product._id}`}
                    key={product._id}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <div className="bonsai-card scroll-animate">
                      <div className="card-image" style={{
                        position: 'relative',
                        backgroundColor: '#f5f7f5',
                        height: '200px',
                        borderRadius: '8px 8px 0 0',
                        overflow: 'hidden'
                      }}>
                        {product.image_url ? (
                          <img 
                            src={product.image_url} 
                            alt={product.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                        ) : (
                          <span 
                            role="img" 
                            aria-label="bonsai" 
                            style={{
                              fontSize: '3rem',
                              opacity: 0.7,
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)'
                            }}
                          >
                            🌿
                          </span>
                        )}
                        {getBadge(product.category)}
                        {product.status === 'on-sale' && (
                          <span className="badge sale">Sale</span>
                        )}
                      </div>
                      <div className="card-content">
                        <h3 className="card-title">
                          {product.name}
                        </h3>
                        <p className="card-description">
                          {product.description}
                        </p>
                        <div className="card-price">
                          {product.status === 'on-sale' && product.originalPrice && (
                            <>
                              <span style={{
                                fontSize: '0.9rem',
                                color: 'rgba(255, 255, 255, 0.7)',
                                textDecoration: 'line-through'
                              }}>
                                Rs. {product.originalPrice}
                              </span>
                              <span style={{
                                color: '#fbbf24',
                                fontSize: '0.85rem',
                                fontWeight: '600'
                              }}>
                                Save Rs. {(product.originalPrice - product.price).toFixed(2)}
                              </span>
                            </>
                          )}
                          <span>
                            Rs. {product.price}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: '2rem',
                  width: '100%',
                  color: '#666'
                }}>
                  No products available at the moment.
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="services-section" id="services">
          <div className="container">
            <h2 className="section-title scroll-animate">Our Services</h2>
            <ServicesSection />
          </div>
        </section>

        <footer id="contact">
          <div className="container">
            {/* Top Section - Visit Our Nursery */}
            <div className="footer-top">
              <div className="nursery-info">
                <h3>Visit Our Nursery</h3>
                <div className="info-items">
                  <div className="info-item">
                    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 13 8 13s8-7.75 8-13c0-4.42-3.58-8-8-8zm0 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"></path>
                    </svg>
                    <span>{aboutContact?.address}</span>
                  </div>
                  <div className="info-item">
                    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                    <span>{aboutContact?.phone}</span>
                  </div>
                  <div className="info-item">
                    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16v12H4z"></path>
                      <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                    <span>{aboutContact?.email}</span>
                  </div>
                </div>
              </div>
              {/* CTA button removed per design request */}
            </div>

            {/* Middle Section - Follow Us */}
            <div className="footer-middle">
              <div className="social-section">
                <h3>Follow Us</h3>
                <div className="social-links-icons">
                  <a href={socialLinks.instagram || 'https://instagram.com'} target="_blank" rel="noopener noreferrer" title="Instagram" className="social-link">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" fill="none" stroke="currentColor" strokeWidth="2"/>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" fill="none" stroke="currentColor" strokeWidth="2"/>
                      <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor"/>
                    </svg>
                  </a>
                  <a href={socialLinks.facebook || 'https://facebook.com'} target="_blank" rel="noopener noreferrer" title="Facebook" className="social-link">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                  </a>
                  <a href={socialLinks.youtube || 'https://youtube.com'} target="_blank" rel="noopener noreferrer" title="YouTube" className="social-link">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </a>
                  <a href={socialLinks.linkedin || 'https://linkedin.com'} target="_blank" rel="noopener noreferrer" title="LinkedIn" className="social-link">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.475-2.236-1.986-2.236-1.081 0-1.722.722-2.004 1.418-.103.249-.129.597-.129.946v5.441h-3.554s.05-8.825 0-9.745h3.554v1.381c-.009.015-.021.029-.033.042h.033v-.042c.426-.655 1.189-1.592 2.894-1.592 2.114 0 3.696 1.381 3.696 4.352v5.604zM5.337 8.855c-1.144 0-1.915-.758-1.915-1.708 0-.951.77-1.708 1.968-1.708 1.199 0 1.915.757 1.929 1.708 0 .95-.73 1.708-1.982 1.708zm-1.6 11.597h3.204V9.662H3.737v10.79zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                  </a>
                  <a href={socialLinks.tiktok || 'https://tiktok.com'} target="_blank" rel="noopener noreferrer" title="TikTok" className="social-link">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.1 1.75 2.9 2.9 0 0 1 2.31-4.64 2.88 2.88 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.96-.1z"/>
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom Section - Copyright */}
            <div className="footer-bottom">
              <p>&copy; 2025 Junglee. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </div>
  );
}

export default Home;
