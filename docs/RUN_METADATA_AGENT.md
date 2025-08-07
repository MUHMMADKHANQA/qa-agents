# Running the URL Metadata Agent

The URL Metadata Agent extracts and monitors webpage metadata from URLs stored in the JSON file. It can process all discovered URLs and generate comprehensive metadata for each page.

## 🚀 Quick Start

### Basic Usage

```bash
# Run with default settings
node test-metadata-agent.js
```

### With Custom Configuration

```javascript
const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata',
    playwright: {
        headless: true,
        viewport: { width: 1280, height: 720 }
    },
    ai: {
        enabled: true,
        model: 'gpt-3.5-turbo',
        temperature: 0.3,
        maxTokens: 1000
    }
});

await agent.processUrls();
```

## 📋 Configuration Options

### Basic Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `urlsFile` | string | `./data/urls/urls.json` | Path to JSON file containing URLs |
| `outputDir` | string | `./output/metadata` | Directory to save metadata files |
| `playwright.headless` | boolean | `true` | Run browser in headless mode |
| `playwright.viewport` | object | `{width: 1280, height: 720}` | Browser viewport size |

### AI Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `ai.enabled` | boolean | `true` | Enable AI enhancement |
| `ai.model` | string | `gpt-3.5-turbo` | OpenAI model to use |
| `ai.temperature` | number | `0.3` | AI response randomness |
| `ai.maxTokens` | number | `1000` | Maximum tokens for AI responses |

### Authentication Configuration

```javascript
auth: {
    credentials: {
        username: 'your_username',
        password: 'your_password'
    },
    loginUrl: 'https://example.com/login',
    selectors: {
        username: '#username',
        password: '#password',
        loginButton: '#login-button'
    },
    successIndicator: '.dashboard'
}
```

## 🎯 Usage Examples

### 1. Basic Run (All URLs)

```bash
# Process all URLs from the JSON file
node test-metadata-agent.js
```

### 2. Custom Configuration

```javascript
const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

async function runMetadataAgent() {
    const agent = new URLMetadataAgent({
        urlsFile: './data/urls/urls.json',
        outputDir: './output/custom-metadata',
        playwright: {
            headless: false, // Show browser window
            viewport: { width: 1920, height: 1080 }
        },
        ai: {
            enabled: true,
            model: 'gpt-4',
            temperature: 0.7,
            maxTokens: 2000
        }
    });

    try {
        await agent.processUrls();
        console.log('✅ Metadata extraction completed!');
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

runMetadataAgent();
```

### 3. Process Specific URLs

```javascript
const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

async function processSpecificUrls() {
    const agent = new URLMetadataAgent();
    
    await agent.initialize();
    
    const specificUrls = [
        'https://example.com/page1',
        'https://example.com/page2',
        'https://example.com/page3'
    ];
    
    for (const url of specificUrls) {
        try {
            await agent.processUrl(url);
            console.log(`✅ Processed: ${url}`);
        } catch (error) {
            console.error(`❌ Failed: ${url} - ${error.message}`);
        }
    }
    
    await agent.cleanup();
}

processSpecificUrls();
```

### 4. Test AI Features

```bash
# Run the AI metadata test
node examples/test-ai-metadata.js
```

## 📊 Output Structure

The agent generates metadata files in the output directory with the following structure:

```json
{
  "url": "https://example.com/page",
  "timestamp": "2025-01-27T10:30:00.000Z",
  "title": "Page Title",
  "meta": {
    "description": "Page description",
    "keywords": "keyword1, keyword2",
    "robots": "index, follow"
  },
  "structure": {
    "headers": {
      "h1": ["Main Heading"],
      "h2": ["Sub Heading 1", "Sub Heading 2"]
    },
    "lists": {
      "ordered": [3],
      "unordered": [5]
    },
    "forms": [...],
    "navigation": {...}
  },
  "ai": {
    "enhancedMetadata": {
      "metaDescription": "Enhanced description",
      "keywords": ["keyword1", "keyword2"],
      "category": "product-page",
      "qualityScore": 85,
      "entities": ["entity1", "entity2"],
      "freshness": "current"
    },
    "contentAnalysis": {
      "analysis": "Detailed content analysis...",
      "type": "product",
      "timestamp": "2025-01-27T10:30:00.000Z"
    }
  },
  "hash": "abc123def456..."
}
```

## 🔧 Advanced Configuration

### Parallel Processing

```javascript
const agent = new URLMetadataAgent({
    // ... other config
    concurrency: 5 // Process 5 URLs simultaneously
});
```

### Custom File Naming

```javascript
// Override the default filename generation
agent.getMetadataFilename = (url) => {
    const urlObj = new URL(url);
    return `${urlObj.hostname}_${Date.now()}.json`;
};
```

### Error Handling

```javascript
const agent = new URLMetadataAgent({
    // ... other config
    errorHandling: {
        retryAttempts: 3,
        retryDelay: 1000,
        continueOnError: true
    }
});
```

## 🚨 Troubleshooting

### Common Issues

1. **Browser Launch Failed**
   ```bash
   # Install Playwright browsers
   npx playwright install
   ```

2. **OpenAI API Errors**
   ```bash
   # Set your OpenAI API key
   export OPENAI_API_KEY="your-api-key"
   ```

3. **Memory Issues with Large URL Lists**
   ```javascript
   // Process in smaller batches
   const agent = new URLMetadataAgent({
       batchSize: 10 // Process 10 URLs at a time
   });
   ```

4. **Authentication Issues**
   ```javascript
   // Disable authentication if not needed
   const agent = new URLMetadataAgent({
       auth: null
   });
   ```

### Debug Mode

```javascript
const agent = new URLMetadataAgent({
    debug: true, // Enable detailed logging
    playwright: {
        headless: false, // Show browser window
        slowMo: 1000 // Slow down actions for debugging
    }
});
```

## 📈 Performance Tips

1. **Use Headless Mode**: Set `playwright.headless: true` for faster processing
2. **Limit Concurrency**: Use `concurrency: 3-5` to avoid overwhelming the target site
3. **Disable AI**: Set `ai.enabled: false` for faster processing without AI enhancement
4. **Batch Processing**: Process URLs in smaller batches for large datasets

## 🎯 Next Steps

After running the metadata agent:

1. **Review Output**: Check the generated metadata files in the output directory
2. **Analyze Changes**: Use the hash values to detect content changes
3. **Set Up Monitoring**: Create a cron job to run the agent periodically
4. **Integrate with CI/CD**: Add metadata extraction to your deployment pipeline

## 📞 Support

For issues or questions:
- Check the troubleshooting section above
- Review the generated error logs
- Test with a single URL first
- Verify your OpenAI API key is valid 