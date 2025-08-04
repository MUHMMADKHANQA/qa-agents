const StableChangeDetector = require('./src/utils/stableChangeDetector');

async function main() {
    const detector = new StableChangeDetector({
        urlsFile: './data/urls/urls.csv',
        metadataDir: './output/metadata',
        concurrency: 2
    });

    try {
        const results = await detector.detectChanges();
        
        if (results.changedUrls.length > 0) {
            // You can add your own logic here to handle changed URLs
            // For example, send notifications or trigger the full metadata agent
            console.log('\nChanges were detected. You may want to:');
            console.log('1. Review the changes in the reported URLs');
            console.log('2. Run the full metadata agent if the changes are significant');
        }

        process.exit(0);
    } catch (error) {
        console.error('Failed to check for changes:', error.message);
        process.exit(1);
    }
}

main();
