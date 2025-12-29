import React from 'react';
import './AnimatedJungleeLogo.css';

// Animated text-based logo "Junglee" with per-letter drop-bounce and final wiggle
export default function AnimatedJungleeLogo({ className = '', style = {} }) {
  const text = 'Junglee';
  return (
    <div className={`junglee-logo ${className}`} style={style} aria-label="Junglee logo">
      {text.split('').map((ch, i) => (
        <span
          key={`${ch}-${i}`}
          className={`junglee-letter letter-${i}`}
          aria-hidden={false}
          style={{ ['--i']: i }}
        >
          {ch}
        </span>
      ))}
    </div>
  );
}
