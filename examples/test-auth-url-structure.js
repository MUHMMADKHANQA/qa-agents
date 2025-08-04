const { chromium } = require('playwright');

async function testWithAuthentication() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        // First login
        await page.goto('https://www.saucedemo.com', { waitUntil: 'networkidle' });
        await page.fill('#user-name', 'standard_user');
        await page.fill('#password', 'secret_sauce');
        await page.click('#login-button');
        
        // Wait for login to complete
        await page.waitForLoadState('networkidle');
        
        // Get the current URL after login
        const inventoryUrl = page.url();
        console.log('Inventory URL after login:', inventoryUrl);
        
        // Click on cart to see its URL
        await page.click('.shopping_cart_link');
        await page.waitForLoadState('networkidle');
        const cartUrl = page.url();
        console.log('Cart URL:', cartUrl);
        
        // Get content details
        const content = await page.content();
        console.log(`Content Length: ${content.length}`);
        console.log('Current URL:', page.url());

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await browser.close();
    }
}

testWithAuthentication().catch(console.error);
