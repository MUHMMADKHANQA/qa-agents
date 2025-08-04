const OpenAIService = require('./src/utils/openAIService');

async function testOpenAIService() {
    console.log('🚀 Starting OpenAI service test...\n');

    try {
        // Initialize service
        const aiService = new OpenAIService();
        
        // Test content
        const testContent = `
            Sauce Labs Backpack
            carry.allTheThings() with the sleek, streamlined Sly Pack that melds uncompromising style with unequaled laptop and tablet protection.
            $29.99
            Add to cart
        `;

        console.log('1️⃣ Testing content analysis...');
        const analysis = await aiService.analyzeContent(testContent, 'product');
        console.log('\nAnalysis result:');
        console.log(JSON.stringify(analysis, null, 2));

        // Test change detection
        console.log('\n2️⃣ Testing change detection...');
        const modifiedContent = testContent + '\nNew color options available!';
        const changes = await aiService.compareContent(testContent, modifiedContent);
        console.log('\nChange detection result:');
        console.log(JSON.stringify(changes, null, 2));

        console.log('\n✅ Test completed successfully!');
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.error('\nFull error:', error);
        process.exit(1);
    }
}

// Run the test
testOpenAIService().catch(console.error);
