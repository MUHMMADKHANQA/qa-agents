# URL Discovery Agent Authentication Guide

## Overview

The URL Discovery Agent now supports authentication from configuration files, allowing you to discover URLs in both authenticated and guest modes. This is particularly useful for websites that have different content or functionality for logged-in users.

## Configuration

### Authentication Settings

Add an `authentication` section to your config file:

```json
{
  "authentication": {
    "enabled": true,
    "loginUrl": "https://example.com/login",
    "credentials": {
      "username": "your-email@example.com",
      "password": "your-password"
    },
    "loginSelectors": {
      "usernameField": "input[data-qa='login-email']",
      "passwordField": "[data-qa='login-password']",
      "loginButton": "button[data-qa='login-button']"
    },
    "successIndicator": "ul.nav.navbar-nav li a b"
  }
}
```

### Configuration Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `enabled` | boolean | Yes | Enable/disable authentication |
| `loginUrl` | string | Yes | URL of the login page |
| `credentials.username` | string | Yes | Username or email |
| `credentials.password` | string | Yes | Password |
| `loginSelectors.usernameField` | string | Yes | CSS selector for username field |
| `loginSelectors.passwordField` | string | Yes | CSS selector for password field |
| `loginSelectors.loginButton` | string | Yes | CSS selector for login button |
| `successIndicator` | string | No | CSS selector to verify successful login |

## Usage

### Basic Authentication Discovery

```javascript
const URLDiscoveryAgent = require('./src/agents/urlDiscoveryAgent');

const agent = new URLDiscoveryAgent({
    configPath: './config/config.json' // Your config with auth enabled
});

const results = await agent.discoverUrls();
```

### Test Authentication

```bash
npm run test:auth
```

## How It Works

### 1. Authentication Process

1. **Configuration Loading**: The agent loads authentication settings from the config file
2. **Browser Initialization**: Creates a browser context for the session
3. **Login Execution**: 
   - Navigates to the login URL
   - Fills in credentials
   - Clicks the login button
   - Waits for success indicator or navigation
4. **Session Maintenance**: The authenticated session is maintained throughout discovery

### 2. URL Discovery

- **Authenticated Context**: All subsequent page visits use the authenticated browser context
- **Session Persistence**: Cookies and session data are preserved across page visits
- **Authentication Status**: Each discovered page is marked with authentication status

### 3. Results Structure

The discovery results include authentication information:

```json
{
  "configuration": {
    "authentication": {
      "enabled": true,
      "authenticated": true
    }
  },
  "statistics": {
    "authenticatedPages": 15,
    "guestPages": 0
  },
  "pageAnalysis": [
    {
      "url": "https://example.com/dashboard",
      "authenticated": true,
      "pageType": "dashboard",
      "loadTime": 1250
    }
  ]
}
```

## Example Configuration

### Automation Exercise (Current Example)

```json
{
  "authentication": {
    "enabled": true,
    "loginUrl": "https://www.automationexercise.com/login",
    "credentials": {
      "username": "hamidhussain@gmail.com",
      "password": "T((hmktt@@2"
    },
    "loginSelectors": {
      "usernameField": "input[data-qa='login-email']",
      "passwordField": "[data-qa='login-password']",
      "loginButton": "button[data-qa='login-button']"
    },
    "successIndicator": "ul.nav.navbar-nav li a b"
  }
}
```

## Troubleshooting

### Common Issues

1. **Authentication Fails**
   - Check if login selectors are correct
   - Verify credentials are valid
   - Ensure the login URL is accessible

2. **Session Not Maintained**
   - The browser context automatically maintains cookies
   - Check if the website uses proper session management

3. **Login Page Not Found**
   - Verify the `loginUrl` is correct
   - Check if the page loads within the timeout period

### Debug Mode

Enable detailed logging by checking the console output:

```
🔐 Authentication: Enabled
🔐 Authentication is configured, performing login...
🔐 Performing authentication...
✅ Authentication successful
✅ Authentication successful, will discover authenticated URLs
🔍 Discovering [1/100] depth 0: https://example.com/ (Authenticated)
```

## Security Notes

- **Credentials Storage**: Store credentials in config files, not in code
- **File Permissions**: Ensure config files have appropriate permissions
- **Version Control**: Consider using environment variables for sensitive data
- **Session Security**: The authenticated session is maintained in memory only

## Advanced Features

### Conditional Authentication

You can enable/disable authentication based on your needs:

```json
{
  "authentication": {
    "enabled": false  // Disable authentication for guest-only discovery
  }
}
```

### Multiple Authentication Methods

The system supports different authentication patterns:

1. **Standard Form Login**: Username/password with submit button
2. **Success Indicators**: CSS selectors to verify successful login
3. **Navigation-based**: Automatic detection of successful login through page navigation

## Integration with Other Agents

The authentication system is designed to work with other QA agents:

- **URL Metadata Agent**: Can use authenticated sessions for metadata extraction
- **Flow Discovery Agent**: Can discover user flows in authenticated contexts
- **Custom Agents**: Can leverage the same authentication infrastructure

## Best Practices

1. **Test Authentication First**: Verify login works manually before automation
2. **Use Specific Selectors**: Prefer data attributes over class names for stability
3. **Handle Timeouts**: Set appropriate timeout values for slow-loading pages
4. **Monitor Session**: Check if authentication persists throughout the discovery process
5. **Error Handling**: Implement proper error handling for authentication failures

## Example Output

When authentication is successful, you'll see output like:

```
🔐 Authentication: Enabled
🔐 Authentication is configured, performing login...
✅ Authentication successful, will discover authenticated URLs
🔍 Discovering [1/100] depth 0: https://example.com/ (Authenticated)
   📊 Found 45 links, 32 in queue
🔍 Discovering [2/100] depth 1: https://example.com/dashboard (Authenticated)
   📊 Found 23 links, 28 in queue

📊 Discovery Results:
   📄 Total URLs discovered: 156
   🔐 Authenticated pages: 45
   👤 Guest pages: 0
   ❌ Errors: 2
``` 