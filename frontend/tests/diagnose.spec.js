import { test } from '@playwright/test';

test('Check console errors and page state', async ({ page }) => {
  const errors = [];
  const warns = [];
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
      console.log(`🔴 ERROR: ${msg.text()}`);
    }
    if (msg.type() === 'warning') {
      warns.push(msg.text());
    }
  });

  page.on('response', response => {
    if (!response.ok() && response.status() !== 304) {
      console.log(`⚠️ HTTP ${response.status()}: ${response.url()}`);
    }
  });

  await page.goto('http://localhost:3000');
  await page.waitForTimeout(2000);

  // Check page structure
  const h1Count = await page.locator('h1').count();
  const headerCount = await page.locator('header').count();
  const footerCount = await page.locator('footer').count();
  const buttonCount = await page.locator('button').count();
  const ctaCount = await page.locator('[class*="cta"]').count();

  console.log(`\n📊 PAGE STRUCTURE:`);
  console.log(`  h1 elements: ${h1Count}`);
  console.log(`  header elements: ${headerCount}`);
  console.log(`  footer elements: ${footerCount}`);
  console.log(`  button elements: ${buttonCount}`);
  console.log(`  CTA elements: ${ctaCount}`);
  console.log(`\n📋 CONSOLE:`);
  console.log(`  Errors: ${errors.length}`);
  console.log(`  Warnings: ${warns.length}`);
  
  if (errors.length > 0) {
    console.log(`\n❌ ERRORS FOUND:`);
    errors.forEach((e, i) => console.log(`  ${i+1}. ${e.substring(0, 120)}`));
  }
});
