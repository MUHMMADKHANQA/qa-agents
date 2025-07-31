#!/usr/bin/env node

/**
 * CSV URL Agent Demo
 * Processes URLs from CSV files and creates detailed analysis reports
 */

const path = require('path');
const CSVUrlAgent = require('../src/agents/csvUrlAgent');

// Helper function to display help
function showHelp() {
    console.log(`
🌐 CSV URL Agent Demo
=====================

Process URLs from CSV files and generate detailed analysis reports.

Usage:
  node examples/csv-url-demo.js [options]

Options:
  --csv=<path>     Path to CSV file (default: data/urls/urls.csv)
  --config=<name>  Configuration name (saucedemo, ecommerce, generic)
  --help           Show this help message

Examples:
  # Process default CSV file
  node examples/csv-url-demo.js

  # Process specific CSV file
  node examples/csv-url-demo.js --csv=data/urls/custom-urls.csv

  # Use specific configuration
  node examples/csv-url-demo.js --config=saucedemo

Environment Variables:
  OPENAI_API_KEY   OpenAI API key for AI enhancements (optional)
  USERNAME         Username for authentication (if required)
  PASSWORD         Password for authentication (if required)

CSV File Format:
  URLs, requires_auth, page_title, page_description, page_keywords
  https://example.com,false,"Title","Description","keywords"
    `);
}

async function main() {
    try {
        // Parse command line arguments
        const args = process.argv.slice(2);
        const options = {};
        
        for (const arg of args) {
            if (arg === '--help') {
                showHelp();
                process.exit(0);
            } else if (arg.startsWith('--csv=')) {
                options.csvPath = arg.substring(6);
            } else if (arg.startsWith('--config=')) {
                options.configName = arg.substring(9);
            }
        }

        // Set default CSV path
        const csvPath = options.csvPath || path.join(__dirname, '..', 'data', 'urls', 'urls.csv');
        
        console.log('🌐 CSV URL Agent Demo');
        console.log('=====================');
        console.log(`📄 CSV File: ${csvPath}`);
        
        if (options.configName) {
            console.log(`📋 Configuration: ${options.configName}`);
        }

        // Initialize agent with configuration
        let agentConfig = {};
        if (options.configName) {
            // Load specific configuration
            const ConfigLoader = require('../src/utils/configLoader');
            const configLoader = new ConfigLoader();
            const config = configLoader.loadConfig(options.configName);
            agentConfig = config;
        }

        console.log('🔧 Initializing CSV URL Agent...');
        const agent = new CSVUrlAgent(agentConfig);

        console.log('🚀 Starting CSV URL processing...');
        console.log('==================================');

        // Process URLs from CSV
        const results = await agent.processCSVUrls(csvPath);

        // Save results
        const outputPath = await agent.saveResults(results, csvPath);

        // Generate validation report
        const validationReport = agent.generateValidationReport(results);

        console.log('📊 CSV URL Analysis Results');
        console.log('============================');
        console.log(`📄 Source CSV: ${csvPath}`);
        console.log(`🌐 Base URL: ${results.metadata.baseUrl}`);
        console.log(`🔗 Total URLs in CSV: ${results.configuration.totalUrlsInCSV}`);
        console.log(`✅ Successfully Processed: ${results.pageAnalysis.length}`);
        console.log(`❌ Errors: ${results.validation.totalErrors}`);
        console.log(`📈 Success Rate: ${results.validation.successRate}`);

        if (results.configuration.authenticationUsed) {
            console.log(`🔐 Authentication: Required and Used`);
        }

        console.log('\n📋 Validation Results:');
        console.log(`   ✅ Title Matches: ${validationReport.validation.titleMatches}/${results.pageAnalysis.length}`);
        console.log(`   📝 Description Matches: ${validationReport.validation.descriptionMatches}/${results.pageAnalysis.length}`);
        console.log(`   🏷️ Keyword Matches: ${validationReport.validation.keywordMatches}/${results.pageAnalysis.length}`);
        
        if (validationReport.validation.authenticationRequired > 0) {
            console.log(`   🔐 Auth Required URLs: ${validationReport.validation.authenticationRequired}`);
        }

        console.log('\n📄 Pages by Type:');
        Object.entries(validationReport.pageTypes).forEach(([type, count]) => {
            const emoji = getPageTypeEmoji(type);
            console.log(`   ${emoji} ${type}: ${count} pages`);
        });

        if (validationReport.issues.length > 0) {
            console.log('\n⚠️ Validation Issues Found:');
            validationReport.issues.slice(0, 5).forEach(issue => {
                console.log(`   🔍 ${issue.type.replace('_', ' ').toUpperCase()}: ${issue.url}`);
                console.log(`      Expected: "${issue.expected}"`);
                console.log(`      Actual: "${issue.actual}"`);
            });
            
            if (validationReport.issues.length > 5) {
                console.log(`   ... and ${validationReport.issues.length - 5} more issues`);
            }
        }

        console.log('\n🔍 Sample Page Analysis:');
        if (results.pageAnalysis.length > 0) {
            const sample = results.pageAnalysis[0];
            console.log(`   🌐 URL: ${sample.url}`);
            console.log(`   📝 Title: ${sample.actualContent.title}`);
            console.log(`   🏷️ Type: ${sample.actualContent.pageType}`);
            console.log(`   📋 Has Forms: ${sample.actualContent.hasForm}`);
            console.log(`   🔗 Interactive Elements: ${sample.interactiveElements.buttons.length} buttons, ${sample.interactiveElements.inputs.length} inputs`);
            
            if (sample.csvMetadata.requiresAuth) {
                console.log(`   🔐 Authentication: Required`);
            }
            
            if (sample.csvMetadata.expectedTitle) {
                const titleStatus = sample.validation.titleMatches ? '✅' : '❌';
                console.log(`   ${titleStatus} Title Validation: ${sample.validation.titleMatches ? 'Matches' : 'Differs'}`);
            }
        }

        console.log('\n💾 Output Files:');
        console.log(`   📄 Analysis results: ${path.basename(outputPath)}`);

        console.log('\n✅ CSV URL analysis completed successfully!');
        
        console.log('\n💡 Usage Examples:');
        console.log('   # Process default CSV file:');
        console.log('   node examples/csv-url-demo.js');
        console.log('   ');
        console.log('   # Process custom CSV file:');
        console.log('   node examples/csv-url-demo.js --csv=path/to/your/urls.csv');
        console.log('   ');
        console.log('   # Use authentication:');
        console.log('   USERNAME=test PASSWORD=secret node examples/csv-url-demo.js --config=saucedemo');

    } catch (error) {
        console.error('❌ CSV URL processing failed:', error.message);
        
        if (error.message.includes('CSV file not found')) {
            console.log('\n💡 Make sure your CSV file exists and has the correct format:');
            console.log('   URLs, requires_auth, page_title, page_description, page_keywords');
            console.log('   https://example.com,false,"Page Title","Description","keywords"');
        }
        
        if (error.message.includes('Authentication failed')) {
            console.log('\n💡 Set authentication credentials:');
            console.log('   USERNAME=your_username PASSWORD=your_password node examples/csv-url-demo.js');
        }
        
        process.exit(1);
    }
}

function getPageTypeEmoji(type) {
    const emojiMap = {
        'authentication': '🔐',
        'shopping-cart': '🛒',
        'checkout': '💳',
        'product': '📦',
        'inventory': '📋',
        'profile': '👤',
        'admin': '⚙️',
        'content': '📄',
        'home': '🏠',
        'unknown': '❓'
    };
    return emojiMap[type] || '📄';
}

if (require.main === module) {
    main();
}

module.exports = { main };
