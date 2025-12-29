const { sanitizeSvg } = require('../utils/svgSanitizer');

describe('SVG sanitizer', () => {
  test('removes <script> elements from SVG', () => {
    const svgWithScript = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><script>alert('x')</script><rect width="10" height="10"/></svg>`;
    const sanitized = sanitizeSvg(svgWithScript);
    expect(sanitized).not.toMatch(/<script/i);
    expect(sanitized).toMatch(/<rect/);
  });

  test('removes inline event attributes like onload', () => {
    const svgWithOnload = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert('x')"><circle cx="5" cy="5" r="4"/></svg>`;
    const sanitized = sanitizeSvg(svgWithOnload);
    expect(sanitized).not.toMatch(/onload=/i);
    expect(sanitized).toMatch(/<circle/);
  });

  test('removes white background rects', () => {
    const svgWithBackground = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#ffffff"/><g><circle cx="50" cy="50" r="40"/></g></svg>`;
    const sanitized = sanitizeSvg(svgWithBackground);
    // should not contain the white rect
    expect(sanitized).not.toMatch(/<rect[^>]*fill=(?:"|')(#fff|#ffffff|white)(?:"|')/i);
    // should still contain the circle
    expect(sanitized).toMatch(/<circle/i);
  });

  test('removes full-canvas dark/colored background path and rect', () => {
    const svgWithDarkBackgroundPath = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="341" height="137"><path fill="#1E1E1E" d="M0 0h341v137H0z"/><g><circle cx="10" cy="10" r="5"/></g></svg>`;
    const sanitizedPath = sanitizeSvg(svgWithDarkBackgroundPath);
    expect(sanitizedPath).not.toMatch(/<path[^>]*d=.*M\s*0\s*0[^>]*h\d+v\d+H0z/i);
    expect(sanitizedPath).toMatch(/<circle/i);

    const svgWithDarkBackgroundRect = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="341" height="137"><rect x="0" y="0" width="341" height="137" fill="#1E1E1E"/><g><circle cx="10" cy="10" r="5"/></g></svg>`;
    const sanitizedRect = sanitizeSvg(svgWithDarkBackgroundRect);
    expect(sanitizedRect).not.toMatch(/<rect[^>]*width=(?:"|')?341(?:px)?(?:"|')?[^>]*height=(?:"|')?137(?:px)?(?:"|')?/i);
    expect(sanitizedRect).toMatch(/<circle/i);
  });

  test('removes top-aligned full-width dark bar rect', () => {
    const svgWithTopBarRect = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="341" height="137"><rect x="0" y="0" width="341" height="40" fill="#1E1E1E"/><g><circle cx="10" cy="10" r="5"/></g></svg>`;
    const out = sanitizeSvg(svgWithTopBarRect);
    // top bar rect should be removed, but circle remains
    expect(out).not.toMatch(/<rect[^>]*width=(?:"|')?341(?:px)?(?:"|')?[^>]*height=(?:"|')?40(?:px)?(?:"|')?/i);
    expect(out).toMatch(/<circle/i);
  });

  test('removes top-aligned full-width bar path', () => {
    // a path that forms a top bar using M0 0 h341 v40 H0 z
    const svgWithTopBarPath = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="341" height="137"><path fill="#1E1E1E" d="M0 0h341v40H0z"/><g><circle cx="10" cy="10" r="5"/></g></svg>`;
    const out2 = sanitizeSvg(svgWithTopBarPath);
    expect(out2).not.toMatch(/<path[^>]*d=.*M\s*0\s*0[^>]*h\s*341[^>]*v\s*40[^>]*H0z/i);
    expect(out2).toMatch(/<circle/i);
  });

  test('throws on invalid input', () => {
    expect(() => sanitizeSvg(null)).toThrow('Invalid SVG input');
    expect(() => sanitizeSvg(123)).toThrow('Invalid SVG input');
  });

  test('removes inlined data:image embedded images', () => {
    const svgWithEmbeddedImage = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><image xlink:href="data:image/png;base64,AAAA..." width="200" height="200"/><g><circle cx="50" cy="50" r="40"/></g></svg>`;
    const sanitized = sanitizeSvg(svgWithEmbeddedImage);
    expect(sanitized).not.toMatch(/<image[^>]*data:image\//i);
    expect(sanitized).toMatch(/<circle/);
  });
});
