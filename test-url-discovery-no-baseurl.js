#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

async function testUrlDiscoveryNoBaseUrl() {
    console.log('🔍 Testing URL Discovery Agent with config missing baseUrl');
    console.log('========================================================\n');

    try {
        // This should fail because the config file doesn't have baseUrl
        const agent = new URLDiscoveryAgent({
            configPath: './config/config-no-baseurl.json'
        });
        
        console.log('❌ This should not reach here - agent should have failed');
        
    } catch (error) {
        console.log('✅ Expected Error Caught:');
        console.log(`   ❌ ${error.message}`);
        console.log('\n💡 To fix this error:');
        console.log('   1. Add baseUrl to your config file:');
        console.log('      "discovery": {');
        console.log('        "baseUrl": "https://your-website.com",');
        console.log('        ...');
        console.log('      }');
        console.log('   2. Or use a valid config file that includes baseUrl');
    }
}

testUrlDiscoveryNoBaseUrl().catch(console.error); 