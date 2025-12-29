import React, { useState, useEffect } from 'react';
import './ImageGallery.css';

const ImageGallery = ({ images = [], primaryImageIndex = 0 }) => {
  const [currentIndex, setCurrentIndex] = useState(primaryImageIndex || 0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setCurrentIndex(primaryImageIndex || 0);
  }, [primaryImageIndex, images]);

  console.log('ImageGallery received images:', images);
  console.log('ImageGallery images length:', images?.length);

  if (!images || images.length === 0) {
    return (
      <div className="image-gallery">
        <div className="main-image placeholder">
          <div>No images available</div>
        </div>
      </div>
    );
  }

  const currentImage = images[currentIndex];

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    setIsZoomed(false);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
    setIsZoomed(false);
  };

  const handleThumbnailClick = (index) => {
    setCurrentIndex(index);
    setIsZoomed(false);
  };

  const handleMouseMove = (e) => {
    if (!isZoomed) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setZoomPosition({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100
    });
  };

  const handleMouseEnter = () => {
    setIsZoomed(true);
  };

  const handleMouseLeave = () => {
    setIsZoomed(false);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrevious();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape') setIsZoomed(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [images.length]);

  return (
    <div className="image-gallery">
      {/* Main Image with Zoom */}
      <div
        className={`main-image ${isZoomed ? 'zoomed' : ''}`}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          isZoomed
            ? {
                backgroundImage: `url(${currentImage.url})`,
                backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                backgroundSize: '120%'
              }
            : {
                backgroundImage: `url(${currentImage.url})`,
                backgroundSize: 'contain',
                backgroundPosition: 'center'
              }
        }
      >
        {isZoomed && <div className="zoom-indicator">Zoomed (20%)</div>}
      </div>

      {/* Navigation Arrows */}
      {images.length > 1 && (
        <>
          <button className="nav-button prev" onClick={handlePrevious} aria-label="Previous image">
            &#10094;
          </button>
          <button className="nav-button next" onClick={handleNext} aria-label="Next image">
            &#10095;
          </button>
        </>
      )}

      {/* Image Counter */}
      {images.length > 1 && (
        <div className="image-counter">
          {currentIndex + 1} / {images.length}
        </div>
      )}

      {/* Main Image Title and Alt - Removed for cleaner UI */}

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="thumbnail-strip">
          {images.map((image, index) => (
            <div
              key={index}
              className={`thumbnail ${index === currentIndex ? 'active' : ''}`}
              onClick={() => handleThumbnailClick(index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleThumbnailClick(index);
                }
              }}
              role="button"
              tabIndex={0}
              title={image.title || `Image ${index + 1}`}
              style={{
                backgroundImage: `url(${image.thumbnail || image.url})`
              }}
            >
              {index === currentIndex && <div className="active-indicator" />}
            </div>
          ))}
        </div>
      )}

      {/* Keyboard Instructions */}
      <div className="keyboard-hints">
        <small>
          {images.length > 1 && '← → to navigate | '}
          Hover to zoom (20%)
        </small>
      </div>
    </div>
  );
};

export default ImageGallery;
