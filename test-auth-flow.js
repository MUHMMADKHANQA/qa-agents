#!/usr/bin/env node

const { chromium } = require('playwright');
require('dotenv').config();

/**
 * Simple test to see what happens after SauceDemo authentication
 */
async function testAuthFlow() {
    console.log('🔐 Testing SauceDemo Authentication Flow');
    console.log('==========================================');

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        // Navigate to SauceDemo
        console.log('📍 Navigating to SauceDemo...');
        await page.goto('https://www.saucedemo.com', { waitUntil: 'networkidle' });
        
        console.log('📄 Current URL:', page.url());
        console.log('📄 Page Title:', await page.title());

        // Fill login form
        console.log('🔐 Filling login form...');
        await page.fill('#user-name', 'standard_user');
        await page.fill('#password', 'secret_sauce');
        
        // Click login button
        console.log('🔘 Clicking login button...');
        await page.click('#login-button');
        
        // Wait for navigation
        await page.waitForLoadState('networkidle');
        
        console.log('📍 After login URL:', page.url());
        console.log('📄 After login Title:', await page.title());

        // Check if we're on inventory page
        const inventoryExists = await page.locator('.inventory_list').count() > 0;
        console.log('🛒 Inventory page loaded:', inventoryExists);

        if (inventoryExists) {
            // Extract all links from the inventory page
            console.log('🔗 Extracting links from inventory page...');
            const links = await page.evaluate(() => {
                const anchors = Array.from(document.querySelectorAll('a[href]'));
                return anchors.map(a => ({
                    href: a.href,
                    text: a.textContent.trim(),
                    class: a.className
                }));
            });

            console.log(`📊 Found ${links.length} links:`);
            links.forEach((link, index) => {
                console.log(`   ${index + 1}. ${link.href} - "${link.text}"`);
            });

            // Check for navigation menu
            const menuItems = await page.evaluate(() => {
                const menuSelectors = [
                    '.header_secondary_container',
                    '.bm-menu',
                    'nav',
                    '.menu',
                    '.navigation'
                ];
                
                const items = [];
                menuSelectors.forEach(selector => {
                    const elements = document.querySelectorAll(selector + ' a, ' + selector + ' button');
                    elements.forEach(el => {
                        if (el.textContent.trim()) {
                            items.push({
                                selector: selector,
                                text: el.textContent.trim(),
                                href: el.href || el.onclick?.toString() || 'button'
                            });
                        }
                    });
                });
                return items;
            });

            if (menuItems.length > 0) {
                console.log(`🍔 Found ${menuItems.length} menu items:`);
                menuItems.forEach((item, index) => {
                    console.log(`   ${index + 1}. ${item.text} - ${item.href}`);
                });
            }

            // Check for product links
            const productLinks = await page.evaluate(() => {
                const productSelectors = [
                    '.inventory_item a',
                    '.inventory_item_name',
                    '[data-test*="product"]'
                ];
                
                const products = [];
                productSelectors.forEach(selector => {
                    const elements = document.querySelectorAll(selector);
                    elements.forEach(el => {
                        if (el.href || el.textContent.trim()) {
                            products.push({
                                selector: selector,
                                text: el.textContent.trim(),
                                href: el.href || 'no-href'
                            });
                        }
                    });
                });
                return products;
            });

            if (productLinks.length > 0) {
                console.log(`🛍️ Found ${productLinks.length} product-related links:`);
                productLinks.forEach((item, index) => {
                    console.log(`   ${index + 1}. ${item.text} - ${item.href}`);
                });
            }
        } else {
            console.log('❌ Not on inventory page after login');
            
            // Check what page we're actually on
            const bodyContent = await page.textContent('body');
            console.log('📄 Page content preview:', bodyContent.substring(0, 200) + '...');
        }

        // Wait for user to see the page
        console.log('⏳ Waiting 5 seconds for inspection...');
        await page.waitForTimeout(5000);

    } catch (error) {
        console.error('❌ Error during auth flow test:', error.message);
    } finally {
        await browser.close();
        console.log('✅ Test completed');
    }
}

// Run the test
if (require.main === module) {
    testAuthFlow().catch(console.error);
}

module.exports = { testAuthFlow };
