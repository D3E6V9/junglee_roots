const { optimize } = require('svgo');

/**
 * Sanitize and optimize SVG text using SVGO.
 * Removes <script> elements and inline event handlers like onload/onerror.
 * @param {string} svgText
 * @returns {string} sanitized SVG string
 */
function sanitizeSvg(svgText) {
  if (!svgText || typeof svgText !== 'string') {
    throw new Error('Invalid SVG input');
  }

  // Pre-process: normalize xlink:href to href to avoid parser namespace issues
  let preprocessed = svgText.replace(/xlink:href=/gi, 'href=');

  let result;
  try {
    result = optimize(preprocessed, {
    multipass: false,
    plugins: [
      // svgo v4 renamed removeScriptElement -> removeScripts
      { name: 'removeScripts', active: true },
      { name: 'removeAttrs', params: { attrs: ['on.*'] } }
    ]
    });
  } catch (err) {
    // If SVGO fails because of missing xlink namespace or similar namespace issues,
    // try to add a default xlink namespace to help the parser and retry once.
    if (err && /Unbound namespace prefix: "xlink"/i.test(err.message)) {
      // If namespace issue persists, try injecting a namespace declaration and retry
      const withXlink = preprocessed.replace(/^<svg(\s|>)/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"$1');
      result = optimize(withXlink, {
        multipass: false,
        plugins: [
          { name: 'removeScripts', active: true },
          { name: 'removeAttrs', params: { attrs: ['on.*'] } }
        ]
      });
    } else {
      throw err;
    }
  }

  if (!result || !result.data) {
    throw new Error('SVG sanitization failed');
  }

  // Post-process: remove simple full-canvas background rects/paths that cover the canvas
  // This handles SVGs that include a white rectangle as background (e.g., exported from design tools)
  let cleaned = result.data;

  try {
    // Remove <rect ... fill="white" ... /> or <rect ... fill="#fff" ...>...</rect>
    cleaned = cleaned.replace(/<rect[^>]*fill=(?:"|')(#fff|#ffffff|white)(?:"|')[^>]*\/?>(?:<\/rect>)?/gi, '');

    // Also remove rects with style="fill:#fff" or style="fill:#ffffff" or style="fill:white"
    cleaned = cleaned.replace(/<rect[^>]*style=(?:"|')[^\"]*(?:fill:\s*(?:#fff|#ffffff|white))[^\"]*(?:"|')[^>]*\/?>(?:<\/rect>)?/gi, '');

    // If the root <svg> contained a background rect defined by other means, try a gentler removal:
    // remove rects with width/height that look like they cover the full canvas (white only as a fallback)
    cleaned = cleaned.replace(/<rect[^>]*(?:width="\d+"[^>]*height="\d+"|width='\d+'[^>]*height='\d+')[^>]*fill=(?:"|')(?:#fff|#ffffff|white)(?:"|')[^>]*\/?>(?:<\/rect>)?/gi, '');

    // --- New: Remove top-level full-canvas backgrounds regardless of color ---
    // Extract the svg root attributes to try and detect canvas size
    const svgTag = cleaned.match(/<svg[^>]*>/i);
    let canvasW = null;
    let canvasH = null;
    if (svgTag) {
      const vb = svgTag[0].match(/viewBox=(?:"|')\s*([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s*(?:"|')/i);
      if (vb && vb[3] && vb[4]) {
        canvasW = parseFloat(vb[3]);
        canvasH = parseFloat(vb[4]);
      } else {
        const w = svgTag[0].match(/\bwidth=(?:"|')?([\d.]+)(?:px)?(?:"|')?/i);
        const h = svgTag[0].match(/\bheight=(?:"|')?([\d.]+)(?:px)?(?:"|')?/i);
        if (w && h) {
          canvasW = parseFloat(w[1]);
          canvasH = parseFloat(h[1]);
        }
      }
    }

    // Function to try remove top-level rects that act as backgrounds.
    // We remove either full-canvas rects or top-aligned, full-width bars (e.g., header bars)
    const removeBackgroundRects = () => {
      if (!canvasW || !canvasH) return;

      // Find all <rect ...> occurrences and inspect attributes
      const rectMatches = [...cleaned.matchAll(/<rect\b([^>]*)\/?>/gi)];
      // thresholds
      const FULL_COVER_THRESHOLD = 0.98; // width/height >= 98% counts as full cover
      const TOP_BAR_HEIGHT_RATIO = 0.12; // >= 12% of canvas height considered a top bar

      for (const [match, attrs] of rectMatches) {
        try {
          // attribute extractor
          const getAttr = (name) => {
            const attrRegex = new RegExp(name + "=(?:\"|')?([^\"'\s>]+)(?:\"|')?", 'i');
            const m = attrs.match(attrRegex);
            return m ? m[1] : null;
          };

          const xAttr = getAttr('x');
          const yAttr = getAttr('y');
          const wAttr = getAttr('width');
          const hAttr = getAttr('height');

          const parseLength = (val, total) => {
            if (!val) return null;
            if (val.endsWith('%')) {
              const num = parseFloat(val.replace('%', ''));
              if (Number.isFinite(num) && total) return (num / 100) * total;
            }
            const n = parseFloat(val.replace(/px$/i, ''));
            return Number.isFinite(n) ? n : null;
          };

          const x = xAttr ? parseFloat(xAttr) : 0;
          const y = yAttr ? parseFloat(yAttr) : 0;
          const w = parseLength(wAttr, canvasW) ?? null;
          const h = parseLength(hAttr, canvasH) ?? null;

          // Decide if this rect is a full-canvas cover or a top-aligned full-width bar
          const isFullWidth = w !== null && (w >= canvasW * FULL_COVER_THRESHOLD || /100%/i.test(wAttr || ''));
          const isFullHeight = h !== null && (h >= canvasH * FULL_COVER_THRESHOLD || /100%/i.test(hAttr || ''));
          const isTopAligned = (y === 0 || yAttr === null || yAttr === '0');

          const isFullCover = isFullWidth && isFullHeight && (x === 0 || xAttr === null);
          const isTopBar = isFullWidth && isTopAligned && h !== null && (h >= canvasH * TOP_BAR_HEIGHT_RATIO);

          if (isFullCover || isTopBar) {
            // remove this rect instance from cleaned
            cleaned = cleaned.replace(match, '');
            // only remove one background rect to be conservative
            break;
          }
        } catch (err) {
          // ignore and continue
        }
      }
    };

    removeBackgroundRects();

    // Remove top-level path that represents a rectangle starting at 0 0, like 'M0 0h341v137H0z' or similar
    // Remove top-level rectangular paths starting at 0,0 that form full-cover or bar shapes.
    // This matches both self-closing and with closing tag variants.
    const pathRectRegex = /<path\b[^>]*d=(?:"|')\s*M\s*0[\s,]*0[^"'>]*?[hH][^"'>]*?[vV][^"'>]*?[zZ][^"'>]*?(?:"|')[^>]*?(?:\/?>(?:<\/path>)?)/i;
    cleaned = cleaned.replace(pathRectRegex, '');

    // Remove embedded raster images/data-URIs that were inlined into SVGs (data:image/png;base64,...)
    // These often come from exports and make SVGs opaque/heavy — strip them for logo safety.
    cleaned = cleaned.replace(/<image[^>]*(?:xlink:href|href)=(?:"|')(?:data:image\/[^"]+)(?:"|')[^>]*\/?>(?:<\/image>)?/gi, '');
  } catch (err) {
    // If regex post-processing fails for some reason, fallback to svgo output
    cleaned = result.data;
  }

  return cleaned;
}

module.exports = { sanitizeSvg };
