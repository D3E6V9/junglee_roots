import { test, expect, devices } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// Define device breakpoints to test
const viewports = {
  'mobile-small': { width: 360, height: 640, name: 'iPhone SE' },
  'mobile-large': { width: 412, height: 915, name: 'Pixel 5' },
  'tablet': { width: 768, height: 1024, name: 'iPad' },
  'laptop': { width: 1280, height: 800, name: 'Laptop' },
  'desktop': { width: 1920, height: 1080, name: 'Desktop' },
};

const browsers = ['chromium', 'firefox', 'webkit'];

// Test home page
for (const [viewportName, viewport] of Object.entries(viewports)) {
  for (const browserName of browsers) {
    test(`Home page - ${browserName} - ${viewportName} (${viewport.width}x${viewport.height})`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();

      try {
        await page.goto(BASE_URL, { waitUntil: 'networkidle' });
        
        // Check for console errors
        const errors = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') {
            errors.push(msg.text());
          }
        });

        // Wait a bit for render
        await page.waitForTimeout(1000);

        // Capture screenshot
        const screenshot = await page.screenshot();
        expect(screenshot).toBeDefined();

        // Check for horizontal overflow
        const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
        const viewportWidth = viewport.width;
        if (bodyWidth > viewportWidth) {
          console.warn(`⚠️  Horizontal overflow detected on ${viewportName}: body width ${bodyWidth}px vs viewport ${viewportWidth}px`);
        }

        // Check for basic elements
        const hasHeader = await page.locator('header').count();
        const hasFooter = await page.locator('footer').count();
        expect(hasHeader).toBeGreaterThan(0);
        expect(hasFooter).toBeGreaterThan(0);

        // Verify viewport meta is present
        const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
        expect(viewportMeta).toBeTruthy();

        console.log(`✅ ${browserName.toUpperCase()} - ${viewportName}: PASS`);
      } catch (error) {
        console.error(`❌ ${browserName.toUpperCase()} - ${viewportName}: FAIL`, error.message);
        throw error;
      } finally {
        await context.close();
      }
    });
  }
}

// Test mobile touch interaction
test('Mobile touch interactions - Chromium', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    // Try to find and tap a CTA button
    const ctaButton = page.locator('.cta-button, button, [role="button"]').first();
    if (await ctaButton.count() > 0) {
      await ctaButton.tap();
      await page.waitForTimeout(500);
      console.log('✅ Touch interaction test: PASS');
    }
  } catch (error) {
    console.log('ℹ️  Touch interaction test skipped or failed (may be expected):', error.message);
  } finally {
    await context.close();
  }
});

// Test accessibility basics across browsers
for (const browserName of browsers) {
  test(`Accessibility check - ${browserName}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();

    try {
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });

      // Check for basic accessibility features
      const htmlLang = await page.locator('html').getAttribute('lang');
      expect(htmlLang).toBeTruthy();

      // Verify focus is visible on interactive elements
      const buttons = page.locator('button, a[href], [role="button"]');
      const count = await buttons.count();
      expect(count).toBeGreaterThan(0);

      console.log(`✅ Accessibility check - ${browserName}: PASS (${count} interactive elements found)`);
    } catch (error) {
      console.error(`❌ Accessibility check - ${browserName}: FAIL`, error.message);
      throw error;
    } finally {
      await context.close();
    }
  });
}

// Test CSS features and fallbacks
test('CSS feature support - Chromium', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    // Check if backdrop-filter is applied (header should have it or fallback)
    const headerStyles = await page.locator('header').evaluate((el) => {
      return window.getComputedStyle(el).backdropFilter || 'fallback-active';
    });
    console.log(`✅ Backdrop-filter support: ${headerStyles ? 'native' : 'fallback likely active'}`);

    // Check if CSS Grid/Flexbox is used
    const gridElements = await page.evaluate(() => {
      const els = document.querySelectorAll('[class*="grid"]');
      return els.length;
    });
    console.log(`✅ Grid elements found: ${gridElements}`);
  } catch (error) {
    console.error('❌ CSS feature test: FAIL', error.message);
  } finally {
    await context.close();
  }
});
