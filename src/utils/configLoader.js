const fs = require('fs');
const path = require('path');

/**
 * Configuration loader utility for QA Agents System
 * Loads and validates configuration from JSON files and environment variables
 */
class ConfigLoader {
    constructor(configPath = null) {
        this.configPath = configPath || path.join(process.cwd(), 'config', 'luma.json');
        this.config = null;
        this.loadConfig();
    }

    /**
     * Load configuration from file and environment variables
     */
    loadConfig() {
        try {
            // Load base configuration from file
            if (fs.existsSync(this.configPath)) {
                const fileContent = fs.readFileSync(this.configPath, 'utf8');
                this.config = JSON.parse(fileContent);
            } else {
                throw new Error(`Configuration file not found: ${this.configPath}`);
            }

            // Override with environment variables if present
            this.applyEnvironmentOverrides();
            
            // Validate required fields
            this.validateConfig();

        } catch (error) {
            throw new Error(`Failed to load configuration: ${error.message}`);
        }
    }

    /**
     * Apply environment variable overrides
     * Note: Environment variable overrides have been removed to ensure project-specific configuration
     * All configuration must now be specified in config files for better project management.
     */
    applyEnvironmentOverrides() {
        // Environment variable overrides have been removed
        // All configuration must be specified in config files
        // This ensures project-specific configuration and better version control
    }

    /**
     * Validate required configuration fields
     */
    validateConfig() {
        const required = [
            'discovery.baseUrl',
            'discovery.maxDepth',
            'discovery.maxPages',
            'output.directory'
        ];

        for (const field of required) {
            if (!this.getNestedValue(this.config, field)) {
                if (field === 'discovery.baseUrl') {
                    throw new Error(`Required configuration field missing: ${field}. Please add baseUrl to your config file.`);
                } else {
                    throw new Error(`Required configuration field missing: ${field}`);
                }
            }
        }

        // Validate URL format
        try {
            new URL(this.config.discovery.baseUrl);
        } catch (error) {
            throw new Error(`Invalid base URL format: ${this.config.discovery.baseUrl}`);
        }

        // Validate numeric values
        if (this.config.discovery.maxDepth < 0 || this.config.discovery.maxDepth > 10) {
            throw new Error('maxDepth must be between 0 and 10');
        }
        if (this.config.discovery.maxPages < 1 || this.config.discovery.maxPages > 1000) {
            throw new Error('maxPages must be between 1 and 1000');
        }
        if (this.config.discovery.timeout < 1000 || this.config.discovery.timeout > 120000) {
            throw new Error('timeout must be between 1000ms and 120000ms');
        }
    }

    /**
     * Get nested configuration value by dot notation
     */
    getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => current && current[key], obj);
    }

    /**
     * Get discovery-specific configuration
     */
    getDiscoveryConfig() {
        return {
            baseUrl: this.config.discovery.baseUrl,
            maxDepth: this.config.discovery.maxDepth,
            maxPages: this.config.discovery.maxPages,
            timeout: this.config.discovery.timeout,
            waitTime: this.config.discovery.waitTime,
            respectRobotsTxt: this.config.discovery.respectRobotsTxt,
            followExternalLinks: this.config.discovery.followExternalLinks,
            excludePatterns: this.config.discovery.excludePatterns,
            outputDirectory: this.config.output.directory,
            enableAI: this.config.ai.enabled,
            aiModel: this.config.ai.model,
            aiTemperature: this.config.ai.temperature,
            aiMaxTokens: this.config.ai.maxTokens
        };
    }

    /**
     * Get Playwright-specific configuration
     */
    getPlaywrightConfig() {
        return {
            headless: this.config.playwright.headless,
            browser: this.config.playwright.browser,
            viewport: this.config.playwright.viewport,
            userAgent: this.config.playwright.userAgent
        };
    }

    /**
     * Get AI configuration
     */
    getAIConfig() {
        return {
            enabled: this.config.ai.enabled,
            model: this.config.ai.model,
            temperature: this.config.ai.temperature,
            maxTokens: this.config.ai.maxTokens,
            enhanceDiscovery: this.config.ai.enhanceDiscovery,
            apiKey: this.config.ai.apiKey
        };
    }

    /**
     * Get output configuration
     */
    getOutputConfig() {
        return {
            directory: this.config.output.directory,
            format: this.config.output.format,
            includeMetadata: this.config.output.includeMetadata,
            generateReport: this.config.output.generateReport
        };
    }

    /**
     * Get project metadata
     */
    getProjectInfo() {
        return {
            name: this.config.project.name,
            version: this.config.project.version,
            description: this.config.project.description
        };
    }

    /**
     * Get authentication configuration
     */
    getAuthenticationConfig() {
        return this.config.authentication || {
            enabled: false,
            loginUrl: null,
            credentials: {
                username: '',
                password: ''
            },
            loginSelectors: {
                usernameField: '#username',
                passwordField: '#password',
                loginButton: '#login-button'
            },
            successIndicator: null
        };
    }

    /**
     * Get full configuration object
     */
    getFullConfig() {
        return this.config;
    }

    /**
     * Reload configuration from file
     */
    reload() {
        this.loadConfig();
        return this.config;
    }

    /**
     * Update configuration with new values
     */
    updateConfig(updates) {
        this.config = { ...this.config, ...updates };
        this.validateConfig();
        return this.config;
    }
}

module.exports = ConfigLoader;
