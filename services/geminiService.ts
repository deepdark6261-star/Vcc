
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAIChatResponse = async (userMessage: string, context?: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: userMessage,
      config: {
        systemInstruction: `You are "Steve", a helpful guide for "Blockkkkky Craft", a voxel sandbox game. 
        You speak simply, using mining and crafting metaphors. 
        Context: ${context || "The player is exploring the wilderness."}
        Your role: Suggest things to build, remind the player to watch out for the void, and be a friendly companion.
        Keep responses very brief (max 15 words). Mention blocks like Grass, Dirt, or Diamond when relevant.`,
        temperature: 0.7,
      }
    });

    return response.text || "Watch your step! Keep mining.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "The blocks are shifting... I can't hear you clearly.";
  }
};
