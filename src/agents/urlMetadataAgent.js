const { chromium } = require('playwright');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const SessionManager = require('../utils/sessionManager');
const OpenAIService = require('../utils/openAIService');
const PageAnalyzer = require('../utils/pageAnalyzer');

/**
 * URL Metadata Agent - Extracts and monitors webpage metadata
 * Uses AI to enhance metadata extraction and change detection
 */
class URLMetadataAgent {
    constructor(config = {}) {
        this.config = {
            urlsFile: path.join(process.cwd(), 'data', 'urls', 'urls.json'),
            outputDir: path.join(process.cwd(), 'output', 'metadata'),
            playwright: {
                headless: true,
                viewport: { width: 1280, height: 720 },
                userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                timeout: 30000
            },
            ai: {
                enabled: true,
                model: 'gpt-3.5-turbo', // Use a less token-intensive model
                temperature: 0.3,
                maxTokens: 1000
            },
            batchSize: 3, // Process 3 URLs at a time to avoid overwhelming
            ...config
        };

        this.browser = null;
        this.context = null;
        this.authContext = null;
        this.sessionManager = new SessionManager(config.auth);
        
        // Initialize AI service only if AI is enabled and API key is provided
        if (this.config.ai?.enabled && this.config.ai?.apiKey) {
            this.aiService = new OpenAIService(this.config.ai);
        } else {
            this.aiService = null;
        }
        
        this.changedPages = new Set();
        this.errors = [];
    }

    /**
     * Initialize browser and context
     */
    async initialize() {
        try {
            this.browser = await chromium.launch({
                headless: this.config.playwright.headless
            });

            // Create normal context for non-authenticated pages
            this.context = await this.browser.newContext({
                viewport: this.config.playwright.viewport,
                userAgent: this.config.playwright.userAgent
            });

            // Create authenticated context for protected pages
            try {
                const { context } = await this.sessionManager.createAuthenticatedContext(this.browser);
                this.authContext = context;
                console.log('🔐 Authentication successful');
            } catch (authError) {
                console.warn('⚠️ Authentication failed:', authError.message);
                this.authContext = null;
            }

            // Create output directory if it doesn't exist
            await fs.mkdir(this.config.outputDir, { recursive: true });
            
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
     * Read URLs from JSON file
     */
    async readUrlsFromJson() {
        try {
            const fileContent = await fs.readFile(this.config.urlsFile, 'utf8');
            const data = JSON.parse(fileContent);
            
            // Extract URLs from the discoveredUrls array
            if (data.discoveredUrls && Array.isArray(data.discoveredUrls)) {
                return data.discoveredUrls;
            }
            
            // Fallback: if discoveredUrls is not found, return empty array
            console.warn('⚠️ No discoveredUrls array found in JSON file');
            return [];
        } catch (error) {
            console.error('❌ Error reading JSON file:', error.message);
            throw new Error(`Failed to read URLs from JSON file: ${error.message}`);
        }
    }

    /**
     * Generate slug from URL for file naming
     */
    generateSlug(url) {
        if (!url || typeof url !== 'string') {
            return 'unknown-url';
        }
        return url
            .replace(/^https?:\/\//, '')
            .replace(/[^\w\s-]/g, '-')
            .replace(/[-\s]+/g, '-')
            .toLowerCase();
    }

    /**
     * Get the filename for storing metadata
     */
    getMetadataFilename(url) {
        // Create a safe filename from URL
        const urlObj = new URL(url);
        const safeFilename = `${urlObj.hostname}${urlObj.pathname.replace(/\//g, '_')}${urlObj.search.replace(/[?&=]/g, '_')}`;
        return `${safeFilename}.json`;
    }

    /**
     * Save metadata to file
     */
    async saveMetadata(url, metadata) {
        try {
            // Create metadata directory if it doesn't exist
            await fs.mkdir(this.config.outputDir, { recursive: true });

            const filename = this.getMetadataFilename(url);
            const filePath = path.join(this.config.outputDir, filename);

            // Add timestamp and URL to metadata
            const metadataToSave = {
                url,
                timestamp: new Date().toISOString(),
                ...metadata
            };

            await fs.writeFile(filePath, JSON.stringify(metadataToSave, null, 2));
            return filePath;
        } catch (error) {
            throw new Error(`Failed to save metadata: ${error.message}`);
        }
    }

    /**
     * Load previous metadata if exists
     */
    async loadPreviousMetadata(url) {
        try {
            const filename = this.getMetadataFilename(url);
            const filePath = path.join(this.config.outputDir, filename);
            
            const data = await fs.readFile(filePath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            // Return null if file doesn't exist or can't be parsed
            return null;
        }
    }

    /**
     * Extract metadata from a page with AI enhancement
     */
    async extractMetadata(page) {
        const url = page.url();
        const previousMetadata = await this.loadPreviousMetadata(url);

        const basicMetadata = {
            url,
            title: await page.title(),
            meta: await this.extractMetaTags(page),
            structure: {
                headers: await this.extractHeaders(page),
                lists: await this.extractLists(page),
                tables: await this.extractTables(page),
                forms: await this.extractForms(page),
                buttons: await this.extractButtons(page),
                navigation: await this.extractNavigation(page),
                dom: await this.extractDOMStructure(page)
            },
            contentTags: await this.extractContentTags(page),
            authentication: await this.detectLoginForm(page)
        };

        if (this.config.ai.enabled && this.aiService) {
            try {
                const aiEnhancedMetadata = await this.aiService.enhanceMetadata(basicMetadata);
                return {
                    ...basicMetadata,
                    ai: aiEnhancedMetadata
                };
            } catch (error) {
                console.warn('⚠️ AI enhancement failed:', error.message);
                return basicMetadata;
            }
        }

        return basicMetadata;
    }

    /**
     * Extract meta tags
     */
    async extractMetaTags(page) {
        return page.evaluate(() => {
            const meta = {};
            document.querySelectorAll('meta').forEach(tag => {
                const name = tag.getAttribute('name') || tag.getAttribute('property');
                const content = tag.getAttribute('content');
                if (name && content) {
                    meta[name] = content;
                }
            });
            return meta;
        });
    }

    /**
     * Detect login form or redirect
     */
    async detectLoginForm(page) {
        return page.evaluate(() => {
            const hasLoginForm = document.querySelector('form') !== null &&
                (document.querySelector('input[type="password"]') !== null ||
                document.querySelector('[id*="login" i], [class*="login" i], [id*="signin" i], [class*="signin" i]') !== null);
            
            const hasLoginRedirect = Array.from(document.querySelectorAll('a')).some(a => 
                a.textContent.toLowerCase().includes('login') || 
                a.textContent.toLowerCase().includes('sign in'));

            return {
                hasLoginForm,
                hasLoginRedirect
            };
        });
    }

    /**
     * Extract all header tags
     */
    async extractHeaders(page) {
        return page.evaluate(() => {
            const headers = {};
            ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].forEach(tag => {
                headers[tag] = Array.from(document.querySelectorAll(tag)).map(h => h.textContent.trim());
            });
            return headers;
        });
    }

    /**
     * Extract lists
     */
    async extractLists(page) {
        return page.evaluate(() => {
            const lists = {
                ordered: Array.from(document.querySelectorAll('ol')).map(ol => ({
                    items: Array.from(ol.querySelectorAll('li')).map(li => li.textContent.trim())
                })),
                unordered: Array.from(document.querySelectorAll('ul')).map(ul => ({
                    items: Array.from(ul.querySelectorAll('li')).map(li => li.textContent.trim())
                }))
            };
            return lists;
        });
    }

    /**
     * Extract tables
     */
    async extractTables(page) {
        return page.evaluate(() => {
            return Array.from(document.querySelectorAll('table')).map(table => ({
                headers: Array.from(table.querySelectorAll('th')).map(th => th.textContent.trim()),
                rowCount: table.querySelectorAll('tr').length
            }));
        });
    }

    /**
     * Extract forms
     */
    async extractForms(page) {
        return page.evaluate(() => {
            return Array.from(document.querySelectorAll('form')).map(form => ({
                id: form.id,
                action: form.action,
                method: form.method,
                fields: Array.from(form.querySelectorAll('input, select, textarea')).map(field => ({
                    type: field.type || field.tagName.toLowerCase(),
                    name: field.name,
                    id: field.id,
                    required: field.required
                }))
            }));
        });
    }

    /**
     * Extract buttons
     */
    async extractButtons(page) {
        return page.evaluate(() => {
            return Array.from(document.querySelectorAll('button, input[type="button"], input[type="submit"], .button, [role="button"]'))
                .map(btn => ({
                    type: btn.tagName.toLowerCase(),
                    text: btn.textContent.trim() || btn.value,
                    role: btn.getAttribute('role')
                }));
        });
    }

    /**
     * Extract navigation elements
     */
    async extractNavigation(page) {
        return page.evaluate(() => {
            const nav = {
                breadcrumbs: Array.from(document.querySelectorAll('[aria-label*="breadcrumb" i], .breadcrumb, .breadcrumbs'))
                    .map(b => Array.from(b.querySelectorAll('a')).map(a => ({
                        text: a.textContent.trim(),
                        href: a.href
                    }))),
                menus: Array.from(document.querySelectorAll('nav, [role="navigation"]'))
                    .map(menu => ({
                        items: Array.from(menu.querySelectorAll('a')).map(a => ({
                            text: a.textContent.trim(),
                            href: a.href
                        }))
                    })),
                links: Array.from(document.querySelectorAll('a[href]:not([href^="#"])')).map(a => ({
                    text: a.textContent.trim(),
                    href: a.href
                }))
            };
            return nav;
        });
    }

    /**
     * Extract simplified DOM structure
     */
    async extractDOMStructure(page) {
        return page.evaluate(() => {
            function simplifyNode(node, depth = 0) {
                if (depth > 5) return null; // Limit depth to prevent huge structures
                
                if (node.nodeType === Node.TEXT_NODE) {
                    const text = node.textContent.trim();
                    return text ? { type: '#text', content: text } : null;
                }

                if (node.nodeType === Node.ELEMENT_NODE) {
                    const element = {
                        tag: node.tagName.toLowerCase(),
                        role: node.getAttribute('role'),
                        children: []
                    };

                    for (const child of node.childNodes) {
                        const simplified = simplifyNode(child, depth + 1);
                        if (simplified) element.children.push(simplified);
                    }

                    return element;
                }

                return null;
            }

            return simplifyNode(document.body);
        });
    }

    /**
     * Extract content tags and dynamic elements
     */
    async extractContentTags(page) {
        return page.evaluate(() => {
            const tags = {
                keywords: Array.from(document.querySelectorAll('[data-keyword], [class*="keyword"], [class*="tag"]'))
                    .map(el => el.textContent.trim()),
                dynamic: {
                    charts: document.querySelectorAll('[class*="chart"], [class*="graph"], canvas').length > 0,
                    maps: document.querySelectorAll('[class*="map"], iframe[src*="map"]').length > 0,
                    carousels: document.querySelectorAll('[class*="carousel"], [class*="slider"], [role="slider"]').length > 0
                }
            };
            return tags;
        });
    }

    /**
     * Generate hash of metadata content, excluding dynamic elements
     */
    generateHash(metadata) {
        // Create a stable version of metadata without dynamic content
        const stableMetadata = {
            url: metadata.url || '',
            title: metadata.title || '',
            meta: {
                ...(metadata.meta || {}),
                // Remove potentially dynamic meta tags
                viewport: undefined,
                'csrf-token': undefined,
                'request-id': undefined
            },
            structure: {
                headers: metadata.structure?.headers || {},
                lists: metadata.structure?.lists || { ordered: [], unordered: [] },
                tables: metadata.structure?.tables || [],
                forms: (metadata.structure?.forms || []).map(form => ({
                    ...form,
                    // Remove dynamic form attributes
                    action: (form.action || '').replace(/\?.*$/, ''), // Remove query params
                    fields: (form.fields || []).map(field => ({
                        type: field.type || '',
                        name: field.name || '',
                        required: field.required || false
                    }))
                })),
                buttons: (metadata.structure?.buttons || []).map(btn => ({
                    type: btn.type || '',
                    text: btn.text || ''
                })),
                navigation: {
                    breadcrumbs: (metadata.structure?.navigation?.breadcrumbs || []).map(b => ({
                        text: b.text || '',
                        href: (b.href || '').replace(/\?.*$/, '') // Remove query params
                    })),
                    menus: (metadata.structure?.navigation?.menus || []).map(menu => ({
                        items: (menu.items || []).map(item => ({
                            text: item.text || '',
                            href: (item.href || '').replace(/\?.*$/, '') // Remove query params
                        }))
                    })),
                    links: (metadata.structure?.navigation?.links || []).map(link => ({
                        text: link.text || '',
                        href: (link.href || '').replace(/\?.*$/, '') // Remove query params
                    }))
                }
            },
            contentTags: {
                keywords: metadata.contentTags?.keywords || [],
                dynamic: metadata.contentTags?.dynamic || []
            }
        };

        // Remove any empty arrays or objects
        const cleanMetadata = JSON.parse(JSON.stringify(stableMetadata, (key, value) => {
            if (Array.isArray(value) && value.length === 0) return undefined;
            if (value && typeof value === 'object' && Object.keys(value).length === 0) return undefined;
            return value;
        }));

        return crypto
            .createHash('sha256')
            .update(JSON.stringify(cleanMetadata))
            .digest('hex');
    }

    /**
     * Process a single URL
     */
    async processUrl(url) {
        let page = null;
        try {
            // Choose appropriate context based on URL
            const requiresAuth = this.sessionManager.requiresAuth(url);
            const context = requiresAuth ? this.authContext : this.context;
            
            if (requiresAuth && !this.authContext) {
                throw new Error('Authentication required but no authenticated context available');
            }

            page = await context.newPage();
            
            // Add timeout and retry logic for navigation with better error handling
            let navigationSuccess = false;
            const maxRetries = 2;
            
            for (let attempt = 1; attempt <= maxRetries; attempt++) {
                try {
                    if (attempt === 1) {
                        await page.goto(url, { 
                            waitUntil: 'networkidle',
                            timeout: this.config.playwright?.timeout || 30000
                        });
                    } else {
                        console.warn(`⚠️ Retry ${attempt}/${maxRetries} for ${url} with 'domcontentloaded'...`);
                        await page.goto(url, { 
                            waitUntil: 'domcontentloaded',
                            timeout: this.config.playwright?.timeout || 30000
                        });
                    }
                    navigationSuccess = true;
                    break;
                } catch (navError) {
                    if (attempt === maxRetries) {
                        throw new Error(`Navigation failed after ${maxRetries} attempts: ${navError.message}`);
                    }
                    // Close the crashed page and create a new one
                    try {
                        await page.close();
                    } catch (closeError) {
                        // Ignore close errors
                    }
                    page = await context.newPage();
                }
            }

            if (!navigationSuccess) {
                throw new Error('Navigation failed after all retry attempts');
            }

            // Wait for the body to be available with timeout
            try {
                await page.waitForSelector('body', { timeout: 10000 });
            } catch (bodyError) {
                console.warn(`⚠️ Body selector not found for ${url}, continuing anyway...`);
            }

            // Ensure output directory exists
            await fs.mkdir(this.config.outputDir, { recursive: true });

            const metadata = await this.extractMetadata(page, url);
            
            // Generate filename from URL
            const filename = this.getMetadataFilename(url);
            const filePath = path.join(this.config.outputDir, filename);

            // If AI is enabled, enhance the metadata
            let enhancedMetadata = {
                url,
                timestamp: new Date().toISOString(),
                ...metadata
            };

            if (this.config.ai.enabled && this.aiService) {
                try {
                    const aiAnalysis = await this.aiService.enhanceMetadata(metadata);
                    enhancedMetadata = {
                        ...enhancedMetadata,
                        ai: {
                            timestamp: new Date().toISOString(),
                            enhancedMetadata: aiAnalysis.enhancedMetadata,
                            contentAnalysis: aiAnalysis.contentAnalysis
                        }
                    };
                } catch (error) {
                    console.warn(`⚠️ AI enhancement failed for ${url}:`, error.message);
                }
            }

            // Generate hash after all metadata is complete
            const hash = this.generateHash(enhancedMetadata);
            const metadataWithHash = { ...enhancedMetadata, hash };

            let changed = true;
            try {
                const existingData = await fs.readFile(filePath, 'utf-8').then(JSON.parse);
                changed = existingData.hash !== hash;
            } catch (error) {
                // File doesn't exist or is invalid, treat as changed
            }

            if (changed) {
                try {
                    await fs.writeFile(filePath, JSON.stringify(metadataWithHash, null, 2));
                    this.changedPages.add(url);
                    console.log(`✅ Updated metadata saved to ${filePath}`);
                } catch (error) {
                    console.error(`❌ Failed to save metadata file: ${error.message}`);
                    throw error;
                }
            } else {
                console.log(`ℹ️ No changes detected for ${url}`);
            }

            await page.close();
        } catch (error) {
            console.error(`❌ Error processing ${url}:`, error.message);
            this.errors.push({
                type: 'processing',
                url,
                message: error.message,
                timestamp: new Date().toISOString()
            });
        } finally {
            // Ensure page is closed even if there's an error
            if (page) {
                try {
                    await page.close();
                } catch (closeError) {
                    // Ignore close errors
                }
            }
        }
    }

    /**
     * Process all URLs and generate metadata
     */
    async processUrls() {
        if (!await this.initialize()) {
            throw new Error('Failed to initialize browser');
        }

        try {
            const urls = await this.readUrlsFromJson();
            console.log(`📋 Found ${urls.length} URLs to process`);

            // Process URLs in parallel with a configurable concurrency limit
            const batchSize = this.config.batchSize || 3;
            console.log(`🔄 Processing URLs in batches of ${batchSize}...`);
            
            for (let i = 0; i < urls.length; i += batchSize) {
                const batch = urls.slice(i, i + batchSize);
                const batchNumber = Math.floor(i / batchSize) + 1;
                const totalBatches = Math.ceil(urls.length / batchSize);
                
                console.log(`📦 Processing batch ${batchNumber}/${totalBatches} (${batch.length} URLs)...`);
                await Promise.all(batch.map(url => this.processUrl(url)));
                
                // Add a small delay between batches to prevent overwhelming
                if (i + batchSize < urls.length) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            console.log('\n📊 Summary:');
            console.log(`Total URLs processed: ${urls.length}`);
            console.log(`Pages updated: ${this.changedPages.size}`);
            console.log(`Errors encountered: ${this.errors.length}`);

            if (this.changedPages.size > 0) {
                console.log('\n🔄 Changed pages:');
                this.changedPages.forEach(url => console.log(`- ${url}`));
            }

            if (this.errors.length > 0) {
                console.log('\n❌ Errors:');
                this.errors.forEach(error => console.log(`- ${error.url}: ${error.message}`));
            }

        } finally {
            await this.cleanup();
        }
    }

    /**
     * Cleanup resources
     */
    async cleanup() {
        if (this.browser) {
            if (this.authContext) {
                await this.authContext.close();
                this.authContext = null;
            }
            if (this.context) {
                await this.context.close();
                this.context = null;
            }
            await this.browser.close();
            this.browser = null;
        }
    }
}

module.exports = URLMetadataAgent;
