const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { defineSecret } = require('firebase-functions/params');

// Define the secret for Gemini API key
const geminiApiKey = defineSecret('GEMINI_API_KEY');

// Callable function to generate image description
exports.generateImageDescription = onCall(
  { secrets: [geminiApiKey] },
  async (request) => {
    try {
      console.log('Function called by:', request.auth?.uid);

      // Check if user is authenticated
      if (!request.auth) {
        throw new HttpsError(
          'unauthenticated',
          'User must be authenticated to generate descriptions'
        );
      }

      // Get the image data from the request
      const { imageData } = request.data;

      if (!imageData) {
        throw new HttpsError(
          'invalid-argument',
          'Image data is required'
        );
      }

      console.log('Image data received, length:', imageData.length);

      // Initialize Gemini AI
      const genAI = new GoogleGenerativeAI(geminiApiKey.value());
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      // Extract MIME type and base64 data
      let mimeType = 'image/jpeg';
      let base64Image = imageData;

      // Check if it's a data URL
      if (imageData.startsWith('data:')) {
        const matches = imageData.match(/^data:([^;]+);base64,(.+)$/);
        if (matches) {
          mimeType = matches[1];
          base64Image = matches[2];
          console.log('Detected MIME type:', mimeType);
        }
      }

      // Prepare the prompt to generate title, description, and category
      const prompt = `Analyze this image and provide:
1. A short, catchy title (3-7 words max)
2. A concise description (1-2 sentences) for a portfolio website
3. One or more relevant categories (comma-separated if multiple) that best describe this image (e.g., nature, portrait, architecture, vehicles, abstract, animals, technology, sports, art, food, travel, etc.)

Format your response EXACTLY as:
TITLE: [your title here]
DESCRIPTION: [your description here]
CATEGORY: [category1, category2, ...]`;

      console.log('Calling Gemini API...');

      // Generate title and description
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Image,
          },
        },
      ]);

      const response = await result.response;
      const text = response.text();

      console.log('AI response generated successfully');

      // Parse the response to extract title, description, and category
      const titleMatch = text.match(/TITLE:\s*(.+?)(?:\n|$)/i);
      const descriptionMatch = text.match(/DESCRIPTION:\s*(.+?)(?:\n|CATEGORY:|$)/is);
      const categoryMatch = text.match(/CATEGORY:\s*(.+?)(?:\n|$)/i);

      const title = titleMatch ? titleMatch[1].trim() : '';
      const description = descriptionMatch ? descriptionMatch[1].trim() : text.trim();
      const category = categoryMatch ? categoryMatch[1].trim().toLowerCase() : '';

      console.log('Parsed title:', title);
      console.log('Parsed description:', description);
      console.log('Parsed category:', category);

      return {
        success: true,
        title: title,
        description: description,
        category: category,
      };
    } catch (error) {
      console.error('Detailed error:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);

      // Handle specific errors
      if (error.message && error.message.includes('API_KEY')) {
        throw new HttpsError(
          'internal',
          'AI service configuration error. API key issue.'
        );
      }

      if (error.message && error.message.includes('quota')) {
        throw new HttpsError(
          'resource-exhausted',
          'AI service quota exceeded. Please try again later.'
        );
      }

      throw new HttpsError(
        'internal',
        `Failed to generate description: ${error.message}`
      );
    }
  }
);
