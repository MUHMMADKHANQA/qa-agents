# 🌐 Generic URL Discovery Agent - Usage Guide

The QA Agents System is now completely **generic** and can work with any website! No more SauceDemo-specific hardcoding.

## 🚀 Quick Start - Any Website

### Method 1: Use Configuration Files
```bash
# Pre-configured for SauceDemo (with authentication)
npm run demo:saucedemo

# Generic e-commerce configuration
npm run demo:generic -- --config=ecommerce

# Default configuration
npm run demo:generic
```

### Method 2: Specify Target URL Directly
```bash
# Discover URLs for any website
npm run demo:generic -- --url=https://example.com
npm run demo:generic -- --url=https://github.com
npm run demo:generic -- --url=https://stackoverflow.com
```

### Method 3: Environment Variables
```bash
# Override any setting via environment variables
BASE_URL=https://mysite.com MAX_PAGES=25 npm run demo:generic
AI_ENHANCED_DISCOVERY=false HEADLESS=false npm run demo:generic
```

## 📋 Available Configurations

### 1. **SauceDemo Configuration** (`saucedemo.json`)
- **Target**: https://www.saucedemo.com
- **Features**: Authentication enabled, e-commerce focused
- **Usage**: `--config=saucedemo`

### 2. **E-commerce Configuration** (`ecommerce.json`) 
- **Target**: Generic e-commerce sites
- **Features**: Higher page limits, e-commerce patterns
- **Usage**: `--config=ecommerce`

### 3. **Default Configuration** (`config.json`)
- **Target**: Any website (configurable)
- **Features**: Balanced settings for general use
- **Usage**: Default when no config specified

## 🛠️ Configuration Customization

### Website-Specific Configuration
Create a new config file for your target website:

```json
{
  "project": {
    "name": "QA Agents - My Website",
    "version": "1.0.0"
  },
  "discovery": {
    "baseUrl": "https://my-website.com",
    "maxDepth": 4,
    "maxPages": 100,
    "timeout": 30000,
    "respectRobotsTxt": true,
    "followExternalLinks": false,
    "excludePatterns": [
      "*.pdf", "*.jpg", "*.png", "mailto:", "tel:", "#"
    ]
  },
  "authentication": {
    "enabled": true,
    "loginUrl": "https://my-website.com/login",
    "credentials": {
      "username": "testuser",
      "password": "testpass"
    },
    "loginSelectors": {
      "usernameField": "#email",
      "passwordField": "#password",
      "loginButton": ".submit-btn"
    },
    "successIndicator": ".dashboard"
  }
}
```

Save as `config/mysite.json` and use: `--config=mysite`

### Environment Variable Overrides
```bash
# Override base URL
export BASE_URL="https://my-target-site.com"

# Control discovery scope
export MAX_DEPTH=5
export MAX_PAGES=200

# AI settings
export AI_ENHANCED_DISCOVERY=true
export AI_MODEL="gpt-4"

# Browser settings
export HEADLESS=false
export BROWSER=firefox
```

## 🤖 AI Enhancement Features

The AI system now provides **generic analysis** for any website:

### Smart URL Suggestions
- **Admin panels**: `/admin`, `/dashboard`, `/management`
- **API endpoints**: `/api/`, `/v1/`, `/v2/`, `/graphql`
- **Authentication**: `/login`, `/register`, `/auth`
- **Content pages**: `/about`, `/contact`, `/help`, `/faq`
- **E-commerce**: `/cart`, `/checkout`, `/products`, `/shop`
- **Files**: `/robots.txt`, `/sitemap.xml`, `/.well-known/`

### Website Type Detection
Automatically adapts suggestions based on discovered content:
- **E-commerce sites**: Product, cart, checkout URLs
- **CMS/Blog sites**: Posts, categories, archives
- **SaaS applications**: Dashboard, settings, user management
- **Corporate sites**: About, services, contact pages

## 📊 Real-World Examples

### Example 1: E-commerce Site
```bash
npm run demo:generic -- --url=https://shop.example.com
```
**Discovers**: Product pages, cart, checkout, user accounts, admin panels

### Example 2: API Documentation Site
```bash
npm run demo:generic -- --url=https://docs.example.com  
```
**Discovers**: API endpoints, reference docs, examples, authentication

### Example 3: Corporate Website
```bash
npm run demo:generic -- --url=https://company.com
```
**Discovers**: About pages, services, contact forms, career pages

### Example 4: Authenticated Application
```json
// config/myapp.json
{
  "discovery": { "baseUrl": "https://app.example.com" },
  "authentication": {
    "enabled": true,
    "loginUrl": "https://app.example.com/signin",
    "credentials": { "username": "demo", "password": "demo123" },
    "loginSelectors": {
      "usernameField": "[name='email']",
      "passwordField": "[name='password']", 
      "loginButton": "[type='submit']"
    },
    "successIndicator": ".main-dashboard"
  }
}
```

## 🔧 Advanced Usage

### Programmatic Usage
```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

// Method 1: Direct configuration
const agent = new URLDiscoveryAgent({
  baseUrl: 'https://example.com',
  maxDepth: 3,
  maxPages: 50,
  enableAI: true
});

// Method 2: Load from config file
const ConfigLoader = require('./src/utils/configLoader');
const config = new ConfigLoader('./config/mysite.json').getDiscoveryConfig();
const agent = new URLDiscoveryAgent(config);

// Run discovery
const results = await agent.discoverUrls();
await agent.saveResults(results);
```

### Custom Authentication Flow
```javascript
const agent = new URLDiscoveryAgent({
  baseUrl: 'https://secure-app.com',
  authentication: {
    enabled: true,
    loginUrl: 'https://secure-app.com/auth/login',
    credentials: {
      username: process.env.TEST_USERNAME,
      password: process.env.TEST_PASSWORD
    },
    loginSelectors: {
      usernameField: '#username-input',
      passwordField: '#password-input',
      loginButton: '#login-submit'
    },
    successIndicator: '#user-dashboard'
  }
});

const results = await agent.discoverUrlsWithAuth();
```

## 🎯 Website Type Configurations

### 1. **SaaS/Web Applications**
```json
{
  "discovery": {
    "maxDepth": 4,
    "maxPages": 150,
    "followExternalLinks": false
  },
  "ai": { "temperature": 0.2 },
  "authentication": { "enabled": true }
}
```

### 2. **Content/Marketing Sites**
```json
{
  "discovery": {
    "maxDepth": 3,
    "maxPages": 100,
    "followExternalLinks": true
  },
  "ai": { "temperature": 0.4 }
}
```

### 3. **API/Documentation Sites**
```json
{
  "discovery": {
    "maxDepth": 5,
    "maxPages": 200,
    "excludePatterns": ["*.pdf", "#"]
  },
  "ai": { "temperature": 0.1 }
}
```

## 🔍 Discovery Results

### What You Get
- **Functional URLs**: Pages that actually exist and load
- **AI Suggestions**: Potential URLs based on common patterns
- **Page Analysis**: Content type, forms, interactive elements
- **Metadata**: Response codes, load times, page types
- **Error Reporting**: Failed URLs and reasons

### Output Format
```json
{
  "metadata": {
    "generatedAt": "2025-07-31T21:35:34.312Z",
    "baseUrl": "https://example.com",
    "agent": "QA Agents System",
    "version": "1.0.0"
  },
  "discoveredUrls": ["..."],
  "pageAnalysis": [
    {
      "url": "https://example.com",
      "title": "Homepage",
      "pageType": "home",
      "hasForm": true,
      "interactiveElements": {
        "buttons": 5,
        "inputs": 3,
        "forms": 1
      }
    }
  ],
  "statistics": {
    "totalDiscovered": 46,
    "totalProcessed": 2,
    "successRate": "100%"
  }
}
```

## 🚀 Next Steps

1. **Test with your website**: `npm run demo:generic -- --url=https://your-site.com`
2. **Create custom config**: Copy and modify existing config files
3. **Add authentication**: Configure login flow for protected areas
4. **Integrate into CI/CD**: Use for automated website analysis
5. **Build Module 2**: User flow analysis with discovered URLs

The QA Agents System is now ready to analyze **any website** on the internet! 🌐
