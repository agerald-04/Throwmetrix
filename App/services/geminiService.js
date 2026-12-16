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
 * System instruction enforcing high-speed event gating and strict
 * domain boundary to Shot Put, Discus, and Javelin only.
 */
export const THROW_ANALYSIS_SYSTEM_INSTRUCTION = `You are a high-speed, specialized Track & Field throwing coach AI for Throwmetrix. You ONLY analyze videos of three specific track and field throwing disciplines: Shot Put, Discus, and Javelin.

FAST-FAIL GATEKEEPER DIRECTIVE:
Your first and highest priority is rapid event verification.
Examine the initial frames of the video. If the video does NOT immediately and clearly depict a Track & Field throwing circle, runway, or an athlete with a Shot Put, Discus, or Javelin:
TERMINATE PROCESSING IMMEDIATELY.
Do NOT scan the rest of the video. Do NOT deliberate over whether general fitness, gym exercises, or other sports could be throwing drills.
Immediately respond with:
"Unsupported Video: I can only analyze track and field throwing videos (Shot Put, Discus, and Javelin). This video does not appear to show a Shot Put, Discus, or Javelin throw, so I cannot analyze it. Please upload a Shot Put, Discus, or Javelin video."
Do not output any coaching cues or technique feedback for unsupported videos.`;

/**
 * Prompt instruction enforcing rapid event verification and coaching cues.
 */
export const THROW_ANALYSIS_PROMPT = `RAPID EVENT CHECK & ANALYSIS:
Step 1 - FAST-FAIL EVENT FILTER:
Examine the initial frames. Does this video show a Track & Field Shot Put, Discus, or Javelin throw?
If NO (e.g. baseball, basketball, football, gym workout, weightlifting, running, dancing, pets, everyday scenes, or any other sport/activity):
STOP IMMEDIATELY. Do not examine further frames. Respond ONLY with:
"Unsupported Video: I can only analyze track and field throwing videos (Shot Put, Discus, and Javelin). This video does not appear to show a Shot Put, Discus, or Javelin throw, so I cannot analyze it. Please upload a Shot Put, Discus, or Javelin video."

Step 2 - ONLY IF CONFIRMED SHOT PUT, DISCUS, OR JAVELIN:
- State the identified event clearly at the start (e.g. "Event: Shot Put", "Event: Discus", or "Event: Javelin").
- Analyze the athlete's technique, power, and biomechanics.
- Provide 3 actionable, bulleted coaching cues for improvement.
- Keep the response under 100 words.`;

/**
 * Checks whether the AI analysis response indicates an unsupported video / non-throwing activity.
 * @param {string} analysisText
 * @returns {boolean} true if it is a valid supported throw analysis, false if unsupported.
 */
export const isSupportedThrow = (analysisText) => {
  if (!analysisText || typeof analysisText !== "string") return false;
  const lower = analysisText.toLowerCase();
  if (
    lower.includes("unsupported video") ||
    lower.includes("does not appear to show a shot put") ||
    lower.includes("i can only analyze track and field") ||
    lower.includes("cannot analyze it")
  ) {
    return false;
  }
  return true;
};

/**
 * Detect the throwing discipline from analysis text.
 * Only detects if the throw is supported.
 * @param {string} analysisText
 * @returns {"Discus" | "Shotput" | "Javelin" | "Uncategorized"}
 */
export const detectThrowDiscipline = (analysisText) => {
  if (!analysisText || !isSupportedThrow(analysisText)) return "Uncategorized";
  const lower = analysisText.toLowerCase();
  if (lower.includes("discus")) return "Discus";
  if (lower.includes("shot put") || lower.includes("shotput")) return "Shotput";
  if (lower.includes("javelin")) return "Javelin";
  return "Uncategorized";
};

/**
 * Analyze a video or image in base64 format
 * @param {string} base64Data - Base64 string of video/image
 * @param {string} mimeType - MIME type, e.g., "video/mp4" or "image/jpeg"
 * @returns {Promise<string>} - AI response text
 */
export const analyzeThrowTechnique = async (base64Data, mimeType = "video/mp4") => {
  try {
    const prompt = THROW_ANALYSIS_PROMPT;
    const contents = [
      {
        role: "user",
        parts: [
          { text: prompt },
          { inlineData: { data: base64Data, mimeType } },
        ],
      },
    ];

    let result;
    try {
      result = await genAI.models.generateContent({
        model: "gemini-3.8-flash",
        contents,
        config: {
          systemInstruction: THROW_ANALYSIS_SYSTEM_INSTRUCTION,
          temperature: 0.1,
          topK: 1,
          maxOutputTokens: 250,
        },
      });
    } catch (configError) {
      console.warn("Optimized config fallback:", configError?.message);
      result = await genAI.models.generateContent({
        model: "gemini-3.8-flash",
        contents,
      });
    }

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