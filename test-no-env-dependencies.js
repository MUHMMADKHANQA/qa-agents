#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');
const URLMetadataAgent = require('./src/agents/urlMetadataAgent');
const FlowDiscoveryAgent = require('./src/agents/flowDiscoveryAgent');
const OpenAIService = require('./src/utils/openAIService');

async function testNoEnvDependencies() {
    console.log('🔍 Testing All Agents Without Environment Variables');
    console.log('==================================================\n');

    const testResults = {
        passed: 0,
        failed: 0,
        tests: []
    };

    // Test 1: URL Discovery Agent without AI
    console.log('✅ Test 1: URL Discovery Agent (No AI)');
    try {
        const agent = new URLDiscoveryAgent({
            discovery: {
                baseUrl: 'https://magento.softwaretestingboard.com',
                maxDepth: 1,
                maxPages: 5
            },
            ai: {
                enabled: false,
                urlDiscovery: false,
                apiKey: null
            }
        });
        
        console.log('   📋 Agent initialized successfully');
        console.log(`   🌐 Base URL: ${agent.config.baseUrl}`);
        console.log(`   🧠 AI Enabled: ${agent.aiEnabled}`);
        testResults.passed++;
    } catch (error) {
        console.log('   ❌ Failed:', error.message);
        testResults.failed++;
    }
    testResults.tests.push('URL Discovery Agent (No AI)');

    // Test 2: URL Discovery Agent with AI (should fail without API key)
    console.log('\n❌ Test 2: URL Discovery Agent (With AI, No API Key)');
    try {
        const agent = new URLDiscoveryAgent({
            discovery: {
                baseUrl: 'https://magento.softwaretestingboard.com',
                maxDepth: 1,
                maxPages: 5
            },
            ai: {
                enabled: true,
                urlDiscovery: true,
                apiKey: null // This should cause an error
            }
        });
        
        console.log('   ❌ Should have failed - API key is null');
        testResults.failed++;
    } catch (error) {
        console.log('   ✅ Expected error caught:', error.message);
        testResults.passed++;
    }
    testResults.tests.push('URL Discovery Agent (With AI, No API Key)');

    // Test 3: URL Metadata Agent
    console.log('\n✅ Test 3: URL Metadata Agent');
    try {
        const agent = new URLMetadataAgent({
            urlsFile: './data/urls/urls.json',
            outputDir: './output/metadata-test',
            playwright: { headless: true },
            ai: { 
                enabled: false,
                apiKey: null
            }
        });
        
        console.log('   📋 Agent initialized successfully');
        console.log(`   📄 URLs File: ${agent.config.urlsFile}`);
        console.log(`   📁 Output Dir: ${agent.config.outputDir}`);
        testResults.passed++;
    } catch (error) {
        console.log('   ❌ Failed:', error.message);
        testResults.failed++;
    }
    testResults.tests.push('URL Metadata Agent');

    // Test 4: Flow Discovery Agent
    console.log('\n✅ Test 4: Flow Discovery Agent');
    try {
        const agent = new FlowDiscoveryAgent({
            metadataDir: './output/metadata-basic',
            flowsDir: './data/flows',
            outputFormat: 'json',
            ai: { 
                enabled: false,
                apiKey: null
            }
        });
        
        console.log('   📋 Agent initialized successfully');
        console.log(`   📁 Metadata Dir: ${agent.config.metadataDir}`);
        console.log(`   📁 Flows Dir: ${agent.config.flowsDir}`);
        testResults.passed++;
    } catch (error) {
        console.log('   ❌ Failed:', error.message);
        testResults.failed++;
    }
    testResults.tests.push('Flow Discovery Agent');

    // Test 5: OpenAI Service with API key
    console.log('\n✅ Test 5: OpenAI Service (With API Key)');
    try {
        const service = new OpenAIService({
            apiKey: 'test-api-key-for-validation',
            model: 'gpt-3.5-turbo',
            temperature: 0.3
        });
        
        console.log('   📋 Service initialized successfully');
        console.log(`   🤖 Model: ${service.config.model}`);
        testResults.passed++;
    } catch (error) {
        console.log('   ❌ Failed:', error.message);
        testResults.failed++;
    }
    testResults.tests.push('OpenAI Service (With API Key)');

    // Test 6: OpenAI Service without API key (should fail)
    console.log('\n❌ Test 6: OpenAI Service (No API Key)');
    try {
        const service = new OpenAIService({
            model: 'gpt-3.5-turbo',
            temperature: 0.3
            // No apiKey - should cause error
        });
        
        console.log('   ❌ Should have failed - no API key provided');
        testResults.failed++;
    } catch (error) {
        console.log('   ✅ Expected error caught:', error.message);
        testResults.passed++;
    }
    testResults.tests.push('OpenAI Service (No API Key)');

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
        console.log('\n🎉 All tests passed! All agents work without environment variables.');
        console.log('✅ Configuration is now project-specific and in config files.');
    }
}

testNoEnvDependencies().catch(console.error); 