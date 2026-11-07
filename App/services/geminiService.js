// services/geminiService.js
import { GoogleGenAI } from "@google/genai";

import { GEMINI_API_KEY } from "@env";
const Gem_API_Key = GEMINI_API_KEY;

/**
 * Initialize Gemini AI
 */
const genAI = new GoogleGenAI({
  apiKey: Gem_API_Key,
});

/**
 * Analyze a video or image in base64 format
 * @param {string} base64Data - Base64 string of video/image
 * @param {string} mimeType - MIME type, e.g., "video/mp4" or "image/jpeg"
 * @returns {Promise<string>} - AI response text
 */
export const analyzeThrowTechnique = async (base64Data, mimeType = "video/mp4") => {
  try {
    const prompt = `Analyze this throw for technique and power. Identify if it's a discus, shot put, or javelin throw. Provide 3 bulleted coaching cues for improvement. Keep the response under 100 words.`;

    const result = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { data: base64Data, mimeType } },
          ],
        },
      ],
    });

    // Handle response safely
    let text = "";
    if (result.text) {
      text = result.text;
    } else if (result?.candidates?.[0]?.content?.parts?.[0]?.text) {
      text = result.candidates[0].content.parts[0].text;
    } else if (typeof result.text === "function") {
      text = result.text();
    } else {
      text = JSON.stringify(result);
    }

    return text.trim();
  } catch (error) {
    console.error("Gemini Service Error:", error);
    throw new Error(
      "AI Analysis failed. Please check your API key, connection, or use a smaller video."
    );
  }
};