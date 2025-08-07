#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

async function testUrlDiscoveryWithAI() {
    console.log('🔍 Testing URL Discovery Agent WITH AI Enhancement');
    console.log('================================================\n');

    const agent = new URLDiscoveryAgent({
        configPath: './config/config.json',
        ai: {
            enabled: true,
            urlDiscovery: true,
            model: 'gpt-4',
            temperature: 0.3,
            maxTokens: 2000,
            apiKey: 'your-openai-api-key-here' // Replace with actual API key
        },
        discovery: {
            baseUrl: 'https://magento.softwaretestingboard.com',
            maxDepth: 2,
            maxPages: 20,
            timeout: 30000
        }
    });

    try {
        console.log('🚀 Starting URL discovery with AI enhancement...');
        console.log('📊 AI Features Enabled:');
        console.log('   • AI-powered URL suggestions');
        console.log('   • Pattern-based URL discovery');
        console.log('   • Enhanced coverage analysis');
        console.log('   • Intelligent URL categorization');
        console.log('');
        
        const results = await agent.discoverUrls();
        
        console.log('\n🎉 AI-enhanced URL discovery completed!');
        console.log(`📊 Total URLs discovered: ${results.discoveredUrls.length}`);
        console.log(`📈 Pages processed: ${results.statistics.totalProcessed}`);
        console.log(`❌ Errors encountered: ${results.statistics.totalErrors}`);
        
        // Save results to file
        try {
            const outputPath = await agent.saveResults(results, 'url-discovery-with-ai.json');
            console.log(`💾 Results saved to: ${outputPath}`);
        } catch (saveError) {
            console.error('❌ Error saving results:', saveError.message);
        }
        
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

testUrlDiscoveryWithAI().catch(console.error); 