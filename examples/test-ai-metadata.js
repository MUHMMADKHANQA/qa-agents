const URLMetadataAgent = require('../src/agents/urlMetadataAgent');
const path = require('path');
const fs = require('fs').promises;

async function testAIMetadata() {
    const outputDir = path.join(process.cwd(), 'output', 'metadata');
    
    // Create agent with AI enabled
    const agent = new URLMetadataAgent({
        outputDir,
        ai: {
            enabled: true,
            model: 'gpt-4',
            temperature: 0.3,
            maxTokens: 2000
        }
    });

    try {
        // Test with saucedemo.com login page
        const testUrl = 'https://www.saucedemo.com';
        
        // Initialize the browser
        await agent.initialize();
        
        // Process the URL
        await agent.processUrl(testUrl);
        
        // Check the output file
        const filename = agent.getMetadataFilename(testUrl);
        const outputPath = path.join(agent.config.outputDir, filename);
        
        try {
            // Read the file directly
            const fileContent = await fs.readFile(outputPath, 'utf8');
            const metadata = JSON.parse(fileContent);
            
            console.log(`\nMetadata file saved to: ${outputPath}`);
            
            // Verify AI-enhanced metadata exists
            if (metadata.ai?.enhancedMetadata && metadata.ai?.contentAnalysis) {
                console.log('✅ AI-enhanced metadata found in output');
                console.log('\nAI Analysis Summary:');
                console.log('- Content Type:', metadata.ai.contentAnalysis.type);
                console.log('- Quality Score:', metadata.ai.enhancedMetadata.qualityScore);
                console.log('- Category:', metadata.ai.enhancedMetadata.category);
                console.log('\nEnhanced Keywords:', metadata.ai.enhancedMetadata.keywords.join(', '));
            } else {
                console.error('❌ No AI-enhanced metadata found in output');
            }
            
            // Verify basic metadata
            console.log('\nBasic metadata verification:');
            console.log('- Title:', metadata.title ? '✅' : '❌');
            console.log('- Meta tags:', Object.keys(metadata.meta || {}).length > 0 ? '✅' : '❌');
            console.log('- Headers:', metadata.structure?.headers && Object.keys(metadata.structure.headers).length > 0 ? '✅' : '❌');
            console.log('- Lists:', metadata.structure?.lists && (metadata.structure.lists.ordered.length > 0 || metadata.structure.lists.unordered.length > 0) ? '✅' : '❌');
            
            // Verify hash generation
            console.log('\nHash verification:');
            console.log('- Hash present:', metadata.hash ? '✅' : '❌');
        } catch (error) {
            console.error(`❌ Error reading metadata file: ${error.message}`);
            throw error;
        }
        
    } catch (error) {
        console.error('Test failed:', error);
    } finally {
        await agent.cleanup();
    }
}

testAIMetadata().catch(console.error);
