# URL Metadata Agent Output Directories Update

## Request

Organize the output directories within the `output/metadata` folder:
- **Basic metadata** (without AI) → `output/metadata/basic/`
- **AI-enhanced metadata** (with AI) → `output/metadata/ai/`

## Changes Made

### 1. Updated `run-metadata-without-ai.js`

**Before:**
```javascript
const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata-basic',        // ❌ Separate top-level directory
    // ...
});
```

**After:**
```javascript
const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata/basic',        // ✅ Nested within metadata folder
    // ...
});
```

### 2. Updated `run-metadata-with-ai.js`

**Before:**
```javascript
const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata-ai',           // ❌ Separate top-level directory
    // ...
});
```

**After:**
```javascript
const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata/ai',           // ✅ Nested within metadata folder
    // ...
});
```

### 3. Updated `test-metadata-agent.js`

**Before:**
```javascript
const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata-basic',        // ❌ Separate top-level directory
    // ...
});
```

**After:**
```javascript
const agent = new URLMetadataAgent({
    urlsFile: './data/urls/urls.json',
    outputDir: './output/metadata/basic',        // ✅ Nested within metadata folder
    // ...
});
```

### 4. Updated `test-metadata-ai-toggle.js`

**Before:**
```javascript
outputDir: './output/metadata-test-without-ai',  // ❌ Separate test directories
outputDir: './output/metadata-test-with-ai',     // ❌ Separate test directories
```

**After:**
```javascript
outputDir: './output/metadata/basic-test',       // ✅ Nested test directories
outputDir: './output/metadata/ai-test',          // ✅ Nested test directories
```

### 5. Updated Console Messages

**Before:**
```javascript
console.log('📁 Check output/metadata-basic/ for results');
console.log('📁 Check output/metadata-ai/ for results');
```

**After:**
```javascript
// In run-metadata-without-ai.js
console.log('📁 Check output/metadata/basic/ for results');

// In run-metadata-with-ai.js  
console.log('📁 Check output/metadata/ai/ for results');
```

## Directory Structure

```
output/
├── metadata/                    # ✅ Main metadata folder
│   ├── basic/                  # ✅ Basic metadata (no AI)
│   │   ├── example.com_page1.json
│   │   ├── example.com_page2.json
│   │   └── ...
│   ├── ai/                     # ✅ AI-enhanced metadata
│   │   ├── example.com_page1.json
│   │   ├── example.com_page2.json
│   │   └── ...
│   ├── basic-test/             # ✅ Test files for basic mode
│   ├── ai-test/                # ✅ Test files for AI mode
│   ├── metadata-basic/         # Legacy directory (existing files)
│   └── metadata-ai/            # Legacy directory (existing files)
├── exercise/                    # URL discovery output
└── flows/                      # Flow discovery output
```

## Commands and Output Directories

### 1. Basic Metadata Extraction (No AI)
```bash
npm run metadata:without-ai
```
**Output Directory:** `output/metadata/basic/`

### 2. AI-Enhanced Metadata Extraction
```bash
npm run metadata:with-ai
```
**Output Directory:** `output/metadata/ai/`

### 3. Main Test Script
```bash
npm run metadata
```
**Output Directory:** `output/metadata/basic/`

### 4. AI Toggle Test
```bash
npm run test:metadata-ai-toggle
```
**Output Directories:** 
- `output/metadata/basic-test/`
- `output/metadata/ai-test/`

## Test Results

✅ **Basic metadata extraction:**
```
📦 Processing batch 1/607 (3 URLs)...
✅ Updated metadata saved to output\metadata\basic\magento.softwaretestingboard.com_customer_account_login_referer_aHR0cHM6Ly9tYWdlbnRvLnNvZnR3YXJldGVzdGluZ2JvYXJkLmNvbS8%2C.json
✅ Updated metadata saved to output\metadata\basic\magento.softwaretestingboard.com_checkout_cart.json
✅ Updated metadata saved to output\metadata\basic\magento.softwaretestingboard.com_customer_account_create.json
```

✅ **AI-enhanced metadata extraction:**
```
📦 Processing batch 1/607 (3 URLs)...
✅ Updated metadata saved to output\metadata\ai\magento.softwaretestingboard.com_customer_account_login_referer_aHR0cHM6Ly9tYWdlbnRvLnNvZnR3YXJldGVzdGluZ2JvYXJkLmNvbS8%2C.json
✅ Updated metadata saved to output\metadata\ai\magento.softwaretestingboard.com_customer_account_create.json
```

## Benefits

1. **🎯 Organized Structure**: All metadata files are contained within the `output/metadata/` folder
2. **📁 Clear Separation**: Basic and AI-enhanced metadata are clearly separated in subdirectories
3. **🔍 Easy Comparison**: Can compare basic vs AI-enhanced outputs side by side
4. **💰 Cost Tracking**: AI-enhanced files are in a separate subdirectory for cost monitoring
5. **🔄 Version Control**: Different subdirectories for different processing modes
6. **📂 Logical Hierarchy**: Follows a logical folder structure: `output/metadata/{type}/`

## Usage

```bash
# Run basic metadata extraction (no AI)
npm run metadata:without-ai
# Files saved to: output/metadata/basic/

# Run AI-enhanced metadata extraction
npm run metadata:with-ai  
# Files saved to: output/metadata/ai/

# Check directories
ls output/metadata/basic/
ls output/metadata/ai/

# Run AI toggle test
npm run test:metadata-ai-toggle
# Files saved to: output/metadata/basic-test/ and output/metadata/ai-test/
```

## File Differences

### Basic Metadata (metadata/basic/)
```json
{
  "url": "https://example.com/",
  "title": "Example Page",
  "meta": { "description": "..." },
  "structure": { "headers": {...} },
  "hash": "abc123..."
}
```

### AI-Enhanced Metadata (metadata/ai/)
```json
{
  "url": "https://example.com/",
  "title": "Example Page", 
  "meta": { "description": "..." },
  "structure": { "headers": {...} },
  "hash": "abc123...",
  "ai": {
    "enhancedMetadata": {
      "contentType": "ecommerce",
      "seoScore": 85,
      "recommendations": [...]
    }
  }
}
```

The URL Metadata Agent now correctly organizes basic and AI-enhanced metadata within the `output/metadata/` folder structure! 🎉 