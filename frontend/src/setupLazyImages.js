// Small script to set `loading="lazy"` on images that don't declare it.
// This improves mobile load performance and is non-invasive.

if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    try {
      const imgs = document.getElementsByTagName('img');
      for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        if (!img.hasAttribute('loading')) {
          img.setAttribute('loading', 'lazy');
        }
      }
    } catch (e) {
      // Fail silently; this is a progressive enhancement.
      // eslint-disable-next-line no-console
      console.warn('setupLazyImages failed', e);
    }
  });
}
