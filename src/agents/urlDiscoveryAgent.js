const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { OpenAI } = require('openai');
const ConfigLoader = require('../utils/configLoader');
const DataDeduplicator = require('../utils/dataDeduplicator');

/**
 * URL Discovery Agent - Module 1 of QA Agents System
 * Generic URL discovery agent that works with any website
 * Uses configuration file for website-specific settings
 */
class URLDiscoveryAgent {
    constructor(config = {}) {
        // Load configuration from file or use provided config
        const configPath = config.configPath || null;
        const configLoader = new ConfigLoader(configPath);
        const defaultConfig = configLoader.getDiscoveryConfig();
        const playwrightConfig = configLoader.getPlaywrightConfig();
        const aiConfig = configLoader.getAIConfig();
        const outputConfig = configLoader.getOutputConfig();
        const projectInfo = configLoader.getProjectInfo();
        const authenticationConfig = configLoader.getAuthenticationConfig();

        // Merge configurations (provided config overrides defaults)
        this.config = {
            ...defaultConfig,
            ...config,
            playwright: { ...playwrightConfig, ...(config.playwright || {}) },
            ai: { ...aiConfig, ...(config.ai || {}) },
            output: { ...outputConfig, ...(config.output || {}) },
            project: { ...projectInfo, ...(config.project || {}) },
            authentication: { ...authenticationConfig, ...(config.authentication || {}) }
        };

        // Initialize state
        this.discoveredUrls = new Set();
        this.visitedUrls = new Set();
        this.urlQueue = [];
        this.urlMetadata = new Map();
        this.errors = [];
        this.browser = null;
        this.context = null;
        this.deduplicator = new DataDeduplicator();
        
        // Initialize OpenAI if API key is available and AI is enabled
        const aiEnabled = this.config.ai?.enabled || this.config.enableAI || false;
        const urlDiscoveryAI = this.config.ai?.urlDiscovery !== false; // Default to true unless explicitly false
        
        // Only enable AI if both general AI and URL discovery AI are enabled
        const finalAIEnabled = aiEnabled && urlDiscoveryAI;
        
        // Validate API key if AI is enabled
        if (finalAIEnabled && !this.config.ai?.apiKey) {
            throw new Error('OpenAI API key is required when AI is enabled. Please provide it in the configuration.');
        }
        
        if (this.config.ai?.apiKey && finalAIEnabled) {
            this.openai = new OpenAI({
                apiKey: this.config.ai.apiKey
            });
            console.log('🤖 OpenAI initialized for AI enhancement');
        } else {
            this.openai = null;
        }

        console.log('🔍 URL Discovery Agent initialized');
        console.log(`📍 Target Website: ${this.config.baseUrl}`);
        console.log(`🔢 Max Depth: ${this.config.maxDepth}, Max Pages: ${this.config.maxPages}`);
        console.log(`🧠 AI Enhancement: ${finalAIEnabled ? 'Enabled' : 'Disabled'}`);
        console.log(`🤖 OpenAI Client: ${this.openai ? 'Initialized' : 'Not Available'}`);
        console.log(`🔐 Authentication: ${this.config.authentication?.enabled ? 'Enabled' : 'Disabled'}`);
        
        // Store AI enabled state for consistent access
        this.aiEnabled = finalAIEnabled;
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
     * Check robots.txt compliance
     */
    async checkRobotsTxt(baseUrl) {
        if (!this.config.respectRobotsTxt) return true;

        try {
            const robotsUrl = new URL('/robots.txt', baseUrl).href;
            const page = await this.context.newPage();
            const response = await page.goto(robotsUrl, { 
                waitUntil: 'networkidle',
                timeout: 10000 
            });
            
            if (response && response.ok()) {
                const robotsContent = await page.textContent('body');
                console.log('🤖 Robots.txt found, checking compliance...');
                // Basic robots.txt parsing (in production, use a proper robots.txt parser)
                const disallowedPaths = this.parseRobotsTxt(robotsContent);
                this.config.disallowedPaths = disallowedPaths;
            }
            
            await page.close();
            return true;
        } catch (error) {
            console.log('ℹ️ No robots.txt found or accessible, proceeding...');
            return true;
        }
    }

    /**
     * Parse robots.txt content
     */
    parseRobotsTxt(content) {
        const disallowedPaths = [];
        const lines = content.split('\n');
        let isUserAgentMatch = false;

        for (const line of lines) {
            const trimmedLine = line.trim().toLowerCase();
            
            if (trimmedLine.startsWith('user-agent:')) {
                const userAgent = trimmedLine.replace('user-agent:', '').trim();
                isUserAgentMatch = userAgent === '*' || userAgent.includes('*');
            } else if (isUserAgentMatch && trimmedLine.startsWith('disallow:')) {
                const path = trimmedLine.replace('disallow:', '').trim();
                if (path && path !== '/') {
                    disallowedPaths.push(path);
                }
            }
        }

        return disallowedPaths;
    }

    /**
     * Check if URL should be excluded
     */
    shouldExcludeUrl(url) {
        const urlString = url.toString().toLowerCase();
        
        // Check exclude patterns
        for (const pattern of this.config.excludePatterns) {
            if (pattern.includes('*')) {
                const regex = new RegExp(pattern.replace(/\*/g, '.*'));
                if (regex.test(urlString)) return true;
            } else if (urlString.includes(pattern)) {
                return true;
            }
        }

        // Check robots.txt disallowed paths
        if (this.config.disallowedPaths) {
            for (const disallowedPath of this.config.disallowedPaths) {
                if (url.pathname.startsWith(disallowedPath)) return true;
            }
        }

        return false;
    }

    /**
     * Extract URLs from a page
     */
    async extractUrlsFromPage(page, currentUrl, depth) {
        try {
            // Wait for page to be fully loaded
            await page.waitForTimeout(this.config.waitTime);
            
            // Extract all links
            const links = await page.$$eval('a[href]', anchors => 
                anchors.map(anchor => ({
                    href: anchor.href,
                    text: anchor.textContent?.trim() || '',
                    title: anchor.title || '',
                    target: anchor.target || ''
                }))
            );

            // Extract form action URLs
            const forms = await page.$$eval('form[action]', forms => 
                forms.map(form => ({
                    href: form.action,
                    text: 'Form submission',
                    title: form.title || '',
                    method: form.method || 'GET'
                }))
            );

            // Combine all extracted URLs
            const allLinks = [...links, ...forms];
            const baseUrlObj = new URL(this.config.baseUrl);
            const currentUrlObj = new URL(currentUrl);

            for (const link of allLinks) {
                try {
                    const linkUrl = new URL(link.href, currentUrl);
                    
                    // Skip if external link and not following external links
                    if (!this.config.followExternalLinks && linkUrl.hostname !== baseUrlObj.hostname) {
                        continue;
                    }

                    // Skip if should be excluded
                    if (this.shouldExcludeUrl(linkUrl)) {
                        continue;
                    }

                    // Normalize URL (remove fragments, sort query params)
                    const normalizedUrl = this.normalizeUrl(linkUrl);
                    
                    if (!this.discoveredUrls.has(normalizedUrl) && !this.visitedUrls.has(normalizedUrl)) {
                        this.discoveredUrls.add(normalizedUrl);
                        
                        // Store metadata with authentication status
                        this.urlMetadata.set(normalizedUrl, {
                            foundOn: currentUrl,
                            linkText: link.text,
                            linkTitle: link.title,
                            depth: depth + 1,
                            discoveredAt: new Date().toISOString(),
                            requiresAuthentication: this.requiresAuthentication(normalizedUrl),
                            discoveredInAuthenticatedMode: this.config.authentication?.enabled || false,
                            authenticationRequired: this.requiresAuthentication(normalizedUrl)
                        });

                        // Add to queue if within depth limit
                        if (depth + 1 < this.config.maxDepth) {
                            this.urlQueue.push({
                                url: normalizedUrl,
                                depth: depth + 1
                            });
                        }
                    }
                } catch (urlError) {
                    // Skip invalid URLs
                    continue;
                }
            }

            return allLinks.length;
        } catch (error) {
            console.warn(`⚠️ Error extracting URLs from ${currentUrl}:`, error.message);
            this.errors.push({
                type: 'extraction',
                url: currentUrl,
                message: error.message,
                timestamp: new Date().toISOString()
            });
            return 0;
        }
    }

    /**
     * Normalize URL for consistent comparison
     */
    normalizeUrl(url) {
        const urlObj = new URL(url);
        
        // Remove fragment
        urlObj.hash = '';
        
        // Sort query parameters
        urlObj.searchParams.sort();
        
        // Remove trailing slash for paths other than root
        if (urlObj.pathname !== '/' && urlObj.pathname.endsWith('/')) {
            urlObj.pathname = urlObj.pathname.slice(0, -1);
        }
        
        return urlObj.toString();
    }

    /**
     * Analyze page content and structure
     */
    async analyzePageContent(page, url) {
        try {
            const analysis = {
                url,
                title: await page.title(),
                description: '',
                keywords: [],
                pageType: 'unknown',
                hasForm: false,
                hasNavigation: false,
                interactiveElements: {
                    buttons: [],
                    inputs: [],
                    forms: []
                },
                loadTime: 0,
                responseCode: 200,
                requiresAuthentication: this.requiresAuthentication(url),
                discoveredInAuthenticatedMode: this.config.authentication?.enabled || false,
                authenticationStatus: this.config.authentication?.enabled ? 'authenticated' : 'guest',
                authenticationRequired: this.requiresAuthentication(url)
            };

            // Get meta description
            try {
                const metaDesc = await page.$eval('meta[name="description"]', el => el.content);
                analysis.description = metaDesc || '';
            } catch (e) {
                // No meta description
            }

            // Get page type based on URL pattern and content
            analysis.pageType = this.determinePageType(url, analysis.title);

            // Check for forms
            const forms = await page.$$('form');
            analysis.hasForm = forms.length > 0;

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

            // Check for navigation elements
            const navElements = await page.$$('nav, .navigation, .menu, .navbar');
            analysis.hasNavigation = navElements.length > 0;

            return analysis;
        } catch (error) {
            console.warn(`⚠️ Error analyzing page content for ${url}:`, error.message);
            return null;
        }
    }

    /**
     * Determine if a URL requires authentication based on patterns
     */
    requiresAuthentication(url) {
        const urlLower = url.toLowerCase();
        
        // Common patterns that typically require authentication
        const authPatterns = [
            '/dashboard',
            '/profile',
            '/account',
            '/settings',
            '/orders',
            '/purchases',
            '/wishlist',
            '/favorites',
            '/cart',
            '/checkout',
            '/payment',
            '/billing',
            '/subscription',
            '/membership',
            '/admin',
            '/manage',
            '/control-panel',
            '/user',
            '/member',
            '/premium',
            '/private'
        ];
        
        return authPatterns.some(pattern => urlLower.includes(pattern));
    }

    /**
     * Determine page type based on URL and content
     */
    determinePageType(url, title) {
        const urlLower = url.toLowerCase();
        const titleLower = title.toLowerCase();

        // Check URL patterns
        if (urlLower.includes('/login') || urlLower.includes('/signin') || titleLower.includes('login') || titleLower.includes('sign in')) {
            return 'authentication';
        }
        if (urlLower.includes('/cart') || urlLower.includes('/basket') || titleLower.includes('cart') || titleLower.includes('basket')) {
            return 'shopping-cart';
        }
        if (urlLower.includes('/checkout') || titleLower.includes('checkout')) {
            return 'checkout';
        }
        if (urlLower.includes('/product') || urlLower.includes('/item') || titleLower.includes('product')) {
            return 'product';
        }
        if (urlLower.includes('/catalog') || urlLower.includes('/shop') || urlLower.includes('/store') || titleLower.includes('products')) {
            return 'catalog';
        }
        if (urlLower.includes('/profile') || urlLower.includes('/account') || titleLower.includes('profile') || titleLower.includes('account')) {
            return 'profile';
        }
        if (url === this.config.baseUrl || urlLower.endsWith('/') && new URL(url).pathname === '/') {
            return 'home';
        }

        return 'content';
    }

    /**
     * Use AI to enhance URL discovery with generic website analysis
     */
    async enhanceWithAI(discoveredUrls) {
        if (!this.openai || !this.aiEnabled) {
            return [];
        }

        try {
            console.log('🤖 Enhancing URL discovery with AI...');
            
            const urlList = Array.from(discoveredUrls).slice(0, 20); // Limit for API call
            const baseUrl = new URL(this.config.baseUrl);
            const domain = baseUrl.hostname;
            const siteName = domain.replace(/^www\./, '').split('.')[0];
            
            const prompt = `
Analyze these discovered URLs from the website "${domain}" and suggest additional URLs that might exist based on common web application patterns:

Discovered URLs:
${urlList.join('\n')}

Base URL: ${this.config.baseUrl}
Website Domain: ${domain}

Please suggest additional URLs that commonly exist on similar websites but might not have been discovered through link crawling. Focus on:

1. **Common web application pages**: login, register, contact, about, help, FAQ, terms, privacy
2. **Administrative pages**: admin, dashboard, settings, profile, account
3. **API endpoints**: /api/, /v1/, /v2/, /rest/, /graphql/
4. **Content management**: blog, news, articles, posts, categories
5. **E-commerce (if applicable)**: cart, checkout, products, shop, orders
6. **File locations**: robots.txt, sitemap.xml, .well-known/, favicon.ico
7. **Alternative versions**: mobile (m.), API versions, language variants
8. **Development/testing**: test, dev, staging, beta versions
9. **User-generated content**: uploads, media, assets, downloads
10. **Security testing**: hidden pages, backup files, configuration files

Important guidelines:
- Only suggest URLs for the domain "${domain}"
- Keep suggestions realistic and commonly found on real websites
- Include both likely public pages and potential hidden/admin pages
- Consider the website type based on discovered URLs
- Return only the suggested URLs, one per line, without explanations
- URLs should be complete with https:// protocol`;

            const response = await this.openai.chat.completions.create({
                model: this.config.ai.model || 'gpt-4',
                messages: [{ role: 'user', content: prompt }],
                temperature: this.config.ai.temperature || 0.3,
                max_tokens: this.config.ai.maxTokens || 2000,
                response_format: { type: 'text' } // Explicit format for better compatibility
            });

            const suggestions = response.choices[0]?.message?.content?.split('\n')
                .filter(line => line.trim() && line.startsWith('http'))
                .map(url => url.trim())
                .filter(url => {
                    try {
                        const urlObj = new URL(url);
                        return urlObj.hostname === domain || urlObj.hostname === `www.${domain}`;
                    } catch {
                        return false;
                    }
                }) || [];

            console.log(`🧠 AI suggested ${suggestions.length} additional URLs`);
            return suggestions;

        } catch (error) {
            // Enhanced error handling with specific error messages
            if (error.status === 429) {
                console.warn('⚠️ AI enhancement failed: Rate limit exceeded. Please try again later.');
            } else if (error.status === 401) {
                console.warn('⚠️ AI enhancement failed: Invalid API key. Please check your OpenAI API key.');
            } else if (error.status === 400) {
                console.warn('⚠️ AI enhancement failed: Invalid request. Please check your input content.');
            } else if (error.status === 503) {
                console.warn('⚠️ AI enhancement failed: Service temporarily unavailable. Please try again later.');
            } else {
                console.warn('⚠️ AI enhancement failed:', error.message);
            }
            return [];
        }
    }

    /**
     * Perform authentication if configured
     */
    async performAuthentication() {
        if (!this.config.authentication || !this.config.authentication.enabled) {
            return true;
        }

        try {
            console.log('🔐 Performing authentication...');
            
            const page = await this.context.newPage();
            const auth = this.config.authentication;
            
            // Navigate to login page
            await page.goto(auth.loginUrl || this.config.baseUrl, { 
                waitUntil: 'networkidle',
                timeout: this.config.timeout 
            });

            // Wait for login form to be visible
            await page.waitForSelector(auth.loginSelectors.usernameField, { 
                timeout: 10000 
            });

            // Fill in credentials
            await page.fill(auth.loginSelectors.usernameField, auth.credentials.username);
            await page.fill(auth.loginSelectors.passwordField, auth.credentials.password);

            // Click login button
            await page.click(auth.loginSelectors.loginButton);

            // Wait for successful login (check for success indicator)
            if (auth.successIndicator) {
                await page.waitForSelector(auth.successIndicator, { 
                    timeout: 15000 
                });
            } else {
                // Fallback: wait for navigation
                await page.waitForNavigation({ 
                    waitUntil: 'networkidle',
                    timeout: 15000 
                });
            }

            console.log('✅ Authentication successful');
            // Don't close the page - keep the authenticated session in the context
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
     * Main URL discovery method with authentication support
     */
    async discoverUrlsWithAuth() {
        if (!await this.initialize()) {
            throw new Error('Failed to initialize browser');
        }

        try {
            // Perform authentication if configured
            const authenticated = await this.performAuthentication();
            if (this.config.authentication && this.config.authentication.enabled && !authenticated) {
                throw new Error('Authentication failed');
            }

            // Check robots.txt compliance
            await this.checkRobotsTxt(this.config.baseUrl);

            // Initialize with base URL
            console.log(`🌐 Starting authenticated discovery from base URL: ${this.config.baseUrl}`);
            this.urlQueue.push({ url: this.config.baseUrl, depth: 0 });

            let processedCount = 0;
            const results = [];

            while (this.urlQueue.length > 0 && processedCount < this.config.maxPages) {
                const { url, depth } = this.urlQueue.shift();
                
                if (this.visitedUrls.has(url)) {
                    continue;
                }

                console.log(`🔍 Discovering [${processedCount + 1}/${this.config.maxPages}] depth ${depth}: ${url}`);
                
                const page = await this.context.newPage();
                
                try {
                    const startTime = Date.now();
                    const response = await page.goto(url, { 
                        waitUntil: 'networkidle',
                        timeout: this.config.timeout 
                    });
                    const loadTime = Date.now() - startTime;

                    if (response && response.ok()) {
                        this.visitedUrls.add(url);
                        
                        // Analyze page content
                        const analysis = await this.analyzePageContent(page, url);
                        if (analysis) {
                            analysis.loadTime = loadTime;
                            analysis.responseCode = response.status();
                            results.push(analysis);
                        }

                        // Extract links if within depth limit
                        if (depth < this.config.maxDepth) {
                            const links = await this.extractUrlsFromPage(page, url, depth);
                            console.log(`   🔗 Found ${links.length} links, ${this.urlQueue.length} in queue`);
                        } else {
                            console.log(`   📊 Max depth reached for ${url}`);
                        }

                        processedCount++;
                    } else {
                        console.log(`⚠️ Failed to load ${url}: ${response ? response.status() : 'No response'}`);
                        this.errors.push({
                            type: 'http_error',
                            url: url,
                            message: `HTTP ${response ? response.status() : 'No response'}`,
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

            console.log(`✅ Discovery complete! Found ${Array.from(this.discoveredUrls).length} unique URLs`);
            console.log(`📊 Processed ${processedCount} pages, ${this.errors.length} errors encountered`);

            // Enhance with AI if enabled
            if (this.config.enableAI && this.openai) {
                console.log('🧠 Enhancing URL discovery with AI...');
                const aiSuggestions = await this.enhanceWithAI(this.discoveredUrls);
                
                // Deduplicate and add AI suggestions
                const allUrls = [...Array.from(this.discoveredUrls), ...aiSuggestions];
                const deduplicatedUrls = this.deduplicator.deduplicateUrls(allUrls);
                
                // Update discovered URLs with deduplicated set
                this.discoveredUrls.clear();
                deduplicatedUrls.forEach(url => this.discoveredUrls.add(url));
                
                // Add metadata for new AI suggestions
                aiSuggestions.forEach(suggestion => {
                    if (!this.urlMetadata.has(suggestion)) {
                        this.urlMetadata.set(suggestion, {
                            foundOn: 'AI_SUGGESTION',
                            linkText: 'AI Generated',
                            depth: 0,
                            discoveredAt: new Date().toISOString()
                        });
                    }
                });
                
                console.log(`🤖 AI suggested ${aiSuggestions.length} additional URLs`);
                console.log(`📊 Total after deduplication: ${this.discoveredUrls.size} unique URLs`);
            }

            return {
                metadata: {
                    generatedAt: new Date().toISOString(),
                    baseUrl: this.config.baseUrl,
                    agent: 'URLDiscoveryAgent',
                    version: '1.0.0'
                },
                configuration: {
                    maxDepth: this.config.maxDepth,
                    maxPages: this.config.maxPages,
                    followExternalLinks: this.config.followExternalLinks,
                    aiEnhanced: this.config.enableAI
                },
                discoveredUrls: Array.from(this.discoveredUrls),
                urlMetadata: Object.fromEntries(this.urlMetadata),
                pageAnalysis: results,
                statistics: {
                    totalDiscovered: this.discoveredUrls.size,
                    totalProcessed: processedCount,
                    totalErrors: this.errors.length,
                    maxDepth: this.config.maxDepth,
                    baseUrl: this.config.baseUrl
                },
                errors: this.errors
            };

        } finally {
            await this.cleanup();
        }
    }

    /**
     * Discover URLs from base URL or provided list with authentication support
     */
    async discoverUrls(urlList = null) {
        if (!await this.initialize()) {
            throw new Error('Failed to initialize browser');
        }

        try {
            // Check robots.txt compliance
            await this.checkRobotsTxt(this.config.baseUrl);

            // Perform authentication if configured
            let authenticated = false;
            let authContext = null;
            
            if (this.config.authentication && this.config.authentication.enabled) {
                console.log('🔐 Authentication is configured, performing login...');
                authenticated = await this.performAuthentication();
                if (authenticated) {
                    console.log('✅ Authentication successful, will discover authenticated URLs');
                    // Store the authenticated context for later use
                    authContext = this.context;
                } else {
                    console.warn('⚠️ Authentication failed, continuing with guest mode');
                }
            }

            // Initialize with base URL or provided list
            if (urlList && Array.isArray(urlList)) {
                console.log(`📋 Starting discovery from provided list of ${urlList.length} URLs`);
                for (const url of urlList) {
                    this.urlQueue.push({ url, depth: 0 });
                }
            } else {
                console.log(`🌐 Starting discovery from base URL: ${this.config.baseUrl}`);
                this.urlQueue.push({ url: this.config.baseUrl, depth: 0 });
            }

            let processedCount = 0;
            const results = [];

            while (this.urlQueue.length > 0 && processedCount < this.config.maxPages) {
                const { url, depth } = this.urlQueue.shift();
                
                if (this.visitedUrls.has(url)) {
                    continue;
                }

                console.log(`🔍 Discovering [${processedCount + 1}/${this.config.maxPages}] depth ${depth}: ${url}${authenticated ? ' (Authenticated)' : ''}`);
                
                // Use authenticated context if available, otherwise use regular context
                const contextToUse = authContext || this.context;
                let page;
                try {
                    page = await contextToUse.newPage();
                } catch (contextError) {
                    console.warn(`⚠️ Error creating page for ${url}:`, contextError.message);
                    this.errors.push({
                        type: 'context_error',
                        url,
                        message: contextError.message,
                        timestamp: new Date().toISOString()
                    });
                    continue;
                }
                
                try {
                    const startTime = Date.now();
                    const response = await page.goto(url, { 
                        waitUntil: 'networkidle',
                        timeout: this.config.timeout 
                    });
                    const loadTime = Date.now() - startTime;

                    if (response && response.ok()) {
                        this.visitedUrls.add(url);
                        
                        // Analyze page content
                        const analysis = await this.analyzePageContent(page, url);
                        if (analysis) {
                            analysis.loadTime = loadTime;
                            analysis.responseCode = response.status();
                            analysis.authenticated = authenticated; // Add authentication status
                            results.push(analysis);
                        }

                        // Extract URLs from this page
                        const extractedCount = await this.extractUrlsFromPage(page, url, depth);
                        console.log(`   📊 Found ${extractedCount} links, ${this.urlQueue.length} in queue`);
                        
                        processedCount++;
                    } else {
                        console.warn(`⚠️ Failed to load ${url}: ${response?.status()}`);
                        this.errors.push({
                            type: 'http_error',
                            url,
                            status: response?.status(),
                            timestamp: new Date().toISOString()
                        });
                    }
                } catch (error) {
                    console.warn(`⚠️ Error processing ${url}:`, error.message);
                    this.errors.push({
                        type: 'page_error',
                        url,
                        message: error.message,
                        timestamp: new Date().toISOString()
                    });
                } finally {
                    try {
                        await page.close();
                    } catch (closeError) {
                        console.warn(`⚠️ Error closing page for ${url}:`, closeError.message);
                    }
                }
            }

            // Enhance with AI suggestions
            if (this.aiEnabled && this.openai) {
                console.log('🧠 Enhancing URL discovery with AI...');
                const aiSuggestions = await this.enhanceWithAI(this.discoveredUrls);
                
                // Deduplicate and add AI suggestions
                const allUrls = [...Array.from(this.discoveredUrls), ...aiSuggestions];
                const deduplicatedUrls = this.deduplicator.deduplicateUrls(allUrls);
                
                // Update discovered URLs with deduplicated set
                this.discoveredUrls.clear();
                deduplicatedUrls.forEach(url => this.discoveredUrls.add(url));
                
                // Add metadata for new AI suggestions
                aiSuggestions.forEach(suggestion => {
                    if (!this.urlMetadata.has(suggestion)) {
                        this.urlMetadata.set(suggestion, {
                            foundOn: 'AI_SUGGESTION',
                            linkText: 'AI Generated',
                            depth: 0,
                            discoveredAt: new Date().toISOString(),
                            requiresAuthentication: this.requiresAuthentication(suggestion),
                            discoveredInAuthenticatedMode: this.config.authentication?.enabled || false,
                            authenticationRequired: this.requiresAuthentication(suggestion)
                        });
                    }
                });
                
                console.log(`🤖 AI suggested ${aiSuggestions.length} additional URLs`);
                console.log(`📊 Total after deduplication: ${this.discoveredUrls.size} unique URLs`);
            }

            console.log(`✅ Discovery complete! Found ${this.discoveredUrls.size} unique URLs`);
            console.log(`📊 Processed ${processedCount} pages, ${this.errors.length} errors encountered`);

            return {
                metadata: {
                    generatedAt: new Date().toISOString(),
                    baseUrl: this.config.baseUrl,
                    agent: this.config.project.name || 'URLDiscoveryAgent',
                    version: this.config.project.version || '1.0.0'
                },
                configuration: {
                    maxDepth: this.config.maxDepth,
                    maxPages: this.config.maxPages,
                    followExternalLinks: this.config.followExternalLinks,
                    aiEnhanced: this.config.enableAI,
                    authentication: {
                        enabled: this.config.authentication?.enabled || false,
                        authenticated: authenticated
                    }
                },
                discoveredUrls: Array.from(this.discoveredUrls),
                urlMetadata: Object.fromEntries(this.urlMetadata),
                pageAnalysis: results,
                statistics: {
                    totalDiscovered: this.discoveredUrls.size,
                    totalProcessed: processedCount,
                    totalErrors: this.errors.length,
                    maxDepth: this.config.maxDepth,
                    baseUrl: this.config.baseUrl,
                    authenticatedPages: results.filter(r => r.discoveredInAuthenticatedMode).length,
                    guestPages: results.filter(r => !r.discoveredInAuthenticatedMode).length,
                    requiresAuthentication: results.filter(r => r.requiresAuthentication).length,
                    publicPages: results.filter(r => !r.requiresAuthentication).length,
                    authenticationStats: {
                        discoveredInAuthMode: results.filter(r => r.discoveredInAuthenticatedMode).length,
                        discoveredInGuestMode: results.filter(r => !r.discoveredInAuthenticatedMode).length,
                        requiresAuth: results.filter(r => r.requiresAuthentication).length,
                        publicAccess: results.filter(r => !r.requiresAuthentication).length
                    }
                },
                errors: this.errors
            };

        } finally {
            await this.cleanup();
        }
    }

    /**
     * Save discovered URLs to consolidated JSON file (one file per website)
     */
    async saveResults(results, customFilename = null) {
        try {
            // If custom filename provided, use traditional save method
            if (customFilename) {
                return this.saveResultsTraditional(results, customFilename);
            }

            // Use consolidated save method (one file per website)
            const outputPath = this.deduplicator.saveConsolidatedResults(
                results, 
                this.config.baseUrl, 
                this.config.output.directory
            );

            // Clean up old timestamped files
            this.deduplicator.cleanupOldFiles(this.config.baseUrl, this.config.output.directory);

            return outputPath;

        } catch (error) {
            console.error('❌ Failed to save results:', error.message);
            throw error;
        }
    }

    /**
     * Traditional save method for backward compatibility
     */
    async saveResultsTraditional(results, filename) {
        try {
            if (!fs.existsSync(this.config.output.directory)) {
                fs.mkdirSync(this.config.output.directory, { recursive: true });
            }

            const outputPath = path.join(this.config.output.directory, filename);

            const outputData = {
                metadata: {
                    generatedAt: new Date().toISOString(),
                    baseUrl: this.config.baseUrl,
                    agent: this.config.project.name || 'URLDiscoveryAgent',
                    version: this.config.project.version || '1.0.0',
                    description: this.config.project.description || 'Generic URL Discovery Agent'
                },
                configuration: {
                    maxDepth: this.config.maxDepth,
                    maxPages: this.config.maxPages,
                    followExternalLinks: this.config.followExternalLinks,
                    aiEnhanced: this.config.enableAI && !!this.openai,
                    respectRobotsTxt: this.config.respectRobotsTxt,
                    excludePatterns: this.config.excludePatterns
                },
                ...results
            };

            fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2));
            
            console.log(`💾 Results saved to: ${outputPath}`);
            return outputPath;

        } catch (error) {
            console.error('❌ Failed to save results:', error.message);
            throw error;
        }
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

    /**
     * Generate discovery report
     */
    generateReport(results) {
        const report = {
            summary: {
                totalUrls: results.discoveredUrls.length,
                processedPages: results.statistics.totalProcessed,
                errors: results.statistics.totalErrors,
                successRate: ((results.statistics.totalProcessed - results.statistics.totalErrors) / results.statistics.totalProcessed * 100).toFixed(2) + '%'
            },
            urlsByType: {},
            depthDistribution: {},
            errors: results.errors
        };

        // Categorize URLs by type
        for (const analysis of results.pageAnalysis) {
            const type = analysis.pageType;
            if (!report.urlsByType[type]) {
                report.urlsByType[type] = [];
            }
            report.urlsByType[type].push(analysis.url);
        }

        // Calculate depth distribution
        for (const [url, metadata] of Object.entries(results.urlMetadata)) {
            const depth = metadata.depth;
            report.depthDistribution[depth] = (report.depthDistribution[depth] || 0) + 1;
        }

        return report;
    }
}

module.exports = URLDiscoveryAgent;
