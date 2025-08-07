#!/usr/bin/env node

const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');
const fs = require('fs');
const path = require('path');

async function testAuthOutputSimple() {
    console.log('🔐 Testing Authentication Output Storage (Simple)');
    console.log('================================================\n');

    try {
        // Test with authentication enabled but limited discovery
        console.log('✅ Test: URL Discovery with Authentication Output (Limited)');
        const agent = new URLDiscoveryAgent({
            configPath: './config/config.json'
        });

        // Modify config to limit discovery for testing
        agent.config.maxPages = 3; // Only process 3 pages
        agent.config.maxDepth = 1; // Only depth 1

        console.log('🚀 Starting limited URL discovery with authentication...');
        const results = await agent.discoverUrls();

        console.log('\n📊 Discovery Results:');
        console.log(`   📄 Total URLs discovered: ${results.discoveredUrls.length}`);
        console.log(`   🔐 Authenticated pages: ${results.statistics.authenticatedPages}`);
        console.log(`   👤 Guest pages: ${results.statistics.guestPages}`);
        console.log(`   🔒 Requires authentication: ${results.statistics.requiresAuthentication}`);
        console.log(`   🌐 Public pages: ${results.statistics.publicPages}`);

        // Save results to test the output format
        const outputPath = await agent.saveResults(results, 'test-auth-output-simple.json');
        console.log(`\n💾 Results saved to: ${outputPath}`);

        // Read and analyze the saved file
        if (fs.existsSync(outputPath)) {
            const savedData = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
            
            console.log('\n📋 Output File Analysis:');
            console.log(`   📄 Total URLs in file: ${savedData.discoveredUrls?.length || 0}`);
            console.log(`   📊 URL Metadata entries: ${Object.keys(savedData.urlMetadata || {}).length}`);
            console.log(`   📈 Page Analysis entries: ${savedData.pageAnalysis?.length || 0}`);

            // Check authentication information in URL metadata
            if (savedData.urlMetadata) {
                const authUrls = Object.values(savedData.urlMetadata).filter(meta => meta.requiresAuthentication);
                const publicUrls = Object.values(savedData.urlMetadata).filter(meta => !meta.requiresAuthentication);
                const authModeUrls = Object.values(savedData.urlMetadata).filter(meta => meta.discoveredInAuthenticatedMode);

                console.log(`   🔒 URLs requiring authentication: ${authUrls.length}`);
                console.log(`   🌐 Public URLs: ${publicUrls.length}`);
                console.log(`   🔐 URLs discovered in auth mode: ${authModeUrls.length}`);

                // Show sample URLs with authentication info
                console.log('\n📋 Sample URLs with Authentication Info:');
                const sampleUrls = Object.entries(savedData.urlMetadata).slice(0, 5);
                sampleUrls.forEach(([url, meta]) => {
                    console.log(`   ${url}`);
                    console.log(`      🔒 Requires Auth: ${meta.requiresAuthentication ? 'Yes' : 'No'}`);
                    console.log(`      🔐 Discovered in Auth Mode: ${meta.discoveredInAuthenticatedMode ? 'Yes' : 'No'}`);
                    console.log(`      📄 Found on: ${meta.foundOn}`);
                });
            }

            // Check authentication information in page analysis
            if (savedData.pageAnalysis) {
                const authPages = savedData.pageAnalysis.filter(page => page.requiresAuthentication);
                const publicPages = savedData.pageAnalysis.filter(page => !page.requiresAuthentication);
                const authModePages = savedData.pageAnalysis.filter(page => page.discoveredInAuthenticatedMode);

                console.log(`\n📊 Page Analysis Authentication Info:`);
                console.log(`   🔒 Pages requiring authentication: ${authPages.length}`);
                console.log(`   🌐 Public pages: ${publicPages.length}`);
                console.log(`   🔐 Pages discovered in auth mode: ${authModePages.length}`);

                // Show sample pages with authentication info
                console.log('\n📋 Sample Pages with Authentication Info:');
                const samplePages = savedData.pageAnalysis.slice(0, 3);
                samplePages.forEach((page, index) => {
                    console.log(`   ${index + 1}. ${page.url}`);
                    console.log(`      🔒 Requires Auth: ${page.requiresAuthentication ? 'Yes' : 'No'}`);
                    console.log(`      🔐 Discovered in Auth Mode: ${page.discoveredInAuthenticatedMode ? 'Yes' : 'No'}`);
                    console.log(`      📄 Type: ${page.pageType}`);
                });
            }

            // Check statistics
            if (savedData.statistics) {
                console.log(`\n📈 Authentication Statistics:`);
                console.log(`   🔐 Authenticated pages: ${savedData.statistics.authenticatedPages}`);
                console.log(`   👤 Guest pages: ${savedData.statistics.guestPages}`);
                console.log(`   🔒 Requires authentication: ${savedData.statistics.requiresAuthentication}`);
                console.log(`   🌐 Public pages: ${savedData.statistics.publicPages}`);

                if (savedData.statistics.authenticationStats) {
                    console.log(`\n📊 Detailed Authentication Stats:`);
                    console.log(`   🔐 Discovered in auth mode: ${savedData.statistics.authenticationStats.discoveredInAuthMode}`);
                    console.log(`   👤 Discovered in guest mode: ${savedData.statistics.authenticationStats.discoveredInGuestMode}`);
                    console.log(`   🔒 Requires auth: ${savedData.statistics.authenticationStats.requiresAuth}`);
                    console.log(`   🌐 Public access: ${savedData.statistics.authenticationStats.publicAccess}`);
                }
            }

            // Show sample of the actual JSON structure
            console.log('\n📄 Sample JSON Structure:');
            const sampleUrl = Object.keys(savedData.urlMetadata || {})[0];
            if (sampleUrl) {
                console.log(`   URL: ${sampleUrl}`);
                console.log(`   Metadata:`, JSON.stringify(savedData.urlMetadata[sampleUrl], null, 2));
            }

        } else {
            console.log('❌ Output file not found');
        }

        console.log('\n✅ Authentication output test completed successfully!');
        return results;

    } catch (error) {
        console.error('❌ Authentication output test failed:', error.message);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    }
}

// Run the test
testAuthOutputSimple().catch(console.error); 