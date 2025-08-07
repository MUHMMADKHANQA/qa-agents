#!/usr/bin/env node

const URLMetadataAgent = require('./src/agents/urlMetadataAgent');
const fs = require('fs').promises;
const path = require('path');

async function testMetadataAIToggle() {
    console.log('🤖 Testing URL Metadata Agent AI Toggle');
    console.log('=======================================\n');

    // Create a small test URLs file
    const testUrls = [
        'https://www.automationexercise.com/',
        'https://www.automationexercise.com/products',
        'https://www.automationexercise.com/view_cart'
    ];

    const testUrlsFile = './data/urls/test-urls.json';
    await fs.writeFile(testUrlsFile, JSON.stringify({ discoveredUrls: testUrls }, null, 2));

    try {
        // Test 1: Without AI
        console.log('✅ Test 1: URL Metadata Agent WITHOUT AI');
        const agentWithoutAI = new URLMetadataAgent({
            urlsFile: testUrlsFile,
            outputDir: './output/metadata/basic-test',
            playwright: {
                headless: true,
                viewport: { width: 1280, height: 720 }
            },
            ai: {
                enabled: false,
                model: 'gpt-3.5-turbo',
                temperature: 0.3,
                maxTokens: 1000
            }
        });

        console.log('🚀 Starting metadata extraction WITHOUT AI...');
        await agentWithoutAI.processUrls();
        console.log('✅ Test 1 completed successfully!');

        // Test 2: With AI (but no API key, so it should gracefully handle the error)
        console.log('\n✅ Test 2: URL Metadata Agent WITH AI (no API key)');
        const agentWithAI = new URLMetadataAgent({
            urlsFile: testUrlsFile,
            outputDir: './output/metadata/ai-test',
            playwright: {
                headless: true,
                viewport: { width: 1280, height: 720 }
            },
            ai: {
                enabled: true,
                model: 'gpt-3.5-turbo',
                temperature: 0.3,
                maxTokens: 1000
                // No API key provided - should gracefully handle this
            }
        });

        console.log('🚀 Starting metadata extraction WITH AI...');
        await agentWithAI.processUrls();
        console.log('✅ Test 2 completed successfully!');

        // Check output files
        console.log('\n📋 Checking output files...');
        
        const withoutAIFiles = await fs.readdir('./output/metadata/basic-test');
        const withAIFiles = await fs.readdir('./output/metadata/ai-test');
        
        console.log(`📄 Files without AI: ${withoutAIFiles.length}`);
        console.log(`📄 Files with AI: ${withAIFiles.length}`);

        // Compare a sample file
        if (withoutAIFiles.length > 0 && withAIFiles.length > 0) {
            const sampleFileWithoutAI = withoutAIFiles[0];
            const sampleFileWithAI = withAIFiles[0];
            
            const withoutAIContent = JSON.parse(await fs.readFile(`./output/metadata/basic-test/${sampleFileWithoutAI}`, 'utf8'));
            const withAIContent = JSON.parse(await fs.readFile(`./output/metadata/ai-test/${sampleFileWithAI}`, 'utf8'));
            
            console.log('\n📊 File Structure Comparison:');
            console.log(`   Without AI: ${Object.keys(withoutAIContent).length} top-level keys`);
            console.log(`   With AI: ${Object.keys(withAIContent).length} top-level keys`);
            
            console.log('\n📋 Without AI keys:', Object.keys(withoutAIContent));
            console.log('📋 With AI keys:', Object.keys(withAIContent));
            
            // Check if AI field exists in with-AI version
            if (withAIContent.ai) {
                console.log('✅ AI field found in with-AI version');
            } else {
                console.log('⚠️ AI field not found in with-AI version (expected if API key missing)');
            }
        }

        console.log('\n🎉 AI toggle test completed successfully!');
        console.log('\n📁 Output directories:');
        console.log('   📄 Without AI: ./output/metadata/basic-test/');
        console.log('   📄 With AI: ./output/metadata/ai-test/');

    } catch (error) {
        console.error('❌ AI toggle test failed:', error.message);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    } finally {
        // Clean up test file
        try {
            await fs.unlink(testUrlsFile);
        } catch (cleanupError) {
            // Ignore cleanup errors
        }
    }
}

// Run the test
testMetadataAIToggle().catch(console.error); 