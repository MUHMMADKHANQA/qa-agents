const { chromium } = require('playwright');
const fs = require('fs').promises;
const path = require('path');

/**
 * Session Manager for handling authenticated browser sessions
 */
class SessionManager {
    constructor(config = {}) {
        // Default configuration
        this.config = {
            enabled: false,
            loginUrl: '',
            credentials: {
                username: '',
                password: ''
            },
            loginSelectors: {
                usernameField: '',
                passwordField: '',
                loginButton: ''
            },
            successIndicator: '',
            timeouts: {
                navigation: 30000,
                action: 5000,
                login: 10000
            },
            retryOptions: {
                maxAttempts: 3,
                delayBetweenAttempts: 1000
            },
            extraSteps: [], // Array of additional steps after login
            ...this.loadConfig(config)
        };

        this.logger = this.setupLogger();
    }

    /**
     * Setup logging
     */
    setupLogger() {
        return {
            info: (message) => console.log(`[SessionManager] ℹ️ ${message}`),
            warn: (message) => console.warn(`[SessionManager] ⚠️ ${message}`),
            error: (message) => console.error(`[SessionManager] ❌ ${message}`),
            success: (message) => console.log(`[SessionManager] ✅ ${message}`)
        };
    }

    /**
     * Load configuration from file or object
     */
    loadConfig(config) {
        if (typeof config === 'string') {
            try {
                const configPath = path.resolve(process.cwd(), config);
                const fileContent = require(configPath);
                return fileContent.authentication || {};
            } catch (error) {
                console.warn(`Failed to load config file: ${error.message}`);
                return {};
            }
        }
        return config;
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
            // Check if authentication is enabled
            if (!this.config.enabled) {
                this.logger.warn('Authentication is disabled in configuration');
                return { context, storage: null };
            }

            let loginSuccess = false;
            let lastError;

            // Retry logic for authentication
            for (let attempt = 1; attempt <= this.config.retryOptions.maxAttempts; attempt++) {
                try {
                    // Create a new page for login
                    const page = await context.newPage();
                    
                    // Navigate to login page
                    this.logger.info(`Navigating to login page (attempt ${attempt})`);
                    await page.goto(this.config.loginUrl, { 
                        waitUntil: 'networkidle',
                        timeout: this.config.timeouts.navigation 
                    });

                    // Fill login form
                    this.logger.info('Filling login credentials');
                    await page.fill(this.config.loginSelectors.usernameField, this.config.credentials.username);
                    await page.fill(this.config.loginSelectors.passwordField, this.config.credentials.password);
                    
                    // Click login button and wait for navigation
                    this.logger.info('Submitting login form');
                    await Promise.all([
                        page.waitForNavigation({ 
                            waitUntil: 'networkidle',
                            timeout: this.config.timeouts.navigation 
                        }),
                        page.click(this.config.loginSelectors.loginButton)
                    ]);

                    // Validate login success
                    await this.validateLogin(page);

                    // Execute any additional steps if configured
                    if (this.config.extraSteps.length > 0) {
                        this.logger.info('Executing additional authentication steps');
                        await this.executeExtraSteps(page);
                    }

                    // Store cookies and localStorage
                    this.logger.info('Capturing authentication state');
                    const storage = await this.captureStorageState(context);
                    
                    // Close the login page
                    await page.close();
                    
                    this.logger.success('Authentication successful');
                    loginSuccess = true;
                    return { context, storage };

                } catch (error) {
                    lastError = error;
                    this.logger.warn(`Login attempt ${attempt} failed: ${error.message}`);
                    
                    if (attempt < this.config.retryOptions.maxAttempts) {
                        this.logger.info(`Retrying in ${this.config.retryOptions.delayBetweenAttempts}ms...`);
                        await this.sleep(this.config.retryOptions.delayBetweenAttempts);
                    }
                }
            }

            if (!loginSuccess) {
                await context.close();
                throw new Error(`Authentication failed after ${this.config.retryOptions.maxAttempts} attempts. Last error: ${lastError.message}`);
            }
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
     * Check if URL requires authentication based on configuration
     */
    requiresAuth(url) {
        // If authentication is not enabled, no URLs require auth
        if (!this.config.enabled) {
            return false;
        }

        try {
            const urlObj = new URL(url);
            const loginUrlObj = new URL(this.config.loginUrl);

            // If URL is not from the same domain as login URL, no auth needed
            if (urlObj.hostname !== loginUrlObj.hostname) {
                return false;
            }

            // Check if the URL is the login page itself
            if (urlObj.pathname === loginUrlObj.pathname) {
                return false;
            }

            // By default, assume all other URLs on the same domain need auth
            return true;
        } catch (error) {
            this.logger.warn(`Invalid URL: ${url}`);
            return false;
        }
    }

    /**
     * Validate login success
     */
    async validateLogin(page) {
        try {
            if (this.config.successIndicator) {
                await page.waitForSelector(this.config.successIndicator, { 
                    timeout: this.config.timeouts.login,
                    state: 'attached'
                });
            }

            // Additional validation checks
            const url = page.url();
            if (url === this.config.loginUrl) {
                // Still on login page, check for error messages
                const errors = await page.$$eval('[class*="error"], [class*="alert"], [role="alert"]', 
                    elements => elements.map(el => el.textContent.trim()).filter(text => text.length > 0)
                );
                
                if (errors.length > 0) {
                    throw new Error(`Login failed: ${errors.join(', ')}`);
                }
            }

            return true;
        } catch (error) {
            throw new Error(`Login validation failed: ${error.message}`);
        }
    }

    /**
     * Execute additional authentication steps
     */
    async executeExtraSteps(page) {
        for (const step of this.config.extraSteps) {
            try {
                this.logger.info(`Executing extra step: ${step.name}`);
                
                if (step.waitFor) {
                    await page.waitForSelector(step.waitFor, { 
                        timeout: this.config.timeouts.action 
                    });
                }

                if (step.click) {
                    await page.click(step.click);
                }

                if (step.fill) {
                    await page.fill(step.selector, step.fill);
                }

                if (step.wait) {
                    await page.waitForTimeout(step.wait);
                }
            } catch (error) {
                throw new Error(`Failed to execute step '${step.name}': ${error.message}`);
            }
        }
    }

    /**
     * Sleep for specified duration
     */
    async sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = SessionManager;
