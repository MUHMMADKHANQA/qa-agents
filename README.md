# QA Agents System

A comprehensive, modular QA automation system built with Playwright and AI integration. This system provides intelligent web application testing through automated URL discovery, user flow analysis, test case generation, and execution.

## 🚀 Features

### 🔍 Module 1: URL Discovery Agent
- **Automated Web Crawling**: Discovers URLs using Playwright browser automation
- **AI-Enhanced Discovery**: Uses OpenAI to suggest additional URLs based on patterns  
- **Intelligent Page Analysis**: Analyzes page content, structure, and interactive elements
- **Robots.txt Compliance**: Respects website crawling policies
- **Configurable Discovery**: Control depth, page limits, and crawling behavior
- **Structured Output**: Organized JSON results with comprehensive metadata

### 📊 Module 2: User Flow Analyzer
- **Flow Discovery**: Automatically identifies common user journeys
- **Page Relationship Mapping**: Understands navigation patterns and user paths
- **Interactive Element Analysis**: Catalogs forms, buttons, and user interactions
- **Business Logic Recognition**: Identifies e-commerce, authentication, and workflow patterns

### 🧪 Module 3: Test Case Generator  
- **Automated Test Creation**: Generates comprehensive test scenarios
- **Multi-Framework Support**: Creates tests for Playwright, Cypress, and more
- **Edge Case Detection**: AI-powered identification of boundary conditions
- **Scenario Variations**: Positive, negative, and edge case test generation

### 🎯 Module 4: Test Execution Engine
- **Cross-Browser Testing**: Automated execution across multiple browsers
- **Parallel Execution**: Efficient test running with concurrent processing
- **Real-time Reporting**: Live test results and comprehensive reports
- **CI/CD Integration**: Seamless integration with development workflows

## 📁 Project Structure

```
qa-agents/
├── config/                     # Configuration files
│   ├── config.json            # Main configuration
│   └── .env.example           # Environment template
├── src/
│   ├── agents/                # Core QA agent modules
│   │   ├── urlDiscoveryAgent.js      # Module 1: URL Discovery
│   │   ├── userFlowAnalyzer.js       # Module 2: Flow Analysis
│   │   ├── testCaseGenerator.js      # Module 3: Test Generation
│   │   └── testExecutionEngine.js    # Module 4: Test Execution
│   └── utils/                 # Shared utilities
│       ├── configLoader.js
│       ├── dataDeduplicator.js
│       └── reportGenerator.js
├── examples/                   # Usage examples and demos
├── docs/                      # Documentation
├── output/                    # Generated results and reports
├── flows/                     # PDF flow documents (client-provided)
└── tests/                     # Test suites
```

## 🛠️ Installation

### Prerequisites
- Node.js 16+ 
- npm or yarn
- OpenAI API key (optional, for AI features)

### Quick Setup
```bash
# Clone and setup
git clone <repository>
cd qa-agents
npm install

# Install Playwright browsers
npm run install-browsers

# Configure environment
cp .env.example .env
# Edit .env with your OpenAI API key and settings
```

### Detailed Setup
```bash
# Full setup with all dependencies
npm run setup

# Verify installation
npm test
```

## ⚡ Quick Start

### 1. URL Discovery Demo
```bash
# Run the SauceDemo URL discovery demo
npm run demo

# Or run directly
node examples/url-discovery-demo.js
```

### 2. Basic Usage
```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

// Initialize and run discovery
const agent = new URLDiscoveryAgent({
    baseUrl: 'https://www.saucedemo.com',
    maxDepth: 2,
    maxPages: 20,
    enableAI: true
});

const results = await agent.discoverUrls();
const outputPath = await agent.saveResults(results);
```

### 3. Client URL List Processing
```javascript
// Process predefined URLs from client
const clientUrls = [
    'https://www.saucedemo.com',
    'https://www.saucedemo.com/inventory.html',
    'https://www.saucedemo.com/cart.html'
];

const results = await agent.discoverUrls(clientUrls);
```

## 📊 Usage Examples

### SauceDemo Discovery Results
When run against SauceDemo.com, the system discovers:
- **Authentication Pages**: Login, logout functionality
- **Product Catalog**: Inventory listing and product details  
- **Shopping Cart**: Cart management and checkout process
- **User Account**: Profile and account management

### Sample Output Structure
```json
{
  "discoveredUrls": [
    "https://www.saucedemo.com",
    "https://www.saucedemo.com/inventory.html", 
    "https://www.saucedemo.com/cart.html",
    "https://www.saucedemo.com/checkout-step-one.html"
  ],
  "pageAnalysis": [
    {
      "url": "https://www.saucedemo.com",
      "pageType": "authentication",
      "interactiveElements": {
        "forms": 1,
        "buttons": 1,
        "inputs": 2
      }
    }
  ],
  "statistics": {
    "totalDiscovered": 15,
    "totalProcessed": 12,
    "successRate": "100%"
  }
}
```

## 🔧 Configuration

### Environment Variables
```env
# Core Configuration
OPENAI_API_KEY=your_api_key_here
BASE_URL=https://www.saucedemo.com
MAX_DEPTH=3
MAX_PAGES=50

# AI Enhancement
AI_ENHANCED_DISCOVERY=true
AI_MODEL=gpt-4

# Browser Settings  
HEADLESS=true
BROWSER=chromium
TIMEOUT=30000
```

### Configuration Options
```javascript
{
  discovery: {
    baseUrl: "https://www.saucedemo.com",
    maxDepth: 3,                    // Crawling depth limit
    maxPages: 50,                   // Maximum pages to process
    respectRobotsTxt: true,         // Honor robots.txt
    followExternalLinks: false,     // Stay within domain
    excludePatterns: [              // Skip these patterns
      "*.pdf", "*.jpg", "mailto:", "#"
    ]
  },
  ai: {
    enabled: true,                  // Enable AI enhancement
    model: "gpt-4",                 // OpenAI model
    enhanceDiscovery: true          // AI URL suggestions
  }
}
```

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Integration Tests
```bash
RUN_INTEGRATION_TESTS=true npm test
```

### Module-Specific Tests
```bash
# Test URL Discovery Agent
node test-url-discovery.js

# Test with live site (SauceDemo)
RUN_INTEGRATION_TESTS=true node test-url-discovery.js
```

## 📚 Documentation

### Module Documentation
- [URL Discovery Guide](docs/URL_DISCOVERY_GUIDE.md) - Complete URL discovery documentation
- [User Flow Analysis](docs/USER_FLOW_GUIDE.md) - Flow analysis and mapping
- [Test Generation](docs/TEST_GENERATION_GUIDE.md) - Automated test creation
- [Configuration Reference](docs/CONFIGURATION_GUIDE.md) - All configuration options

### API Documentation
- [Agent APIs](docs/API_REFERENCE.md) - Complete API reference
- [Utilities](docs/UTILITIES_GUIDE.md) - Shared utility functions
- [Integration Guide](docs/INTEGRATION_GUIDE.md) - Module integration patterns

## 🔍 AI Enhancement

The system leverages OpenAI for intelligent automation:

### URL Discovery Enhancement
- **Pattern Recognition**: Identifies common URL patterns
- **Missing Page Detection**: Suggests URLs that should exist
- **Site Structure Analysis**: Understands navigation hierarchies
- **Alternative Path Discovery**: Finds non-linked but accessible pages

### Flow Analysis Enhancement  
- **Intent Recognition**: Understands user journey purposes
- **Business Logic Mapping**: Identifies workflow patterns
- **Edge Case Discovery**: Finds unusual but valid user paths
- **Flow Optimization**: Suggests user experience improvements

### Test Generation Enhancement
- **Scenario Creation**: Generates comprehensive test scenarios
- **Edge Case Identification**: Discovers boundary conditions
- **Risk Assessment**: Prioritizes tests by business impact
- **Coverage Analysis**: Ensures complete test coverage

## 🎯 Roadmap

### Phase 1: Core Discovery (✅ Complete)
- [x] URL Discovery Agent with Playwright
- [x] AI-enhanced discovery with OpenAI
- [x] Configurable crawling with robots.txt support
- [x] Comprehensive page analysis and metadata
- [x] SauceDemo integration and testing

### Phase 2: Flow Analysis (🚧 In Development)
- [ ] User Flow Analyzer module
- [ ] Page relationship mapping
- [ ] Interactive element cataloging
- [ ] Business process identification

### Phase 3: Test Generation (📋 Planned)
- [ ] Automated test case generator
- [ ] Multi-framework support (Playwright, Cypress)
- [ ] AI-powered scenario creation
- [ ] Edge case and negative test generation

### Phase 4: Execution Engine (📋 Planned)
- [ ] Cross-browser test execution
- [ ] Parallel processing and optimization
- [ ] Real-time reporting and monitoring
- [ ] CI/CD pipeline integration

## 🤝 Contributing

1. **Fork the Repository**
2. **Create Feature Branch**: `git checkout -b feature/amazing-feature`
3. **Commit Changes**: `git commit -m 'Add amazing feature'`
4. **Push to Branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### Development Guidelines
- Follow existing code style and patterns
- Add comprehensive tests for new features
- Update documentation for any API changes
- Ensure all tests pass before submitting PR

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Getting Help
1. Check the [documentation](docs/) for detailed guides
2. Review [examples](examples/) for usage patterns  
3. Run tests to verify your setup
4. Check issues for known problems and solutions

### Common Issues
- **Browser Installation**: Run `npx playwright install --force`
- **Permission Errors**: Ensure output directory is writable
- **Network Timeouts**: Increase timeout values in configuration
- **AI Features**: Verify OpenAI API key and quota

### Troubleshooting
```bash
# Debug mode for detailed logging
DEBUG=* node examples/url-discovery-demo.js

# Verify browser installation
npx playwright install --dry-run

# Test configuration
node -e "console.log(require('./config/config.json'))"
```

## 🌟 Acknowledgments

- **Playwright Team** for excellent browser automation
- **OpenAI** for powerful AI integration capabilities
- **SauceDemo** for providing an excellent demo testing site
- **Community Contributors** for feedback and improvements

---

**Ready to automate your QA process?** Start with the URL Discovery demo and explore the intelligent automation capabilities of the QA Agents System!
