#!/usr/bin/env node

const path = require('path');
require('dotenv').config();

const URLDiscoveryAgent = require('../src/agents/urlDiscoveryAgent');
const ConfigLoader = require('../src/utils/configLoader');

/**
 * Generic URL Discovery Demo
 * Works with any website using configuration files
 */
async function runGenericDiscoveryDemo() {
    console.log('🌐 Generic URL Discovery Agent Demo');
    console.log('====================================');

    // Get target website from command line args or environment
    const args = process.argv.slice(2);
    const configName = args.find(arg => arg.startsWith('--config='))?.split('=')[1];
    const targetUrl = args.find(arg => arg.startsWith('--url='))?.split('=')[1];
    
    try {
        let agent;
        let siteName = 'generic-site';

        if (configName) {
            // Use specific configuration file
            console.log(`📋 Loading configuration: ${configName}`);
            const configPath = path.join(process.cwd(), 'config', `${configName}.json`);
            const configLoader = new ConfigLoader(configPath);
            const config = configLoader.getDiscoveryConfig();
            
            agent = new URLDiscoveryAgent(config);
            siteName = configName;
        } else if (targetUrl) {
            // Use target URL with default configuration
            console.log(`🎯 Target URL: ${targetUrl}`);
            agent = new URLDiscoveryAgent({
                baseUrl: targetUrl,
                maxDepth: 2,
                maxPages: 20,
                enableAI: true
            });
            siteName = new URL(targetUrl).hostname.replace(/^www\./, '').split('.')[0];
        } else {
            // Use default configuration
            console.log('📋 Using default configuration');
            agent = new URLDiscoveryAgent();
            siteName = new URL(agent.config.baseUrl).hostname.replace(/^www\./, '').split('.')[0];
        }

        console.log(`🌐 Target Website: ${agent.config.baseUrl}`);
        console.log(`🔍 Max Depth: ${agent.config.maxDepth}, Max Pages: ${agent.config.maxPages}`);
        console.log(`🤖 AI Enhancement: ${agent.config.enableAI ? 'Enabled' : 'Disabled'}`);
        console.log('');

        console.log('Phase 1: Standard URL Discovery');
        console.log('--------------------------------');
        
        // Choose discovery method based on authentication
        let results;
        if (agent.config.authentication && agent.config.authentication.enabled) {
            console.log('🔐 Authentication detected, using authenticated discovery...');
            results = await agent.discoverUrlsWithAuth();
        } else {
            console.log('🔍 Starting standard URL discovery...');
            results = await agent.discoverUrls();
        }
        
        // Save results with website-specific filename (consolidated)
        const outputPath = await agent.saveResults(results);
        
        console.log('');
        console.log('📊 Discovery Results Summary');
        console.log('============================');
        console.log(`🌐 Website: ${results.metadata.baseUrl}`);
        console.log(`🔗 Total URLs Discovered: ${results.statistics.totalDiscovered}`);
        console.log(`📄 Pages Processed: ${results.statistics.totalProcessed}`);
        console.log(`❌ Errors: ${results.statistics.totalErrors}`);
        
        if (results.statistics.totalProcessed > 0) {
            const successRate = ((results.statistics.totalProcessed - results.statistics.totalErrors) / results.statistics.totalProcessed * 100).toFixed(2);
            console.log(`✅ Success Rate: ${successRate}%`);
        }

        // Analyze discovered URLs by type
        if (results.pageAnalysis && results.pageAnalysis.length > 0) {
            console.log('');
            console.log('📂 URLs by Page Type:');
            const pageTypes = {};
            results.pageAnalysis.forEach(page => {
                pageTypes[page.pageType] = (pageTypes[page.pageType] || 0) + 1;
            });
            Object.entries(pageTypes).forEach(([type, count]) => {
                console.log(`   📄 ${type}: ${count} pages`);
            });

            console.log('');
            console.log('🔍 Sample Page Analysis:');
            const sample = results.pageAnalysis[0];
            console.log(`   🌐 URL: ${sample.url}`);
            console.log(`   📝 Title: ${sample.title || 'N/A'}`);
            console.log(`   🏷️ Type: ${sample.pageType}`);
            console.log(`   📋 Has Forms: ${sample.hasForm}`);
            console.log(`   🔗 Interactive Elements: ${sample.interactiveElements?.buttons?.length || 0} buttons, ${sample.interactiveElements?.inputs?.length || 0} inputs`);
        }

        // Show interesting URLs found
        if (results.discoveredUrls && results.discoveredUrls.length > 0) {
            console.log('');
            console.log('🎯 Interesting URLs Discovered:');
            
            const categories = {
                admin: results.discoveredUrls.filter(url => url.includes('admin') || url.includes('dashboard')),
                api: results.discoveredUrls.filter(url => url.includes('/api/') || url.includes('/v1/') || url.includes('/v2/')),
                auth: results.discoveredUrls.filter(url => url.includes('login') || url.includes('register') || url.includes('auth')),
                ecommerce: results.discoveredUrls.filter(url => url.includes('cart') || url.includes('checkout') || url.includes('product') || url.includes('shop')),
                content: results.discoveredUrls.filter(url => url.includes('blog') || url.includes('news') || url.includes('article'))
            };

            Object.entries(categories).forEach(([category, urls]) => {
                if (urls.length > 0) {
                    console.log(`   📂 ${category.toUpperCase()}: ${urls.length} URLs`);
                    urls.slice(0, 3).forEach(url => console.log(`      • ${url}`));
                    if (urls.length > 3) console.log(`      ... and ${urls.length - 3} more`);
                }
            });
        }

        console.log('');
        console.log('💾 Output Files:');
        console.log(`   📄 Discovery results: ${path.basename(outputPath)}`);
        
        console.log('');
        console.log('✅ Generic discovery demo completed successfully!');
        console.log('');
        console.log('💡 Usage Examples:');
        console.log('   # Use specific config file:');
        console.log('   node examples/generic-discovery-demo.js --config=saucedemo');
        console.log('   node examples/generic-discovery-demo.js --config=ecommerce');
        console.log('');
        console.log('   # Use custom URL:');
        console.log('   node examples/generic-discovery-demo.js --url=https://example.com');
        console.log('');
        console.log('   # Override with environment variables:');
        console.log('   BASE_URL=https://mysite.com MAX_PAGES=10 node examples/generic-discovery-demo.js');

    } catch (error) {
        console.error('❌ Demo failed:', error.message);
        console.error('\n📋 Available configurations:');
        console.error('   • saucedemo - Pre-configured for SauceDemo with authentication');
        console.error('   • ecommerce - Generic e-commerce site configuration');
        console.error('   • config - Default generic configuration');
        console.error('\n💡 Try: node examples/generic-discovery-demo.js --config=saucedemo');
        process.exit(1);
    }
}

// Show help if requested
if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log('🌐 Generic URL Discovery Agent Demo');
    console.log('====================================');
    console.log('');
    console.log('Usage:');
    console.log('  node examples/generic-discovery-demo.js [options]');
    console.log('');
    console.log('Options:');
    console.log('  --config=<name>    Use specific configuration file (saucedemo, ecommerce)');
    console.log('  --url=<url>        Discover URLs for specific website');
    console.log('  --help, -h         Show this help message');
    console.log('');
    console.log('Environment Variables:');
    console.log('  BASE_URL           Override target website URL');
    console.log('  MAX_DEPTH          Override maximum crawl depth');
    console.log('  MAX_PAGES          Override maximum pages to process');
    console.log('  AI_ENHANCED_DISCOVERY  Enable/disable AI enhancement (true/false)');
    console.log('  HEADLESS           Run browser in headless mode (true/false)');
    console.log('');
    console.log('Examples:');
    console.log('  # Discover URLs for SauceDemo with authentication:');
    console.log('  node examples/generic-discovery-demo.js --config=saucedemo');
    console.log('');
    console.log('  # Discover URLs for any website:');
    console.log('  node examples/generic-discovery-demo.js --url=https://example.com');
    console.log('');
    console.log('  # Use environment variables:');
    console.log('  BASE_URL=https://mysite.com MAX_PAGES=25 node examples/generic-discovery-demo.js');
    process.exit(0);
}

// Run the demo
if (require.main === module) {
    runGenericDiscoveryDemo();
}

module.exports = { runGenericDiscoveryDemo };
