const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

async function main() {
    const agent = new URLMetadataAgent({
        urlsFile: './data/urls/urls.json',
        outputDir: './output/metadata/basic',
        playwright: {
            headless: true,
            viewport: { width: 1280, height: 720 }
        },
        auth: {
            credentials: {
                username: 'standard_user',
                password: 'secret_sauce'
            },
            loginUrl: 'https://www.saucedemo.com',
            selectors: {
                username: '#user-name',
                password: '#password',
                loginButton: '#login-button'
            },
            successIndicator: '.inventory_list'
        }
    });

    try {
        await agent.processUrls();
    } catch (error) {
        console.error('Failed to process URLs:', error.message);
        process.exit(1);
    }
}

main();
