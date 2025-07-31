# URL Discovery Agent - Module 1

## Overview

The URL Discovery Agent is the first module of the QA Agents System, designed to automatically discover and extract URLs from websites using Playwright browser automation and optional AI enhancement through OpenAI integration.

## Features

### Core Capabilities
- **Automated URL Discovery**: Crawls websites to find all accessible URLs
- **Intelligent Page Analysis**: Analyzes page content, structure, and interactive elements
- **AI-Enhanced Discovery**: Uses OpenAI to suggest additional URLs based on patterns
- **Robots.txt Compliance**: Respects website crawling policies
- **Configurable Depth Control**: Limits crawling depth and page count
- **Multiple Input Modes**: Works with single base URL or predefined URL lists
- **Structured Output**: Saves results in organized JSON format with metadata

### Technical Features
- **URL Normalization**: Ensures consistent URL formatting
- **Duplicate Prevention**: Avoids processing the same URLs multiple times
- **Page Type Classification**: Automatically categorizes pages (login, product, cart, etc.)
- **Interactive Element Detection**: Identifies forms, buttons, and input fields
- **Error Handling**: Robust error handling and reporting
- **Performance Monitoring**: Tracks page load times and response codes

## Installation

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Setup Steps

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Install Playwright Browsers**
   ```bash
   npm run install-browsers
   ```

3. **Environment Configuration**
   ```bash
   cp .env.example .env
   # Edit .env with your OpenAI API key and configuration
   ```

4. **Configuration Setup**
   ```bash
   # Edit config/config.json for project-specific settings
   ```

## Configuration

### Environment Variables (.env)
```env
# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Project Configuration
PROJECT_NAME=QA_Agents_System
BASE_URL=https://www.saucedemo.com
MAX_DEPTH=3
MAX_PAGES=50

# Output Configuration
OUTPUT_DIRECTORY=./output
ENABLE_LOGGING=true

# Playwright Configuration
HEADLESS=true
BROWSER=chromium
TIMEOUT=30000

# AI Enhancement Settings
AI_ENHANCED_DISCOVERY=true
AI_MODEL=gpt-4
```

### Configuration File (config/config.json)
```json
{
  "discovery": {
    "baseUrl": "https://www.saucedemo.com",
    "maxDepth": 3,
    "maxPages": 50,
    "timeout": 30000,
    "respectRobotsTxt": true,
    "followExternalLinks": false,
    "excludePatterns": [
      "*.pdf", "*.jpg", "*.png", "*.gif",
      "mailto:", "tel:", "#"
    ]
  },
  "ai": {
    "enabled": true,
    "model": "gpt-4",
    "temperature": 0.3,
    "enhanceDiscovery": true
  },
  "output": {
    "directory": "./output",
    "format": "json",
    "includeMetadata": true
  }
}
```

## Usage

### Basic Usage

```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

// Initialize agent
const agent = new URLDiscoveryAgent({
    baseUrl: 'https://www.saucedemo.com',
    maxDepth: 2,
    maxPages: 20,
    enableAI: true
});

// Discover URLs
const results = await agent.discoverUrls();

// Save results
const outputPath = await agent.saveResults(results);
console.log(`Results saved to: ${outputPath}`);
```

### Advanced Usage with Client URL List

```javascript
// Predefined URL list from client
const clientUrls = [
    'https://www.saucedemo.com',
    'https://www.saucedemo.com/inventory.html',
    'https://www.saucedemo.com/cart.html'
];

const agent = new URLDiscoveryAgent({
    baseUrl: 'https://www.saucedemo.com',
    maxDepth: 1,
    maxPages: 10
});

// Discover from predefined list
const results = await agent.discoverUrls(clientUrls);
```

### Configuration Options

```javascript
const agent = new URLDiscoveryAgent({
    // Required
    baseUrl: 'https://example.com',
    
    // Discovery Control
    maxDepth: 3,                    // Maximum crawling depth
    maxPages: 50,                   // Maximum pages to process
    timeout: 30000,                 // Page load timeout (ms)
    waitTime: 2000,                 // Wait time between requests
    
    // Compliance & Filtering
    respectRobotsTxt: true,         // Check robots.txt
    followExternalLinks: false,     // Stay within domain
    excludePatterns: [              // URL patterns to exclude
        '*.pdf', '*.jpg', 'mailto:', '#'
    ],
    
    // AI Enhancement
    enableAI: true,                 // Use OpenAI for suggestions
    
    // Output
    outputDirectory: './output'     // Results directory
});
```

## Output Format

### Discovery Results Structure
```json
{
  "metadata": {
    "generatedAt": "2025-08-01T12:00:00.000Z",
    "baseUrl": "https://www.saucedemo.com",
    "agent": "URLDiscoveryAgent",
    "version": "1.0.0"
  },
  "configuration": {
    "maxDepth": 2,
    "maxPages": 20,
    "followExternalLinks": false,
    "aiEnhanced": true
  },
  "discoveredUrls": [
    "https://www.saucedemo.com",
    "https://www.saucedemo.com/inventory.html",
    "https://www.saucedemo.com/cart.html"
  ],
  "urlMetadata": {
    "https://www.saucedemo.com/inventory.html": {
      "foundOn": "https://www.saucedemo.com",
      "linkText": "Products",
      "depth": 1,
      "discoveredAt": "2025-08-01T12:00:01.000Z"
    }
  },
  "pageAnalysis": [
    {
      "url": "https://www.saucedemo.com",
      "title": "Swag Labs",
      "pageType": "home",
      "hasForm": true,
      "interactiveElements": {
        "buttons": [
          {
            "text": "Login",
            "type": "submit",
            "id": "login-button"
          }
        ],
        "inputs": [
          {
            "type": "text",
            "name": "user-name",
            "placeholder": "Username"
          },
          {
            "type": "password",
            "name": "password",
            "placeholder": "Password"
          }
        ],
        "forms": [
          {
            "action": "",
            "method": "POST",
            "inputs": 2
          }
        ]
      },
      "loadTime": 1250,
      "responseCode": 200
    }
  ],
  "statistics": {
    "totalDiscovered": 15,
    "totalProcessed": 12,
    "totalErrors": 0,
    "maxDepth": 2,
    "baseUrl": "https://www.saucedemo.com"
  },
  "errors": []
}
```

### Page Analysis Details

Each discovered page includes:
- **URL and Basic Info**: URL, title, description, page type
- **Interactive Elements**: Buttons, input fields, forms with details
- **Performance Metrics**: Load time, response codes
- **Discovery Metadata**: How and when the URL was found

### Page Type Classification

The agent automatically classifies pages into types:
- `home` - Homepage/landing pages
- `authentication` - Login/signin pages
- `catalog` - Product listing pages
- `product` - Individual product pages
- `shopping-cart` - Shopping cart pages
- `checkout` - Checkout process pages
- `profile` - User account/profile pages
- `content` - General content pages

## Demo and Testing

### Run Demo
```bash
npm run demo
```

### Run Tests
```bash
npm test
```

### Integration Testing
```bash
RUN_INTEGRATION_TESTS=true npm test
```

## AI Enhancement

When OpenAI integration is enabled, the agent:

1. **Analyzes Discovered Patterns**: Reviews found URLs to understand site structure
2. **Suggests Additional URLs**: Proposes URLs that commonly exist but weren't linked
3. **Identifies Missing Pages**: Finds administrative, API, or hidden pages
4. **Pattern Recognition**: Discovers URL patterns and variations

### AI Suggestions Include:
- Administrative interfaces
- API endpoints
- Mobile versions
- Alternative URL structures
- Hidden or non-linked pages

## Error Handling

The agent includes comprehensive error handling:

- **Network Errors**: Timeout, connection failures
- **HTTP Errors**: 404, 500, etc.
- **Page Errors**: JavaScript errors, loading issues
- **Parsing Errors**: Invalid HTML, broken links
- **Configuration Errors**: Invalid settings, missing files

All errors are logged with:
- Error type and message
- URL being processed
- Timestamp
- Context information

## Performance Considerations

### Optimization Features:
- **Concurrent Processing**: Multiple pages processed simultaneously
- **Intelligent Queuing**: Efficient URL queue management
- **Memory Management**: Automatic cleanup of browser resources
- **Rate Limiting**: Configurable delays between requests
- **Resource Filtering**: Excludes non-essential file types

### Recommendations:
- Start with lower `maxPages` and `maxDepth` for testing
- Use `respectRobotsTxt: true` for production
- Monitor memory usage for large sites
- Adjust `timeout` based on site performance
- Enable AI enhancement only when needed

## Integration with Other Modules

The URL Discovery Agent is designed to integrate with other QA modules:

### Module 2: User Flow Analysis
- Uses discovered URLs to map user journeys
- Analyzes page relationships and navigation paths
- Identifies critical user flows

### Module 3: Test Case Generation
- Generates test cases based on discovered pages
- Creates scenarios for each page type
- Tests interactive elements found during discovery

### Module 4: Automated Testing
- Executes tests on discovered URLs
- Validates page functionality
- Monitors for regressions

## Troubleshooting

### Common Issues:

1. **Browser Installation Issues**
   ```bash
   npx playwright install --force
   ```

2. **Permission Errors**
   - Check file system permissions
   - Ensure output directory is writable

3. **Network Timeouts**
   - Increase timeout values
   - Check network connectivity
   - Verify target site accessibility

4. **AI Enhancement Failures**
   - Verify OpenAI API key
   - Check API quota and usage
   - Ensure internet connectivity

5. **Memory Issues**
   - Reduce `maxPages` setting
   - Decrease `maxDepth`
   - Monitor system resources

### Debug Mode:
Enable detailed logging by setting environment variables:
```bash
DEBUG=* node examples/url-discovery-demo.js
```

## Future Enhancements

Planned improvements include:
- **Visual Regression Detection**: Screenshot comparison
- **Performance Monitoring**: Detailed performance metrics
- **Advanced AI Integration**: Custom model training
- **Real-time Monitoring**: Live site change detection
- **API Discovery**: Automatic API endpoint detection

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review error logs in output files
3. Verify configuration settings
4. Test with minimal settings first

The URL Discovery Agent provides a solid foundation for automated QA workflows, discovering the URLs and page structure needed for comprehensive testing automation.
