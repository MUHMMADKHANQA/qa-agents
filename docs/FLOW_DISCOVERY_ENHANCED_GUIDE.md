# Enhanced Flow Discovery Agent Guide

## Overview

The Flow Discovery Agent has been significantly enhanced to be more generic, accurate, and intelligent. It now analyzes website patterns dynamically and creates flows based on discovered patterns rather than hardcoded assumptions.

## Key Improvements

### 🎯 **Generic Pattern Detection**
- **Before**: Hardcoded Magento-specific patterns
- **After**: Dynamic pattern detection for any website

### 🤖 **AI-Powered Analysis**
- Uses OpenAI to enhance flow analysis
- Provides business impact assessments
- Suggests additional flow candidates
- Offers UX recommendations

### 📊 **Intelligent Flow Generation**
- Analyzes website structure automatically
- Detects page types based on content and URLs
- Identifies form purposes and button actions
- Creates flows based on discovered evidence

## How It Works

### 1. **Website Pattern Analysis**
```javascript
// Analyzes metadata to understand website structure
const patterns = {
    domains: new Set(),           // All domains found
    urlPatterns: {},              // URL path patterns
    pageTypes: {},                // Detected page types
    forms: {},                    // Form purposes
    buttons: {},                  // Button actions
    navigation: {}                // Navigation structure
};
```

### 2. **Generic Page Type Detection**
```javascript
const typePatterns = {
    home: ['/', '/home', '/index', 'homepage'],
    login: ['/login', '/signin', '/auth', 'login'],
    register: ['/register', '/signup', '/create-account'],
    product: ['/product', '/item', '/goods'],
    category: ['/category', '/catalog', '/collection'],
    cart: ['/cart', '/basket', '/shopping-cart'],
    checkout: ['/checkout', '/payment', '/order'],
    search: ['/search', '/find', 'search'],
    profile: ['/profile', '/account', '/dashboard'],
    contact: ['/contact', '/about', '/help'],
    blog: ['/blog', '/news', '/articles'],
    admin: ['/admin', '/manage', '/control']
};
```

### 3. **Form Purpose Detection**
```javascript
const formPatterns = {
    login: ['login', 'signin', 'auth', 'sign-in'],
    register: ['register', 'signup', 'create', 'join'],
    search: ['search', 'find', 'query'],
    contact: ['contact', 'message', 'inquiry'],
    checkout: ['checkout', 'payment', 'order'],
    addToCart: ['cart', 'add', 'buy'],
    newsletter: ['newsletter', 'subscribe', 'email'],
    filter: ['filter', 'sort', 'category']
};
```

### 4. **Button Action Detection**
```javascript
const buttonPatterns = {
    addToCart: ['add to cart', 'add to bag', 'buy now'],
    checkout: ['checkout', 'proceed', 'place order'],
    login: ['login', 'sign in', 'signin'],
    register: ['register', 'sign up', 'create account'],
    search: ['search', 'find', 'go'],
    contact: ['contact', 'message', 'send'],
    subscribe: ['subscribe', 'newsletter', 'join'],
    filter: ['filter', 'sort', 'apply']
};
```

## Flow Types Generated

### 🔐 **Authentication Flows**
- **User Login**: Email/password authentication
- **User Registration**: Account creation process
- **Password Reset**: Recovery flow

### 🛒 **E-commerce Flows**
- **Add to Cart**: Product selection and cart addition
- **Checkout Process**: Complete purchase flow
- **Product Search**: Search and discovery
- **Category Browsing**: Browse by category

### 📝 **Content Flows**
- **Content Browsing**: Article/blog reading
- **Newsletter Subscription**: Email signup
- **Contact Form**: Inquiry submission

## AI Enhancement Features

### 📈 **Business Impact Analysis**
- High/Medium/Low business value assessment
- Conversion optimization suggestions
- User experience recommendations

### 🔍 **Edge Case Detection**
- Potential error scenarios
- Accessibility considerations
- Mobile responsiveness issues

### 📊 **Flow Prioritization**
- Evidence-based scoring
- Depth and breadth metrics
- Overall priority calculation

## Usage

### Basic Usage
```bash
# Run with AI enhancement
npm run flows:enhanced

# Run with specific output format
npm run flows:yaml
npm run flows:mermaid
```

### Configuration
```javascript
const agent = new FlowDiscoveryAgent({
    metadataDir: './output/metadata',
    flowsDir: './output/flows',
    outputFormat: 'json', // 'json', 'yaml', 'mermaid'
    ai: {
        enabled: true,
        model: 'gpt-4',
        temperature: 0.3,
        maxTokens: 3000,
        apiKey: 'your-openai-api-key'
    }
});
```

## Output Formats

### 1. **JSON Format**
```json
{
  "name": "User Authentication",
  "description": "User login and authentication process",
  "priority": "High",
  "businessValue": "High",
  "category": "Authentication",
  "steps": [
    {
      "page": "home",
      "action": "click",
      "target": "Login Link",
      "description": "User clicks login/sign in link",
      "selector": "a[href*='login'], .login-link, #login"
    }
  ],
  "evidence": {
    "loginForms": 2,
    "emailInputs": 3,
    "passwordInputs": 2
  },
  "metrics": {
    "depth": 5,
    "breadth": 3,
    "overallScore": 2.8
  }
}
```

### 2. **YAML Format**
```yaml
name: User Authentication
description: User login and authentication process
priority: High
businessValue: High
category: Authentication
steps:
  - page: home
    action: click
    target: Login Link
    description: User clicks login/sign in link
    selector: a[href*='login'], .login-link, #login
```

### 3. **Mermaid Format**
```markdown
# User Authentication

## Flow Description
User login and authentication process

## Priority: High | Business Value: High

## Mermaid Flow Diagram

```mermaid
flowchart TD
    Start([Start]) --> A[User clicks login/sign in link]
    A --> B[User enters email address]
    B --> C[User enters password]
    C --> D[User submits login form]
    D --> End([End])
```

## Detailed Steps

```
[Start] → [Navigate to "home page"]
        → [Click on a[href*='login'], .login-link, #login]
        → [Fill input[type='email'], input[name*='email'], #email]
        → [Fill input[type='password'], input[name*='password'], #password]
        → [Click on button[type='submit'], input[type='submit'], .login-button]
        → [Assert User Dashboard is visible]
        → [End]
```

## Metrics
- Depth: 5
- Breadth: 3
- Overall Score: 2.8
```

## Evidence-Based Flow Generation

### 📊 **Evidence Collection**
- **Form Analysis**: Detects login, register, search, contact forms
- **Button Analysis**: Identifies add-to-cart, checkout, login buttons
- **Page Type Detection**: Categorizes pages by content and URL patterns
- **Navigation Analysis**: Understands site structure and menus

### 🎯 **Flow Creation Logic**
```javascript
// Only creates flows when evidence is found
if (patterns.forms.login && patterns.forms.login.length > 0) {
    candidates.push(this.createLoginFlow(patterns));
}

if (patterns.forms.addToCart && patterns.forms.addToCart.length > 0) {
    candidates.push(this.createAddToCartFlow(patterns));
}
```

## AI Enhancement Process

### 1. **Website Analysis**
```javascript
const websiteInfo = {
    domains: Array.from(this.websitePatterns.domains),
    pageTypes: Object.keys(this.websitePatterns.pageTypes),
    forms: Object.keys(this.websitePatterns.forms),
    buttons: Object.keys(this.websitePatterns.buttons),
    totalPages: this.metadata.length
};
```

### 2. **AI Prompt**
```
Analyze the following user flow candidates for a website and provide enhanced insights.

Website Information:
{websiteInfo}

Current Flow Candidates:
{flowCandidates}

Please provide:
1. Additional flow candidates based on the website patterns
2. Enhanced descriptions for each flow
3. Business impact assessment (High/Medium/Low)
4. User experience recommendations
5. Potential edge cases or error scenarios
6. Conversion optimization suggestions
7. Accessibility considerations
8. Mobile responsiveness considerations
```

### 3. **Enhanced Output**
- Additional flow candidates
- Improved descriptions
- Business impact assessments
- UX recommendations
- Edge case scenarios

## Benefits

### ✅ **Generic and Flexible**
- Works with any website structure
- No hardcoded assumptions
- Adapts to discovered patterns

### ✅ **Accurate and Evidence-Based**
- Creates flows based on actual website content
- Uses discovered forms, buttons, and navigation
- Provides evidence for each flow

### ✅ **AI-Enhanced Intelligence**
- Leverages OpenAI for deeper analysis
- Provides business insights
- Suggests optimization opportunities

### ✅ **Multiple Output Formats**
- JSON for programmatic use
- YAML for human readability
- Mermaid for visual diagrams

### ✅ **Comprehensive Documentation**
- Detailed step-by-step instructions
- CSS selectors for automation
- Success criteria and error scenarios

## Example Output

### 📁 **Directory Structure**
```
output/
├── flows/
│   ├── user-authentication.json
│   ├── user-registration.json
│   ├── add-to-cart.json
│   ├── checkout-process.json
│   ├── product-search.json
│   ├── category-browsing.json
│   ├── contact-form.json
│   ├── newsletter-subscription.json
│   └── flows-summary.json
└── metadata/
    └── [metadata files]
```

### 📊 **Summary Report**
```json
{
  "generatedAt": "2024-01-15T10:30:00.000Z",
  "totalFlows": 8,
  "outputFormat": "json",
  "websitePatterns": {
    "domains": ["example.com"],
    "pageTypes": ["home", "login", "register", "product", "cart"],
    "forms": ["login", "register", "search", "addToCart", "checkout"],
    "buttons": ["addToCart", "checkout", "login", "register"]
  },
  "flows": [
    {
      "name": "User Authentication",
      "priority": "High",
      "businessValue": "High",
      "category": "Authentication",
      "metrics": {
        "overallScore": 2.8
      }
    }
  ]
}
```

The Enhanced Flow Discovery Agent is now a powerful, generic tool that can analyze any website and generate accurate, evidence-based user flows with AI enhancement! 🎉 