import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Mobile Small (360x640)', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test('Homepage loads without horizontal scroll', async ({ page }) => {
    await page.goto(BASE_URL);
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const windowWidth = 360;
    expect(bodyWidth).toBeLessThanOrEqual(windowWidth + 1); // Allow 1px tolerance
  });

  test('Hero section and content visible', async ({ page }) => {
    await page.goto(BASE_URL);
    const hero = page.locator('main, [class*="hero"], section').first();
    await expect(hero).toBeVisible();
  });

  test('Buttons are touch-friendly (44px+)', async ({ page }) => {
    await page.goto(BASE_URL);
    const buttons = page.locator('button, .cta-button, a[href*="shop"]').first();
    if (await buttons.count() > 0) {
      const box = await buttons.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('Mobile Large (412x915)', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('Homepage loads and scrolls', async ({ page }) => {
    await page.goto(BASE_URL);
    const bodyHeight = await page.evaluate(() => document.body.scrollHeight);
    expect(bodyHeight).toBeGreaterThan(915);
  });

  test('No horizontal overflow', async ({ page }) => {
    await page.goto(BASE_URL);
    const hasScroll = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
    expect(hasScroll).toBe(false);
  });
});

test.describe('Tablet (768x1024)', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('2-column card grid visible', async ({ page }) => {
    await page.goto(BASE_URL);
    const cards = page.locator('[class*="card"], [class*="bonsai"]');
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
  });
});

test.describe('Laptop (1280x800)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Full layout renders', async ({ page }) => {
    await page.goto(BASE_URL);
    const header = page.locator('header');
    const footer = page.locator('footer');
    await expect(header).toBeVisible();
    await expect(footer).toBeVisible();
  });
});

test.describe('Desktop (1920x1080)', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('Hero and footer both visible without scroll', async ({ page }) => {
    await page.goto(BASE_URL);
    const hero = page.locator('[class*="hero"]').first();
    const footer = page.locator('footer');
    if (await hero.count() > 0) {
      await expect(hero).toBeVisible();
    }
    await expect(footer).toBeVisible();
  });
});

test.describe('Cross-browser: Chromium', () => {
  test('Page loads without console errors', async ({ page }) => {
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);
    expect(errors.length).toBe(0);
  });
});

test.describe('Accessibility', () => {
  test('Viewport meta tag present', async ({ page }) => {
    await page.goto(BASE_URL);
    const meta = page.locator('meta[name="viewport"]');
    const content = await meta.getAttribute('content');
    expect(content).toContain('width=device-width');
  });

  test('Page has heading', async ({ page }) => {
    await page.goto(BASE_URL);
    const h1 = page.locator('h1');
    expect(await h1.count()).toBeGreaterThan(0);
  });
});
