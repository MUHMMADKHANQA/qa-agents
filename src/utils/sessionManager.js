const { chromium } = require('playwright');

/**
 * Session Manager for handling authenticated browser sessions
 */
class SessionManager {
    constructor(config = {}) {
        this.config = {
            credentials: {
                username: 'standard_user',
                password: 'secret_sauce'
            },
            loginUrl: 'https://www.saucedemo.com',
            selectors: {
                username: '#user-name',
                password: '#password',
                loginButton: '#login-button'
            },
            successIndicator: '.inventory_list',
            ...config
        };
    }

    /**
     * Create an authenticated browser context
     */
    async createAuthenticatedContext(browser) {
        const context = await browser.newContext({
            viewport: { width: 1280, height: 720 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        });

        try {
            // Create a new page for login
            const page = await context.newPage();
            
            // Navigate to login page
            await page.goto(this.config.loginUrl, { waitUntil: 'networkidle' });

            // Fill login form
            await page.fill(this.config.selectors.username, this.config.credentials.username);
            await page.fill(this.config.selectors.password, this.config.credentials.password);
            
            // Click login button and wait for navigation
            await Promise.all([
                page.waitForNavigation({ waitUntil: 'networkidle' }),
                page.click(this.config.selectors.loginButton)
            ]);

            // Verify successful login
            await page.waitForSelector(this.config.successIndicator, { timeout: 5000 });

            // Store cookies and localStorage for future use
            const storage = await this.captureStorageState(context);
            
            // Close the login page
            await page.close();

            return { context, storage };
        } catch (error) {
            await context.close();
            throw new Error(`Authentication failed: ${error.message}`);
        }
    }

    /**
     * Capture authentication state
     */
    async captureStorageState(context) {
        return {
            cookies: await context.cookies(),
            localStorage: await context.pages()[0].evaluate(() => {
                const data = {};
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    data[key] = localStorage.getItem(key);
                }
                return data;
            })
        };
    }

    /**
     * Apply stored authentication state to a context
     */
    async applyStorageState(context, storage) {
        if (!storage) return;

        // Set cookies
        if (storage.cookies) {
            await context.addCookies(storage.cookies);
        }

        // Set localStorage
        if (storage.localStorage) {
            const page = await context.newPage();
            await page.goto(this.config.loginUrl);
            await page.evaluate(state => {
                for (const [key, value] of Object.entries(state)) {
                    localStorage.setItem(key, value);
                }
            }, storage.localStorage);
            await page.close();
        }
    }

    /**
     * Check if URL requires authentication
     */
    requiresAuth(url) {
        // Add your logic to determine if a URL needs authentication
        return url.includes('inventory.html') || 
               url.includes('cart.html') ||
               url.includes('checkout') ||
               url.includes('item.html');
    }
}

module.exports = SessionManager;
