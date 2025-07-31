#!/usr/bin/env node

const path = require('path');
require('dotenv').config();

const URLDiscoveryAgent = require('../src/agents/urlDiscoveryAgent');

/**
 * Demo: URL Discovery Agent with SauceDemo
 * This demonstrates the complete URL discovery functionality
 */
async function runURLDiscoveryDemo() {
    console.log('🚀 URL Discovery Agent Demo');
    console.log('============================');
    console.log('Target: SauceDemo.com\n');

    try {
        // Initialize the URL Discovery Agent
        const agent = new URLDiscoveryAgent({
            baseUrl: 'https://www.saucedemo.com',
            maxDepth: 2,
            maxPages: 20,
            enableAI: true,
            followExternalLinks: false,
            outputDirectory: './output'
        });

        console.log('Phase 1: Single URL Discovery');
        console.log('------------------------------');
        
        // Discover URLs starting from base URL
        const results = await agent.discoverUrls();
        
        // Save results
        const outputPath = await agent.saveResults(results, 'saucedemo-discovery.json');
        
        // Generate report
        const report = agent.generateReport(results);
        
        console.log('\n📊 Discovery Results Summary:');
        console.log('==============================');
        console.log(`📍 Base URL: ${results.statistics.baseUrl}`);
        console.log(`🔢 Total URLs Discovered: ${results.statistics.totalDiscovered}`);
        console.log(`📄 Pages Processed: ${results.statistics.totalProcessed}`);
        console.log(`❌ Errors: ${results.statistics.totalErrors}`);
        console.log(`📊 Success Rate: ${report.summary.successRate}`);
        
        console.log('\n🏷️ URLs by Type:');
        Object.entries(report.urlsByType).forEach(([type, urls]) => {
            console.log(`   ${type}: ${urls.length} URLs`);
        });
        
        console.log('\n📈 Depth Distribution:');
        Object.entries(report.depthDistribution).forEach(([depth, count]) => {
            console.log(`   Depth ${depth}: ${count} URLs`);
        });

        if (results.pageAnalysis.length > 0) {
            console.log('\n🔍 Sample Page Analysis:');
            const sample = results.pageAnalysis[0];
            console.log(`   URL: ${sample.url}`);
            console.log(`   Title: ${sample.title}`);
            console.log(`   Type: ${sample.pageType}`);
            console.log(`   Has Forms: ${sample.hasForm}`);
            console.log(`   Interactive Elements: ${sample.interactiveElements.buttons.length} buttons, ${sample.interactiveElements.inputs.length} inputs`);
        }

        console.log('\nPhase 2: Multi-URL Discovery');
        console.log('-----------------------------');
        
        // Demonstrate multi-URL discovery with predefined list
        const clientUrls = [
            'https://www.saucedemo.com',
            'https://www.saucedemo.com/inventory.html'
        ];
        
        const agent2 = new URLDiscoveryAgent({
            baseUrl: 'https://www.saucedemo.com',
            maxDepth: 1,
            maxPages: 10,
            enableAI: false // Disable AI for faster demo
        });
        
        const multiResults = await agent2.discoverUrls(clientUrls);
        const multiOutputPath = await agent2.saveResults(multiResults, 'saucedemo-multi-discovery.json');
        
        console.log(`✅ Multi-URL discovery completed: ${multiResults.statistics.totalDiscovered} URLs found`);
        
        console.log('\n📁 Output Files Generated:');
        console.log(`   📄 Single discovery: ${path.basename(outputPath)}`);
        console.log(`   📄 Multi discovery: ${path.basename(multiOutputPath)}`);
        
        console.log('\n🎉 Demo completed successfully!');
        console.log('\nNext Steps:');
        console.log('- Check the output files in the ./output directory');
        console.log('- Review the discovered URLs and their metadata');
        console.log('- Use the discovered URLs for further QA automation modules');

    } catch (error) {
        console.error('\n❌ Demo failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

// Run the demo
if (require.main === module) {
    runURLDiscoveryDemo();
}

module.exports = { runURLDiscoveryDemo };
