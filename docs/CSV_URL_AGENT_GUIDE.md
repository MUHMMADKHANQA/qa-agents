# CSV URL Agent Guide

## Overview

The CSV URL Agent is a specialized component of the QA Agents System that processes URLs from CSV files provided by clients. It analyzes each URL, validates content against expectations, and generates detailed reports.

## Features

### 🎯 **CSV-Driven Analysis**
- Reads URLs from CSV files with metadata
- Validates actual content against expected content
- Supports authentication-required URLs
- Generates separate output files from discovery results

### 📊 **Content Validation**
- **Title Validation**: Compares actual page titles with expected titles
- **Description Validation**: Validates meta descriptions against expectations
- **Keyword Validation**: Checks for expected keywords in page content
- **Authentication Status**: Tracks which URLs require authentication

### 🔐 **Authentication Support**
- Automatic authentication for URLs marked as requiring it
- Uses configuration-based authentication settings
- Supports session persistence across URL processing

### 📈 **Comprehensive Reporting**
- **Validation Results**: Shows what matches/differs from expectations
- **Page Type Classification**: Automatically categorizes pages
- **Interactive Element Analysis**: Details buttons, inputs, forms
- **Performance Metrics**: Load times and response codes

## CSV File Format

```csv
URLs, requires_auth, page_title, page_description, page_keywords
https://example.com,false,"Home Page","Site homepage","home, main"
https://example.com/login,false,"Login","User login page","login, auth"
https://example.com/dashboard,true,"Dashboard","User dashboard","dashboard, user"
```

### Required Columns:
- **URLs**: The URL to analyze (required)
- **requires_auth**: `true`/`false` - whether URL needs authentication
- **page_title**: Expected page title
- **page_description**: Expected meta description
- **page_keywords**: Expected keywords (comma-separated)

## Usage Examples

### Basic Usage
```bash
# Process default CSV file
npm run demo:csv

# Process custom CSV file
node examples/csv-url-demo.js --csv=path/to/your/urls.csv
```

### With Authentication
```bash
# Use predefined configuration with authentication
USERNAME=user PASSWORD=pass npm run demo:csv:saucedemo

# Custom configuration
node examples/csv-url-demo.js --config=myconfig
```

### Command Line Options
- `--csv=<path>`: Path to CSV file (default: data/urls/urls.csv)
- `--config=<name>`: Configuration name (saucedemo, ecommerce, generic)
- `--help`: Show help message

## Output Format

The agent generates a JSON file with detailed analysis:

### File Naming Convention
`{csv-filename}-{domain}-analysis.json`

Example: `urls-www.saucedemo.com-analysis.json`

### Output Structure
```json
{
  "metadata": {
    "generatedAt": "timestamp",
    "sourceFile": "path/to/csv",
    "baseUrl": "https://domain.com",
    "agent": "CSVUrlAgent"
  },
  "configuration": {
    "sourceType": "CSV_FILE",
    "totalUrlsInCSV": 4,
    "authenticationUsed": true
  },
  "processedUrls": ["url1", "url2"],
  "pageAnalysis": [
    {
      "url": "https://example.com",
      "csvMetadata": {
        "expectedTitle": "Expected Title",
        "expectedDescription": "Expected Description",
        "requiresAuth": false
      },
      "actualContent": {
        "title": "Actual Title",
        "description": "Actual Description",
        "pageType": "content"
      },
      "validation": {
        "titleMatches": true,
        "descriptionMatches": true,
        "keywordsMatch": false
      },
      "interactiveElements": {
        "buttons": [...],
        "inputs": [...],
        "forms": [...]
      }
    }
  ]
}
```

## Validation Report

The agent generates validation statistics:

- **Title Matches**: How many titles match expectations
- **Description Matches**: Meta description validation results
- **Keyword Matches**: Keyword presence validation
- **Page Types**: Automatic categorization of pages
- **Issues**: List of validation problems found

## Integration with Discovery Agent

The CSV URL Agent complements the URL Discovery Agent:

- **Discovery Agent**: Finds URLs automatically through crawling
- **CSV URL Agent**: Analyzes specific client-provided URLs
- **Separate Outputs**: Each generates distinct output files
- **Shared Configuration**: Both use the same configuration system

## Best Practices

### 1. CSV File Preparation
- Use absolute URLs with protocols (https://)
- Mark authentication requirements accurately
- Provide meaningful expected titles and descriptions
- Include relevant keywords for validation

### 2. Authentication Setup
- Configure authentication in config files
- Use environment variables for credentials
- Test authentication with simple URLs first

### 3. Output Analysis
- Review validation results for content accuracy
- Check interactive elements for UI testing preparation
- Use page type classification for test categorization

## Example Workflow

1. **Client provides CSV** with important URLs and expectations
2. **Configure authentication** if needed for protected pages
3. **Run CSV analysis**: `npm run demo:csv`
4. **Review output file** for validation results and page analysis
5. **Use results** for targeted testing and validation

This agent is perfect for validating specific URLs provided by clients and ensuring that important pages meet expected criteria.
