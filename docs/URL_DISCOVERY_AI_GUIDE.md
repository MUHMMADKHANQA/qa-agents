# URL Discovery Agent - AI Toggle Guide

## 🎯 Overview

The **URL Discovery Agent** now supports flexible AI integration for URL discovery. You can choose to use AI enhancement for more comprehensive URL discovery or run in fast mode without AI for cost-effective and rapid discovery.

## 🚀 Quick Start

### **With AI Enhancement**
```bash
# Using npm script
npm run url-discovery:with-ai

# Direct command
node test-url-discovery-with-ai.js
```

### **Without AI (Fast Mode)**
```bash
# Using npm script
npm run url-discovery:without-ai

# Direct command
node test-url-discovery-without-ai.js
```

### **Using Configuration Files**
```bash
# With AI enabled
node examples/url-discovery-demo.js --config=config-with-ai

# Without AI
node examples/url-discovery-demo.js --config=config-without-ai
```

## 🔧 Configuration Options

### **AI Configuration**
```javascript
const agent = new URLDiscoveryAgent({
    ai: {
        enabled: true,              // Master AI toggle
        urlDiscovery: true,         // AI for URL discovery specifically
        model: 'gpt-4',            // OpenAI model to use
        temperature: 0.3,           // Creativity level (0.0-1.0)
        maxTokens: 2000             // Maximum response length
    }
});
```

### **Environment Variables**
```bash
# Enable AI (requires OpenAI API key)
export OPENAI_API_KEY="your-api-key-here"
export AI_ENABLED="true"

# Disable AI
export AI_ENABLED="false"
# or simply don't set OPENAI_API_KEY
```

## 📊 Feature Comparison

| Feature | With AI | Without AI |
|---------|---------|------------|
| **Discovery Method** | 🤖 AI + Crawling | 🕷️ Crawling Only |
| **URL Coverage** | 📈 Enhanced (AI suggestions) | 📋 Basic (crawled links) |
| **Processing Speed** | ⚠️ Slower (API calls) | ⚡ Faster (no API calls) |
| **Cost** | 💰 Uses OpenAI credits | 🆓 Free |
| **Hidden Pages** | ✅ AI suggests common patterns | ❌ Only discovered links |
| **API Endpoints** | ✅ AI suggests API routes | ❌ Only visible endpoints |
| **Admin Pages** | ✅ AI suggests admin areas | ❌ Only linked pages |
| **Error Handling** | ✅ AI-enhanced error detection | ✅ Basic error handling |

## 🎯 AI Enhancement Features

### **What AI Adds:**
- **Pattern-Based Discovery**: Suggests URLs based on common web application patterns
- **Hidden Page Detection**: Finds admin pages, API endpoints, and configuration files
- **Enhanced Coverage**: Discovers pages that might not be linked from visible pages
- **Intelligent Categorization**: Better classification of page types
- **Error Scenario Detection**: Identifies potential security and configuration issues

### **AI Suggests URLs for:**
1. **Common Web Pages**: login, register, contact, about, help, FAQ
2. **Administrative**: admin, dashboard, settings, profile, account
3. **API Endpoints**: /api/, /v1/, /v2/, /rest/, /graphql/
4. **Content Management**: blog, news, articles, posts, categories
5. **E-commerce**: cart, checkout, products, shop, orders
6. **System Files**: robots.txt, sitemap.xml, .well-known/
7. **Alternative Versions**: mobile (m.), API versions, language variants
8. **Development**: test, dev, staging, beta versions
9. **User Content**: uploads, media, assets, downloads
10. **Security Testing**: hidden pages, backup files, configuration files

## 🔧 Configuration Files

### **config-with-ai.json** (AI Enabled)
```json
{
  "ai": {
    "enabled": true,
    "urlDiscovery": true,
    "model": "gpt-4",
    "temperature": 0.3,
    "maxTokens": 2000
  }
}
```

### **config-without-ai.json** (AI Disabled)
```json
{
  "ai": {
    "enabled": false,
    "urlDiscovery": false
  }
}
```

## 🚀 Usage Examples

### **Basic Usage**
```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

// With AI
const agentWithAI = new URLDiscoveryAgent({
    ai: { enabled: true, urlDiscovery: true },
    discovery: { baseUrl: 'https://example.com' }
});

// Without AI
const agentWithoutAI = new URLDiscoveryAgent({
    ai: { enabled: false, urlDiscovery: false },
    discovery: { baseUrl: 'https://example.com' }
});
```

### **Advanced Configuration**
```javascript
const agent = new URLDiscoveryAgent({
    ai: {
        enabled: true,
        urlDiscovery: true,
        model: 'gpt-4',
        temperature: 0.3,
        maxTokens: 2000
    },
    discovery: {
        baseUrl: 'https://example.com',
        maxDepth: 3,
        maxPages: 50,
        timeout: 30000
    }
});
```

## 📊 Performance Comparison

### **Processing Time (20 pages):**
- **With AI**: ~5-10 minutes (includes API calls)
- **Without AI**: ~2-5 minutes (crawling only)

### **URL Discovery Rate:**
- **With AI**: 30-50% more URLs discovered
- **Without AI**: Standard crawling results

### **Cost Estimation:**
- **With AI**: ~$2-5 in OpenAI credits per run
- **Without AI**: $0

## 🎯 When to Use Each Option

### **Use WITH AI when:**
- ✅ You have OpenAI API credits
- ✅ Need comprehensive URL coverage
- ✅ Testing security and hidden pages
- ✅ Want to discover API endpoints
- ✅ Need admin page discovery
- ✅ Have time for slower processing

### **Use WITHOUT AI when:**
- ⚡ Need fast processing
- 🆓 Want to avoid API costs
- 🔄 Doing frequent discovery runs
- 📊 Only need basic link crawling
- 🧪 Testing or debugging
- 📈 Have a large number of sites to scan

## 🔍 AI Enhancement Process

### **How AI Enhancement Works:**
1. **Crawl Phase**: Standard link crawling and extraction
2. **Analysis Phase**: AI analyzes discovered URLs for patterns
3. **Suggestion Phase**: AI suggests additional URLs based on common patterns
4. **Validation Phase**: Suggested URLs are validated and deduplicated
5. **Integration Phase**: AI suggestions are merged with crawled URLs

### **AI Prompt Example:**
```
Analyze these discovered URLs from the website "example.com" and suggest additional URLs that might exist based on common web application patterns:

Discovered URLs:
https://example.com/
https://example.com/about
https://example.com/contact

Please suggest additional URLs that commonly exist on similar websites but might not have been discovered through link crawling.
```

## 🚨 Troubleshooting

### **AI Issues:**
```bash
# Check OpenAI API key
echo $OPENAI_API_KEY

# Test AI connection
npm run test:compatibility

# Disable AI if having issues
npm run url-discovery:without-ai
```

### **Configuration Issues:**
```javascript
// Force disable AI
const agent = new URLDiscoveryAgent({
    ai: { enabled: false, urlDiscovery: false }
});

// Check AI status
console.log('AI Enabled:', agent.aiEnabled);
```

### **Performance Issues:**
```javascript
// Reduce AI usage for faster processing
const agent = new URLDiscoveryAgent({
    ai: { 
        enabled: true,
        model: 'gpt-3.5-turbo',  // Faster model
        maxTokens: 1000           // Shorter responses
    }
});
```

## 📈 Best Practices

### **For AI-Enhanced Discovery:**
1. **Set Realistic Limits**: Don't scan too many pages with AI
2. **Monitor Costs**: Track OpenAI API usage
3. **Validate Results**: Review AI suggestions for accuracy
4. **Use Appropriate Models**: gpt-4 for accuracy, gpt-3.5-turbo for speed

### **For Fast Discovery:**
1. **Increase Depth**: Can afford deeper crawling without AI
2. **Batch Processing**: Run multiple sites quickly
3. **Frequent Updates**: Run regularly without cost concerns
4. **Focus on Coverage**: Maximize page count over AI enhancement

### **Hybrid Approach:**
1. **Initial Scan**: Run without AI for quick baseline
2. **AI Enhancement**: Run with AI on important sites
3. **Validation**: Manually review AI suggestions
4. **Iteration**: Refine based on results

## 🔄 Integration Examples

### **With CI/CD Pipeline:**
```bash
# Fast discovery in CI
npm run url-discovery:without-ai

# AI-enhanced discovery for important sites
npm run url-discovery:with-ai
```

### **With Monitoring:**
```javascript
// Monitor AI usage
const agent = new URLDiscoveryAgent({
    ai: { enabled: true },
    onAIUsage: (usage) => {
        console.log('AI tokens used:', usage.total_tokens);
    }
});
```

## 🎯 Advanced Configuration

### **Custom AI Prompts:**
```javascript
const agent = new URLDiscoveryAgent({
    ai: {
        enabled: true,
        customPrompt: `
        Analyze these URLs and suggest additional endpoints:
        {discoveredUrls}
        
        Focus on security testing and admin areas.
        `
    }
});
```

### **Selective AI Enhancement:**
```javascript
const agent = new URLDiscoveryAgent({
    ai: {
        enabled: true,
        urlDiscovery: true,
        enhanceDiscovery: false,  // Only URL discovery, not content analysis
        model: 'gpt-3.5-turbo'   // Faster model
    }
});
```

---

**🎉 The URL Discovery Agent now provides flexible AI integration for comprehensive or fast URL discovery based on your needs!** 