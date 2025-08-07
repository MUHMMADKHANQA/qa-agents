# AI Service Usage Guide for Flow Discovery Agent

## ✅ **AI Service is Now Working!**

The Flow Discovery Agent now properly loads AI configuration from the config file and uses the OpenAI API to enhance flow analysis.

## 🔧 **Configuration Setup**

### **1. Config File Structure**
```json
{
  "ai": {
    "enabled": true,
    "model": "gpt-3.5-turbo",
    "temperature": 0.3,
    "maxTokens": 2000,
    "enhanceDiscovery": false,
    "urlDiscovery": false,
    "apiKey": "your-openai-api-key-here"
  }
}
```

### **2. Required Fields**
- **`enabled`**: Set to `true` to enable AI features
- **`model`**: Use `gpt-3.5-turbo` for better compatibility
- **`apiKey`**: Your OpenAI API key (required for AI features)
- **`temperature`**: Controls creativity (0.0-1.0)
- **`maxTokens`**: Maximum response length

## 🚀 **How to Use**

### **1. Basic Usage**
```bash
# Run with AI enhancement (loads from config file)
npm run flows:enhanced
```

### **2. Configuration Verification**
The agent will show:
```
🤖 AI Service initialized with API key
📂 Configuration:
   AI Enabled: true
   AI Model: gpt-3.5-turbo
   AI API Key: Provided
   AI Service Available: Yes
```

### **3. AI Enhancement Process**
```
🤖 Enhancing flows with AI analysis...
✅ AI analysis completed
📊 Enhanced flows with business insights
```

## 📊 **AI Features**

### **1. Flow Enhancement**
- **Business Impact Analysis**: High/Medium/Low assessments
- **User Experience Recommendations**: UX optimization suggestions
- **Edge Case Detection**: Potential error scenarios
- **Conversion Optimization**: Conversion improvement suggestions

### **2. Additional Flow Candidates**
- **AI-Generated Flows**: Based on website patterns
- **Enhanced Descriptions**: More detailed flow descriptions
- **Accessibility Considerations**: Accessibility recommendations
- **Mobile Responsiveness**: Mobile-specific insights

### **3. Enhanced Output**
```json
{
  "name": "Checkout Process",
  "description": "Complete purchase and payment process",
  "priority": "High",
  "businessValue": "High",
  "category": "E-commerce",
  "aiInsights": {
    "businessImpact": "High - Direct revenue impact",
    "conversionOptimization": "Streamline checkout steps",
    "userExperience": "Reduce form fields, add progress indicators",
    "edgeCases": "Payment failures, inventory issues",
    "accessibility": "Ensure keyboard navigation, screen reader support"
  }
}
```

## 🔍 **Troubleshooting**

### **1. API Key Issues**
```
⚠️ AI is enabled but no API key provided in config file
```
**Solution**: Add your OpenAI API key to `config/config.json`

### **2. Model Issues**
```
⚠️ Content analysis failed: 404 The model 'gpt-4' does not exist
```
**Solution**: Use `gpt-3.5-turbo` instead of `gpt-4`

### **3. Rate Limit Issues**
```
⚠️ Content analysis failed: Rate limit exceeded. Please try again later.
```
**Solution**: Wait a few minutes and try again, or upgrade your OpenAI plan

### **4. API Key Format**
```json
{
  "ai": {
    "apiKey": "sk-proj-your-actual-api-key-here"
  }
}
```

## 📁 **File Locations**

### **Config File**
```
config/config.json
```

### **Output Files**
```
output/flows/
├── checkout-process.json
├── product-search.json
├── user-authentication.json
├── user-registration.json
├── add-to-cart.json
└── flows-summary.json
```

## 🎯 **Best Practices**

### **1. API Key Security**
- Store API key in config file (not environment variables)
- Use project-specific config files
- Don't commit API keys to version control

### **2. Model Selection**
- Use `gpt-3.5-turbo` for better compatibility
- Use `gpt-4` only if you have access
- Adjust `maxTokens` based on your needs

### **3. Rate Limiting**
- Start with small datasets
- Implement retry logic for rate limits
- Monitor API usage

### **4. Error Handling**
- AI failures fall back to basic analysis
- Errors are logged but don't stop processing
- Check console output for AI status

## 📈 **Expected Output**

### **With AI Enabled**
```
🤖 AI Service initialized with API key
📂 Configuration:
   AI Enabled: true
   AI Model: gpt-3.5-turbo
   AI API Key: Provided
   AI Service Available: Yes

🔍 Starting Flow Discovery Analysis...
📂 Loading metadata files...
✅ Loaded 77 metadata files from 77 files
🔍 Analyzing website patterns...
✅ Analyzed 77 pages
📋 Generating flow candidates...
✅ Generated 5 flow candidates

🤖 Enhancing flows with AI analysis...
✅ AI analysis completed
📊 Enhanced flows with business insights

💾 Saving flows...
💾 Saved flow: checkout-process.json
💾 Saved flow: product-search.json
💾 Saved flow: user-authentication.json
💾 Saved flow: user-registration.json
💾 Saved flow: add-to-cart.json
📊 Saved flows summary: flows-summary.json
```

### **Without AI (Fallback)**
```
⚠️ AI is disabled in configuration
🔍 Starting Flow Discovery Analysis...
📂 Loading metadata files...
✅ Loaded 77 metadata files from 77 files
🔍 Analyzing website patterns...
✅ Analyzed 77 pages
📋 Generating flow candidates...
✅ Generated 5 flow candidates

🤖 Enhancing flows with AI analysis...
⚠️ AI service not available, using basic flow analysis
```

## 🎉 **Success Indicators**

✅ **AI Service Working:**
- `🤖 AI Service initialized with API key`
- `AI API Key: Provided`
- `AI Service Available: Yes`
- `🤖 Enhancing flows with AI analysis...`

✅ **Enhanced Output:**
- Flows include `aiInsights` section
- Business impact assessments
- User experience recommendations
- Edge case scenarios

The AI service is now fully integrated and working with the Flow Discovery Agent! 🚀 