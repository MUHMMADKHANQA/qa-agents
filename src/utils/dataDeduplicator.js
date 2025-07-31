const fs = require('fs');
const path = require('path');

/**
 * Data deduplication utility for QA Agents System
 * Handles URL deduplication and file consolidation
 */
class DataDeduplicator {
    constructor() {
        this.urlNormalizer = this.createUrlNormalizer();
    }

    /**
     * Create URL normalizer for consistent comparison
     */
    createUrlNormalizer() {
        return (url) => {
            try {
                const urlObj = new URL(url);
                
                // Remove fragment
                urlObj.hash = '';
                
                // Sort query parameters for consistent comparison
                urlObj.searchParams.sort();
                
                // Remove trailing slash for paths other than root
                if (urlObj.pathname !== '/' && urlObj.pathname.endsWith('/')) {
                    urlObj.pathname = urlObj.pathname.slice(0, -1);
                }
                
                // Convert to lowercase for comparison
                return urlObj.toString().toLowerCase();
            } catch (error) {
                return url.toLowerCase();
            }
        };
    }

    /**
     * Remove duplicate URLs from an array
     */
    deduplicateUrls(urls) {
        const seen = new Set();
        const normalized = new Map(); // normalized -> original
        
        return urls.filter(url => {
            const normalizedUrl = this.urlNormalizer(url);
            if (seen.has(normalizedUrl)) {
                return false;
            }
            seen.add(normalizedUrl);
            normalized.set(normalizedUrl, url);
            return true;
        });
    }

    /**
     * Merge two discovery result objects, removing duplicates
     */
    mergeResults(existingResults, newResults) {
        // Combine and deduplicate URLs
        const allUrls = [
            ...(existingResults.discoveredUrls || []),
            ...(newResults.discoveredUrls || [])
        ];
        const deduplicatedUrls = this.deduplicateUrls(allUrls);

        // Merge URL metadata, preferring newer data
        const mergedMetadata = {
            ...(existingResults.urlMetadata || {}),
            ...(newResults.urlMetadata || {})
        };

        // Merge page analysis, removing duplicates by URL
        const pageAnalysisMap = new Map();
        
        // Add existing analyses
        (existingResults.pageAnalysis || []).forEach(analysis => {
            const normalizedUrl = this.urlNormalizer(analysis.url);
            pageAnalysisMap.set(normalizedUrl, analysis);
        });
        
        // Add new analyses (overwrites existing if same URL)
        (newResults.pageAnalysis || []).forEach(analysis => {
            const normalizedUrl = this.urlNormalizer(analysis.url);
            pageAnalysisMap.set(normalizedUrl, analysis);
        });

        // Merge errors
        const allErrors = [
            ...(existingResults.errors || []),
            ...(newResults.errors || [])
        ];

        // Create merged result
        const mergedResults = {
            metadata: {
                ...existingResults.metadata,
                ...newResults.metadata,
                lastUpdated: new Date().toISOString(),
                mergedAt: new Date().toISOString(),
                totalRuns: (existingResults.metadata?.totalRuns || 0) + 1
            },
            configuration: newResults.configuration || existingResults.configuration,
            discoveredUrls: deduplicatedUrls,
            urlMetadata: mergedMetadata,
            pageAnalysis: Array.from(pageAnalysisMap.values()),
            statistics: {
                ...newResults.statistics,
                totalDiscovered: deduplicatedUrls.length,
                totalAnalyzed: Array.from(pageAnalysisMap.values()).length,
                lastRunProcessed: newResults.statistics?.totalProcessed || 0,
                lastRunErrors: newResults.statistics?.totalErrors || 0,
                cumulativeErrors: allErrors.length
            },
            errors: allErrors,
            history: [
                ...(existingResults.history || []),
                {
                    timestamp: newResults.metadata?.generatedAt || new Date().toISOString(),
                    urlsFound: newResults.statistics?.totalDiscovered || 0,
                    pagesProcessed: newResults.statistics?.totalProcessed || 0,
                    errors: newResults.statistics?.totalErrors || 0
                }
            ]
        };

        return mergedResults;
    }

    /**
     * Get canonical filename for a website
     */
    getCanonicalFilename(baseUrl, outputDirectory = './output') {
        try {
            const urlObj = new URL(baseUrl);
            const domain = urlObj.hostname.replace(/^www\./, '');
            const siteName = domain.split('.')[0];
            return path.join(outputDirectory, `${siteName}-discovery.json`);
        } catch (error) {
            // Fallback for invalid URLs
            const safeName = baseUrl.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
            return path.join(outputDirectory, `${safeName}-discovery.json`);
        }
    }

    /**
     * Load existing results from file if it exists
     */
    loadExistingResults(filepath) {
        try {
            if (fs.existsSync(filepath)) {
                const fileContent = fs.readFileSync(filepath, 'utf8');
                return JSON.parse(fileContent);
            }
        } catch (error) {
            console.warn(`⚠️ Could not load existing results from ${filepath}:`, error.message);
        }
        return null;
    }

    /**
     * Save consolidated results to file
     */
    saveConsolidatedResults(results, baseUrl, outputDirectory = './output') {
        try {
            // Ensure output directory exists
            if (!fs.existsSync(outputDirectory)) {
                fs.mkdirSync(outputDirectory, { recursive: true });
            }

            // Get canonical filename
            const filepath = this.getCanonicalFilename(baseUrl, outputDirectory);
            
            // Load existing results if file exists
            const existingResults = this.loadExistingResults(filepath);
            
            // Merge with existing results or use new results
            const finalResults = existingResults 
                ? this.mergeResults(existingResults, results)
                : {
                    ...results,
                    history: [{
                        timestamp: results.metadata?.generatedAt || new Date().toISOString(),
                        urlsFound: results.statistics?.totalDiscovered || 0,
                        pagesProcessed: results.statistics?.totalProcessed || 0,
                        errors: results.statistics?.totalErrors || 0
                    }]
                };

            // Save consolidated results
            fs.writeFileSync(filepath, JSON.stringify(finalResults, null, 2));
            
            console.log(`💾 Consolidated results saved to: ${filepath}`);
            console.log(`📊 Total unique URLs: ${finalResults.statistics.totalDiscovered}`);
            console.log(`📈 Discovery runs: ${finalResults.metadata.totalRuns || 1}`);
            
            return filepath;

        } catch (error) {
            console.error('❌ Failed to save consolidated results:', error.message);
            throw error;
        }
    }

    /**
     * Clean up old timestamped files for a website
     */
    cleanupOldFiles(baseUrl, outputDirectory = './output') {
        try {
            const urlObj = new URL(baseUrl);
            const domain = urlObj.hostname.replace(/^www\./, '');
            const siteName = domain.split('.')[0];
            
            // Pattern to match old timestamped files
            const pattern = new RegExp(`^${siteName}-.*\\d{4}-\\d{2}-\\d{2}T.*\\.json$`);
            
            const files = fs.readdirSync(outputDirectory);
            const oldFiles = files.filter(file => pattern.test(file));
            
            if (oldFiles.length > 0) {
                console.log(`🧹 Cleaning up ${oldFiles.length} old timestamped files...`);
                oldFiles.forEach(file => {
                    const filepath = path.join(outputDirectory, file);
                    fs.unlinkSync(filepath);
                    console.log(`   🗑️ Removed: ${file}`);
                });
            }
        } catch (error) {
            console.warn('⚠️ Could not clean up old files:', error.message);
        }
    }

    /**
     * Get summary statistics for consolidated results
     */
    getResultsSummary(results) {
        const summary = {
            totalUrls: results.statistics?.totalDiscovered || 0,
            totalRuns: results.metadata?.totalRuns || 1,
            lastRun: results.metadata?.lastUpdated || results.metadata?.generatedAt,
            urlsByType: {},
            errorRate: 0
        };

        // Count URLs by type
        (results.pageAnalysis || []).forEach(page => {
            const type = page.pageType || 'unknown';
            summary.urlsByType[type] = (summary.urlsByType[type] || 0) + 1;
        });

        // Calculate error rate
        const totalProcessed = results.statistics?.totalAnalyzed || 0;
        const totalErrors = results.statistics?.cumulativeErrors || 0;
        if (totalProcessed > 0) {
            summary.errorRate = ((totalErrors / totalProcessed) * 100).toFixed(2);
        }

        return summary;
    }
}

module.exports = DataDeduplicator;
