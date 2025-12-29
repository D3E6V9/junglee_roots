  v  
  |
  #!/usr/bin/env node

/**
 * Test script to verify the chat endpoint with enhanced product information
 * Tests:
 * 1. Services query
 * 2. Product care instructions query
 * 3. Product pricing query
 * 4. General product search
 */

const axios = require('axios');

const API_URL = 'http://localhost:5000/api/chat/query';

// Test cases
const testCases = [
  {
    name: 'Services Query',
    message: 'Please provide me the list of services',
    expectedFields: ['answer', 'services', 'products', 'promotions'],
  },
  {
    name: 'Care Instructions Query',
    message: 'How do I care for plants? What are the care instructions?',
    expectedFields: ['answer', 'products'],
  },
  {
    name: 'Product Information Query',
    message: 'Tell me about your plants, including price and details',
    expectedFields: ['answer', 'products'],
  },
  {
    name: 'Specific Product Query',
    message: 'What are the features and care instructions for your products?',
    expectedFields: ['answer', 'products'],
  },
];

async function runTests() {
  console.log('='.repeat(60));
  console.log('CHATBOT ENDPOINT TEST SUITE');
  console.log('Testing enhanced product information integration');
  console.log('='.repeat(60));
  console.log('');

  let passedTests = 0;
  let failedTests = 0;

  for (const testCase of testCases) {
    console.log(`\n▶ Test: ${testCase.name}`);
    console.log(`  Query: "${testCase.message}"`);
    console.log('-'.repeat(60));

    try {
      const response = await axios.post(API_URL, {
        message: testCase.message,
      });

      const data = response.data;

      // Check required fields
      let testPassed = true;
      const missingFields = [];

      for (const field of testCase.expectedFields) {
        if (!(field in data)) {
          missingFields.push(field);
          testPassed = false;
        }
      }

      if (testPassed) {
        console.log('✓ Status: PASSED');
        console.log(`✓ Response received with all expected fields`);
      } else {
        console.log('✗ Status: FAILED');
        console.log(`✗ Missing fields: ${missingFields.join(', ')}`);
        failedTests++;
        continue;
      }

      // Show response details
      console.log('\n  Response Details:');
      console.log(`  • Answer Preview: ${data.answer.substring(0, 100)}...`);

      if (data.products && data.products.length > 0) {
        console.log(`  • Products Found: ${data.products.length}`);
        console.log(`    - First Product:`);
        const product = data.products[0];
        console.log(`      • Name: ${product.name}`);
        console.log(`      • Price: ${product.price}`);
        console.log(`      • Has Care Instructions: ${!!product.careInstructions}`);
        if (product.careInstructions) {
          console.log(`      • Care: ${product.careInstructions.substring(0, 50)}...`);
        }
        console.log(`      • Plant Size: ${product.plantSize || 'N/A'}`);
        console.log(`      • Features: ${product.features?.length || 0} items`);
        console.log(`      • Available Sizes: ${product.size?.length || 0} options`);
      }

      if (data.services && data.services.length > 0) {
        console.log(`  • Services Found: ${data.services.length}`);
        data.services.forEach((service, idx) => {
          console.log(`    - ${idx + 1}. ${service.title}: ${service.description.substring(0, 40)}...`);
        });
      }

      if (data.promotions && data.promotions.length > 0) {
        console.log(`  • Promotions Found: ${data.promotions.length}`);
      }

      console.log(`  • Total Products in Catalog: ${data.meta.totalProductsInCatalog}`);

      passedTests++;
      console.log('\n✓ Test PASSED');
    } catch (error) {
      console.log('✗ Status: FAILED');
      console.log(
        `✗ Error: ${error.response?.data?.message || error.message}`
      );
      failedTests++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`✓ Passed: ${passedTests}/${testCases.length}`);
  console.log(`✗ Failed: ${failedTests}/${testCases.length}`);
  console.log('');

  if (failedTests === 0) {
    console.log('✓ ALL TESTS PASSED!');
    console.log('');
    console.log('The chatbot now supports:');
    console.log('  • Complete product information (descriptions, care instructions, sizes)');
    console.log('  • Service listings with descriptions');
    console.log('  • Promotion/discount information');
    console.log('  • Intelligent keyword-based responses');
    console.log('');
  } else {
    console.log('✗ Some tests failed. Please check the errors above.');
  }

  process.exit(failedTests > 0 ? 1 : 0);
}

// Wait for server to be ready
setTimeout(runTests, 1000);
