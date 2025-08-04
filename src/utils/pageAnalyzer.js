class PageAnalyzer {
    /**
     * Determine the type of page based on URL and content
     */
    static determinePageType(url, metadata) {
        const urlLower = url.toLowerCase();
        const titleLower = metadata.title.toLowerCase();
        const h1Lower = metadata.h1.map(h => h.toLowerCase());
        const metaDesc = metadata.meta['description']?.toLowerCase() || '';

        // Product page indicators
        if (
            urlLower.includes('/product/') ||
            urlLower.includes('/item/') ||
            titleLower.includes('buy') ||
            metaDesc.includes('buy') ||
            this.hasProductIndicators(metadata)
        ) {
            return 'product';
        }

        // Article/Blog indicators
        if (
            urlLower.includes('/blog/') ||
            urlLower.includes('/article/') ||
            urlLower.includes('/news/') ||
            this.hasArticleIndicators(metadata)
        ) {
            return 'article';
        }

        // Documentation page indicators
        if (
            urlLower.includes('/docs/') ||
            urlLower.includes('/documentation/') ||
            urlLower.includes('/guide/') ||
            urlLower.includes('/api/') ||
            titleLower.includes('documentation') ||
            h1Lower.some(h => h.includes('documentation'))
        ) {
            return 'documentation';
        }

        return 'general';
    }

    /**
     * Check for product page indicators
     */
    static hasProductIndicators(metadata) {
        const contentLower = metadata.mainContent.toLowerCase();
        
        const productIndicators = [
            'add to cart',
            'buy now',
            'price',
            'product details',
            'specifications',
            'in stock',
            'shipping',
            'quantity',
            'sku'
        ];

        return productIndicators.some(indicator => contentLower.includes(indicator));
    }

    /**
     * Check for article/blog indicators
     */
    static hasArticleIndicators(metadata) {
        const contentLower = metadata.mainContent.toLowerCase();
        
        const articleIndicators = [
            'author',
            'published',
            'posted on',
            'read more',
            'comments',
            'share this',
            'related articles'
        ];

        return articleIndicators.some(indicator => contentLower.includes(indicator));
    }

    /**
     * Extract structured data if available
     */
    static extractStructuredData(content) {
        const structuredData = [];
        const scriptTags = content.match(/<script type="application\/ld\+json">(.*?)<\/script>/gs);

        if (scriptTags) {
            scriptTags.forEach(script => {
                try {
                    const jsonContent = script.replace(/<script type="application\/ld\+json">|<\/script>/g, '');
                    const data = JSON.parse(jsonContent);
                    structuredData.push(data);
                } catch (error) {
                    console.warn('Failed to parse structured data:', error.message);
                }
            });
        }

        return structuredData;
    }
}

module.exports = PageAnalyzer;
