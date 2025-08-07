# Configuration Guide

## 📁 Configuration Files

### **Available Files:**
- `config/config.json` - Default configuration (AI disabled)
- `config/template.json` - Generic template for new projects

## 🚀 Quick Start

### **1. Use Default Configuration:**
```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

// Uses config/config.json by default
const agent = new URLDiscoveryAgent();
```

### **2. Use Custom Configuration:**
```javascript
const agent = new URLDiscoveryAgent({
    configPath: './config/your-project.json'
});
```

### **3. Use Inline Configuration:**
```javascript
const agent = new URLDiscoveryAgent({
    discovery: {
        baseUrl: 'https://your-website.com',
        maxDepth: 2,
        maxPages: 20
    },
    ai: {
        enabled: false,
        apiKey: null
    }
});
```

## 🔧 Configuration Structure

### **Required Fields:**
```json
{
  "discovery": {
    "baseUrl": "https://your-website.com",  // REQUIRED
    "maxDepth": 3,
    "maxPages": 50
  },
  "ai": {
    "enabled": false,
    "apiKey": null  // REQUIRED if AI enabled
  }
}
```

## 📋 Creating New Project Configs

### **Step 1: Copy Template**
```bash
cp config/template.json config/my-project.json
```

### **Step 2: Update Configuration**
```json
{
  "project": {
    "name": "My Project",
    "version": "1.0.0",
    "description": "My specific project configuration"
  },
  "discovery": {
    "baseUrl": "https://my-website.com",
    "maxDepth": 2,
    "maxPages": 30
  },
  "ai": {
    "enabled": true,
    "apiKey": "your-openai-api-key-here"
  }
}
```

### **Step 3: Use in Code**
```javascript
const agent = new URLDiscoveryAgent({
    configPath: './config/my-project.json'
});
```

## 🎯 Configuration Options

### **Discovery Settings:**
- `baseUrl` - Target website URL (REQUIRED)
- `maxDepth` - Maximum crawl depth (0-10)
- `maxPages` - Maximum pages to crawl (1-1000)
- `timeout` - Page load timeout in milliseconds
- `respectRobotsTxt` - Follow robots.txt rules
- `followExternalLinks` - Crawl external links

### **AI Settings:**
- `enabled` - Enable AI features
- `apiKey` - OpenAI API key (required if AI enabled)
- `model` - OpenAI model to use
- `temperature` - AI creativity level (0.0-1.0)
- `maxTokens` - Maximum response length

### **Playwright Settings:**
- `headless` - Run browser in headless mode
- `viewport` - Browser viewport size
- `userAgent` - Browser user agent string

### **Authentication Settings:**
- `enabled` - Enable authentication
- `loginUrl` - Login page URL
- `credentials` - Username and password
- `loginSelectors` - Form field selectors

## 🚨 Error Handling

### **Missing baseUrl:**
```
❌ Required configuration field missing: discovery.baseUrl
```

### **Missing API Key:**
```
❌ OpenAI API key is required when AI is enabled
```

### **Invalid Configuration:**
```
❌ Invalid base URL format: invalid-url
❌ maxDepth must be between 0 and 10
```

## 📊 Usage Examples

### **Basic Discovery (No AI):**
```javascript
const agent = new URLDiscoveryAgent({
    discovery: {
        baseUrl: 'https://example.com',
        maxDepth: 2,
        maxPages: 20
    },
    ai: {
        enabled: false,
        apiKey: null
    }
});
```

### **AI-Enhanced Discovery:**
```javascript
const agent = new URLDiscoveryAgent({
    discovery: {
        baseUrl: 'https://example.com',
        maxDepth: 3,
        maxPages: 50
    },
    ai: {
        enabled: true,
        apiKey: 'your-openai-api-key-here',
        model: 'gpt-4',
        temperature: 0.3
    }
});
```

### **With Authentication:**
```javascript
const agent = new URLDiscoveryAgent({
    discovery: {
        baseUrl: 'https://example.com'
    },
    authentication: {
        enabled: true,
        loginUrl: 'https://example.com/login',
        credentials: {
            username: 'user@example.com',
            password: 'password123'
        }
    }
});
```

## 🔄 Migration from Old Configs

### **Old Way (Multiple Files):**
```bash
config/
├── config-with-ai.json
├── config-without-ai.json
├── config-no-baseurl.json
└── ...
```

### **New Way (Single Template):**
```bash
config/
├── config.json          # Default
├── template.json        # Template for new projects
└── your-project.json   # Your specific project
```

## 🎯 Best Practices

### **1. Project-Specific Configs:**
- Copy `template.json` for each new project
- Name config files descriptively (e.g., `ecommerce-project.json`)
- Keep configs in version control

### **2. Security:**
- Never commit real API keys to git
- Use environment variables for sensitive data in production
- Validate configuration at startup

### **3. Organization:**
- One config file per project
- Clear naming convention
- Document project-specific settings

---

**🎉 Simplified configuration system with just 2 files: `config.json` (default) and `template.json` (template)!** 