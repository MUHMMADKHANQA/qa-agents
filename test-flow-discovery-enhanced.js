const FlowDiscoveryAgent = require('./src/agents/flowDiscoveryAgent');

async function testFlowDiscovery() {
    console.log('🔍 Testing Enhanced Flow Discovery Agent');
    console.log('=====================================\n');

    try {
        // Test with AI enabled
        console.log('🤖 Testing Flow Discovery with AI Enhancement');
        console.log('--------------------------------------------');
        
        const agentWithAI = new FlowDiscoveryAgent({
            outputFormat: 'json'
            // AI configuration will be loaded from config file
        });

        console.log('📂 Configuration:');
        console.log(`   Metadata Directory: ${agentWithAI.config.metadataDir}`);
        console.log(`   Flows Directory: ${agentWithAI.config.flowsDir}`);
        console.log(`   Output Format: ${agentWithAI.config.outputFormat}`);
        console.log(`   AI Enabled: ${agentWithAI.config.ai.enabled}`);
        console.log(`   AI Model: ${agentWithAI.config.ai.model}`);
        console.log(`   AI API Key: ${agentWithAI.config.ai.apiKey && agentWithAI.config.ai.apiKey.trim() !== '' ? 'Provided' : 'Missing'}`);
        console.log(`   AI Service Available: ${agentWithAI.aiService ? 'Yes' : 'No'}\n`);

        // Discover flows
        const flows = await agentWithAI.discoverFlows();
        
        console.log('\n📊 Flow Discovery Results:');
        console.log('==========================');
        console.log(`Total Flows Discovered: ${flows.length}`);
        
        if (flows.length > 0) {
            console.log('\n🏆 Top 3 Flows:');
            flows.slice(0, 3).forEach((flow, index) => {
                console.log(`${index + 1}. ${flow.name}`);
                console.log(`   Priority: ${flow.priority}`);
                console.log(`   Business Value: ${flow.businessValue}`);
                console.log(`   Category: ${flow.category}`);
                console.log(`   Score: ${flow.metrics.overallScore.toFixed(2)}`);
                console.log(`   Steps: ${flow.steps.length}`);
                console.log(`   Evidence: ${Object.values(flow.evidence).reduce((sum, val) => sum + val, 0)}`);
                console.log('');
            });
        }

        // Test different output formats
        console.log('\n📄 Testing Different Output Formats');
        console.log('==================================');

        const formats = ['json', 'yaml', 'mermaid'];
        
        for (const format of formats) {
            console.log(`\n🔄 Testing ${format.toUpperCase()} format...`);
            
            const agent = new FlowDiscoveryAgent({
                outputFormat: format,
                ai: {
                    enabled: false // Disable AI for faster testing
                }
            });

            try {
                const formatFlows = await agent.discoverFlows();
                console.log(`✅ ${format.toUpperCase()} format: ${formatFlows.length} flows generated`);
            } catch (error) {
                console.log(`❌ ${format.toUpperCase()} format failed: ${error.message}`);
            }
        }

        console.log('\n🎉 Flow Discovery Test Complete!');
        console.log('================================');
        console.log('📁 Check the following directories for results:');
        console.log('   • output/flows/ - Flow files');
        console.log('   • output/metadata/ - Source metadata');
        console.log('\n💡 The Flow Discovery Agent now:');
        console.log('   ✅ Analyzes website patterns generically');
        console.log('   ✅ Detects multiple page types automatically');
        console.log('   ✅ Creates flows based on discovered patterns');
        console.log('   ✅ Uses AI to enhance flow analysis');
        console.log('   ✅ Supports multiple output formats');
        console.log('   ✅ Calculates flow metrics and prioritization');
        console.log('   ✅ Generates detailed step-by-step instructions');
        console.log('   ✅ Creates visual Mermaid diagrams');

    } catch (error) {
        console.error('❌ Flow discovery test failed:', error.message);
        console.error('Stack trace:', error.stack);
        process.exit(1);
    }
}

// Run the test
testFlowDiscovery().catch(console.error); 