#!/usr/bin/env node

const { chromium } = require('playwright');
require('dotenv').config();

/**
 * Comprehensive test to discover actual functional URLs in SauceDemo
 */
async function discoverSauceDemoUrls() {
    console.log('🔍 Comprehensive SauceDemo URL Discovery');
    console.log('=========================================');

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    
    // Track all discovered URLs
    const discoveredUrls = new Set();
    const functionalUrls = new Set();

    try {
        // Phase 1: Basic discovery
        console.log('\n📍 Phase 1: Basic URL Discovery');
        console.log('----------------------------------');
        
        const page = await context.newPage();
        
        // Test various SauceDemo URLs
        const testUrls = [
            'https://www.saucedemo.com',
            'https://www.saucedemo.com/inventory.html',
            'https://www.saucedemo.com/cart.html',
            'https://www.saucedemo.com/checkout-step-one.html',
            'https://www.saucedemo.com/checkout-step-two.html', 
            'https://www.saucedemo.com/checkout-complete.html',
            'https://www.saucedemo.com/inventory-item.html?id=0',
            'https://www.saucedemo.com/inventory-item.html?id=1',
            'https://www.saucedemo.com/inventory-item.html?id=2',
            'https://www.saucedemo.com/inventory-item.html?id=3',
            'https://www.saucedemo.com/inventory-item.html?id=4',
            'https://www.saucedemo.com/inventory-item.html?id=5'
        ];

        for (const url of testUrls) {
            try {
                console.log(`🔗 Testing: ${url}`);
                const response = await page.goto(url, { 
                    waitUntil: 'networkidle',
                    timeout: 10000 
                });
                
                if (response && response.status() === 200) {
                    console.log(`  ✅ ${url} - ${response.status()}`);
                    functionalUrls.add(url);
                    discoveredUrls.add(url);
                } else {
                    console.log(`  ❌ ${url} - ${response ? response.status() : 'Failed'}`);
                }
            } catch (error) {
                console.log(`  ❌ ${url} - Error: ${error.message}`);
            }
        }

        // Phase 2: Authenticated discovery
        console.log('\n🔐 Phase 2: Authenticated Discovery');
        console.log('------------------------------------');
        
        // Login first
        await page.goto('https://www.saucedemo.com', { waitUntil: 'networkidle' });
        await page.fill('#user-name', 'standard_user');
        await page.fill('#password', 'secret_sauce');
        await page.click('#login-button');
        await page.waitForLoadState('networkidle');
        
        console.log(`✅ Logged in, redirected to: ${page.url()}`);
        discoveredUrls.add(page.url());

        // Test authenticated URLs
        const authenticatedUrls = [
            'https://www.saucedemo.com/inventory.html',
            'https://www.saucedemo.com/cart.html',
            'https://www.saucedemo.com/checkout-step-one.html',
            'https://www.saucedemo.com/checkout-step-two.html',
            'https://www.saucedemo.com/checkout-complete.html'
        ];

        for (const url of authenticatedUrls) {
            try {
                console.log(`🔗 Testing authenticated: ${url}`);
                const response = await page.goto(url, { 
                    waitUntil: 'networkidle',
                    timeout: 10000 
                });
                
                if (response && response.status() === 200) {
                    const title = await page.title();
                    console.log(`  ✅ ${url} - ${response.status()} - "${title}"`);
                    functionalUrls.add(url);
                    discoveredUrls.add(url);
                } else {
                    console.log(`  ❌ ${url} - ${response ? response.status() : 'Failed'}`);
                }
            } catch (error) {
                console.log(`  ❌ ${url} - Error: ${error.message}`);
            }
        }

        // Phase 3: Simulate user flow
        console.log('\n🛒 Phase 3: User Flow Simulation');
        console.log('----------------------------------');
        
        // Go back to inventory
        await page.goto('https://www.saucedemo.com/inventory.html', { waitUntil: 'networkidle' });
        
        // Try to add item to cart and follow the flow
        try {
            // Add first item to cart
            const addToCartButtons = await page.locator('[data-test^="add-to-cart"]').all();
            if (addToCartButtons.length > 0) {
                console.log('🛒 Adding item to cart...');
                await addToCartButtons[0].click();
                await page.waitForTimeout(1000);
                
                // Go to cart
                await page.click('.shopping_cart_link');
                await page.waitForLoadState('networkidle');
                console.log(`✅ Cart page: ${page.url()}`);
                discoveredUrls.add(page.url());
                
                // Proceed to checkout
                const checkoutButton = await page.locator('[data-test="checkout"]');
                if (await checkoutButton.count() > 0) {
                    await checkoutButton.click();
                    await page.waitForLoadState('networkidle');
                    console.log(`✅ Checkout step 1: ${page.url()}`);
                    discoveredUrls.add(page.url());
                    
                    // Fill checkout form
                    await page.fill('[data-test="firstName"]', 'Test');
                    await page.fill('[data-test="lastName"]', 'User');
                    await page.fill('[data-test="postalCode"]', '12345');
                    await page.click('[data-test="continue"]');
                    await page.waitForLoadState('networkidle');
                    console.log(`✅ Checkout step 2: ${page.url()}`);
                    discoveredUrls.add(page.url());
                    
                    // Complete order
                    await page.click('[data-test="finish"]');
                    await page.waitForLoadState('networkidle');
                    console.log(`✅ Order complete: ${page.url()}`);
                    discoveredUrls.add(page.url());
                }
            }
        } catch (error) {
            console.log(`⚠️ User flow simulation error: ${error.message}`);
        }

        // Phase 4: Product detail pages
        console.log('\n📦 Phase 4: Product Detail Discovery');
        console.log('--------------------------------------');
        
        await page.goto('https://www.saucedemo.com/inventory.html', { waitUntil: 'networkidle' });
        
        // Extract product IDs and test their detail pages
        const productLinks = await page.evaluate(() => {
            const links = [];
            // Look for product images that are clickable
            const productImages = document.querySelectorAll('.inventory_item_img');
            productImages.forEach((img, index) => {
                if (img.parentElement && img.parentElement.tagName === 'A') {
                    links.push(img.parentElement.href);
                }
                // Also try common product ID patterns
                for (let i = 0; i < 6; i++) {
                    links.push(`https://www.saucedemo.com/inventory-item.html?id=${i}`);
                }
            });
            return [...new Set(links)]; // Remove duplicates
        });

        for (const productUrl of productLinks) {
            try {
                console.log(`📦 Testing product: ${productUrl}`);
                const response = await page.goto(productUrl, { 
                    waitUntil: 'networkidle',
                    timeout: 10000 
                });
                
                if (response && response.status() === 200) {
                    const title = await page.title();
                    console.log(`  ✅ ${productUrl} - "${title}"`);
                    discoveredUrls.add(productUrl);
                    functionalUrls.add(productUrl);
                } else {
                    console.log(`  ❌ ${productUrl} - ${response ? response.status() : 'Failed'}`);
                }
            } catch (error) {
                console.log(`  ❌ ${productUrl} - Error: ${error.message}`);
            }
        }

        // Summary
        console.log('\n📊 Discovery Summary');
        console.log('====================');
        console.log(`🔗 Total URLs discovered: ${discoveredUrls.size}`);
        console.log(`✅ Functional URLs: ${functionalUrls.size}`);
        
        console.log('\n✅ Functional URLs:');
        Array.from(functionalUrls).sort().forEach((url, index) => {
            console.log(`   ${index + 1}. ${url}`);
        });

        console.log('\n📝 All discovered URLs:');
        Array.from(discoveredUrls).sort().forEach((url, index) => {
            console.log(`   ${index + 1}. ${url}`);
        });

        // Save results
        const results = {
            timestamp: new Date().toISOString(),
            totalDiscovered: discoveredUrls.size,
            functionalUrls: Array.from(functionalUrls).sort(),
            allUrls: Array.from(discoveredUrls).sort(),
            userFlow: {
                login: 'https://www.saucedemo.com',
                inventory: 'https://www.saucedemo.com/inventory.html',
                cart: 'https://www.saucedemo.com/cart.html',
                checkout: [
                    'https://www.saucedemo.com/checkout-step-one.html',
                    'https://www.saucedemo.com/checkout-step-two.html',
                    'https://www.saucedemo.com/checkout-complete.html'
                ]
            }
        };

        const fs = require('fs');
        if (!fs.existsSync('./output')) {
            fs.mkdirSync('./output', { recursive: true });
        }
        
        fs.writeFileSync('./output/saucedemo-comprehensive-discovery.json', JSON.stringify(results, null, 2));
        console.log('\n💾 Results saved to: output/saucedemo-comprehensive-discovery.json');

    } catch (error) {
        console.error('❌ Error during comprehensive discovery:', error.message);
    } finally {
        await browser.close();
        console.log('✅ Comprehensive discovery completed');
    }
}

// Run the comprehensive discovery
if (require.main === module) {
    discoverSauceDemoUrls().catch(console.error);
}

module.exports = { discoverSauceDemoUrls };
