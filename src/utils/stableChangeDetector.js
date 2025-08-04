const { chromium } = require('playwright');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { parse } = require('csv-parse');
const { createReadStream } = require('fs');

/**
 * Metadata Change Detector
 * Efficiently detects changes in web pages by comparing stable content hashes
 */
class StableChangeDetector {
    constructor(config = {}) {
        this.config = {
            urlsFile: path.join(process.cwd(), 'data', 'urls', 'urls.csv'),
            metadataDir: path.join(process.cwd(), 'output', 'metadata'),
            playwright: {
                headless: true,
                viewport: { width: 1280, height: 720 },
                userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            concurrency: 3,
            ...config
        };

        this.browser = null;
        this.context = null;
        this.changedUrls = new Set();
        this.errors = [];
    }

    /**
     * Initialize browser
     */
    async initialize() {
        try {
            this.browser = await chromium.launch({
                headless: this.config.playwright.headless
            });

            this.context = await this.browser.newContext({
                viewport: this.config.playwright.viewport,
                userAgent: this.config.playwright.userAgent
            });

            return true;
        } catch (error) {
            console.error('❌ Failed to initialize browser:', error.message);
            return false;
        }
    }

    /**
     * Get stored metadata and hashes
     */
    async getStoredMetadata() {
        const urlMap = new Map();
        
        try {
            const parser = parse({ delimiter: ',', columns: true });
            const urls = await new Promise((resolve, reject) => {
                const urls = [];
                createReadStream(this.config.urlsFile)
                    .pipe(parser)
                    .on('data', (row) => {
                        const url = row.URLs || row[Object.keys(row)[0]];
                        if (url) urls.push(url);
                    })
                    .on('end', () => resolve(urls))
                    .on('error', reject);
            });

            for (const url of urls) {
                const slug = this.generateSlug(url);
                const filePath = path.join(this.config.metadataDir, `${slug}.json`);
                
                try {
                    const metadata = JSON.parse(await fs.readFile(filePath, 'utf-8'));
                    urlMap.set(url, {
                        hash: metadata.hash,
                        lastChecked: metadata.timestamp,
                        filePath
                    });
                } catch (error) {
                    console.warn(`⚠️ No existing metadata found for ${url}`);
                    urlMap.set(url, { hash: null, lastChecked: null, filePath });
                }
            }
        } catch (error) {
            console.error('Error reading stored metadata:', error.message);
        }

        return urlMap;
    }

    /**
     * Generate slug from URL
     */
    generateSlug(url) {
        return url
            .replace(/^https?:\/\//, '')
            .replace(/[^\w\s-]/g, '-')
            .replace(/[-\s]+/g, '-')
            .toLowerCase();
    }

    /**
     * Extract stable content for comparison
     * Focuses only on static content that's unlikely to change between sessions
     */
    async extractStableContent(page) {
        return page.evaluate(() => {
            function cleanText(text) {
                if (!text) return '';
                return text
                    .replace(/\s+/g, ' ')
                    .replace(/Welcome(?:\s*back)?,?\s+\w+/gi, '')
                    .replace(/Hello,?\s+\w+/gi, '')
                    .replace(/Last updated:.*$/gm, '')
                    .replace(/\d+\s+items?/gi, '')
                    .replace(/[\d,]+(?:\.\d+)?/g, 'N')
                    .replace(/\b(?:am|pm|GMT|UTC|[+-]\d{4})\b/gi, '')
                    .trim();
            }

            // For inventory page
            if (location.pathname.includes('inventory.html')) {
                return {
                    type: 'inventory',
                    items: Array.from(document.querySelectorAll('.inventory_item')).map(item => ({
                        name: cleanText(item.querySelector('.inventory_item_name')?.textContent),
                        desc: cleanText(item.querySelector('.inventory_item_desc')?.textContent),
                        price: cleanText(item.querySelector('.inventory_item_price')?.textContent)
                    }))
                };
            } 
            // For login page
            else if (location.pathname === '/' || location.pathname.includes('login')) {
                return {
                    type: 'login',
                    content: Array.from(document.querySelectorAll('h3, h4'))
                        .map(h => cleanText(h.textContent))
                        .filter(text => text.length > 0)
                };
            }
            
            // Default case
            return {
                type: 'generic',
                content: []
            };

            // Get only stable meta tags
            const metaTags = {};
            document.querySelectorAll('meta[name], meta[property]').forEach(tag => {
                const name = tag.getAttribute('name') || tag.getAttribute('property');
                const content = tag.getAttribute('content');
                // Only include essential meta tags
                if (name && content && 
                    ['description', 'keywords', 'title', 'og:title', 'og:description'].includes(name)) {
                    metaTags[name] = content;
                }
            });

            return {
                title: document.title,
                meta: metaTags,
                content: stableContent.join('\\n')
            };
        });
    }

    /**
     * Generate hash of stable content
     */
    generateHash(content) {
        // Create a stable representation based on content type
        let stable;
        
        if (content.type === 'inventory') {
            stable = {
                type: content.type,
                items: content.items.map(item => ({
                    name: item.name.trim(),
                    desc: item.desc.trim(),
                    price: item.price.trim()
                })).sort((a, b) => a.name.localeCompare(b.name))
            };
        } else {
            stable = {
                type: content.type,
                content: content.content
                    .map(text => text.trim())
                    .filter(text => text.length > 0)
                    .sort()
                    .join('\\n')
            };
        }

        return crypto
            .createHash('sha256')
            .update(JSON.stringify(stable))
            .digest('hex');
    }

    /**
     * Check a single URL for changes
     */
    async checkUrl(url, storedData) {
        const { hash: storedHash } = storedData;
        
        try {
            const page = await this.context.newPage();

            // Disable caching
            await page.setExtraHTTPHeaders({
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            });
            
            // Navigate with retry
            try {
                await page.goto(url, { 
                    waitUntil: 'networkidle',
                    timeout: 30000
                });
            } catch (error) {
                await page.goto(url, { 
                    waitUntil: 'domcontentloaded',
                    timeout: 30000
                });
            }

            // Wait for content to be available
            await page.waitForSelector('body', { timeout: 5000 });

            // Extract and hash stable content
            const content = await this.extractStableContent(page);
            const currentHash = this.generateHash(content);
            
            await page.close();

            if (!storedHash || storedHash !== currentHash) {
                this.changedUrls.add(url);
                console.log(`🔄 Changes detected in ${url}`);
                console.log(`  Previous hash: ${storedHash || 'none'}`);
                console.log(`  Current hash:  ${currentHash}`);
                return true;
            }

            console.log(`✅ No changes in ${url}`);
            return false;

        } catch (error) {
            console.error(`❌ Error checking ${url}:`, error.message);
            this.errors.push({
                url,
                error: error.message,
                timestamp: new Date().toISOString()
            });
            return false;
        }
    }

    /**
     * Check all URLs for changes
     */
    async detectChanges() {
        if (!await this.initialize()) {
            throw new Error('Failed to initialize browser');
        }

        try {
            console.log('📋 Loading stored metadata...');
            const urlMap = await this.getStoredMetadata();
            console.log(`Found ${urlMap.size} URLs to check`);

            // Process URLs in parallel with concurrency limit
            const urls = Array.from(urlMap.keys());
            for (let i = 0; i < urls.length; i += this.config.concurrency) {
                const batch = urls.slice(i, i + this.config.concurrency);
                await Promise.all(
                    batch.map(url => this.checkUrl(url, urlMap.get(url)))
                );
            }

            // Generate report
            console.log('\n📊 Change Detection Summary:');
            console.log(`Total URLs checked: ${urlMap.size}`);
            console.log(`Changes detected: ${this.changedUrls.size}`);
            console.log(`Errors encountered: ${this.errors.length}`);

            if (this.changedUrls.size > 0) {
                console.log('\n🔄 Changed URLs:');
                this.changedUrls.forEach(url => {
                    const data = urlMap.get(url);
                    const lastChecked = data.lastChecked ? 
                        new Date(data.lastChecked).toLocaleString() : 
                        'Never';
                    console.log(`- ${url}\n  Last updated: ${lastChecked}`);
                });
                
                console.log('\nTo update changed pages, run:');
                console.log('node test-metadata-agent.js');
            } else {
                console.log('\n✅ All pages are up to date!');
            }

            if (this.errors.length > 0) {
                console.log('\n❌ Errors:');
                this.errors.forEach(error => 
                    console.log(`- ${error.url}: ${error.error}`)
                );
            }

            return {
                checkedUrls: Array.from(urlMap.keys()),
                changedUrls: Array.from(this.changedUrls),
                errors: this.errors,
                lastChecked: urlMap
            };

        } finally {
            if (this.browser) {
                await this.browser.close();
                this.browser = null;
                this.context = null;
            }
        }
    }
}

module.exports = StableChangeDetector;
