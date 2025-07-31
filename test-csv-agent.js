#!/usr/bin/env node

/**
 * Test CSV URL Agent functionality
 * Validates the CSV URL Agent with sample data
 */

const CSVUrlAgent = require('./src/agents/csvUrlAgent');
const path = require('path');
const fs = require('fs');

async function testCSVAgent() {
    console.log('🧪 Testing CSV URL Agent');
    console.log('=========================');

    try {
        // Test 1: Basic functionality without authentication
        console.log('\n📋 Test 1: Basic CSV processing');
        const agent = new CSVUrlAgent();
        
        const csvPath = path.join(__dirname, 'data', 'urls', 'urls.csv');
        console.log(`📄 Testing with CSV: ${csvPath}`);
        
        if (!fs.existsSync(csvPath)) {
            console.error('❌ CSV file not found');
            process.exit(1);
        }

        // Process URLs (this will use standard configuration)
        const results = await agent.processCSVUrls(csvPath);
        
        console.log(`✅ Processed ${results.processedUrls.length} URLs`);
        console.log(`📊 Success rate: ${results.validation.successRate}`);
        
        // Save results
        const outputPath = await agent.saveResults(results, csvPath);
        console.log(`💾 Results saved to: ${outputPath}`);

        // Test 2: Validation report
        console.log('\n📊 Test 2: Validation report generation');
        const report = agent.generateValidationReport(results);
        
        console.log(`✅ Title matches: ${report.validation.titleMatches}/${results.pageAnalysis.length}`);
        console.log(`📝 Description matches: ${report.validation.descriptionMatches}/${results.pageAnalysis.length}`);
        console.log(`🏷️ Keyword matches: ${report.validation.keywordMatches}/${results.pageAnalysis.length}`);
        
        console.log('\n📄 Page types found:');
        Object.entries(report.pageTypes).forEach(([type, count]) => {
            console.log(`   - ${type}: ${count} pages`);
        });

        console.log('\n✅ All tests passed! CSV URL Agent is working correctly.');
        
        return true;

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        return false;
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    testCSVAgent()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('❌ Test execution failed:', error);
            process.exit(1);
        });
}

module.exports = { testCSVAgent };
