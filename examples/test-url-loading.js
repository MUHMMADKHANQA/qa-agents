const { chromium } = require('playwright');

async function testUrlLoading() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        // Test URLs
        const urls = [
            'https://www.saucedemo.com',
            'https://www.saucedemo.com/inventory.html',
            'https://www.saucedemo.com/cart.html'
        ];

        for (const url of urls) {
            console.log(`Testing URL: ${url}`);
            
            const response = await page.goto(url, { 
                waitUntil: 'networkidle',
                timeout: 30000 
            });

            // Wait for load states
            await Promise.all([
                page.waitForLoadState('load'),
                page.waitForLoadState('networkidle'),
                page.waitForLoadState('domcontentloaded')
            ]);

            // Additional wait for dynamic content
            await page.waitForTimeout(2000);

            const status = response.status();
            const content = await page.content();
            
            console.log(`Status: ${status}`);
            console.log(`Content Length: ${content.length}`);
            console.log('---');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
}

testUrlLoading().catch(console.error);
