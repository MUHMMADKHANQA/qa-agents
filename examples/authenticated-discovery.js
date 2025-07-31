#!/usr/bin/env node

const path = require('path');
require('dotenv').config();

const URLDiscoveryAgent = require('../src/agents/urlDiscoveryAgent');

/**
 * Demonstrates URL discovery with authentication on SauceDemo
 */
async function authenticatedDiscovery() {
    console.log('🔐 Authenticated URL Discovery Demo');
    console.log('====================================');
    console.log('Target: SauceDemo.com (with login)');
    console.log('');

    try {
        // Initialize agent with custom configuration for authenticated discovery
        const agent = new URLDiscoveryAgent({
            baseUrl: 'https://www.saucedemo.com',
            maxDepth: 3,
            maxPages: 25,
            enableAI: true,
            authentication: {
                enabled: true,
                loginUrl: 'https://www.saucedemo.com',
                credentials: {
                    username: 'standard_user',
                    password: 'secret_sauce'
                },
                loginSelectors: {
                    usernameField: '#user-name',
                    passwordField: '#password',
                    loginButton: '#login-button'
                },
                successIndicator: '.inventory_list' // Element that appears after successful login
            }
        });

        console.log('🤖 URL Discovery Agent initialized with authentication');
        console.log(`📍 Base URL: ${agent.config.baseUrl}`);
        console.log(`🔍 Max Depth: ${agent.config.maxDepth}, Max Pages: ${agent.config.maxPages}`);
        console.log(`🧠 AI Enhancement: ${agent.config.enableAI ? 'Enabled' : 'Disabled'}`);
        console.log('');

        console.log('Phase 1: Authenticated Discovery');
        console.log('--------------------------------');
        
        // Perform discovery with authentication
        const results = await agent.discoverUrlsWithAuth();
        
        // Save results with timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const outputPath = await agent.saveResults(results, `saucedemo-authenticated-${timestamp}.json`);
        
        console.log('📁 Results saved to:', outputPath);
        console.log('');

        // Display summary
        console.log('📊 Authenticated Discovery Results Summary:');
        console.log('==========================================');
        console.log(`📍 Base URL: ${results.metadata.baseUrl}`);
        console.log(`🔗 Total URLs Discovered: ${results.statistics.totalDiscovered}`);
        console.log(`📄 Pages Processed: ${results.statistics.totalProcessed}`);
        console.log(`❌ Errors: ${results.statistics.totalErrors}`);
        console.log(`✅ Success Rate: ${((results.statistics.totalProcessed - results.statistics.totalErrors) / results.statistics.totalProcessed * 100).toFixed(2)}%`);
        console.log('');

        // Show discovered URL types
        if (results.pageAnalysis && results.pageAnalysis.length > 0) {
            const pageTypes = {};
            results.pageAnalysis.forEach(page => {
                pageTypes[page.pageType] = (pageTypes[page.pageType] || 0) + 1;
            });

            console.log('🗂️ URLs by Type:');
            Object.entries(pageTypes).forEach(([type, count]) => {
                console.log(`   ${type}: ${count} URLs`);
            });
            console.log('');

            // Show depth distribution
            const depthDistribution = {};
            results.discoveredUrls.forEach(url => {
                const depth = url.depth || 0;
                depthDistribution[depth] = (depthDistribution[depth] || 0) + 1;
            });

            console.log('📊 Depth Distribution:');
            Object.entries(depthDistribution).forEach(([depth, count]) => {
                console.log(`   Depth ${depth}: ${count} URLs`);
            });
            console.log('');

            // Show sample page analysis
            console.log('🔍 Sample Page Analysis:');
            const samplePage = results.pageAnalysis[0];
            console.log(`   URL: ${samplePage.url}`);
            console.log(`   Title: ${samplePage.title}`);
            console.log(`   Type: ${samplePage.pageType}`);
            console.log(`   Has Forms: ${samplePage.hasForm}`);
            
            if (samplePage.interactiveElements.buttons.length > 0 || samplePage.interactiveElements.inputs.length > 0) {
                console.log(`   Interactive Elements: ${samplePage.interactiveElements.buttons.length} buttons, ${samplePage.interactiveElements.inputs.length} inputs`);
            }
        }

        console.log('');
        console.log('Phase 2: Flow Analysis Preparation');
        console.log('----------------------------------');
        
        // Analyze URLs for common e-commerce patterns
        const ecommerceUrls = results.discoveredUrls.filter(url => {
            const urlStr = typeof url === 'string' ? url : url.url;
            return urlStr.includes('inventory') || urlStr.includes('cart') || 
                   urlStr.includes('checkout') || urlStr.includes('product');
        });

        console.log(`🛒 E-commerce URLs found: ${ecommerceUrls.length}`);
        if (ecommerceUrls.length > 0) {
            console.log('   Key e-commerce pages:');
            ecommerceUrls.slice(0, 5).forEach(url => {
                const urlStr = typeof url === 'string' ? url : url.url;
                console.log(`   • ${urlStr}`);
            });
        }

        console.log('');
        console.log('📁 Output Files Generated:');
        console.log(`   📊 Authenticated discovery: ${path.basename(outputPath)}`);
        console.log('');
        console.log('✅ Authenticated demo completed successfully!');
        console.log('');
        console.log('Next Steps:');
        console.log('- Review the authenticated discovery results');
        console.log('- Analyze the e-commerce flow patterns discovered');
        console.log('- Use the discovered URLs for user flow analysis (Module 2)');
        console.log('- Generate test cases for the discovered functionality (Module 3)');

    } catch (error) {
        console.error('❌ Error during authenticated discovery:', error.message);
        if (error.stack) {
            console.error('Stack trace:', error.stack);
        }
        process.exit(1);
    }
}

// Run the authenticated discovery demo
if (require.main === module) {
    authenticatedDiscovery().catch(error => {
        console.error('❌ Fatal error:', error.message);
        process.exit(1);
    });
}

module.exports = { authenticatedDiscovery };
