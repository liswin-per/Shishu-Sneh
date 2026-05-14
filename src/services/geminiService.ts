import { GoogleGenAI, Type } from "@google/genai";

export interface FeedingTip {
  tip: string;
  explanation: string;
  category: string;
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getFeedingTip(babyAgeInMonths: number): Promise<FeedingTip> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Provide a short feeding tip for a baby aged ${babyAgeInMonths} months. 
      Focus on nutrition, safety, and encouragement for the mother. 
      Keep it culturally sensitive for a rural South Asian context.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tip: { type: Type.STRING, description: "A catchy headline for the tip" },
            explanation: { type: Type.STRING, description: "A supportive 1-2 sentence explanation" },
            category: { type: Type.STRING, description: "Category like Breastfeeding, Solid Food, or Hygiene" }
          },
          required: ["tip", "explanation", "category"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim());
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
  }

  // Fallback tip
  return {
    tip: "Exclusive Breastfeeding",
    explanation: "For the first six months, breast milk is all your baby needs for growth and protection.",
    category: "Breastfeeding"
  };
}
