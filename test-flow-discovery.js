#!/usr/bin/env node

const FlowDiscoveryAgent = require('./src/agents/flowDiscoveryAgent');

async function testFlowDiscovery() {
    console.log('🔍 Testing Flow Discovery Agent');
    console.log('===============================\n');

    const agent = new FlowDiscoveryAgent({
        metadataDir: './output/metadata-basic',
        flowsDir: './data/flows',
        ai: {
            enabled: true,
            model: 'gpt-4',
            temperature: 0.3,
            maxTokens: 2000
        }
    });

    try {
        const flows = await agent.discoverFlows();
        
        console.log('\n📊 Flow Discovery Results:');
        console.log('==========================');
        
        flows.forEach((flow, index) => {
            console.log(`\n${index + 1}. ${flow.name}`);
            console.log(`   Priority: ${flow.priority}`);
            console.log(`   Business Value: ${flow.businessValue}`);
            console.log(`   Steps: ${flow.steps.length}`);
            console.log(`   Score: ${flow.metrics?.overallScore?.toFixed(2) || 'N/A'}`);
            console.log(`   Description: ${flow.description}`);
        });

        console.log('\n✅ Flow discovery test completed successfully!');
        
    } catch (error) {
        console.error('❌ Flow discovery test failed:', error.message);
        process.exit(1);
    }
}

testFlowDiscovery().catch(console.error); 