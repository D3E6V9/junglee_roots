
import React, { useContext, useEffect, useState } from 'react';
import axios from '../utils/axiosConfig';
import { UserContext } from '../context/UserContext';
import UserAuthModal from '../components/UserAuthModal';
import styles from './Wishlist.module.css';

function Wishlist() {
  const { user, loading } = useContext(UserContext);
  const [wishlist, setWishlist] = useState([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [error, setError] = useState('');

  // Load wishlist from backend or localStorage
  useEffect(() => {
    if (loading) return;
    if (!user) {
      // Guest wishlist from localStorage
      const guestWishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
      setWishlist(guestWishlist);
      return;
    }
    // Logged-in user: fetch from backend
    axios.get('/api/wishlist')
      .then(res => setWishlist(res.data))
      .catch(() => {
        setWishlist([]);
        setError('Could not load wishlist.');
      });
  }, [user, loading]);

  // Merge guest wishlist on login
  useEffect(() => {
    if (user) {
      const guestWishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
      if (guestWishlist.length > 0) {
        axios.post('/api/wishlist/merge', { items: guestWishlist })
          .then(() => localStorage.removeItem('wishlist'));
      }
    }
  }, [user]);

  const handleCloseModal = () => setShowLoginModal(false);

  return (
    <div className={styles.wishlistPage}>
      <h2 className={styles.wishlistTitle}>Your Wishlist</h2>
      {error && <div className={styles.wishlistError}>{error}</div>}
      {wishlist.length === 0 ? (
        <div className={styles.wishlistEmpty}>No items in wishlist.</div>
      ) : (
        <ul className={styles.wishlistList}>
          {wishlist.map(item => (
            <li className={styles.wishlistItem} key={item.id || item._id}>
              <span className={styles.wishlistName}>{item.product?.name || item.name || 'Unknown Product'}</span>
            </li>
          ))}
        </ul>
      )}
      {!user && (
        <button className={styles.wishlistLoginBtn} onClick={() => setShowLoginModal(true)}>
          Login to sync wishlist
        </button>
      )}
      <UserAuthModal show={showLoginModal} onClose={handleCloseModal} />
    </div>
  );
}

export default Wishlist;
