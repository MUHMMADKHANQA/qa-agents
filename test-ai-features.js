const OpenAIService = require('./src/utils/openAIService');
const SessionManager = require('./src/utils/sessionManager');
const PageAnalyzer = require('./src/utils/pageAnalyzer');

async function testAIFeatures() {
    try {
        console.log('🚀 Starting AI features test...\n');

        // Initialize services
        const aiService = new OpenAIService({
            model: 'gpt-4',
            temperature: 0.3,
            maxTokens: 2000
        });

        const sessionManager = new SessionManager('config/saucedemo.json');
        
        // Initialize browser
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ headless: true });
        const { context } = await sessionManager.createAuthenticatedContext(browser);
        
        // Test URLs
        const urls = [
            'https://www.saucedemo.com/inventory.html',  // Product listing
            'https://www.saucedemo.com/inventory-item.html?id=4'  // Product detail
        ];

        for (const url of urls) {
            console.log(`\n📄 Testing URL: ${url}`);
            
            // Load the page
            const page = await context.newPage();
            await page.goto(url, { waitUntil: 'networkidle' });

            // Get page content
            const content = await page.evaluate(() => {
                return {
                    title: document.title,
                    h1: Array.from(document.querySelectorAll('h1')).map(h => h.textContent.trim()),
                    mainContent: document.body.innerText,
                    meta: Array.from(document.querySelectorAll('meta')).reduce((acc, meta) => {
                        const name = meta.getAttribute('name') || meta.getAttribute('property');
                        const content = meta.getAttribute('content');
                        if (name && content) {
                            acc[name] = content;
                        }
                        return acc;
                    }, {}),
                    html: document.documentElement.outerHTML
                };
            });

            console.log('\n1️⃣ Testing content analysis...');
            const pageType = PageAnalyzer.determinePageType(url, content);
            console.log(`Page type detected: ${pageType}`);

            const analysis = await aiService.analyzeContent(content.mainContent, pageType);
            console.log('Content analysis:', JSON.stringify(analysis, null, 2));

            console.log('\n2️⃣ Testing metadata enhancement...');
            const enhancedMetadata = await aiService.generateEnhancedMetadata(
                content.mainContent.substring(0, 3000), // Limit content length
                { title: content.title }
            );
            console.log('Enhanced metadata:', JSON.stringify(enhancedMetadata, null, 2));

            // Store the first version for comparison
            const firstVersion = content.mainContent;

            // Simulate a change by adding some content
            const modifiedContent = firstVersion + '\nNew products added to the inventory!';

            console.log('\n3️⃣ Testing change detection...');
            const changeAnalysis = await aiService.compareContent(firstVersion, modifiedContent);
            console.log('Change analysis:', JSON.stringify(changeAnalysis, null, 2));

            await page.close();
        }

        await browser.close();
        console.log('\n✅ AI features test completed successfully!');

    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        process.exit(1);
    }
}

// Run the test
testAIFeatures().catch(console.error);
