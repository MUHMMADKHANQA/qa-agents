#!/usr/bin/env node

const FlowDiscoveryAgent = require('./src/agents/flowDiscoveryAgent');

async function testFlowDiscoveryMermaid() {
    console.log('🔍 Testing Enhanced Flow Discovery Agent (Mermaid Output)');
    console.log('========================================================\n');

    const agent = new FlowDiscoveryAgent({
        metadataDir: './output/metadata-basic',
        flowsDir: './data/flows',
        outputFormat: 'mermaid',
        ai: {
            enabled: true,
            model: 'gpt-4',
            temperature: 0.3,
            maxTokens: 2000
        }
    });

    try {
        const flows = await agent.discoverFlows();
        
        console.log('\n📊 Enhanced Flow Discovery Results:');
        console.log('===================================');
        
        flows.forEach((flow, index) => {
            console.log(`\n${index + 1}. ${flow.name}`);
            console.log(`   Category: ${flow.category}`);
            console.log(`   Priority: ${flow.priority}`);
            console.log(`   Business Value: ${flow.businessValue}`);
            console.log(`   Steps: ${flow.steps.length}`);
            console.log(`   Score: ${flow.metrics?.overallScore?.toFixed(2) || 'N/A'}`);
            console.log(`   Description: ${flow.description}`);
            
            // Show sample detailed flow
            console.log(`\n   Sample Flow Steps:`);
            flow.steps.forEach((step, stepIndex) => {
                console.log(`   ${stepIndex + 1}. ${step.action.toUpperCase()}: ${step.target} (${step.selector || 'N/A'})`);
            });
        });

        console.log('\n✅ Enhanced flow discovery test completed successfully!');
        console.log('📄 Flows saved in Mermaid Markdown format');
        console.log('🎨 Flow diagrams can be viewed in any Mermaid-compatible viewer');
        
    } catch (error) {
        console.error('❌ Enhanced flow discovery test failed:', error.message);
        process.exit(1);
    }
}

testFlowDiscoveryMermaid().catch(console.error); 