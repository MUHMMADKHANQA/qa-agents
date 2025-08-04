const { Configuration, OpenAIApi } = require('openai');
require('dotenv').config();

class OpenAIService {
    constructor(config = {}) {
        this.config = {
            model: 'gpt-3.5-turbo',
            temperature: 0.3,
            maxTokens: 1000,
            ...config
        };

        const configuration = new Configuration({
            apiKey: process.env.OPENAI_API_KEY
        });
        this.openai = new OpenAIApi(configuration);
        
        this.embeddings = new Map();
    }

    /**
     * Generate content analysis for a webpage
     */
    async analyzeContent(content, type = 'general') {
        const systemPrompts = {
            general: `You are an expert web content analyzer. Analyze webpage content and extract key information.`,
            product: `You are an expert e-commerce analyst. Analyze product pages and extract detailed information.`,
            article: `You are an expert content analyst. Analyze articles and extract key information.`
        };

        const userPrompts = {
            general: `Analyze this webpage content and extract key information:
                     - Main topic and purpose
                     - Key points or features
                     - Target audience
                     - Content quality assessment`,
            product: `Analyze this product page and extract:
                     - Product name and category
                     - Key features and benefits
                     - Target market
                     - Pricing information
                     - Unique selling points`,
            article: `Analyze this article and extract:
                     - Main topic and thesis
                     - Key arguments or points
                     - Author's perspective
                     - Supporting evidence
                     - Writing style and tone`
        };

        try {
            const response = await this.openai.createChatCompletion({
                model: this.config.model,
                messages: [
                    { role: 'system', content: systemPrompts[type] || systemPrompts.general },
                    { role: 'user', content: userPrompts[type] || userPrompts.general },
                    { role: 'user', content: content }
                ],
                temperature: this.config.temperature,
                max_tokens: this.config.maxTokens
            });

            return {
                analysis: response.data.choices[0].message.content.trim(),
                type: type,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Content analysis failed: ${error.message}`);
        }
    }

    /**
     * Generate embeddings for content
     */
    async generateEmbedding(content) {
        try {
            const response = await this.openai.createEmbedding({
                model: 'text-embedding-ada-002',
                input: content
            });

            return response.data.data[0].embedding;
        } catch (error) {
            throw new Error(`Embedding generation failed: ${error.message}`);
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
            const response = await this.openai.createChatCompletion({
                model: this.config.model,
                messages: [
                    { 
                        role: 'system', 
                        content: 'You are an expert web content change analyst. Analyze differences between content versions and provide detailed, structured analysis.' 
                    },
                    { 
                        role: 'user', 
                        content: `Compare these two versions of webpage content and describe the meaningful changes:
Original version:
${oldContent}

New version:
${newContent}

Focus on:
1. Significant content changes
2. Structure or layout changes
3. Updated information
4. Added or removed sections

Provide the analysis in a clear, structured format.`
                    }
                ],
                temperature: this.config.temperature,
                max_tokens: this.config.maxTokens
            });

            return response.data.choices[0].message.content.trim();
        } catch (error) {
            throw new Error(`Change analysis failed: ${error.message}`);
        }
    }

    /**
     * Generate enhanced metadata for a page
     */
    async generateEnhancedMetadata(content, existingMetadata = {}) {
        try {
            const response = await this.openai.createChatCompletion({
                model: this.config.model,
                messages: [
                    {
                        role: 'system',
                        content: `You are an expert SEO and metadata analyst. Generate enhanced metadata in JSON format with the following structure:
{
    "metaDescription": "string",
    "keywords": ["string"],
    "category": "string",
    "qualityScore": number,
    "entities": ["string"],
    "freshness": "string"
}`
                    },
                    {
                        role: 'user',
                        content: `Generate enhanced metadata for this webpage content:
${content}

Current metadata:
${JSON.stringify(existingMetadata, null, 2)}

Include:
1. Improved meta description (compelling, SEO-friendly)
2. Relevant keywords (most important terms and phrases)
3. Page category (main content type)
4. Content quality score (0-100)
5. Main entities mentioned (people, places, products, etc.)
6. Content freshness assessment

Provide the response as a valid JSON object.`
                    }
                ],
                temperature: this.config.temperature,
                max_tokens: this.config.maxTokens
            });

            const result = JSON.parse(response.data.choices[0].message.content);
            
            // Validate required fields
            const requiredFields = ['metaDescription', 'keywords', 'category', 'qualityScore', 'entities', 'freshness'];
            const missingFields = requiredFields.filter(field => !(field in result));
            
            if (missingFields.length > 0) {
                throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
            }

            return result;
        } catch (error) {
            if (error.message.includes('JSON')) {
                throw new Error(`Metadata enhancement failed: Invalid JSON response from AI`);
            }
            throw new Error(`Metadata enhancement failed: ${error.message}`);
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
     * Detect content type based on metadata
     */
    detectContentType(metadata) {
        // Check for e-commerce indicators
        if (metadata.structure.forms.some(form => form.fields.some(f => 
            f.type === 'submit' && f.name?.toLowerCase().includes('cart')))) {
            return 'product';
        }

        // Check for article indicators
        if (metadata.structure.headers.h1?.length === 1 && 
            metadata.structure.headers.h2?.length > 0) {
            return 'article';
        }

        // Default to general
        return 'general';
    }
}

module.exports = OpenAIService;
