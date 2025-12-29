import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './HeroVideoPlayer.css';

export default function HeroVideoPlayer({
  videoUrl,
  thumbnail,
  overlay = {},
  playback = {},
  isAdmin = false,
  onEdit = null,
  onCtaClick = null
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Default values
  const defaultOverlay = {
    enabled: true,
    heading: 'Artistry in Miniature',
    subheading: 'Discover the ancient art of Bonsai cultivation',
    ctaText: 'Explore Collection',
    ctaLink: '/products',
    textPosition: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    ...overlay
  };

  const defaultPlayback = {
    autoplay: true,
    loop: true,
    muted: true,
    controls: false,
    preload: 'metadata',
    ...playback
  };

  // Determine text position class
  const getTextPositionClass = () => {
    switch (defaultOverlay.textPosition) {
      case 'top':
        return 'hero-content-top';
      case 'bottom':
        return 'hero-content-bottom';
      case 'center':
      default:
        return 'hero-content-center';
    }
  };

  // Build video attributes object
  const videoAttributes = {
    ...(defaultPlayback.autoplay && { autoPlay: true }),
    ...(defaultPlayback.loop && { loop: true }),
    ...(defaultPlayback.muted && { muted: true }),
    ...(defaultPlayback.controls && { controls: true }),
    preload: defaultPlayback.preload,
    poster: thumbnail || undefined,
    onLoadedData: () => setIsLoading(false),
    onError: () => {
      setIsLoading(false);
      setHasError(true);
    }
  };

  return (
    <section className={`hero ${isLoading ? 'loading' : ''} ${hasError ? 'error' : ''}`}>
      {/* Video element - only if URL provided */}
      {videoUrl && (
        <video {...videoAttributes} className="hero-video">
          <source src={videoUrl} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      )}

      {/* Fallback gradient background */}
      <div className="hero-fallback-bg" />

      {/* Overlay backdrop */}
      {defaultOverlay.enabled && (
        <div
          className="hero-overlay"
          style={{ backgroundColor: defaultOverlay.backgroundColor }}
        >
          {/* Text content */}
          <div className={`hero-content ${getTextPositionClass()}`}>
            <h1 className="hero-heading">{defaultOverlay.heading}</h1>
            <p className="hero-subheading">{defaultOverlay.subheading}</p>
            {onCtaClick ? (
              <button
                onClick={onCtaClick}
                className="cta-button"
                aria-label={defaultOverlay.ctaText}
              >
                {defaultOverlay.ctaText}
              </button>
            ) : (
              <Link
                to={defaultOverlay.ctaLink}
                className="cta-button"
                aria-label={defaultOverlay.ctaText}
              >
                {defaultOverlay.ctaText}
              </Link>
            )}
          </div>

          {/* Admin edit button */}
          {isAdmin && onEdit && (
            <button
              className="hero-edit-button"
              onClick={onEdit}
              title="Edit hero video"
              aria-label="Edit hero video"
            >
              ✏️ Edit
            </button>
          )}
        </div>
      )}

      {/* Loading indicator */}
      {isLoading && (
        <div className="hero-loading">
          <div className="spinner" />
        </div>
      )}

      {/* Error indicator */}
      {hasError && (
        <div className="hero-error">
          <p>Unable to load video. Please try again later.</p>
        </div>
      )}
    </section>
  );
}
