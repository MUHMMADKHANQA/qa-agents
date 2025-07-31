const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { URL } = require('url');
const ConfigLoader = require('../utils/configLoader');
const DataDeduplicator = require('../utils/dataDeduplicator');

/**
 * CSV URL Agent - Processes URLs from CSV files
 * Part of QA Agents System - Specialized for client-provided URL lists
 */
class CSVUrlAgent {
    constructor(config = {}) {
        // Load configuration
        const configLoader = new ConfigLoader();
        const defaultConfig = configLoader.getDiscoveryConfig();
        const playwrightConfig = configLoader.getPlaywrightConfig();
        const outputConfig = configLoader.getOutputConfig();
        const projectInfo = configLoader.getProjectInfo();

        // Merge configurations
        this.config = {
            ...defaultConfig,
            ...config,
            playwright: { ...playwrightConfig, ...(config.playwright || {}) },
            output: { ...outputConfig, ...(config.output || {}) },
            project: { ...projectInfo, ...(config.project || {}) }
        };

        // Initialize state
        this.csvData = [];
        this.processedUrls = new Set();
        this.urlMetadata = new Map();
        this.errors = [];
        this.browser = null;
        this.context = null;
        this.deduplicator = new DataDeduplicator();
        
        console.log('📋 CSV URL Agent initialized');
        console.log(`📄 Processing mode: CSV URL Analysis`);
    }

    /**
     * Read and parse CSV file
     */
    async readCSVFile(csvFilePath) {
        return new Promise((resolve, reject) => {
            const results = [];
            
            if (!fs.existsSync(csvFilePath)) {
                reject(new Error(`CSV file not found: ${csvFilePath}`));
                return;
            }

            fs.createReadStream(csvFilePath)
                .pipe(csv())
                .on('data', (data) => {
                    // Clean up the data and handle potential formatting issues
                    const cleanData = {};
                    Object.keys(data).forEach(key => {
                        const cleanKey = key.trim();
                        cleanData[cleanKey] = data[key] ? data[key].trim() : '';
                    });
                    
                    // Validate required fields
                    if (cleanData.URLs || cleanData.urls || cleanData.URL || cleanData.url) {
                        const url = cleanData.URLs || cleanData.urls || cleanData.URL || cleanData.url;
                        if (url && url.startsWith('http')) {
                            results.push({
                                url: url,
                                requiresAuth: cleanData.requires_auth === 'true',
                                pageTitle: cleanData.page_title || '',
                                pageDescription: cleanData.page_description || '',
                                pageKeywords: cleanData.page_keywords || '',
                                rawData: cleanData
                            });
                        }
                    }
                })
                .on('end', () => {
                    console.log(`📊 Loaded ${results.length} URLs from CSV file`);
                    resolve(results);
                })
                .on('error', (error) => {
                    reject(error);
                });
        });
    }

    /**
     * Initialize browser and context
     */
    async initialize() {
        try {
            this.browser = await chromium.launch({
                headless: this.config.playwright.headless,
                timeout: this.config.timeout
            });

            this.context = await this.browser.newContext({
                viewport: this.config.playwright.viewport,
                userAgent: this.config.playwright.userAgent
            });

            console.log('🚀 Browser initialized successfully');
            return true;
        } catch (error) {
            console.error('❌ Failed to initialize browser:', error.message);
            this.errors.push({
                type: 'initialization',
                message: error.message,
                timestamp: new Date().toISOString()
            });
            return false;
        }
    }

    /**
     * Perform authentication if required
     */
    async performAuthentication() {
        if (!this.config.authentication || !this.config.authentication.enabled) {
            return true;
        }

        try {
            console.log('🔐 Performing authentication for CSV URL processing...');
            
            const page = await this.context.newPage();
            const auth = this.config.authentication;
            
            // Navigate to login page
            await page.goto(auth.loginUrl || this.config.baseUrl, { 
                waitUntil: 'networkidle',
                timeout: this.config.timeout 
            });

            // Wait for login form
            await page.waitForSelector(auth.loginSelectors.usernameField, { timeout: 10000 });

            // Fill credentials
            await page.fill(auth.loginSelectors.usernameField, auth.credentials.username);
            await page.fill(auth.loginSelectors.passwordField, auth.credentials.password);

            // Submit login
            await page.click(auth.loginSelectors.loginButton);

            // Wait for success
            if (auth.successIndicator) {
                await page.waitForSelector(auth.successIndicator, { timeout: 15000 });
            } else {
                await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15000 });
            }

            console.log('✅ Authentication successful');
            await page.close();
            return true;

        } catch (error) {
            console.error('❌ Authentication failed:', error.message);
            this.errors.push({
                type: 'authentication',
                message: error.message,
                timestamp: new Date().toISOString()
            });
            return false;
        }
    }

    /**
     * Analyze page content and structure
     */
    async analyzePageContent(page, urlData) {
        try {
            const url = urlData.url;
            const analysis = {
                url,
                csvMetadata: {
                    expectedTitle: urlData.pageTitle,
                    expectedDescription: urlData.pageDescription,
                    expectedKeywords: urlData.pageKeywords,
                    requiresAuth: urlData.requiresAuth
                },
                actualContent: {
                    title: await page.title(),
                    description: '',
                    keywords: [],
                    pageType: 'unknown',
                    hasForm: false,
                    hasNavigation: false
                },
                validation: {
                    titleMatches: false,
                    descriptionMatches: false,
                    keywordsMatch: false,
                    accessible: true
                },
                interactiveElements: {
                    buttons: [],
                    inputs: [],
                    forms: []
                },
                loadTime: 0,
                responseCode: 200
            };

            // Get meta description
            try {
                const metaDesc = await page.$eval('meta[name="description"]', el => el.content);
                analysis.actualContent.description = metaDesc || '';
            } catch (e) {
                // No meta description
            }

            // Get meta keywords
            try {
                const metaKeywords = await page.$eval('meta[name="keywords"]', el => el.content);
                if (metaKeywords) {
                    analysis.actualContent.keywords = metaKeywords.split(',').map(k => k.trim());
                }
            } catch (e) {
                // No meta keywords
            }

            // Validate content against CSV expectations
            analysis.validation.titleMatches = this.validateTitle(
                analysis.actualContent.title, 
                analysis.csvMetadata.expectedTitle
            );
            
            analysis.validation.descriptionMatches = this.validateDescription(
                analysis.actualContent.description, 
                analysis.csvMetadata.expectedDescription
            );

            analysis.validation.keywordsMatch = this.validateKeywords(
                analysis.actualContent.keywords, 
                analysis.csvMetadata.expectedKeywords
            );

            // Determine page type
            analysis.actualContent.pageType = this.determinePageType(url, analysis.actualContent.title);

            // Check for forms
            const forms = await page.$$('form');
            analysis.actualContent.hasForm = forms.length > 0;

            // Analyze interactive elements
            analysis.interactiveElements.buttons = await page.$$eval('button, input[type="button"], input[type="submit"]', 
                buttons => buttons.map(btn => ({
                    text: btn.textContent?.trim() || btn.value || '',
                    type: btn.type || 'button',
                    id: btn.id || '',
                    className: btn.className || ''
                }))
            );

            analysis.interactiveElements.inputs = await page.$$eval('input, textarea, select', 
                inputs => inputs.map(input => ({
                    type: input.type || 'text',
                    name: input.name || '',
                    id: input.id || '',
                    placeholder: input.placeholder || '',
                    required: input.required || false
                }))
            );

            analysis.interactiveElements.forms = await page.$$eval('form', 
                forms => forms.map(form => ({
                    action: form.action || '',
                    method: form.method || 'GET',
                    id: form.id || '',
                    inputs: Array.from(form.querySelectorAll('input, textarea, select')).length
                }))
            );

            // Check for navigation
            const navElements = await page.$$('nav, .navigation, .menu, .navbar');
            analysis.actualContent.hasNavigation = navElements.length > 0;

            return analysis;
        } catch (error) {
            console.warn(`⚠️ Error analyzing page content for ${urlData.url}:`, error.message);
            return null;
        }
    }

    /**
     * Validate title against expected value
     */
    validateTitle(actualTitle, expectedTitle) {
        if (!expectedTitle) return true; // No expectation to validate
        
        const actual = actualTitle.toLowerCase().trim();
        const expected = expectedTitle.toLowerCase().trim();
        
        // Exact match or contains
        return actual === expected || actual.includes(expected) || expected.includes(actual);
    }

    /**
     * Validate description against expected value
     */
    validateDescription(actualDescription, expectedDescription) {
        if (!expectedDescription) return true; // No expectation to validate
        
        const actual = actualDescription.toLowerCase().trim();
        const expected = expectedDescription.toLowerCase().trim();
        
        // Check for keyword overlap
        const actualWords = actual.split(/\s+/);
        const expectedWords = expected.split(/\s+/);
        const commonWords = actualWords.filter(word => expectedWords.includes(word));
        
        return commonWords.length > 0 || actual.includes(expected) || expected.includes(actual);
    }

    /**
     * Validate keywords against expected values
     */
    validateKeywords(actualKeywords, expectedKeywords) {
        if (!expectedKeywords) return true; // No expectation to validate
        
        const expected = expectedKeywords.toLowerCase().split(',').map(k => k.trim());
        const actual = actualKeywords.map(k => k.toLowerCase().trim());
        
        // Check if any expected keyword is found
        return expected.some(keyword => 
            actual.some(actualKeyword => 
                actualKeyword.includes(keyword) || keyword.includes(actualKeyword)
            )
        );
    }

    /**
     * Determine page type based on URL and content
     */
    determinePageType(url, title) {
        const urlLower = url.toLowerCase();
        const titleLower = title.toLowerCase();

        if (urlLower.includes('/login') || urlLower.includes('/signin') || titleLower.includes('login')) {
            return 'authentication';
        }
        if (urlLower.includes('/cart') || urlLower.includes('/basket') || titleLower.includes('cart')) {
            return 'shopping-cart';
        }
        if (urlLower.includes('/checkout') || titleLower.includes('checkout')) {
            return 'checkout';
        }
        if (urlLower.includes('/product') || urlLower.includes('/item') || titleLower.includes('product')) {
            return 'product';
        }
        if (urlLower.includes('/inventory') || titleLower.includes('inventory')) {
            return 'inventory';
        }
        if (urlLower.includes('/profile') || urlLower.includes('/account') || titleLower.includes('profile')) {
            return 'profile';
        }
        if (urlLower.includes('/admin') || titleLower.includes('admin')) {
            return 'admin';
        }

        return 'content';
    }

    /**
     * Process all URLs from CSV
     */
    async processCSVUrls(csvFilePath) {
        if (!await this.initialize()) {
            throw new Error('Failed to initialize browser');
        }

        try {
            // Read CSV data
            this.csvData = await this.readCSVFile(csvFilePath);
            
            if (this.csvData.length === 0) {
                throw new Error('No valid URLs found in CSV file');
            }

            // Extract base URL for authentication
            const firstUrl = new URL(this.csvData[0].url);
            this.config.baseUrl = `${firstUrl.protocol}//${firstUrl.hostname}`;

            // Perform authentication if any URL requires it
            const requiresAuth = this.csvData.some(item => item.requiresAuth);
            if (requiresAuth && this.config.authentication && this.config.authentication.enabled) {
                const authenticated = await this.performAuthentication();
                if (!authenticated) {
                    throw new Error('Authentication failed - required for some URLs');
                }
            }

            console.log(`🌐 Processing ${this.csvData.length} URLs from CSV...`);
            
            const results = [];
            let processedCount = 0;

            for (const urlData of this.csvData) {
                const url = urlData.url;
                
                if (this.processedUrls.has(url)) {
                    console.log(`⏭️ Skipping duplicate URL: ${url}`);
                    continue;
                }

                console.log(`🔍 Processing [${processedCount + 1}/${this.csvData.length}]: ${url}`);
                
                const page = await this.context.newPage();
                
                try {
                    const startTime = Date.now();
                    const response = await page.goto(url, { 
                        waitUntil: 'networkidle',
                        timeout: this.config.timeout 
                    });
                    const loadTime = Date.now() - startTime;

                    if (response && response.ok()) {
                        this.processedUrls.add(url);
                        
                        // Analyze page content with CSV metadata
                        const analysis = await this.analyzePageContent(page, urlData);
                        if (analysis) {
                            analysis.loadTime = loadTime;
                            analysis.responseCode = response.status();
                            results.push(analysis);
                        }

                        // Store metadata
                        this.urlMetadata.set(url, {
                            source: 'CSV_FILE',
                            csvData: urlData.rawData,
                            processedAt: new Date().toISOString(),
                            requiresAuth: urlData.requiresAuth
                        });

                        processedCount++;
                        console.log(`   ✅ Successfully processed ${url}`);
                    } else {
                        console.log(`⚠️ Failed to load ${url}: ${response ? response.status() : 'No response'}`);
                        this.errors.push({
                            type: 'http_error',
                            url: url,
                            status: response ? response.status() : 'No response',
                            timestamp: new Date().toISOString()
                        });
                    }
                } catch (error) {
                    console.log(`⚠️ Error processing ${url}: ${error.message}`);
                    this.errors.push({
                        type: 'page_error',
                        url: url,
                        message: error.message,
                        timestamp: new Date().toISOString()
                    });
                } finally {
                    await page.close();
                }
            }

            console.log(`✅ CSV processing complete! Processed ${processedCount} URLs`);
            console.log(`📊 Success: ${results.length}, Errors: ${this.errors.length}`);

            return {
                metadata: {
                    generatedAt: new Date().toISOString(),
                    sourceFile: csvFilePath,
                    baseUrl: this.config.baseUrl,
                    agent: this.config.project.name || 'CSVUrlAgent',
                    version: this.config.project.version || '1.0.0',
                    description: 'CSV URL Analysis Results'
                },
                configuration: {
                    sourceType: 'CSV_FILE',
                    totalUrlsInCSV: this.csvData.length,
                    authenticationUsed: requiresAuth,
                    csvFilePath: csvFilePath
                },
                processedUrls: Array.from(this.processedUrls),
                urlMetadata: Object.fromEntries(this.urlMetadata),
                pageAnalysis: results,
                validation: {
                    totalProcessed: processedCount,
                    totalErrors: this.errors.length,
                    successRate: processedCount > 0 ? ((processedCount - this.errors.length) / processedCount * 100).toFixed(2) + '%' : '0%'
                },
                errors: this.errors
            };

        } finally {
            await this.cleanup();
        }
    }

    /**
     * Save results with consolidated approach
     */
    async saveResults(results, csvFilePath) {
        try {
            // Generate filename based on CSV file name
            const csvFileName = path.basename(csvFilePath, '.csv');
            const domain = results.metadata.baseUrl ? new URL(results.metadata.baseUrl).hostname : 'unknown';
            const filename = `${csvFileName}-${domain}-analysis.json`;

            // Use traditional save for CSV results (separate from discovery results)
            const outputPath = await this.saveResultsTraditional(results, filename);
            
            console.log(`💾 CSV analysis results saved to: ${outputPath}`);
            return outputPath;

        } catch (error) {
            console.error('❌ Failed to save CSV results:', error.message);
            throw error;
        }
    }

    /**
     * Traditional save method for CSV results
     */
    async saveResultsTraditional(results, filename) {
        try {
            if (!fs.existsSync(this.config.output.directory)) {
                fs.mkdirSync(this.config.output.directory, { recursive: true });
            }

            const outputPath = path.join(this.config.output.directory, filename);
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
            
            return outputPath;

        } catch (error) {
            console.error('❌ Failed to save results:', error.message);
            throw error;
        }
    }

    /**
     * Generate validation report
     */
    generateValidationReport(results) {
        const report = {
            summary: {
                totalUrls: results.processedUrls.length,
                successfulAnalyses: results.pageAnalysis.length,
                errors: results.validation.totalErrors,
                successRate: results.validation.successRate
            },
            validation: {
                titleMatches: 0,
                descriptionMatches: 0,
                keywordMatches: 0,
                authenticationRequired: 0
            },
            pageTypes: {},
            issues: []
        };

        // Analyze validation results
        for (const analysis of results.pageAnalysis) {
            if (analysis.validation.titleMatches) report.validation.titleMatches++;
            if (analysis.validation.descriptionMatches) report.validation.descriptionMatches++;
            if (analysis.validation.keywordsMatch) report.validation.keywordMatches++;
            if (analysis.csvMetadata.requiresAuth) report.validation.authenticationRequired++;

            // Group by page type
            const type = analysis.actualContent.pageType;
            if (!report.pageTypes[type]) {
                report.pageTypes[type] = 0;
            }
            report.pageTypes[type]++;

            // Identify issues
            if (!analysis.validation.titleMatches && analysis.csvMetadata.expectedTitle) {
                report.issues.push({
                    url: analysis.url,
                    type: 'title_mismatch',
                    expected: analysis.csvMetadata.expectedTitle,
                    actual: analysis.actualContent.title
                });
            }
        }

        return report;
    }

    /**
     * Cleanup browser resources
     */
    async cleanup() {
        try {
            if (this.context) {
                await this.context.close();
            }
            if (this.browser) {
                await this.browser.close();
            }
            console.log('🧹 Browser cleanup completed');
        } catch (error) {
            console.warn('⚠️ Cleanup warning:', error.message);
        }
    }
}

module.exports = CSVUrlAgent;
