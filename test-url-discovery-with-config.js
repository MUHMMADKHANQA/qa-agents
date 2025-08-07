#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

async function testUrlDiscoveryWithConfig() {
    console.log('🔍 Testing URL Discovery Agent with custom config file');
    console.log('====================================================\n');

    try {
        // Test with valid config file
        const agent = new URLDiscoveryAgent({
            configPath: './config/config.json',
            ai: {
                enabled: false, // Override to disable AI for this test
                urlDiscovery: false,
                apiKey: null // No API key needed when AI is disabled
            }
        });
        
        console.log('✅ Agent initialized successfully with custom config');
        console.log(`📍 Base URL: ${agent.config.baseUrl}`);
        console.log(`🔢 Max Depth: ${agent.config.maxDepth}`);
        console.log(`📄 Max Pages: ${agent.config.maxPages}`);
        console.log(`🧠 AI Enabled: ${agent.aiEnabled}`);
        
        console.log('\n🎉 Configuration validation passed!');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testUrlDiscoveryWithConfig().catch(console.error); 