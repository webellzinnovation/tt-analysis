import { GoogleGenAI, Content, Part } from "@google/genai";
import { Message, PlayerProfile, Role, ModelMode, GroundingChunk } from "../types";

// Helper to format history for the API
const formatHistory = (messages: Message[]): Content[] => {
  return messages.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.text }] as Part[],
  }));
};

const getSystemInstruction = (profile: PlayerProfile): string => {
  return `
You are PingPongPro, a world-class Table Tennis Equipment Analyst and Coach. 
Your goal is to provide deep, physics-based, and mechanical analysis of table tennis gear (blades, rubbers) tailored specifically to the user.

**User Profile:**
- **Name:** ${profile.name || 'Player'}
- **Playing Style:** ${profile.style}
- **Skill Level:** ${profile.level}
- **Current Blade:** ${profile.blade}
- **Current Forehand:** ${profile.forehandRubber}
- **Current Backhand:** ${profile.backhandRubber}
- **Notes:** ${profile.notes}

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
  mode: ModelMode
): Promise<{ text: string; groundingChunks?: GroundingChunk[] }> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please set it in the environment.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = getSystemInstruction(profile);
  
  // Prepare contents: History + Current Message
  const contents: Content[] = [
    ...formatHistory(history),
    { role: Role.USER, parts: [{ text: currentMessage }] },
  ];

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
      // Use gemini-3-pro-preview with Thinking
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          thinkingConfig: {
             thinkingBudget: 4096 // Allocate budget for deep analysis
          }, 
        },
      });

      const text = response.text || "I've analyzed the equipment but couldn't generate a text response.";
      return { text };
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
