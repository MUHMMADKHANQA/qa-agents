#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

async function testUrlDiscoveryWithoutAI() {
    console.log('🔍 Testing URL Discovery Agent WITHOUT AI (Fast Mode)');
    console.log('====================================================\n');

    const agent = new URLDiscoveryAgent({
        configPath: './config/config.json',
        ai: {
            enabled: false,
            urlDiscovery: false,
            enhanceDiscovery: false
        },
        discovery: {
            baseUrl: 'https://magento.softwaretestingboard.com',
            maxDepth: 2,
            maxPages: 20,
            timeout: 30000
        }
    });

    try {
        console.log('🚀 Starting basic URL discovery (no AI)...');
        console.log('📊 Basic Features Only:');
        console.log('   • Link crawling and extraction');
        console.log('   • Page content analysis');
        console.log('   • URL normalization and deduplication');
        console.log('   • Faster processing (no API calls)');
        console.log('   • No OpenAI costs');
        console.log('');
        
        const results = await agent.discoverUrls();
        
        console.log('\n🎉 Basic URL discovery completed!');
        console.log(`📊 Total URLs discovered: ${results.discoveredUrls.length}`);
        console.log(`📈 Pages processed: ${results.statistics.totalProcessed}`);
        console.log(`❌ Errors encountered: ${results.statistics.totalErrors}`);
        
        // Save results to file
        try {
            const outputPath = await agent.saveResults(results, 'url-discovery-basic.json');
            console.log(`💾 Results saved to: ${outputPath}`);
        } catch (saveError) {
            console.error('❌ Error saving results:', saveError.message);
        }
        
        console.log('💡 Run with AI for enhanced discovery and suggestions');
        
        // Show sample results
        if (results.discoveredUrls.length > 0) {
            console.log('\n📋 Sample discovered URLs:');
            results.discoveredUrls.slice(0, 5).forEach((url, index) => {
                const metadata = results.urlMetadata[url];
                const pageType = metadata ? metadata.linkText || 'unknown' : 'unknown';
                console.log(`   ${index + 1}. ${url} (${pageType})`);
            });
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testUrlDiscoveryWithoutAI().catch(console.error); 