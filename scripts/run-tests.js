// Simple backend unit test runner that calls repos and the LLM service (mock fallback)
async function run() {
  try {
    const products = require('../dist/repos/products.repo');
    const promotions = require('../dist/repos/promotions.repo');
    const about = require('../dist/repos/aboutUs.repo');
    const services = require('../dist/repos/services.repo');
    const social = require('../dist/repos/socialLinks.repo');
    const llm = require('../dist/api/llm.service');

    console.log('--- getPublicProductByName(\'Juniper\') ---');
    const jun = await products.getPublicProductByName('Juniper');
    console.log(JSON.stringify(jun, null, 2));

    console.log('\n--- getPublicProducts() (first 3) ---');
    const all = await products.getPublicProducts();
    console.log(JSON.stringify(all.slice(0, 3), null, 2));

    console.log('\n--- getActivePromotions() ---');
    const prom = await promotions.getActivePromotions();
    console.log(JSON.stringify(prom, null, 2));

    console.log('\n--- getPublicAboutUs() ---');
    const a = await about.getPublicAboutUs();
    console.log(JSON.stringify(a, null, 2));

    console.log('\n--- getPublicServices() ---');
    const s = await services.getPublicServices();
    console.log(JSON.stringify(s, null, 2));

    console.log('\n--- getPublicSocialLinks() ---');
    const so = await social.getPublicSocialLinks();
    console.log(JSON.stringify(so, null, 2));

    console.log('\n--- Mock LLM response (features question) ---');
    const answer = await llm.sendToDeepSeek({ question: 'What are features of Juniper?', context: jun });
    console.log(answer);

  } catch (err) {
    console.error('Test runner error', err);
    process.exit(1);
  }
}

run();
