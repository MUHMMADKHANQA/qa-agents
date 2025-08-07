#!/usr/bin/env node

const path = require('path');
const fs = require('fs');
require('dotenv').config();

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

/**
 * Test suite for URL Discovery Agent
 */
async function testURLDiscoveryAgent() {
    console.log('🧪 Testing URL Discovery Agent');
    console.log('==============================\n');

    const testResults = {
        passed: 0,
        failed: 0,
        tests: []
    };

    // Test 1: Basic initialization
    console.log('Test 1: Agent Initialization');
    try {
        const agent = new URLDiscoveryAgent({
            baseUrl: 'https://www.saucedemo.com',
            maxDepth: 1,
            maxPages: 5
        });
        
        if (agent && agent.config.baseUrl === 'https://www.saucedemo.com') {
            console.log('✅ PASSED: Agent initialization');
            testResults.passed++;
        } else {
            throw new Error('Agent not properly initialized');
        }
    } catch (error) {
        console.log('❌ FAILED: Agent initialization -', error.message);
        testResults.failed++;
    }
    testResults.tests.push('Agent Initialization');

    // Test 2: Configuration loading
    console.log('\nTest 2: Configuration Loading');
    try {
        const configPath = './config/config.json';
        if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            console.log('✅ PASSED: Configuration file loaded');
            testResults.passed++;
        } else {
            throw new Error('Configuration file not found');
        }
    } catch (error) {
        console.log('❌ FAILED: Configuration loading -', error.message);
        testResults.failed++;
    }
    testResults.tests.push('Configuration Loading');

    // Test 3: URL normalization
    console.log('\nTest 3: URL Normalization');
    try {
        const agent = new URLDiscoveryAgent();
        const testUrl = new URL('https://example.com/path/?b=2&a=1#fragment');
        const normalized = agent.normalizeUrl(testUrl);
        
        if (normalized === 'https://example.com/path?a=1&b=2') {
            console.log('✅ PASSED: URL normalization');
            testResults.passed++;
        } else {
            throw new Error(`Expected normalized URL, got: ${normalized}`);
        }
    } catch (error) {
        console.log('❌ FAILED: URL normalization -', error.message);
        testResults.failed++;
    }
    testResults.tests.push('URL Normalization');

    // Test 4: Page type determination
    console.log('\nTest 4: Page Type Determination');
    try {
        const agent = new URLDiscoveryAgent();
        const loginType = agent.determinePageType('https://example.com/login', 'Login Page');
        const homeType = agent.determinePageType('https://example.com/', 'Home Page');
        const productType = agent.determinePageType('https://example.com/product/123', 'Product Details');
        
        if (loginType === 'authentication' && homeType === 'home' && productType === 'product') {
            console.log('✅ PASSED: Page type determination');
            testResults.passed++;
        } else {
            throw new Error(`Page types not correctly determined: ${loginType}, ${homeType}, ${productType}`);
        }
    } catch (error) {
        console.log('❌ FAILED: Page type determination -', error.message);
        testResults.failed++;
    }
    testResults.tests.push('Page Type Determination');

    // Test 5: URL exclusion logic
    console.log('\nTest 5: URL Exclusion Logic');
    try {
        const agent = new URLDiscoveryAgent({
            excludePatterns: ['*.pdf', 'mailto:', '#']
        });
        
        const pdfUrl = new URL('https://example.com/document.pdf');
        const mailtoUrl = new URL('mailto:test@example.com');
        const fragmentUrl = new URL('https://example.com/page#section');
        const validUrl = new URL('https://example.com/page');
        
        const shouldExcludePdf = agent.shouldExcludeUrl(pdfUrl);
        const shouldExcludeMailto = agent.shouldExcludeUrl(mailtoUrl);
        const shouldExcludeFragment = agent.shouldExcludeUrl(fragmentUrl);
        const shouldExcludeValid = agent.shouldExcludeUrl(validUrl);
        
        if (shouldExcludePdf && shouldExcludeMailto && shouldExcludeFragment && !shouldExcludeValid) {
            console.log('✅ PASSED: URL exclusion logic');
            testResults.passed++;
        } else {
            throw new Error('URL exclusion logic not working correctly');
        }
    } catch (error) {
        console.log('❌ FAILED: URL exclusion logic -', error.message);
        testResults.failed++;
    }
    testResults.tests.push('URL Exclusion Logic');

    // Test 6: Full discovery (if environment supports it)
    if (process.env.RUN_INTEGRATION_TESTS === 'true') {
        console.log('\nTest 6: Integration Test - Full Discovery');
        try {
            const agent = new URLDiscoveryAgent({
                discovery: {
                    baseUrl: 'https://www.saucedemo.com',
                    maxDepth: 1,
                    maxPages: 3
                },
                ai: {
                    enabled: false
                }
            });
            
            const results = await agent.discoverUrls();
            
            if (results && results.discoveredUrls && results.discoveredUrls.length > 0) {
                console.log(`✅ PASSED: Full discovery - Found ${results.discoveredUrls.length} URLs`);
                testResults.passed++;
                
                // Save test results
                const outputPath = await agent.saveResults(results, 'test-discovery-results.json');
                console.log(`   📄 Test results saved to: ${path.basename(outputPath)}`);
            } else {
                throw new Error('No URLs discovered');
            }
        } catch (error) {
            console.log('❌ FAILED: Full discovery -', error.message);
            testResults.failed++;
        }
        testResults.tests.push('Full Discovery Integration');
    } else {
        console.log('\nTest 6: Integration Test - SKIPPED (Set RUN_INTEGRATION_TESTS=true to enable)');
    }

    // Test Results Summary
    console.log('\n📊 Test Results Summary');
    console.log('========================');
    console.log(`Total Tests: ${testResults.passed + testResults.failed}`);
    console.log(`Passed: ${testResults.passed}`);
    console.log(`Failed: ${testResults.failed}`);
    console.log(`Success Rate: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(1)}%`);
    
    if (testResults.failed > 0) {
        console.log('\n❌ Some tests failed. Please check the implementation.');
        process.exit(1);
    } else {
        console.log('\n🎉 All tests passed! URL Discovery Agent is ready for use.');
    }
}

// Run tests
if (require.main === module) {
    testURLDiscoveryAgent();
}

module.exports = { testURLDiscoveryAgent };
