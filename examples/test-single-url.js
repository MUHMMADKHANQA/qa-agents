const CSVUrlAgent = require('../src/agents/csvUrlAgent');
const path = require('path');
const fs = require('fs');

async function testSpecificUrl() {
    try {
        // Load SauceDemo configuration
        const sauceDemoConfig = JSON.parse(
            fs.readFileSync(path.join(__dirname, '..', 'config', 'saucedemo.json'), 'utf8')
        );

        // Initialize agent with minimal configuration
        const agent = new CSVUrlAgent({
            playwright: {
                headless: false,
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
            timeout: 30000
        });

        // Initialize browser
        await agent.initialize();

        // Test authentication
        console.log('🔐 Testing authentication...');
        const authSuccess = await agent.performAuthentication();
        console.log(authSuccess ? '✅ Authentication successful' : '❌ Authentication failed');

        // Test one specific URL
        const testUrl = 'https://www.saucedemo.com/inventory.html';
        console.log(`\n🌐 Testing URL: ${testUrl}`);
        
        const page = await agent.context.newPage();
        const analysis = await agent.analyzePageContent(page, {
            url: testUrl,
            requiresAuth: true
        });

        console.log('\n📊 Analysis Results:');
        console.log(JSON.stringify(analysis, null, 2));

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        if (agent && agent.browser) {
            await agent.browser.close();
        }
    }
}

// Run the test
testSpecificUrl().catch(console.error);
