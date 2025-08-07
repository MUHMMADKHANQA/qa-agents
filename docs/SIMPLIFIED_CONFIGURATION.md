# Simplified Configuration System

## 🎯 Overview

The configuration system has been **simplified** to just **2 essential files**:

- `config/config.json` - Default configuration (AI disabled)
- `config/template.json` - Generic template for new projects

## 📁 Before vs After

### **❌ Before (Confusing):**
```
config/
├── config.json
├── config-with-ai.json
├── config-without-ai.json
├── config-no-baseurl.json
├── panda.json
├── luma.json
├── ecommerce.json
├── saucedemo.json
└── ...
```

### **✅ After (Clean):**
```
config/
├── config.json          # Default configuration
└── template.json        # Template for new projects
```

## 🚀 Usage

### **1. Use Default Configuration:**
```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

// Uses config/config.json by default
const agent = new URLDiscoveryAgent();
```

### **2. Create New Project Config:**
```bash
# Copy template for new project
cp config/template.json config/my-project.json

# Edit the config file
# Update baseUrl, AI settings, etc.
```

### **3. Use Custom Configuration:**
```javascript
const agent = new URLDiscoveryAgent({
    configPath: './config/my-project.json'
});
```

### **4. Use Inline Configuration:**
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

## 📋 Configuration Template

### **`config/template.json`:**
```json
{
  "project": {
    "name": "QA Agents Project",
    "version": "1.0.0",
    "description": "Generic QA automation project configuration"
  },
  "discovery": {
    "baseUrl": "https://your-website.com",
    "maxDepth": 3,
    "maxPages": 50,
    "timeout": 30000
  },
  "ai": {
    "enabled": false,
    "model": "gpt-4",
    "temperature": 0.3,
    "maxTokens": 2000,
    "apiKey": null
  },
  "playwright": {
    "headless": true,
    "viewport": { "width": 1280, "height": 720 }
  },
  "output": {
    "directory": "./output",
    "format": "json"
  }
}
```

## 🎯 Benefits

### **✅ Simplicity:**
- Only 2 configuration files
- Clear purpose for each file
- No confusion about which config to use

### **✅ Maintainability:**
- Easy to understand structure
- Single source of truth for defaults
- Simple template system

### **✅ Project Management:**
- Copy template for new projects
- Version control friendly
- Team collaboration friendly

### **✅ Flexibility:**
- Inline configuration override
- Custom config file support
- Environment-specific configs

## 🔧 Migration Guide

### **From Multiple Config Files:**
1. **Delete unnecessary files** (already done)
2. **Use `config.json` as default**
3. **Copy `template.json` for new projects**
4. **Update scripts to use simplified configs**

### **For Existing Projects:**
```bash
# Copy template for your project
cp config/template.json config/your-project.json

# Edit the config file
# Update baseUrl and other settings

# Use in your code
const agent = new URLDiscoveryAgent({
    configPath: './config/your-project.json'
});
```

## 🧪 Testing

### **Configuration Validation:**
```bash
npm run test:config
```

### **No Environment Dependencies:**
```bash
npm run test:no-env
```

### **Basic URL Discovery:**
```bash
npm run url-discovery:basic
```

### **AI-Enhanced URL Discovery:**
```bash
npm run url-discovery
```

## 📊 Updated Scripts

### **Package.json Scripts:**
```json
{
  "scripts": {
    "url-discovery": "node test-url-discovery-with-ai.js",
    "url-discovery:basic": "node test-url-discovery-without-ai.js",
    "test:config": "node test-config-validation.js",
    "test:no-env": "node test-no-env-dependencies.js"
  }
}
```

## 🎯 Best Practices

### **1. Project Organization:**
- One config file per project
- Clear naming convention
- Version control all configs

### **2. Configuration Management:**
- Use template for new projects
- Document project-specific settings
- Validate configuration at startup

### **3. Security:**
- Never commit real API keys
- Use environment variables in production
- Validate all required fields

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

## 📈 Results

### **✅ Simplified Structure:**
- **Before**: 8+ configuration files
- **After**: 2 essential files

### **✅ Clean Organization:**
- **Default config**: `config.json`
- **Template**: `template.json`
- **Project configs**: Copy from template

### **✅ Easy Maintenance:**
- Single source of truth
- Clear documentation
- Simple migration path

---

**🎉 Configuration system simplified from 8+ files to just 2 essential files!**

**✅ Clean, maintainable, and project-friendly configuration system** 