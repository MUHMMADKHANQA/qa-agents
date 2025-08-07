#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

async function testAuthenticationDiscovery() {
    console.log('🔐 Testing URL Discovery Agent with Authentication');
    console.log('================================================\n');

    try {
        // Test with authentication enabled
        console.log('✅ Test 1: URL Discovery with Authentication');
        const agent = new URLDiscoveryAgent({
            configPath: './config/config.json' // Uses the updated config with auth enabled
        });

        console.log('📋 Configuration loaded:');
        console.log(`   🌐 Base URL: ${agent.config.baseUrl}`);
        console.log(`   🔐 Authentication: ${agent.config.authentication?.enabled ? 'Enabled' : 'Disabled'}`);
        if (agent.config.authentication?.enabled) {
            console.log(`   📧 Username: ${agent.config.authentication.credentials.username}`);
            console.log(`   🔑 Login URL: ${agent.config.authentication.loginUrl}`);
        }

        console.log('\n🚀 Starting URL discovery with authentication...');
        const results = await agent.discoverUrls();

        console.log('\n📊 Discovery Results:');
        console.log(`   📄 Total URLs discovered: ${results.discoveredUrls.length}`);
        console.log(`   🔐 Authenticated pages: ${results.statistics.authenticatedPages}`);
        console.log(`   👤 Guest pages: ${results.statistics.guestPages}`);
        console.log(`   ❌ Errors: ${results.errors.length}`);

        if (results.pageAnalysis && results.pageAnalysis.length > 0) {
            console.log('\n📋 Page Analysis Sample:');
            results.pageAnalysis.slice(0, 3).forEach((page, index) => {
                console.log(`   ${index + 1}. ${page.url}`);
                console.log(`      📄 Type: ${page.pageType}`);
                console.log(`      🔐 Authenticated: ${page.authenticated ? 'Yes' : 'No'}`);
                console.log(`      ⏱️ Load Time: ${page.loadTime}ms`);
            });
        }

        console.log('\n✅ Authentication discovery test completed successfully!');
        return results;

    } catch (error) {
        console.error('❌ Authentication discovery test failed:', error.message);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    }
}

// Run the test
testAuthenticationDiscovery().catch(console.error); 