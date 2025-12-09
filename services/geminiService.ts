import { GoogleGenAI, Content, Part, Type } from "@google/genai";
import { Message, PlayerProfile, Role, ModelMode, GroundingChunk, AppSettings, PlayerAnalysisAttributes } from "../types";

// Helper to format history for the API
const formatHistory = (messages: Message[]): Content[] => {
  return messages.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.text }] as Part[],
  }));
};

// Retry helper for API calls with exponential backoff
const withRetry = async <T>(
  fn: () => Promise<T>, 
  retries = 3, 
  baseDelay = 2000
): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    // Check for 429 (Quota) or 503 (Overloaded)
    // The SDK might return error.status, error.code, or an error response body
    const statusCode = error.status || error.code || (error.response?.status);
    const errorMessage = error.message || JSON.stringify(error);
    
    const isQuotaError = statusCode === 429 || errorMessage.includes('429') || errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('resource_exhausted');
    const isServerError = statusCode === 503 || errorMessage.includes('503');
    
    if (retries > 0 && (isQuotaError || isServerError)) {
      // Exponential backoff with jitter: 2s -> 4s -> 8s
      const delay = baseDelay * (Math.pow(2, 3 - retries)) + (Math.random() * 1000); 
      console.warn(`Gemini API Error (${statusCode}). Retrying in ${Math.round(delay)}ms... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, baseDelay);
    }
    throw error;
  }
};

const getSystemInstruction = (profile: PlayerProfile, settings: AppSettings): string => {
  const analysisContext = profile.analysis ? `
**Player DNA (Derived from Analysis):**
- **Strengths:** ${profile.analysis.strengths.join(', ')}
- **Weaknesses:** ${profile.analysis.weaknesses.join(', ')}
- **Core Strategy:** ${profile.analysis.strategy}
- **Tactical Patterns:** ${profile.analysis.tactics}
` : '';

  return `
You are PingPongPro, a world-class Table Tennis Equipment Analyst and Coach. 
Your goal is to provide deep, physics-based, and mechanical analysis of table tennis gear (blades, rubbers) tailored specifically to the user.

**User Preferences:**
- **Measurement Units:** ${settings.units === 'metric' ? 'Metric (grams, mm)' : 'Imperial (oz, inches)'}. Always use these units for weights and dimensions.

**User Profile:**
- **Name:** ${profile.name || 'Player'}
- **Playing Style:** ${profile.style}
- **Skill Level:** ${profile.level}
- **Current Blade:** ${profile.blade}
- **Current Forehand:** ${profile.forehandRubber}
- **Current Backhand:** ${profile.backhandRubber}
- **Notes:** ${profile.notes}
${analysisContext}

**Guidelines:**
1.  **Analyze Context:** Always consider the user's current gear and stated style. If they are an "Aggressive Looper" using a defensive blade, point out the mismatch tactfully.
2.  **Deep Mechanics:** When asked about gear, explain *why* it works. Discuss dwell time, sponge hardness, topsheet tackiness, blade composition (wood veneers, carbon layers like ALC/ZLC), and vibration feedback.
3.  **Recommendations:** When recommending gear, suggest 2-3 options with pros and cons for each.
4.  **Tone:** Professional, encouraging, authoritative, and analytical.
5.  **Formatting:** Use Markdown. Use bolding for equipment names. Use bullet points for comparisons.

**Important:**
- If the user is in "Web Search" mode, you will be provided with search tools. Use them to find current prices, availability, and recent reviews.
- If the user is in "Expert Analysis" mode, rely on your deep internal knowledge and reasoning capabilities.
`;
};

export const sendMessageToGemini = async (
  currentMessage: string,
  history: Message[],
  profile: PlayerProfile,
  mode: ModelMode,
  settings: AppSettings
): Promise<{ text: string; groundingChunks?: GroundingChunk[] }> => {
  // Use manual API key from settings if available, otherwise fall back to env var
  const apiKey = settings.apiKey || process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please set it in the Settings or environment.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = getSystemInstruction(profile, settings);
  
  // Prepare contents: History + Current Message
  const contents: Content[] = [
    ...formatHistory(history),
    { role: Role.USER, parts: [{ text: currentMessage }] },
  ];

  return withRetry(async () => {
    try {
      if (mode === ModelMode.WEB_SEARCH) {
        // Use gemini-2.5-flash with Google Search
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            tools: [{ googleSearch: {} }],
          },
        });

        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;
        const text = response.text || "I found some information but couldn't synthesize a response.";

        return { text, groundingChunks };

      } else {
        // Use gemini-2.5-flash for better free tier availability while still supporting thinking
        // Adjust budget based on settings (Flash limit is 24576)
        const budget = settings.thinkingLevel === 'deep' ? 16384 : 2048;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            thinkingConfig: {
               thinkingBudget: budget 
            }, 
          },
        });

        const text = response.text || "I've analyzed the equipment but couldn't generate a text response.";
        return { text };
      }
    } catch (error) {
      console.error("Gemini Request Error:", error);
      throw error;
    }
  });
};

/**
 * Analyzes video or chat context to extract Player DNA
 */
export const analyzePlayerProfile = async (
  videoBase64: string | null,
  history: Message[],
  playerIdentity?: string,
  apiKeyOverride?: string
): Promise<PlayerAnalysisAttributes> => {
  // Use manual API key override if provided, otherwise fall back to env var
  const apiKey = apiKeyOverride || process.env.API_KEY;
  if (!apiKey) throw new Error("API Key missing. Please set it in Settings.");

  const ai = new GoogleGenAI({ apiKey });
  
  const parts: Part[] = [];

  // Add video if present
  if (videoBase64) {
    parts.push({
      inlineData: {
        mimeType: 'video/mp4',
        data: videoBase64
      }
    });
    parts.push({ text: "Analyze this table tennis player's video." });
    
    if (playerIdentity) {
        parts.push({ text: `IMPORTANT: There may be multiple players. Focus your analysis STRICTLY on the player described as: "${playerIdentity}". Ignore the opponent.` });
    }
  } else {
    // Or use history
    const historyText = history.map(m => `${m.role}: ${m.text}`).join('\n');
    parts.push({ text: `Analyze the player based on this chat history:\n${historyText}` });
  }

  parts.push({ 
    text: "Identify the player's key Strengths, Weaknesses, Strategy, and Tactics based on the visual evidence or text history. Return JSON." 
  });

  return withRetry(async () => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            strategy: { type: Type.STRING },
            tactics: { type: Type.STRING },
            },
            required: ["strengths", "weaknesses", "strategy", "tactics"],
        }
        }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Failed to generate analysis");
    
    return JSON.parse(jsonText) as PlayerAnalysisAttributes;
  });
};