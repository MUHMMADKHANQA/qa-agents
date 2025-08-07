#!/usr/bin/env node

const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

async function runMetadataWithAI() {
    console.log('🤖 Running URL Metadata Agent WITH AI Enhancement');
    console.log('================================================\n');

    const agent = new URLMetadataAgent({
        urlsFile: './data/urls/urls.json',
        outputDir: './output/metadata/ai',
        playwright: {
            headless: true,
            viewport: { width: 1280, height: 720 }
        },
        ai: {
            enabled: true,                    // ✅ AI is ENABLED
            model: 'gpt-3.5-turbo',          // Use cost-effective model
            temperature: 0.3,                 // Balanced creativity
            maxTokens: 1000                   // Reasonable token limit
        }
    });

    try {
        console.log('🚀 Starting metadata extraction with AI enhancement...');
        console.log('📊 AI Features Enabled:');
        console.log('   • Content analysis and categorization');
        console.log('   • SEO optimization recommendations');
        console.log('   • Quality scoring and assessment');
        console.log('   • Enhanced metadata generation');
        console.log('   • Entity extraction and keyword analysis');
        console.log('');
        
        await agent.processUrls();
        
        console.log('\n🎉 AI-enhanced metadata extraction completed!');
        console.log('📁 Check output/metadata/ai/ for results');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

runMetadataWithAI().catch(console.error); 