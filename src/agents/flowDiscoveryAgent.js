const fs = require('fs').promises;
const path = require('path');
const OpenAIService = require('../utils/openAIService');
const ConfigLoader = require('../utils/configLoader');

class FlowDiscoveryAgent {
    constructor(config = {}) {
        // Load configuration from config file
        const configLoader = new ConfigLoader(path.join(process.cwd(), 'config', 'config.json'));
        const loadedConfig = configLoader.getFullConfig();
        
                this.config = {
            metadataDir: path.join(process.cwd(), 'output', 'metadata'),
            flowsDir: path.join(process.cwd(), 'output', 'flows'),
            outputFormat: 'json', // 'json', 'yaml', or 'mermaid'
            ai: loadedConfig.ai || {
                enabled: true,
                model: 'gpt-3.5-turbo',
                temperature: 0.3,
                maxTokens: 3000
            },
            ...config
        };
        
        // Initialize AI service only if AI is enabled and API key is provided
        
        if (this.config.ai?.enabled && this.config.ai?.apiKey && this.config.ai.apiKey.trim() !== '') {
            this.aiService = new OpenAIService(this.config.ai);
            console.log('🤖 AI Service initialized with API key');
        } else {
            this.aiService = null;
            if (this.config.ai?.enabled && (!this.config.ai?.apiKey || this.config.ai.apiKey.trim() === '')) {
                console.log('⚠️ AI is enabled but no API key provided in config file');
            } else if (!this.config.ai?.enabled) {
                console.log('⚠️ AI is disabled in configuration');
            }
        }
        
        this.metadata = [];
        this.flows = [];
        this.websitePatterns = {};
    }

    /**
     * Load all metadata files from the metadata directory
     */
    async loadMetadata() {
        try {
            console.log('📂 Loading metadata files...');
            
            // Recursively find all JSON files in metadata directory and subdirectories
            const findJsonFiles = async (dir) => {
                const files = [];
                try {
                    const items = await fs.readdir(dir);
                    for (const item of items) {
                        const itemPath = path.join(dir, item);
                        const stat = await fs.stat(itemPath);
                        if (stat.isDirectory()) {
                            files.push(...(await findJsonFiles(itemPath)));
                        } else if (item.endsWith('.json')) {
                            files.push(itemPath);
                        }
                    }
                } catch (error) {
                    console.warn(`⚠️ Could not read directory ${dir}:`, error.message);
                }
                return files;
            };

            const jsonFiles = await findJsonFiles(this.config.metadataDir);

            this.metadata = [];
            for (const filePath of jsonFiles) {
                try {
                    const content = await fs.readFile(filePath, 'utf8');
                    const data = JSON.parse(content);
                    this.metadata.push(data);
                } catch (error) {
                    console.warn(`⚠️ Failed to load ${filePath}:`, error.message);
                }
            }

            console.log(`✅ Loaded ${this.metadata.length} metadata files from ${jsonFiles.length} files`);
            return this.metadata;
        } catch (error) {
            throw new Error(`Failed to load metadata: ${error.message}`);
        }
    }

    /**
     * Analyze website patterns to understand the site structure
     */
    analyzeWebsitePatterns() {
        const patterns = {
            domains: new Set(),
            urlPatterns: {},
            pageTypes: {},
            forms: {},
            buttons: {},
            navigation: {}
        };

        for (const page of this.metadata) {
            const url = page.url;
            const domain = new URL(url).hostname;
            patterns.domains.add(domain);

            // Analyze URL patterns
            const pathParts = new URL(url).pathname.split('/').filter(Boolean);
            for (const part of pathParts) {
                patterns.urlPatterns[part] = (patterns.urlPatterns[part] || 0) + 1;
            }

            // Analyze page types based on content and structure
            const title = page.title?.toLowerCase() || '';
            const forms = page.structure?.forms || [];
            const buttons = page.structure?.buttons || [];
            const navigation = page.structure?.navigation || {};

            // Generic page type detection
            this.detectPageType(page, patterns);

            // Analyze forms
            for (const form of forms) {
                const action = form.action?.toLowerCase() || '';
                const method = form.method?.toLowerCase() || 'get';
                const inputs = form.inputs || [];
                
                this.analyzeForm(form, patterns);
            }

            // Analyze buttons
            for (const button of buttons) {
                const text = button.text?.toLowerCase() || '';
                const type = button.type?.toLowerCase() || '';
                
                this.analyzeButton(button, patterns);
            }

            // Analyze navigation
            if (navigation.menus && navigation.menus.length > 0) {
                patterns.navigation.menuCount = (patterns.navigation.menuCount || 0) + 1;
                patterns.navigation.menuItems = patterns.navigation.menuItems || [];
                patterns.navigation.menuItems.push(...navigation.menus);
            }
        }

        this.websitePatterns = patterns;
        return patterns;
    }

    /**
     * Detect page type based on URL, title, and content
     */
    detectPageType(page, patterns) {
        const url = page.url.toLowerCase();
        const title = page.title?.toLowerCase() || '';
        const forms = page.structure?.forms || [];
        const buttons = page.structure?.buttons || [];

        // Generic patterns for different page types
        const typePatterns = {
            home: ['/', '/home', '/index', 'homepage', 'main page'],
            login: ['/login', '/signin', '/auth', '/sign-in', 'login', 'sign in'],
            register: ['/register', '/signup', '/create-account', '/join', 'register', 'sign up', 'create account'],
            product: ['/product', '/item', '/goods', '/merchandise'],
            category: ['/category', '/catalog', '/collection', '/department'],
            cart: ['/cart', '/basket', '/shopping-cart', 'cart', 'basket'],
            checkout: ['/checkout', '/payment', '/order', 'checkout', 'payment'],
            search: ['/search', '/find', 'search'],
            profile: ['/profile', '/account', '/dashboard', '/my-account', 'profile', 'account'],
            contact: ['/contact', '/about', '/help', 'contact', 'about'],
            blog: ['/blog', '/news', '/articles', 'blog', 'news'],
            admin: ['/admin', '/manage', '/control', 'admin', 'manage']
        };

        for (const [type, typePatternList] of Object.entries(typePatterns)) {
            const matches = typePatternList.some(pattern => 
                url.includes(pattern) || title.includes(pattern)
            );
            
            if (matches) {
                patterns.pageTypes[type] = patterns.pageTypes[type] || [];
                patterns.pageTypes[type].push(page);
                break;
            }
        }

        // If no specific type found, categorize as 'other'
        if (!Object.values(typePatterns).some(pattern => 
            pattern.some(p => url.includes(p) || title.includes(p))
        )) {
            patterns.pageTypes.other = patterns.pageTypes.other || [];
            patterns.pageTypes.other.push(page);
        }
    }

    /**
     * Analyze form patterns
     */
    analyzeForm(form, patterns) {
        const action = form.action?.toLowerCase() || '';
        const method = form.method?.toLowerCase() || 'get';
        const inputs = form.inputs || [];

        // Detect form purpose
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

        for (const [purpose, formPatternList] of Object.entries(formPatterns)) {
            if (formPatternList.some(pattern => action.includes(pattern))) {
                patterns.forms[purpose] = patterns.forms[purpose] || [];
                patterns.forms[purpose].push(form);
                break;
            }
        }

        // Analyze input types
        for (const input of inputs) {
            const type = input.type?.toLowerCase() || '';
            const name = input.name?.toLowerCase() || '';
            
            if (type === 'email' || name.includes('email')) {
                patterns.forms.emailInputs = (patterns.forms.emailInputs || 0) + 1;
            }
            if (type === 'password' || name.includes('password')) {
                patterns.forms.passwordInputs = (patterns.forms.passwordInputs || 0) + 1;
            }
            if (type === 'submit' || type === 'button') {
                patterns.forms.submitButtons = (patterns.forms.submitButtons || 0) + 1;
            }
        }
    }

    /**
     * Analyze button patterns
     */
    analyzeButton(button, patterns) {
        const text = button.text?.toLowerCase() || '';
        const type = button.type?.toLowerCase() || '';

        const buttonPatterns = {
            addToCart: ['add to cart', 'add to bag', 'buy now', 'purchase'],
            checkout: ['checkout', 'proceed', 'place order', 'complete'],
            login: ['login', 'sign in', 'signin'],
            register: ['register', 'sign up', 'create account'],
            search: ['search', 'find', 'go'],
            contact: ['contact', 'message', 'send'],
            subscribe: ['subscribe', 'newsletter', 'join'],
            filter: ['filter', 'sort', 'apply']
        };

        for (const [purpose, buttonPatternList] of Object.entries(buttonPatterns)) {
            if (buttonPatternList.some(pattern => text.includes(pattern))) {
                patterns.buttons[purpose] = patterns.buttons[purpose] || [];
                patterns.buttons[purpose].push(button);
                break;
            }
        }
    }

    /**
     * Generate flow candidates based on discovered patterns
     */
    generateFlowCandidates() {
        const patterns = this.websitePatterns;
        const candidates = [];

        // Authentication Flows
        if (patterns.forms.login && patterns.forms.login.length > 0) {
            candidates.push(this.createLoginFlow(patterns));
        }

        if (patterns.forms.register && patterns.forms.register.length > 0) {
            candidates.push(this.createRegistrationFlow(patterns));
        }

        // E-commerce Flows
        if (patterns.forms.addToCart && patterns.forms.addToCart.length > 0) {
            candidates.push(this.createAddToCartFlow(patterns));
        }

        if (patterns.forms.checkout && patterns.forms.checkout.length > 0) {
            candidates.push(this.createCheckoutFlow(patterns));
        }

        // Search and Discovery Flows
        if (patterns.forms.search && patterns.forms.search.length > 0) {
            candidates.push(this.createSearchFlow(patterns));
        }

        if (patterns.pageTypes.category && patterns.pageTypes.category.length > 0) {
            candidates.push(this.createCategoryBrowsingFlow(patterns));
        }

        // Content Flows
        if (patterns.pageTypes.blog && patterns.pageTypes.blog.length > 0) {
            candidates.push(this.createContentBrowsingFlow(patterns));
        }

        // Contact Flows
        if (patterns.forms.contact && patterns.forms.contact.length > 0) {
            candidates.push(this.createContactFlow(patterns));
        }

        // Newsletter Subscription
        if (patterns.forms.newsletter && patterns.forms.newsletter.length > 0) {
            candidates.push(this.createNewsletterFlow(patterns));
        }

        return candidates;
    }

    /**
     * Create login flow
     */
    createLoginFlow(patterns) {
        return {
            name: "User Authentication",
            description: "User login and authentication process",
            priority: "High",
            businessValue: "High",
            category: "Authentication",
            steps: [
                { page: "home", action: "click", target: "Login Link", description: "User clicks login/sign in link", selector: "a[href*='login'], .login-link, #login" },
                { page: "login", action: "fill", target: "Email Field", description: "User enters email address", selector: "input[type='email'], input[name*='email'], #email" },
                { page: "login", action: "fill", target: "Password Field", description: "User enters password", selector: "input[type='password'], input[name*='password'], #password" },
                { page: "login", action: "click", target: "Login Button", description: "User submits login form", selector: "button[type='submit'], input[type='submit'], .login-button" },
                { page: "dashboard", action: "view", target: "User Dashboard", description: "User sees authenticated dashboard", selector: ".dashboard, .account, .profile" }
            ],
            evidence: {
                loginForms: patterns.forms.login?.length || 0,
                emailInputs: patterns.forms.emailInputs || 0,
                passwordInputs: patterns.forms.passwordInputs || 0
            },
            successCriteria: [
                "Login form is accessible and functional",
                "Valid credentials authenticate successfully",
                "User is redirected to appropriate dashboard",
                "Session is maintained across pages"
            ],
            errorScenarios: [
                "Invalid credentials show appropriate error",
                "Empty fields show validation messages",
                "Account lockout after multiple failed attempts",
                "Password reset functionality works"
            ]
        };
    }

    /**
     * Create registration flow
     */
    createRegistrationFlow(patterns) {
        return {
            name: "User Registration",
            description: "New user account creation process",
            priority: "High",
            businessValue: "High",
            category: "Authentication",
            steps: [
                { page: "home", action: "click", target: "Register Link", description: "User clicks register/sign up link", selector: "a[href*='register'], .register-link, #register" },
                { page: "register", action: "fill", target: "Personal Information", description: "User enters personal details", selector: "input[name*='name'], input[name*='first'], input[name*='last']" },
                { page: "register", action: "fill", target: "Email Field", description: "User enters email address", selector: "input[type='email'], input[name*='email'], #email" },
                { page: "register", action: "fill", target: "Password Field", description: "User creates password", selector: "input[type='password'], input[name*='password'], #password" },
                { page: "register", action: "click", target: "Register Button", description: "User submits registration", selector: "button[type='submit'], input[type='submit'], .register-button" },
                { page: "verification", action: "view", target: "Email Verification", description: "User receives confirmation", selector: ".verification, .confirmation, .success" }
            ],
            evidence: {
                registerForms: patterns.forms.register?.length || 0,
                emailInputs: patterns.forms.emailInputs || 0,
                passwordInputs: patterns.forms.passwordInputs || 0
            },
            successCriteria: [
                "Registration form is accessible and complete",
                "All required fields are properly validated",
                "Account is created successfully",
                "User receives email confirmation"
            ],
            errorScenarios: [
                "Duplicate email shows appropriate error",
                "Weak password shows requirements",
                "Missing fields show validation messages",
                "Server errors are handled gracefully"
            ]
        };
    }

    /**
     * Create add to cart flow
     */
    createAddToCartFlow(patterns) {
        return {
            name: "Add to Cart",
            description: "Product selection and cart addition process",
            priority: "High",
            businessValue: "High",
            category: "E-commerce",
            steps: [
                { page: "product", action: "view", target: "Product Details", description: "User views product information", selector: ".product-details, .product-info, #product" },
                { page: "product", action: "fill", target: "Quantity", description: "User selects quantity if applicable", selector: "input[type='number'], .quantity, #quantity" },
                { page: "product", action: "click", target: "Add to Cart Button", description: "User adds item to cart", selector: "button[type='submit'], .add-to-cart, #add-to-cart" },
                { page: "cart", action: "view", target: "Shopping Cart", description: "User sees updated cart", selector: ".cart, .basket, #cart" }
            ],
            evidence: {
                addToCartForms: patterns.forms.addToCart?.length || 0,
                productPages: patterns.pageTypes.product?.length || 0
            },
            successCriteria: [
                "Product details are clearly displayed",
                "Add to cart button is functional",
                "Cart updates with correct item and quantity",
                "User can proceed to checkout"
            ],
            errorScenarios: [
                "Out of stock items show appropriate message",
                "Invalid quantities are rejected",
                "Cart errors are handled gracefully",
                "Product variants are properly handled"
            ]
        };
    }

    /**
     * Create checkout flow
     */
    createCheckoutFlow(patterns) {
        return {
            name: "Checkout Process",
            description: "Complete purchase and payment process",
            priority: "High",
            businessValue: "High",
            category: "E-commerce",
            steps: [
                { page: "cart", action: "click", target: "Proceed to Checkout", description: "User initiates checkout", selector: ".checkout, .proceed, #checkout" },
                { page: "checkout", action: "fill", target: "Shipping Information", description: "User enters shipping details", selector: "input[name*='address'], input[name*='city'], input[name*='zip']" },
                { page: "checkout", action: "fill", target: "Payment Information", description: "User enters payment details", selector: "input[name*='card'], input[name*='payment'], #payment" },
                { page: "checkout", action: "click", target: "Place Order", description: "User completes purchase", selector: "button[type='submit'], .place-order, #place-order" },
                { page: "confirmation", action: "view", target: "Order Confirmation", description: "User receives order confirmation", selector: ".confirmation, .success, .order-confirmation" }
            ],
            evidence: {
                checkoutForms: patterns.forms.checkout?.length || 0,
                cartPages: patterns.pageTypes.cart?.length || 0
            },
            successCriteria: [
                "Checkout form is accessible and complete",
                "Payment processing works correctly",
                "Order confirmation is received",
                "User receives email confirmation"
            ],
            errorScenarios: [
                "Invalid payment information is rejected",
                "Shipping address validation works",
                "Order errors are handled gracefully",
                "Payment gateway errors are clear"
            ]
        };
    }

    /**
     * Create search flow
     */
    createSearchFlow(patterns) {
        return {
            name: "Product Search",
            description: "Search functionality and results display",
            priority: "Medium",
            businessValue: "Medium",
            category: "Discovery",
            steps: [
                { page: "home", action: "click", target: "Search Box", description: "User clicks search field", selector: "input[type='search'], .search-box, #search" },
                { page: "search", action: "fill", target: "Search Terms", description: "User enters search query", selector: "input[type='search'], input[name*='search'], #search-input" },
                { page: "search", action: "click", target: "Search Button", description: "User submits search", selector: "button[type='submit'], .search-button, #search-button" },
                { page: "results", action: "view", target: "Search Results", description: "User views search results", selector: ".search-results, .results, #results" },
                { page: "results", action: "click", target: "Product", description: "User selects product from results", selector: ".product-item, .result-item, .product-link" }
            ],
            evidence: {
                searchForms: patterns.forms.search?.length || 0,
                searchButtons: patterns.buttons.search?.length || 0
            },
            successCriteria: [
                "Search box is visible and accessible",
                "Search returns relevant results",
                "Results are properly formatted",
                "Product links work correctly"
            ],
            errorScenarios: [
                "No results show appropriate message",
                "Search fails gracefully",
                "Invalid queries are handled",
                "Search performance is acceptable"
            ]
        };
    }

    /**
     * Create category browsing flow
     */
    createCategoryBrowsingFlow(patterns) {
        return {
            name: "Category Browsing",
            description: "Browse products by category",
            priority: "Medium",
            businessValue: "Medium",
            category: "Discovery",
            steps: [
                { page: "home", action: "click", target: "Category Menu", description: "User clicks category navigation", selector: ".category-menu, .nav-menu, #categories" },
                { page: "category", action: "view", target: "Category Page", description: "User views category listing", selector: ".category-products, .product-grid, #products" },
                { page: "category", action: "click", target: "Product", description: "User selects product from category", selector: ".product-card, .product-item, .product-link" },
                { page: "product", action: "view", target: "Product Details", description: "User views product details", selector: ".product-details, .product-info, #product" }
            ],
            evidence: {
                categoryPages: patterns.pageTypes.category?.length || 0,
                productPages: patterns.pageTypes.product?.length || 0,
                navigationMenus: patterns.navigation.menuCount || 0
            },
            successCriteria: [
                "Category navigation is clear",
                "Category pages load properly",
                "Product listings are accurate",
                "Product links work correctly"
            ],
            errorScenarios: [
                "Category pages fail to load",
                "Empty category listings",
                "Broken product links",
                "Navigation errors"
            ]
        };
    }

    /**
     * Create content browsing flow
     */
    createContentBrowsingFlow(patterns) {
        return {
            name: "Content Browsing",
            description: "Browse articles, blog posts, or content",
            priority: "Low",
            businessValue: "Low",
            category: "Content",
            steps: [
                { page: "home", action: "click", target: "Content Section", description: "User clicks content/blog link", selector: "a[href*='blog'], .blog-link, #blog" },
                { page: "content", action: "view", target: "Content Listing", description: "User views content list", selector: ".content-list, .article-list, #articles" },
                { page: "content", action: "click", target: "Article", description: "User selects article", selector: ".article-item, .content-item, .article-link" },
                { page: "article", action: "view", target: "Article Content", description: "User reads article", selector: ".article-content, .post-content, #content" }
            ],
            evidence: {
                blogPages: patterns.pageTypes.blog?.length || 0
            },
            successCriteria: [
                "Content is easily discoverable",
                "Articles load properly",
                "Content is readable",
                "Navigation works correctly"
            ],
            errorScenarios: [
                "Content pages fail to load",
                "Broken article links",
                "Poor content formatting",
                "Navigation issues"
            ]
        };
    }

    /**
     * Create contact flow
     */
    createContactFlow(patterns) {
        return {
            name: "Contact Form",
            description: "Contact and inquiry submission",
            priority: "Low",
            businessValue: "Medium",
            category: "Communication",
            steps: [
                { page: "home", action: "click", target: "Contact Link", description: "User clicks contact link", selector: "a[href*='contact'], .contact-link, #contact" },
                { page: "contact", action: "fill", target: "Contact Form", description: "User fills contact form", selector: "input[name*='name'], input[name*='email'], textarea[name*='message']" },
                { page: "contact", action: "click", target: "Submit Button", description: "User submits contact form", selector: "button[type='submit'], .submit-button, #submit" },
                { page: "contact", action: "view", target: "Confirmation", description: "User sees submission confirmation", selector: ".confirmation, .success, .thank-you" }
            ],
            evidence: {
                contactForms: patterns.forms.contact?.length || 0
            },
            successCriteria: [
                "Contact form is accessible",
                "Form submission works",
                "User receives confirmation",
                "Inquiry is properly routed"
            ],
            errorScenarios: [
                "Form validation errors",
                "Submission failures",
                "Missing required fields",
                "Server errors"
            ]
        };
    }

    /**
     * Create newsletter flow
     */
    createNewsletterFlow(patterns) {
        return {
            name: "Newsletter Subscription",
            description: "Email newsletter signup process",
            priority: "Low",
            businessValue: "Low",
            category: "Marketing",
            steps: [
                { page: "home", action: "click", target: "Newsletter Signup", description: "User clicks newsletter signup", selector: ".newsletter, .subscribe, #newsletter" },
                { page: "newsletter", action: "fill", target: "Email Field", description: "User enters email address", selector: "input[type='email'], input[name*='email'], #email" },
                { page: "newsletter", action: "click", target: "Subscribe Button", description: "User subscribes to newsletter", selector: "button[type='submit'], .subscribe-button, #subscribe" },
                { page: "newsletter", action: "view", target: "Confirmation", description: "User sees subscription confirmation", selector: ".confirmation, .success, .thank-you" }
            ],
            evidence: {
                newsletterForms: patterns.forms.newsletter?.length || 0
            },
            successCriteria: [
                "Newsletter signup is accessible",
                "Email validation works",
                "Subscription is confirmed",
                "User receives welcome email"
            ],
            errorScenarios: [
                "Invalid email is rejected",
                "Duplicate email handling",
                "Subscription failures",
                "Confirmation errors"
            ]
        };
    }

    /**
     * Generate Mermaid.js flow diagram
     */
    generateMermaidFlow(flow) {
        let mermaid = `flowchart TD\n`;
        mermaid += `    Start([Start]) --> A[${flow.steps[0].description}]\n`;
        
        for (let i = 0; i < flow.steps.length; i++) {
            const step = flow.steps[i];
            const nextStep = flow.steps[i + 1];
            
            // Create node with action and target
            const nodeId = String.fromCharCode(65 + i); // A, B, C, etc.
            const nextNodeId = nextStep ? String.fromCharCode(65 + i + 1) : 'End';
            
            // Add node with details
            mermaid += `    ${nodeId}[${step.action.toUpperCase()}: ${step.target}<br/>${step.selector || 'N/A'}]`;
            
            if (nextStep) {
                mermaid += ` --> ${nextNodeId}[${nextStep.description}]`;
            } else {
                mermaid += ` --> End([End])`;
            }
            mermaid += `\n`;
        }
        
        // Add success criteria and error scenarios
        mermaid += `\n    %% Success Criteria\n`;
        flow.successCriteria.forEach((criteria, index) => {
            mermaid += `    Success${index + 1}[✅ ${criteria}]\n`;
        });
        
        mermaid += `\n    %% Error Scenarios\n`;
        flow.errorScenarios.forEach((scenario, index) => {
            mermaid += `    Error${index + 1}[❌ ${scenario}]\n`;
        });
        
        return mermaid;
    }

    /**
     * Generate detailed step-by-step flow with selectors
     */
    generateDetailedFlow(flow) {
        let detailedFlow = `[Start] → [Navigate to "${flow.steps[0].page} page"]\n`;
        
        for (let i = 0; i < flow.steps.length; i++) {
            const step = flow.steps[i];
            const indent = '        ';
            
            if (step.action === 'view') {
                detailedFlow += `${indent}→ [Wait for ${step.selector || step.target}]\n`;
            } else if (step.action === 'click') {
                detailedFlow += `${indent}→ [Click on ${step.selector || step.target}]\n`;
            } else if (step.action === 'fill') {
                detailedFlow += `${indent}→ [Fill ${step.selector || step.target}]\n`;
            }
            
            // Add assertion for the last step
            if (i === flow.steps.length - 1) {
                detailedFlow += `${indent}→ [Assert ${step.target} is visible]\n`;
            }
        }
        
        detailedFlow += `        → [End]\n\n`;
        
        // Add success criteria
        detailedFlow += `Success Criteria:\n`;
        flow.successCriteria.forEach(criteria => {
            detailedFlow += `✅ ${criteria}\n`;
        });
        
        detailedFlow += `\nError Scenarios:\n`;
        flow.errorScenarios.forEach(scenario => {
            detailedFlow += `❌ ${scenario}\n`;
        });
        
        return detailedFlow;
    }

    /**
     * Use AI to enhance flow analysis and generate additional insights
     */
    async enhanceFlowsWithAI(flowCandidates) {
        if (!this.aiService) {
            console.log('⚠️ AI service not available, using basic flow analysis');
            return flowCandidates;
        }

        try {
            console.log('🤖 Enhancing flows with AI analysis...');

            const websiteInfo = {
                domains: Array.from(this.websitePatterns.domains),
                pageTypes: Object.keys(this.websitePatterns.pageTypes),
                forms: Object.keys(this.websitePatterns.forms),
                buttons: Object.keys(this.websitePatterns.buttons),
                totalPages: this.metadata.length
            };

            const prompt = `
Analyze the following user flow candidates for a website and provide enhanced insights.

Website Information:
${JSON.stringify(websiteInfo, null, 2)}

Current Flow Candidates:
${JSON.stringify(flowCandidates, null, 2)}

Please provide:
1. Additional flow candidates based on the website patterns
2. Enhanced descriptions for each flow
3. Business impact assessment (High/Medium/Low)
4. User experience recommendations
5. Potential edge cases or error scenarios
6. Conversion optimization suggestions
7. Accessibility considerations
8. Mobile responsiveness considerations

Focus on flows that would be valuable for QA testing and user experience analysis. Consider the specific patterns found on this website.
`;

            const response = await this.aiService.analyzeContent(prompt);
            
            // Parse AI response and merge with existing candidates
            const enhancedFlows = this.parseAIResponse(response, flowCandidates);
            
            return enhancedFlows;
        } catch (error) {
            console.warn('⚠️ AI enhancement failed:', error.message);
            return flowCandidates;
        }
    }

    /**
     * Parse AI response and merge with existing flows
     */
    parseAIResponse(aiResponse, existingFlows) {
        // For now, return existing flows with AI insights added
        return existingFlows.map(flow => ({
            ...flow,
            aiInsights: {
                analysis: aiResponse,
                enhanced: true
            }
        }));
    }

    /**
     * Calculate flow metrics for prioritization
     */
    calculateFlowMetrics(flows) {
        return flows.map(flow => {
            const depth = flow.steps.length;
            const breadth = new Set(flow.steps.map(step => step.page)).size;
            
            // Business value scoring
            let businessValueScore = 0;
            if (flow.businessValue === 'High') businessValueScore = 3;
            else if (flow.businessValue === 'Medium') businessValueScore = 2;
            else businessValueScore = 1;

            // Priority scoring
            let priorityScore = 0;
            if (flow.priority === 'High') priorityScore = 3;
            else if (flow.priority === 'Medium') priorityScore = 2;
            else priorityScore = 1;

            // Evidence strength
            const evidenceStrength = Object.values(flow.evidence || {}).reduce((sum, val) => sum + (val || 0), 0);

            // Overall score
            const overallScore = (businessValueScore * 0.4) + (priorityScore * 0.3) + (depth * 0.2) + (evidenceStrength * 0.1);

            return {
                ...flow,
                metrics: {
                    depth,
                    breadth,
                    businessValueScore,
                    priorityScore,
                    evidenceStrength,
                    overallScore
                }
            };
        }).sort((a, b) => b.metrics.overallScore - a.metrics.overallScore);
    }

    /**
     * Convert JSON to YAML format
     */
    jsonToYaml(obj, indent = 0) {
        const spaces = '  '.repeat(indent);
        let yaml = '';
        
        for (const [key, value] of Object.entries(obj)) {
            if (value === null || value === undefined) continue;
            
            if (typeof value === 'object' && !Array.isArray(value)) {
                yaml += `${spaces}${key}:\n${this.jsonToYaml(value, indent + 1)}`;
            } else if (Array.isArray(value)) {
                yaml += `${spaces}${key}:\n`;
                for (const item of value) {
                    if (typeof item === 'object') {
                        yaml += `${spaces}- ${this.jsonToYaml(item, indent + 1).trim()}\n`;
                    } else {
                        yaml += `${spaces}- ${item}\n`;
                    }
                }
            } else {
                yaml += `${spaces}${key}: ${value}\n`;
            }
        }
        
        return yaml;
    }

    /**
     * Save flows to structured format
     */
    async saveFlows(flows) {
        try {
            // Ensure flows directory exists
            await fs.mkdir(this.config.flowsDir, { recursive: true });

            // Save individual flow files
            for (const flow of flows) {
                const baseFilename = flow.name.toLowerCase().replace(/\s+/g, '-');
                
                if (this.config.outputFormat === 'yaml') {
                    const filename = `${baseFilename}.yaml`;
                    const filePath = path.join(this.config.flowsDir, filename);
                    const yamlContent = this.jsonToYaml(flow);
                    await fs.writeFile(filePath, yamlContent);
                    console.log(`💾 Saved flow: ${filename}`);
                } else if (this.config.outputFormat === 'mermaid') {
                    const filename = `${baseFilename}.md`;
                    const filePath = path.join(this.config.flowsDir, filename);
                    
                    const mermaidContent = `# ${flow.name}\n\n`;
                    const mermaidContent2 = `## Flow Description\n${flow.description}\n\n`;
                    const mermaidContent3 = `## Priority: ${flow.priority} | Business Value: ${flow.businessValue}\n\n`;
                    const mermaidContent4 = `## Mermaid Flow Diagram\n\n\`\`\`mermaid\n${this.generateMermaidFlow(flow)}\n\`\`\`\n\n`;
                    const mermaidContent5 = `## Detailed Steps\n\n\`\`\`\n${this.generateDetailedFlow(flow)}\n\`\`\`\n\n`;
                    const mermaidContent6 = `## Metrics\n- Depth: ${flow.metrics.depth}\n- Breadth: ${flow.metrics.breadth}\n- Overall Score: ${flow.metrics.overallScore}\n`;
                    
                    const fullContent = mermaidContent + mermaidContent2 + mermaidContent3 + mermaidContent4 + mermaidContent5 + mermaidContent6;
                    await fs.writeFile(filePath, fullContent);
                    console.log(`💾 Saved flow: ${filename}`);
                } else {
                    const filename = `${baseFilename}.json`;
                    const filePath = path.join(this.config.flowsDir, filename);
                    await fs.writeFile(filePath, JSON.stringify(flow, null, 2));
                    console.log(`💾 Saved flow: ${filename}`);
                }
            }

            // Save summary file
            const summary = {
                generatedAt: new Date().toISOString(),
                totalFlows: flows.length,
                outputFormat: this.config.outputFormat,
                websitePatterns: this.websitePatterns,
                flows: flows.map(flow => ({
                    name: flow.name,
                    priority: flow.priority,
                    businessValue: flow.businessValue,
                    category: flow.category,
                    metrics: flow.metrics
                }))
            };

            const summaryFilename = this.config.outputFormat === 'yaml' ? 'flows-summary.yaml' : 
                                  this.config.outputFormat === 'mermaid' ? 'flows-summary.md' : 'flows-summary.json';
            const summaryPath = path.join(this.config.flowsDir, summaryFilename);
            
            if (this.config.outputFormat === 'yaml') {
                const yamlContent = this.jsonToYaml(summary);
                await fs.writeFile(summaryPath, yamlContent);
            } else if (this.config.outputFormat === 'mermaid') {
                const markdownContent = `# Flow Discovery Summary\n\nGenerated: ${summary.generatedAt}\nTotal Flows: ${summary.totalFlows}\n\n## Website Analysis\n- Domains: ${Array.from(this.websitePatterns.domains).join(', ')}\n- Page Types: ${Object.keys(this.websitePatterns.pageTypes).join(', ')}\n- Forms: ${Object.keys(this.websitePatterns.forms).join(', ')}\n\n## Flows\n\n${summary.flows.map(flow => `- **${flow.name}**: ${flow.priority} priority, ${flow.businessValue} business value (Score: ${flow.metrics.overallScore})`).join('\n')}`;
                await fs.writeFile(summaryPath, markdownContent);
            } else {
                await fs.writeFile(summaryPath, JSON.stringify(summary, null, 2));
            }
            
            console.log(`📊 Saved flows summary: ${summaryFilename}`);

        } catch (error) {
            throw new Error(`Failed to save flows: ${error.message}`);
        }
    }

    /**
     * Main method to discover and analyze flows
     */
    async discoverFlows() {
        try {
            console.log('🔍 Starting Flow Discovery Analysis...');
            console.log('=====================================\n');

            // Load metadata
            await this.loadMetadata();

            // Analyze website patterns
            console.log('🔍 Analyzing website patterns...');
            this.analyzeWebsitePatterns();
            console.log(`✅ Analyzed ${this.metadata.length} pages`);

            // Generate flow candidates
            console.log('📋 Generating flow candidates...');
            const flowCandidates = this.generateFlowCandidates();
            console.log(`✅ Generated ${flowCandidates.length} flow candidates`);

            // Enhance with AI
            console.log('\n🤖 Enhancing flows with AI analysis...');
            const enhancedFlows = await this.enhanceFlowsWithAI(flowCandidates);

            // Calculate metrics and prioritize
            console.log('\n📊 Calculating flow metrics...');
            const prioritizedFlows = this.calculateFlowMetrics(enhancedFlows);

            // Save flows
            console.log('\n💾 Saving flows...');
            await this.saveFlows(prioritizedFlows);

            // Print summary
            console.log('\n🎉 Flow Discovery Complete!');
            console.log('==========================');
            console.log(`📊 Total flows discovered: ${prioritizedFlows.length}`);
            console.log(`🏆 Top flow: ${prioritizedFlows[0]?.name}`);
            console.log(`📁 Flows saved to: ${this.config.flowsDir}`);
            console.log(`📄 Output format: ${this.config.outputFormat.toUpperCase()}`);

            return prioritizedFlows;

        } catch (error) {
            console.error('❌ Flow discovery failed:', error.message);
            throw error;
        }
    }
}

module.exports = FlowDiscoveryAgent; 