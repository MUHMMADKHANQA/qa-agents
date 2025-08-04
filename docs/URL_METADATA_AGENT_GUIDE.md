# URL Metadata Agent Guide

The URL Metadata Agent is a modular JavaScript tool that generates and maintains a metadata repository for a list of URLs. It monitors changes in web pages over time and stores detailed metadata about their structure and content.

## Features

- Reads URLs from CSV file
- Extracts comprehensive metadata including:
  - Page title and meta tags
  - Login form detection
  - Header structure (h1-h6)
  - Lists, tables, forms, and buttons
  - Navigation elements (breadcrumbs, menus, links)
  - Simplified DOM structure
  - Content tags and dynamic elements
- Generates content hash to detect changes
- Stores metadata in JSON format
- Tracks changes between runs

## Usage

1. Prepare your URLs file:
   - Create a CSV file at `data/urls/urls.csv`
   - Add one URL per line in the first column

2. Run the agent:
   ```javascript
   const URLMetadataAgent = require('./src/agents/urlMetadataAgent');

   const agent = new URLMetadataAgent({
       urlsFile: './data/urls/urls.csv',
       outputDir: './output/metadata',
       playwright: {
           headless: true,
           viewport: { width: 1280, height: 720 }
       }
   });

   await agent.processUrls();
   ```

3. Check the output:
   - Metadata files are stored in `output/metadata/`
   - Each file is named using a slugified version of the URL
   - Files include a hash to detect changes

## Output Format

Each metadata file contains:

```json
{
    "url": "https://example.com",
    "timestamp": "2025-08-04T12:00:00.000Z",
    "title": "Page Title",
    "meta": {
        "description": "...",
        "keywords": "..."
    },
    "login": {
        "hasLoginForm": true,
        "hasLoginRedirect": false
    },
    "structure": {
        "headers": {
            "h1": ["..."],
            "h2": ["..."]
        },
        "lists": {
            "ordered": [...],
            "unordered": [...]
        },
        "tables": [...],
        "forms": [...],
        "buttons": [...],
        "navigation": {
            "breadcrumbs": [...],
            "menus": [...],
            "links": [...]
        }
    },
    "dom": {
        "tag": "body",
        "children": [...]
    },
    "contentTags": {
        "keywords": [...],
        "dynamic": {
            "charts": true,
            "maps": false,
            "carousels": true
        }
    },
    "hash": "..."
}
```

## Integration

The metadata structure is designed to be modular and reusable. You can extend or modify the agent by:

1. Adding new metadata extractors
2. Implementing custom analysis modules
3. Creating AI agents that use the metadata
4. Building test generators based on the page structure

## Error Handling

The agent includes comprehensive error handling:
- Initialization errors
- Page processing errors
- File system errors

All errors are logged and available in the agent's `errors` array.

## Best Practices

1. Process URLs in batches to manage memory
2. Use headless mode for better performance
3. Implement retry logic for failed requests
4. Store metadata in version control
5. Monitor changes over time

## Future Extensions

The agent is designed to be extended with:
- Custom metadata extractors
- AI-powered analysis
- Test case generation
- Change monitoring and alerts
- Performance metrics collection
