#!/usr/bin/env node

const CSVUrlAgent = require('../src/agents/csvUrlAgent');
const path = require('path');
const fs = require('fs');

async function testEnhancedCSVAgent() {
    try {
        // Load SauceDemo configuration
        const sauceDemoConfig = JSON.parse(
            fs.readFileSync(path.join(__dirname, '..', 'config', 'saucedemo.json'), 'utf8')
        );

        // Initialize agent with SauceDemo configuration
        const agent = new CSVUrlAgent({
            ...sauceDemoConfig,
            playwright: {
                ...sauceDemoConfig.playwright,
                headless: false, // Set to true for production
                viewport: { width: 1280, height: 720 }
            },
            authentication: {
                enabled: true,
                loginUrl: 'https://www.saucedemo.com',
                credentials: {
                    username: 'standard_user',
                    password: 'secret_sauce'
                },
                loginSelectors: {
                    usernameField: '#user-name',
                    passwordField: '#password',
                    loginButton: '#login-button'
                },
                successIndicator: '.inventory_list'
            },
            output: {
                ...sauceDemoConfig.output,
                directory: path.join(__dirname, '..', 'output')
            }
        });

        console.log('🤖 Enhanced CSV URL Agent initialized');
        console.log('');

        // Process URLs from CSV
        const csvPath = path.join(__dirname, '..', 'data', 'urls', 'urls.csv');
        console.log(`📂 Processing URLs from: ${csvPath}`);
        
        const results = await agent.processCSVUrls(csvPath);
        
        // Display summary
        console.log('');
        console.log('📊 Analysis Summary:');
        console.log('==================');
        console.log(`Total URLs: ${results.configuration.totalUrlsInCSV}`);
        console.log(`Processed: ${results.validation.totalProcessed}`);
        console.log(`Errors: ${results.validation.totalErrors}`);
        console.log(`Success Rate: ${results.validation.successRate}`);
        console.log('');
        
        // Show metadata file locations
        console.log('📁 Metadata Files:');
        results.pageAnalysis.pages.forEach(page => {
            console.log(`${page.url} -> ${page.metadataPath}`);
            console.log(`Status: ${page.hasChanged ? '🔄 Updated' : '✅ Unchanged'}`);
            console.log('');
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

// Run the test
testEnhancedCSVAgent().catch(console.error);
