import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import './ServicesSection.css';

function ServicesSection() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/services');
      console.log('Services fetched:', res.data);
      console.log('Number of services:', Array.isArray(res.data) ? res.data.length : 'Not an array');
      
      if (Array.isArray(res.data) && res.data.length > 0) {
        setServices(res.data);
      } else {
        console.warn('No services returned from API, using defaults');
        setServices(getDefaultServices());
      }
    } catch (err) {
      console.error('Error fetching services:', err);
      console.error('Error message:', err.message);
      console.error('Error response:', err.response?.data);
      setError('Failed to load services');
      // Fallback to default services if API fails
      setServices(getDefaultServices());
    } finally {
      setLoading(false);
    }
  };

  const getDefaultServices = () => {
    return [
      {
        _id: 'default-1',
        title: 'Expert Guidance',
        description: 'Get personalized advice from our bonsai experts for your specific trees and climate conditions.',
        image_url: 'https://images.unsplash.com/photo-1518873858389-71b3573bbf5f?w=500&h=300&fit=crop',
        icon_url: '🌿',
        order: 0,
        is_visible: true
      },
      {
        _id: 'default-2',
        title: 'Premium Quality Plants',
        description: 'Hand-selected bonsai trees and plants, guaranteed healthy and ready to thrive in your home.',
        image_url: 'https://images.unsplash.com/photo-1511207736387-db7221055313?w=500&h=300&fit=crop',
        icon_url: '🎋',
        order: 1,
        is_visible: true
      },
      {
        _id: 'default-3',
        title: 'Custom Care Plans',
        description: 'Receive customized care instructions and maintenance schedules tailored to your plants.',
        image_url: 'https://images.unsplash.com/photo-1466721591766-74d440642117?w=500&h=300&fit=crop',
        icon_url: '📋',
        order: 2,
        is_visible: true
      },
      {
        _id: 'default-4',
        title: 'Fast Shipping',
        description: 'Secure packaging and expedited shipping to ensure your plants arrive in perfect condition.',
        image_url: 'https://images.unsplash.com/photo-1526628653108-0874d5d1d4d5?w=500&h=300&fit=crop',
        icon_url: '📦',
        order: 3,
        is_visible: true
      }
    ];
  };

  if (loading) {
    return <div className="services-loading">Loading services...</div>;
  }

  return (
    <div className="services-grid">
      {services.length === 0 ? (
        <div className="services-empty">No services available</div>
      ) : (
        services.map((service) => (
          <div key={service._id} className="service-card scroll-animate">
            <div className="service-card-image">
              <img 
                src={service.image_url} 
                alt={service.title}
                onError={(e) => {
                  console.warn('Image failed to load:', service.image_url);
                  e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"%3E%3Crect fill="%23e8f0e8" width="200" height="200"/%3E%3Ctext x="50%25" y="50%25" font-size="48" text-anchor="middle" dy=".3em" fill="%2366b966"%3E' + (service.icon_url || '🌿') + '%3C/text%3E%3C/svg%3E';
                }}
              />
            </div>
            <div className="service-card-content">
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default ServicesSection;
