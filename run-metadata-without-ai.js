#!/usr/bin/env node

const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

async function runMetadataWithoutAI() {
    console.log('⚡ Running URL Metadata Agent WITHOUT AI (Fast Mode)');
    console.log('===================================================\n');

    const agent = new URLMetadataAgent({
        urlsFile: './data/urls/urls.json',
        outputDir: './output/metadata/basic',
        playwright: {
            headless: true,
            viewport: { width: 1280, height: 720 }
        },
        ai: {
            enabled: false,                   // ❌ AI is DISABLED
            model: 'gpt-3.5-turbo',          // Not used when disabled
            temperature: 0.3,                 // Not used when disabled
            maxTokens: 1000                   // Not used when disabled
        }
    });

    try {
        console.log('🚀 Starting basic metadata extraction (no AI)...');
        console.log('📊 Basic Features Only:');
        console.log('   • Page title and meta tags extraction');
        console.log('   • HTML structure analysis');
        console.log('   • Form and navigation detection');
        console.log('   • Content hash generation');
        console.log('   • Change detection');
        console.log('   • Faster processing (no API calls)');
        console.log('');
        
        await agent.processUrls();
        
        console.log('\n🎉 Basic metadata extraction completed!');
        console.log('📁 Check output/metadata/basic/ for results');
        console.log('💡 Run with AI for enhanced analysis and SEO insights');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

runMetadataWithoutAI().catch(console.error); 