const OpenAI = require('openai');

class OpenAIService {
    constructor(config = {}) {
        this.config = {
            model: 'gpt-3.5-turbo',
            temperature: 0.3,
            maxTokens: 1000,
            apiKey: null, // API key must be provided in config
            ...config
        };

        // Validate API key is provided
        if (!this.config.apiKey) {
            throw new Error('OpenAI API key is required. Please provide it in the configuration.');
        }

        this.openai = new OpenAI({
            apiKey: this.config.apiKey
        });
        
        this.embeddings = new Map();
    }

    /**
     * Generate content analysis for a webpage
     */
    async analyzeContent(content, type = 'general') {
        const systemPrompts = {
            general: `You are an expert web content analyzer specializing in comprehensive webpage analysis. Your role is to provide detailed, structured analysis that helps understand the purpose, quality, and effectiveness of web content. Focus on actionable insights that can be used for QA automation and content optimization.`,
            product: `You are an expert e-commerce analyst with deep knowledge of product pages, user experience, and conversion optimization. Analyze product pages with focus on user journey, conversion elements, and competitive positioning. Provide insights that help improve product page effectiveness.`,
            article: `You are an expert content analyst specializing in editorial content, blog posts, and informational articles. Analyze content quality, readability, SEO potential, and engagement factors. Provide insights that help optimize content for better user engagement and search visibility.`,
            form: `You are an expert form and interaction analyst specializing in web forms, user input elements, and interactive features. Analyze form complexity, user experience, and potential conversion barriers. Focus on usability and accessibility insights.`,
            navigation: `You are an expert navigation and information architecture analyst. Analyze site navigation, menu structures, and user flow patterns. Provide insights on navigation effectiveness and user journey optimization.`
        };

        const userPrompts = {
            general: `Analyze this webpage content comprehensively and provide structured insights:

CONTENT ANALYSIS:
- Main topic and primary purpose of the page
- Key features, products, or services highlighted
- Target audience and user intent
- Content structure and organization quality

USER EXPERIENCE:
- Page load speed indicators (if mentioned)
- Mobile responsiveness considerations
- Accessibility features or barriers
- Call-to-action effectiveness

QUALITY ASSESSMENT:
- Content freshness and relevance
- Information completeness and accuracy
- Visual and textual content balance
- SEO potential and keyword usage

TECHNICAL INSIGHTS:
- Page type and functionality
- Interactive elements present
- Form complexity (if applicable)
- Navigation structure quality

Provide analysis in a clear, structured format with specific examples from the content.`,
            product: `Analyze this product page comprehensively for e-commerce optimization:

PRODUCT INFORMATION:
- Product name, category, and brand
- Key features, specifications, and benefits
- Pricing strategy and value proposition
- Unique selling points and competitive advantages

USER EXPERIENCE:
- Product image quality and presentation
- Product description clarity and completeness
- Customer reviews and social proof
- Purchase flow and conversion elements

CONVERSION OPTIMIZATION:
- Call-to-action placement and effectiveness
- Trust signals and security indicators
- Shipping and return policy clarity
- Related product recommendations

TECHNICAL ANALYSIS:
- Page load optimization indicators
- Mobile shopping experience
- Search functionality quality
- Inventory and availability information

Provide detailed analysis with specific recommendations for improvement.`,
            article: `Analyze this article comprehensively for content quality and engagement:

CONTENT ANALYSIS:
- Main topic, thesis, and key arguments
- Author's perspective and expertise level
- Supporting evidence and citations
- Content depth and comprehensiveness

READABILITY & ENGAGEMENT:
- Writing style, tone, and voice
- Content structure and flow
- Visual elements and formatting
- Engagement hooks and storytelling

SEO & DISCOVERABILITY:
- Keyword usage and optimization
- Meta information quality
- Internal and external linking
- Content freshness and relevance

AUDIENCE & PURPOSE:
- Target audience identification
- Content purpose and goals
- Call-to-action effectiveness
- Social sharing potential

Provide analysis with specific examples and improvement suggestions.`,
            form: `Analyze this form and interactive elements comprehensively:

FORM ANALYSIS:
- Form purpose and complexity level
- Required vs optional fields
- Field types and validation rules
- Error handling and user feedback

USER EXPERIENCE:
- Form layout and visual design
- Field labeling and instructions
- Progress indicators and completion
- Mobile responsiveness considerations

ACCESSIBILITY & USABILITY:
- Screen reader compatibility
- Keyboard navigation support
- Error message clarity
- Form submission flow

CONVERSION OPTIMIZATION:
- Form length and completion rate
- Trust signals and security
- Privacy policy and data handling
- Success and error states

Provide detailed analysis with specific UX improvement recommendations.`,
            navigation: `Analyze this navigation structure comprehensively:

NAVIGATION ANALYSIS:
- Menu structure and hierarchy
- Navigation depth and breadth
- Breadcrumb implementation
- Search functionality quality

USER JOURNEY:
- Primary navigation paths
- Secondary navigation options
- Mobile navigation experience
- Cross-device consistency

INFORMATION ARCHITECTURE:
- Content organization logic
- Category and tag structure
- URL structure and SEO
- Site map completeness

USABILITY ASSESSMENT:
- Navigation clarity and intuitiveness
- Load time and performance
- Accessibility compliance
- Error handling and 404 pages

Provide analysis with specific navigation optimization recommendations.`
        };

        try {
            const response = await this.openai.chat.completions.create({
                model: this.config.model,
                messages: [
                    { role: 'system', content: systemPrompts[type] || systemPrompts.general },
                    { role: 'user', content: userPrompts[type] || userPrompts.general },
                    { role: 'user', content: content }
                ],
                temperature: this.config.temperature,
                max_tokens: this.config.maxTokens,
                response_format: { type: 'text' } // Explicit format for better compatibility
            });

            if (!response.choices || !response.choices[0] || !response.choices[0].message) {
                throw new Error('Invalid response format from OpenAI API');
            }

            return {
                analysis: response.choices[0].message.content.trim(),
                type: type,
                timestamp: new Date().toISOString(),
                usage: response.usage // Include usage information for monitoring
            };
        } catch (error) {
            // Enhanced error handling with specific error messages
            if (error.status === 429) {
                throw new Error(`Content analysis failed: Rate limit exceeded. Please try again later.`);
            } else if (error.status === 401) {
                throw new Error(`Content analysis failed: Invalid API key. Please check your OpenAI API key.`);
            } else if (error.status === 400) {
                throw new Error(`Content analysis failed: Invalid request. Please check your input content.`);
            } else if (error.status === 503) {
                throw new Error(`Content analysis failed: Service temporarily unavailable. Please try again later.`);
            } else {
            throw new Error(`Content analysis failed: ${error.message}`);
            }
        }
    }

    /**
     * Generate embeddings for content
     */
    async generateEmbedding(content) {
        try {
            const response = await this.openai.embeddings.create({
                model: 'text-embedding-3-small', // Updated to latest model
                input: content,
                encoding_format: 'float' // Explicit format for better compatibility
            });

            return response.data[0].embedding;
        } catch (error) {
            // Enhanced error handling with more specific error messages
            if (error.status === 429) {
                throw new Error(`Embedding generation failed: Rate limit exceeded. Please try again later.`);
            } else if (error.status === 401) {
                throw new Error(`Embedding generation failed: Invalid API key. Please check your OpenAI API key.`);
            } else if (error.status === 400) {
                throw new Error(`Embedding generation failed: Invalid request. Please check your input content.`);
            } else {
            throw new Error(`Embedding generation failed: ${error.message}`);
            }
        }
    }

    /**
     * Compare two pieces of content semantically
     */
    async compareContent(oldContent, newContent) {
        // Generate or retrieve embeddings
        const oldEmbedding = this.embeddings.get(oldContent) || 
                            await this.generateEmbedding(oldContent);
        const newEmbedding = this.embeddings.get(newContent) || 
                            await this.generateEmbedding(newContent);

        // Cache embeddings for future use
        this.embeddings.set(oldContent, oldEmbedding);
        this.embeddings.set(newContent, newEmbedding);

        // Calculate cosine similarity
        const similarity = this.cosineSimilarity(oldEmbedding, newEmbedding);

        // If content is significantly different, analyze the changes
        if (similarity < 0.9) {
            const analysis = await this.analyzeChanges(oldContent, newContent);
            return {
                changed: true,
                similarity,
                analysis
            };
        }

        return {
            changed: false,
            similarity
        };
    }

    /**
     * Analyze the changes between two versions of content
     */
    async analyzeChanges(oldContent, newContent) {
        try {
            const response = await this.openai.chat.completions.create({
                model: this.config.model,
                messages: [
                    { 
                        role: 'system', 
                        content: `You are an expert web content change analyst specializing in version comparison and impact assessment. Your role is to identify meaningful changes between content versions and provide actionable insights for content management and QA automation. Focus on changes that affect user experience, SEO, and business objectives.` 
                    },
                    { 
                        role: 'user', 
                        content: `Perform a comprehensive analysis of changes between these two webpage content versions:

ORIGINAL VERSION:
${oldContent}

NEW VERSION:
${newContent}

ANALYSIS REQUIREMENTS:

CONTENT CHANGES:
- Significant text modifications and updates
- Added or removed content sections
- Changes in messaging or tone
- Updates to product information, pricing, or features

STRUCTURAL CHANGES:
- Navigation or menu modifications
- Layout and design changes
- Form field additions or removals
- Interactive element updates

SEO & METADATA CHANGES:
- Title tag modifications
- Meta description updates
- Keyword usage changes
- Schema markup modifications

USER EXPERIENCE IMPACT:
- Changes affecting user journey
- Conversion element modifications
- Accessibility improvements or regressions
- Mobile experience changes

TECHNICAL CHANGES:
- Performance optimization indicators
- Security or privacy updates
- Third-party integration changes
- Error handling improvements

CHANGE CLASSIFICATION:
- Critical changes (affecting core functionality)
- Important changes (affecting user experience)
- Minor changes (cosmetic or non-critical)
- No significant changes detected

Provide a structured analysis with specific examples and impact assessment for each change category.`
                    }
                ],
                temperature: this.config.temperature,
                max_tokens: this.config.maxTokens,
                response_format: { type: 'text' } // Explicit format for better compatibility
            });

            if (!response.choices || !response.choices[0] || !response.choices[0].message) {
                throw new Error('Invalid response format from OpenAI API');
            }

            return response.choices[0].message.content.trim();
        } catch (error) {
            // Enhanced error handling with specific error messages
            if (error.status === 429) {
                throw new Error(`Change analysis failed: Rate limit exceeded. Please try again later.`);
            } else if (error.status === 401) {
                throw new Error(`Change analysis failed: Invalid API key. Please check your OpenAI API key.`);
            } else if (error.status === 400) {
                throw new Error(`Change analysis failed: Invalid request. Please check your input content.`);
            } else if (error.status === 503) {
                throw new Error(`Change analysis failed: Service temporarily unavailable. Please try again later.`);
            } else {
            throw new Error(`Change analysis failed: ${error.message}`);
            }
        }
    }

    /**
     * Generate enhanced metadata for a page
     */
    async generateEnhancedMetadata(content, existingMetadata = {}) {
        try {
            const response = await this.openai.chat.completions.create({
                model: this.config.model,
                messages: [
                    {
                        role: 'system',
                        content: `You are an expert SEO and metadata analyst specializing in comprehensive webpage optimization. Generate enhanced metadata that improves search visibility, user engagement, and content discoverability. Focus on creating metadata that accurately represents the page content while optimizing for search engines and user experience.

IMPORTANT: Always respond with valid JSON format. Ensure all required fields are present and properly formatted.`
                    },
                    {
                        role: 'user',
                        content: `Generate comprehensive enhanced metadata for this webpage content:

PAGE CONTENT:
${content}

EXISTING METADATA:
${JSON.stringify(existingMetadata, null, 2)}

REQUIRED OUTPUT STRUCTURE:
{
    "metaDescription": "Compelling, SEO-optimized description (150-160 characters)",
    "keywords": ["Primary keyword", "Secondary keyword", "Long-tail keyword", "Related terms"],
    "category": "Specific page category (e.g., 'product-page', 'blog-post', 'contact-form')",
    "qualityScore": 85,
    "entities": ["Entity1", "Entity2", "Entity3"],
    "freshness": "Content freshness assessment (e.g., 'current', 'recent', 'outdated')",
    "seoOptimization": {
        "titleOptimization": "SEO title suggestions",
        "headingStructure": "H1-H6 optimization notes",
        "internalLinking": "Internal link opportunities",
        "schemaMarkup": "Recommended schema markup"
    },
    "userExperience": {
        "pageSpeed": "Performance indicators",
        "mobileOptimization": "Mobile UX assessment",
        "accessibility": "Accessibility considerations",
        "conversionElements": "CTA and conversion optimization"
    }
}

ANALYSIS REQUIREMENTS:
1. Meta Description: Create compelling, action-oriented descriptions that encourage clicks
2. Keywords: Identify primary, secondary, and long-tail keywords with search intent
3. Category: Determine specific page type and content classification
4. Quality Score: Assess content quality (0-100) based on completeness, accuracy, and value
5. Entities: Extract named entities (people, places, products, brands, organizations)
6. Freshness: Evaluate content currency and relevance
7. SEO Optimization: Provide specific technical SEO recommendations
8. User Experience: Assess UX factors affecting engagement and conversion

Provide the response as a valid JSON object with all required fields.`
                    }
                ],
                temperature: this.config.temperature,
                max_tokens: this.config.maxTokens,
                response_format: { type: 'json_object' } // Use JSON format for structured output
            });

            if (!response.choices || !response.choices[0] || !response.choices[0].message) {
                throw new Error('Invalid response format from OpenAI API');
            }

            const result = JSON.parse(response.choices[0].message.content);
            
            // Validate required fields
            const requiredFields = ['metaDescription', 'keywords', 'category', 'qualityScore', 'entities', 'freshness'];
            const missingFields = requiredFields.filter(field => !(field in result));
            
            if (missingFields.length > 0) {
                throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
            }

            // Ensure qualityScore is a number between 0-100
            if (typeof result.qualityScore !== 'number' || result.qualityScore < 0 || result.qualityScore > 100) {
                result.qualityScore = Math.max(0, Math.min(100, result.qualityScore || 50));
            }

            // Ensure keywords is an array
            if (!Array.isArray(result.keywords)) {
                result.keywords = [result.keywords].filter(Boolean);
            }

            // Ensure entities is an array
            if (!Array.isArray(result.entities)) {
                result.entities = [result.entities].filter(Boolean);
            }

            // Add default values for new optional fields if not present
            if (!result.seoOptimization) {
                result.seoOptimization = {
                    titleOptimization: "No specific recommendations",
                    headingStructure: "Standard heading structure",
                    internalLinking: "No specific opportunities identified",
                    schemaMarkup: "No specific schema recommendations"
                };
            }

            if (!result.userExperience) {
                result.userExperience = {
                    pageSpeed: "No specific performance indicators",
                    mobileOptimization: "Standard mobile experience",
                    accessibility: "Standard accessibility compliance",
                    conversionElements: "Standard conversion elements"
                };
            }

            return result;
        } catch (error) {
            // Enhanced error handling with specific error messages
            if (error.status === 429) {
                throw new Error(`Metadata enhancement failed: Rate limit exceeded. Please try again later.`);
            } else if (error.status === 401) {
                throw new Error(`Metadata enhancement failed: Invalid API key. Please check your OpenAI API key.`);
            } else if (error.status === 400) {
                throw new Error(`Metadata enhancement failed: Invalid request. Please check your input content.`);
            } else if (error.status === 503) {
                throw new Error(`Metadata enhancement failed: Service temporarily unavailable. Please try again later.`);
            } else if (error.message.includes('JSON')) {
                throw new Error(`Metadata enhancement failed: Invalid JSON response from AI`);
            } else {
                throw new Error(`Metadata enhancement failed: ${error.message}`);
            }
        }
    }

    /**
     * Calculate cosine similarity between two vectors
     */
    cosineSimilarity(vectorA, vectorB) {
        const dotProduct = vectorA.reduce((sum, a, i) => sum + a * vectorB[i], 0);
        const magnitudeA = Math.sqrt(vectorA.reduce((sum, a) => sum + a * a, 0));
        const magnitudeB = Math.sqrt(vectorB.reduce((sum, b) => sum + b * b, 0));
        return dotProduct / (magnitudeA * magnitudeB);
    }

    /**
     * Enhance metadata using AI analysis
     */
    async enhanceMetadata(metadata) {
        try {
            // Create a summary of the structure to reduce tokens
            const structureSummary = {
                title: metadata.title,
                mainHeadings: metadata.structure.headers.h1,
                subHeadings: metadata.structure.headers.h2,
                listCount: {
                    ordered: metadata.structure.lists.ordered.length,
                    unordered: metadata.structure.lists.unordered.length
                },
                formCount: metadata.structure.forms.length,
                linkCount: metadata.structure.navigation.links.length,
                meta: metadata.meta
            };

            // First generate enhanced metadata
            const enhancedMeta = await this.generateEnhancedMetadata(
                JSON.stringify(structureSummary),
                metadata.meta
            );

            // Then analyze the content
            const contentAnalysis = await this.analyzeContent(
                JSON.stringify(structureSummary),
                this.detectContentType(metadata)
            );

            // Combine both analyses
            return {
                enhancedMetadata: enhancedMeta,
                contentAnalysis: contentAnalysis,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`AI metadata enhancement failed: ${error.message}`);
        }
    }

    /**
     * Detect content type based on metadata and content analysis
     */
    detectContentType(metadata) {
        const title = metadata.title?.toLowerCase() || '';
        const description = metadata.meta?.description?.toLowerCase() || '';
        const content = `${title} ${description}`;
        
        // Check for form indicators
        if (metadata.structure.forms.length > 0 || 
            content.includes('form') || content.includes('submit') || content.includes('contact') || 
            content.includes('login') || content.includes('register') || content.includes('signup')) {
            return 'form';
        }
        
        // Check for navigation indicators
        if (content.includes('menu') || content.includes('navigation') || content.includes('sitemap') || 
            content.includes('breadcrumb') || content.includes('nav')) {
            return 'navigation';
        }
        
        // Check for product indicators
        if (metadata.structure.forms.some(form => form.fields.some(f => 
            f.type === 'submit' && f.name?.toLowerCase().includes('cart'))) ||
            content.includes('product') || content.includes('buy') || content.includes('shop') || 
            content.includes('cart') || content.includes('purchase') || content.includes('order')) {
            return 'product';
        }

        // Check for article indicators
        if ((metadata.structure.headers.h1?.length === 1 && 
             metadata.structure.headers.h2?.length > 0) ||
            content.includes('article') || content.includes('blog') || content.includes('news') || 
            content.includes('post') || content.includes('story') || content.includes('editorial')) {
            return 'article';
        }

        return 'general';
    }

    /**
     * Get content type with confidence score
     */
    getContentTypeWithConfidence(metadata) {
        const type = this.detectContentType(metadata);
        const title = metadata.title?.toLowerCase() || '';
        const description = metadata.meta?.description?.toLowerCase() || '';
        const content = `${title} ${description}`;
        
        let confidence = 0.5; // Base confidence
        
        // Boost confidence based on specific indicators
        const indicators = {
            form: ['form', 'submit', 'contact', 'login', 'register', 'signup'],
            navigation: ['menu', 'navigation', 'sitemap', 'breadcrumb', 'nav'],
            product: ['product', 'buy', 'shop', 'cart', 'purchase', 'order'],
            article: ['article', 'blog', 'news', 'post', 'story', 'editorial']
        };
        
        const typeIndicators = indicators[type] || [];
        const matches = typeIndicators.filter(indicator => content.includes(indicator)).length;
        confidence = Math.min(0.95, 0.5 + (matches * 0.1));
        
        return {
            type,
            confidence,
            indicators: typeIndicators.filter(indicator => content.includes(indicator))
        };
    }

    /**
     * Test API connection and compatibility
     */
    async testConnection() {
        try {
            const response = await this.openai.models.list();
            return {
                success: true,
                models: response.data.map(model => model.id),
                message: 'OpenAI API connection successful'
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                status: error.status,
                message: 'OpenAI API connection failed'
            };
        }
    }

    /**
     * Get available models for the current API key
     */
    async getAvailableModels() {
        try {
            const response = await this.openai.models.list();
            return response.data
                .filter(model => model.id.includes('gpt') || model.id.includes('text-embedding'))
                .map(model => ({
                    id: model.id,
                    created: model.created,
                    owned_by: model.owned_by
                }));
        } catch (error) {
            throw new Error(`Failed to get available models: ${error.message}`);
        }
    }

    /**
     * Validate model compatibility
     */
    async validateModel(modelName) {
        try {
            const models = await this.getAvailableModels();
            const availableModel = models.find(model => model.id === modelName);
            
            if (!availableModel) {
                console.warn(`⚠️ Model ${modelName} not found in available models. Using fallback.`);
                return false;
            }
            
            return true;
        } catch (error) {
            console.warn(`⚠️ Could not validate model ${modelName}: ${error.message}`);
            return false;
        }
    }
}

module.exports = OpenAIService;
