# Flow Discovery Agent Guide

## 🎯 Overview

The **Flow Discovery Agent** is a sophisticated QA tool that analyzes webpage metadata to automatically discover and prioritize meaningful user flows for testing. It uses heuristics, pattern recognition, and AI enhancement to identify critical user journeys.

## 🚀 Quick Start

### Basic Usage
```bash
# Discover flows and save as JSON
npm run flows

# Discover flows and save as YAML
npm run flows:yaml

# Discover flows and save as Mermaid Markdown
npm run flows:mermaid
```

### Direct Usage
```javascript
const FlowDiscoveryAgent = require('./src/agents/flowDiscoveryAgent');

const agent = new FlowDiscoveryAgent({
    metadataDir: './output/metadata-basic',
    flowsDir: './data/flows',
    outputFormat: 'json', // 'json', 'yaml', or 'mermaid'
    ai: {
        enabled: true,
        model: 'gpt-4',
        temperature: 0.3,
        maxTokens: 2000
    }
});

const flows = await agent.discoverFlows();
```

## 🔍 How It Works

### 1. **Metadata Analysis**
- Loads all metadata files from `output/metadata-basic/`
- Analyzes page types (login, product, cart, etc.)
- Extracts interaction patterns (forms, buttons, navigation)

### 2. **Pattern Recognition**
- **URL Patterns**: Identifies page types based on URL structure
- **Content Analysis**: Analyzes titles, forms, and buttons
- **Navigation Mapping**: Tracks menu structures and links

### 3. **Flow Generation**
- Creates flow candidates based on common e-commerce patterns
- Assigns business value and priority scores
- Generates detailed step-by-step flows with selectors

### 4. **AI Enhancement** (Optional)
- Uses OpenAI to enhance flow descriptions
- Suggests additional flows and edge cases
- Provides UX recommendations

### 5. **Prioritization**
- Calculates metrics (depth, breadth, evidence strength)
- Sorts flows by business value and priority
- Generates comprehensive scoring

## 📊 Flow Categories

### **Conversion Flows** (High Business Value)
- **Guest Checkout**: Complete purchase without account
- **User Registration**: New account creation
- **User Login**: Existing user authentication

### **Discovery Flows** (Medium Business Value)
- **Product Search**: Find products through search
- **Category Browsing**: Browse by category navigation

### **User Management Flows** (Low Business Value)
- **Profile Management**: Account settings and updates

## 🎯 Flow Structure

Each discovered flow includes:

```json
{
  "name": "Guest Checkout",
  "description": "Complete purchase without account creation",
  "priority": "High",
  "businessValue": "High",
  "category": "Conversion",
  "steps": [
    {
      "page": "product",
      "action": "view",
      "target": "Product Page",
      "description": "User views product details",
      "selector": "#product-info"
    }
  ],
  "evidence": {
    "addToCartForms": 476,
    "checkoutForms": 1,
    "productPages": 23
  },
  "successCriteria": [
    "User can add items to cart",
    "Cart displays correct items and totals"
  ],
  "errorScenarios": [
    "Add to cart fails",
    "Checkout form validation errors"
  ],
  "metrics": {
    "depth": 7,
    "breadth": 3,
    "businessValueScore": 3,
    "priorityScore": 3,
    "evidenceStrength": 500,
    "overallScore": 53.5
  }
}
```

## 📈 Prioritization Algorithm

### **Scoring Formula**
```
Overall Score = (BusinessValueScore × 0.4) + 
                (PriorityScore × 0.3) + 
                (Depth × 0.2) + 
                (EvidenceStrength × 0.1)
```

### **Score Components**
- **Business Value**: High (3), Medium (2), Low (1)
- **Priority**: High (3), Medium (2), Low (1)
- **Depth**: Number of steps in the flow
- **Evidence Strength**: Sum of supporting evidence

## 🔧 Configuration Options

### **Basic Configuration**
```javascript
const config = {
    metadataDir: './output/metadata-basic',  // Source metadata directory
    flowsDir: './data/flows',               // Output flows directory
    outputFormat: 'json',                   // 'json', 'yaml', or 'mermaid'
    ai: {
        enabled: true,                      // Enable AI enhancement
        model: 'gpt-4',                    // OpenAI model
        temperature: 0.3,                  // Creativity level
        maxTokens: 2000                    // Response length
    }
};
```

### **AI Configuration**
```javascript
const aiConfig = {
    enabled: true,           // Enable/disable AI enhancement
    model: 'gpt-4',         // Model to use
    temperature: 0.3,        // 0.0 (focused) to 1.0 (creative)
    maxTokens: 2000         // Maximum response tokens
};
```

## 📁 Output Formats

### **1. JSON Format** (Default)
```json
{
  "name": "Guest Checkout",
  "steps": [
    {
      "page": "product",
      "action": "view",
      "target": "Product Page",
      "selector": "#product-info"
    }
  ]
}
```

### **2. YAML Format**
```yaml
name: Guest Checkout
steps:
  - page: product
    action: view
    target: Product Page
    selector: "#product-info"
```

### **3. Mermaid Markdown Format** ⭐ **NEW**
```markdown
# Guest Checkout

## Mermaid Flow Diagram

```mermaid
flowchart TD
    Start([Start]) --> A[User views product details]
    A[VIEW: Product Page<br/>#product-info] --> B[User adds item to cart]
    B[CLICK: Add to Cart<br/>#add-to-cart-button] --> C[User reviews cart contents]
    C[VIEW: Shopping Cart<br/>#shopping-cart] --> D[User initiates checkout]
    D[CLICK: Proceed to Checkout<br/>#proceed-to-checkout] --> E[User enters shipping details]
    E[FILL: Shipping Information<br/>#shipping-form] --> F[User enters payment details]
    F[FILL: Payment Information<br/>#payment-form] --> G[User completes purchase]
    G[CLICK: Place Order<br/>#place-order-button] --> End([End])
```

## Detailed Steps

```
[Start] → [Navigate to "product page"]
        → [Wait for #product-info]
        → [Click on #add-to-cart-button]
        → [Wait for #shopping-cart]
        → [Click on #proceed-to-checkout]
        → [Fill #shipping-form]
        → [Fill #payment-form]
        → [Click on #place-order-button]
        → [Assert Place Order is visible]
        → [End]
```
```

## 📊 Output Structure

### **Individual Flow Files**
```
data/flows/
├── guest-checkout.json          # JSON format
├── guest-checkout.yaml          # YAML format
├── guest-checkout.md            # Mermaid Markdown format
├── user-registration.json
├── user-login.json
├── product-search.json
├── category-browsing.json
├── profile-management.json
└── flows-summary.json          # Summary of all flows
```

### **Flow Summary**
```json
{
  "generatedAt": "2025-08-04T19:41:35.346Z",
  "totalFlows": 6,
  "outputFormat": "json",
  "flows": [
    {
      "name": "Guest Checkout",
      "priority": "High",
      "businessValue": "High",
      "category": "Conversion",
      "metrics": {
        "depth": 7,
        "breadth": 3,
        "overallScore": 53.5
      }
    }
  ]
}
```

## 🎯 Use Cases

### **QA Testing**
- **Test Case Generation**: Use flows as test scenarios
- **Regression Testing**: Ensure critical flows work after changes
- **Cross-browser Testing**: Test flows across different browsers

### **User Experience Analysis**
- **Flow Optimization**: Identify bottlenecks in user journeys
- **Conversion Analysis**: Focus on high-value flows
- **Error Prevention**: Test error scenarios and edge cases

### **Development Planning**
- **Feature Prioritization**: Focus on high-priority flows
- **Resource Allocation**: Allocate testing resources based on flow importance
- **Release Planning**: Ensure critical flows are tested before release

## 🔍 Advanced Features

### **Evidence-Based Discovery**
The agent analyzes:
- **Forms**: Action URLs, field types, validation
- **Buttons**: Text content, click targets
- **Navigation**: Menu structures, breadcrumbs
- **Page Types**: URL patterns, content analysis

### **Pattern Recognition**
- **E-commerce Patterns**: Checkout, registration, search
- **User Journey Patterns**: Discovery → Selection → Purchase
- **Error Patterns**: Form validation, network issues

### **AI Enhancement**
- **Flow Suggestions**: Additional flows based on common patterns
- **Edge Cases**: Error scenarios and exception handling
- **UX Recommendations**: User experience improvements

### **Visual Flow Diagrams** ⭐ **NEW**
- **Mermaid.js Integration**: Automatic flow diagram generation
- **Step-by-Step Details**: Detailed action sequences with selectors
- **Success/Error Scenarios**: Visual representation of criteria
- **Markdown Output**: Easy to view in any Markdown viewer

## 🚨 Troubleshooting

### **Common Issues**

#### **No Flows Generated**
```bash
# Check metadata directory
ls output/metadata-basic/

# Verify metadata files are valid JSON
node -e "console.log(require('./output/metadata-basic/sample.json'))"
```

#### **AI Enhancement Fails**
```bash
# Check OpenAI API key
echo $OPENAI_API_KEY

# Test AI connection
npm run test:compatibility

# Disable AI if needed
const agent = new FlowDiscoveryAgent({
    ai: { enabled: false }
});
```

#### **Low Evidence Scores**
- Ensure metadata extraction captured forms and buttons
- Check that page types are correctly categorized
- Verify URL patterns match expected structure

### **Performance Optimization**
```javascript
// Reduce AI usage for faster processing
const agent = new FlowDiscoveryAgent({
    ai: { enabled: false }
});

// Use smaller model for cost savings
const agent = new FlowDiscoveryAgent({
    ai: { 
        model: 'gpt-3.5-turbo',
        maxTokens: 1000 
    }
});
```

## 📊 Metrics and Analytics

### **Flow Metrics**
- **Depth**: Number of steps in the flow
- **Breadth**: Number of unique page types involved
- **Evidence Strength**: Supporting data points
- **Overall Score**: Weighted combination of all factors

### **Business Impact**
- **High Value**: Direct revenue impact (checkout, registration)
- **Medium Value**: User engagement (search, browsing)
- **Low Value**: Account management (profile updates)

## 🔄 Integration Examples

### **With Test Automation**
```javascript
// Generate test cases from flows
const flows = await agent.discoverFlows();
const testCases = flows.map(flow => ({
    name: flow.name,
    steps: flow.steps.map(step => ({
        action: step.action,
        target: step.target,
        selector: step.selector,
        expected: step.description
    }))
}));
```

### **With CI/CD Pipeline**
```bash
# Run flow discovery in CI
npm run flows:mermaid

# Check for critical flows
node -e "
const summary = require('./data/flows/flows-summary.json');
const criticalFlows = summary.flows.filter(f => f.priority === 'High');
console.log('Critical flows:', criticalFlows.length);
"
```

### **With Mermaid Viewers**
```bash
# View flow diagrams in GitHub (renders Mermaid automatically)
# Upload .md files to GitHub repository

# Or use Mermaid Live Editor
# Copy mermaid code from .md files to https://mermaid.live/
```

## 🎯 Best Practices

### **Flow Discovery**
1. **Run Regularly**: Discover flows after major updates
2. **Validate Results**: Review generated flows for accuracy
3. **Update Metadata**: Ensure metadata is current and complete

### **Testing Strategy**
1. **Prioritize High-Score Flows**: Focus on business-critical flows
2. **Test Error Scenarios**: Include error handling in test cases
3. **Cross-Platform Testing**: Test flows across devices and browsers

### **Visual Flow Analysis**
1. **Use Mermaid Output**: For easy-to-follow flow diagrams
2. **Review Selectors**: Ensure CSS selectors are accurate
3. **Validate Steps**: Test each step in the flow manually

### **Maintenance**
1. **Monitor AI Usage**: Track OpenAI API costs
2. **Update Patterns**: Refine page type detection as needed
3. **Validate Evidence**: Ensure evidence collection is accurate

## 🚀 Next Steps

1. **Customize Patterns**: Add domain-specific flow patterns
2. **Enhance AI Prompts**: Improve AI analysis with custom prompts
3. **Integration**: Connect with test automation frameworks
4. **Analytics**: Add flow performance tracking
5. **Visualization**: Create flow diagrams and charts
6. **Mermaid Integration**: Add more sophisticated diagram types

---

**🎉 The Flow Discovery Agent provides a powerful foundation for automated QA testing and user experience analysis with visual flow diagrams!** 