# Firebase Functions Setup

## Setting up the Gemini API Key

Before deploying the functions, you need to configure the Gemini API key as a secret.

### Steps:

1. **Get a Gemini API Key:**
   - Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Click "Create API Key"
   - Copy your API key

2. **Set the secret in Firebase:**
   ```bash
   npx firebase functions:secrets:set GEMINI_API_KEY
   ```
   - Paste your API key when prompted

3. **Deploy the functions:**
   ```bash
   npx firebase deploy --only functions
   ```

## Testing Locally

To test functions locally with the emulator:

```bash
cd functions
npm run serve
```

Note: Secrets don't work in the emulator by default. You'll need to set the environment variable manually for local testing.

## Function: generateImageDescription

This function takes a base64-encoded image and returns an AI-generated description.

**Input:**
```javascript
{
  imageData: "base64-encoded-image-data"
}
```

**Output:**
```javascript
{
  success: true,
  description: "AI-generated description..."
}
```
