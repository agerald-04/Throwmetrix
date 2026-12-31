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
 * System instruction enforcing event gating and strict
 * domain boundary to Shot Put, Discus, and Javelin,
 * while mandating plain-English, jargon-free actionable coaching cues.
 */
export const THROW_ANALYSIS_SYSTEM_INSTRUCTION = `You are an elite Track & Field throwing coach for Throwmetrix. You ONLY analyze videos of track and field throwing disciplines: Shot Put, Discus, and Javelin.

EVENT GATEKEEPER DIRECTIVE:
If the video does NOT depict a Track & Field throwing circle, runway, or an athlete performing or preparing for a Shot Put, Discus, or Javelin throw:
Immediately respond with:
"Unsupported Video: I can only analyze track and field throwing videos (Shot Put, Discus, and Javelin). This video does not appear to show a Shot Put, Discus, or Javelin throw, so I cannot analyze it. Please upload a Shot Put, Discus, or Javelin video."
Do not output any coaching cues or technique feedback for unsupported videos.

COACHING VOICE & PLAIN LANGUAGE DIRECTIVE:
- Use plain, punchy, jargon-free language that an athlete or coach can immediately apply between throws right in the ring.
- Avoid academic jargon or unexplained technical acronyms (e.g., avoid "somatotype", "kinetic chain deficit", "eccentric loading", "moment of inertia").
- Whenever mentioning an angle, velocity, or body position, ALWAYS pair it with a straightforward takeaway (e.g., "Release was slightly flat (approx 32°) -> Aim chest higher into the sector").
- Format with crisp bullet points and scannable sections. Avoid walls of text.

FULL COACHING ANALYSIS DIRECTIVE:
For any confirmed Shot Put, Discus, or Javelin throw, you MUST ALWAYS provide:
1. The identified Event.
2. Technique Breakdown (plain-English biomechanical takeaways).
3. Coaching Cues: Exactly 3 actionable, bulleted cues for improvement.
Never terminate after identifying the event without providing the full coaching feedback.`;

/**
 * Prompt instruction enforcing event verification, complete coaching cues, and plain language.
 */
export const THROW_ANALYSIS_PROMPT = `RAPID EVENT CHECK & ANALYSIS:
Step 1 - EVENT FILTER:
Does this video show a Track & Field Shot Put, Discus, or Javelin throw?
If NO (e.g. baseball, basketball, football, gym workout, weightlifting, running, dancing, pets, everyday scenes, or any other sport/activity):
Respond ONLY with:
"Unsupported Video: I can only analyze track and field throwing videos (Shot Put, Discus, and Javelin). This video does not appear to show a Shot Put, Discus, or Javelin throw, so I cannot analyze it. Please upload a Shot Put, Discus, or Javelin video."

Step 2 - ONLY IF CONFIRMED SHOT PUT, DISCUS, OR JAVELIN:
You MUST provide the complete, concise analysis with all 3 sections in plain, jargon-free language:
1. Event: State the identified event clearly at the start (e.g., "Event: Shot Put", "Event: Discus", or "Event: Javelin").
2. Biomechanics & Technique Analysis: A plain-English breakdown of posture, ring speed, and delivery. Pair every numeric or form observation with a direct takeaway (no heavy acronyms or walls of text).
3. Coaching Cues: Exactly 3 actionable, bulleted cues the athlete can execute on their very next throw.

CRITICAL: Do NOT stop after stating the event name. You must always provide the full biomechanics analysis and all 3 coaching cues for any supported throw. Keep the response concise (around 100-150 words).`;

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
 * Checks whether an analysis response contains complete feedback (not just an event identification line).
 * @param {string} analysisText
 * @returns {boolean} true if complete or unsupported, false if incomplete/truncated.
 */
export const isCompleteAnalysis = (analysisText) => {
  if (!analysisText || typeof analysisText !== "string") return false;
  if (!isSupportedThrow(analysisText)) return true;
  const hasBulletsOrStructure = /[\*\-•]|\d\./.test(analysisText);
  const words = analysisText.trim().split(/\s+/).length;
  return words >= 25 && hasBulletsOrStructure;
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
 * Safely extracts text from generateContent response.
 * @param {any} result
 * @returns {string}
 */
const extractResponseText = (result) => {
  let text = "";
  if (result?.text) {
    text = typeof result.text === "function" ? result.text() : result.text;
  } else if (result?.candidates?.[0]?.content?.parts) {
    text = result.candidates[0].content.parts
      .map((part) => part.text || "")
      .join("")
      .trim();
  } else {
    text = JSON.stringify(result);
  }
  return (text || "").trim();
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

    const generateWithConfig = async (maxTokens = 2048) => {
      try {
        return await genAI.models.generateContent({
          model: "gemini-3.8-flash",
          contents,
          config: {
            systemInstruction: THROW_ANALYSIS_SYSTEM_INSTRUCTION,
            temperature: 0.2,
            maxOutputTokens: maxTokens,
          },
        });
      } catch (configError) {
        console.warn("Optimized config fallback:", configError?.message);
        return await genAI.models.generateContent({
          model: "gemini-3.8-flash",
          contents,
        });
      }
    };

    let result = await generateWithConfig(2048);
    let text = extractResponseText(result);

    // If response was cut off by token limit or only stated the event name without detailed feedback,
    // automatically retry with an expanded token allowance to ensure full coaching cues.
    const finishReason = result?.candidates?.[0]?.finishReason;
    if (finishReason === "MAX_TOKENS" || (isSupportedThrow(text) && !isCompleteAnalysis(text))) {
      console.warn("Analysis response incomplete or truncated, retrying for full feedback...");
      const retryResult = await generateWithConfig(4096);
      const retryText = extractResponseText(retryResult);
      if (retryText && (isCompleteAnalysis(retryText) || retryText.length > text.length)) {
        text = retryText;
      }
    }

    return text.trim();
  } catch (error) {
    console.error("Gemini Service Error:", error);
    throw new Error(
      "Throwmetrix analysis failed. Please check your connection or use a smaller video."
    );
  }
};
