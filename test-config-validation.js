#!/usr/bin/env node

const ConfigLoader = require('./src/utils/configLoader');
const path = require('path');

async function testConfigValidation() {
    console.log('🔍 Testing Configuration Validation');
    console.log('==================================\n');

    // Test 1: Valid config with baseUrl
    console.log('✅ Test 1: Valid config with baseUrl');
    try {
        const validConfig = new ConfigLoader(path.join(process.cwd(), 'config', 'config.json'));
        console.log('   📋 Config loaded successfully');
        console.log(`   🌐 Base URL: ${validConfig.getDiscoveryConfig().baseUrl}`);
    } catch (error) {
        console.error('   ❌ Error:', error.message);
    }

    console.log('\n');

    // Test 2: Invalid config without baseUrl
    console.log('❌ Test 2: Invalid config without baseUrl');
    try {
        // Create a temporary invalid config for testing
        const tempConfigPath = path.join(process.cwd(), 'temp-invalid-config.json');
        const fs = require('fs');
        fs.writeFileSync(tempConfigPath, JSON.stringify({
            "discovery": {
                "maxDepth": 3,
                "maxPages": 50
                // Missing baseUrl
            }
        }));
        
        const invalidConfig = new ConfigLoader(tempConfigPath);
        console.log('   📋 Config loaded successfully');
        
        // Clean up
        fs.unlinkSync(tempConfigPath);
    } catch (error) {
        console.log('   ❌ Expected Error:', error.message);
        
        // Clean up if file exists
        try {
            const fs = require('fs');
            const tempConfigPath = path.join(process.cwd(), 'temp-invalid-config.json');
            if (fs.existsSync(tempConfigPath)) {
                fs.unlinkSync(tempConfigPath);
            }
        } catch (cleanupError) {
            // Ignore cleanup errors
        }
    }

    console.log('\n');

    // Test 3: Test with custom config path
    console.log('🔧 Test 3: Custom config path');
    try {
        const customConfig = new ConfigLoader(path.join(process.cwd(), 'config', 'config.json'));
        console.log('   📋 Custom config loaded successfully');
        console.log(`   🌐 Base URL: ${customConfig.getDiscoveryConfig().baseUrl}`);
        console.log(`   🤖 AI Enabled: ${customConfig.getAIConfig().enabled}`);
    } catch (error) {
        console.error('   ❌ Error:', error.message);
    }

    console.log('\n');

    // Test 4: Test with non-existent config
    console.log('❌ Test 4: Non-existent config file');
    try {
        const nonExistentConfig = new ConfigLoader(path.join(process.cwd(), 'config', 'non-existent.json'));
        console.log('   📋 Config loaded successfully');
    } catch (error) {
        console.error('   ❌ Expected Error:', error.message);
    }

    console.log('\n🎉 Configuration validation tests completed!');
}

testConfigValidation().catch(console.error); 