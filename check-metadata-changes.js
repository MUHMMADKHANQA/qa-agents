const MetadataChangeDetector = require('./src/utils/metadataChangeDetector');

async function main() {
    const detector = new MetadataChangeDetector({
        urlsFile: './data/urls/urls.csv',
        metadataDir: './output/metadata',
        concurrency: 3
    });

    try {
        const results = await detector.detectChanges();
        
        if (results.changedUrls.length > 0) {
            // You can add your own logic here to handle changed URLs
            // For example, send notifications or trigger the full metadata agent
        }

        process.exit(0);
    } catch (error) {
        console.error('Failed to check for changes:', error.message);
        process.exit(1);
    }
}

main();
