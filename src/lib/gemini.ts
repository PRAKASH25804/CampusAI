import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

if (!apiKey && process.env.NODE_ENV === "production") {
  console.warn("Warning: GOOGLE_GENERATIVE_AI_API_KEY is missing in production environment.");
}

// Configures the Vercel AI SDK provider with Gemini API
export const googleProvider = createGoogleGenerativeAI({
  apiKey: apiKey || "MOCK_KEY_FOR_BUILD_SAFETY",
});

// Primary Gemini model for general text tasks, chats, and evaluations
// gemini-2.5-flash is selected by default for maximum stability and quota ceilings
export const aiModel = googleProvider("gemini-2.5-flash");

// Helper to run generateText with exponential backoff for 429/503 errors
export async function generateTextWithRetry(options: any) {
  const maxRetries = 3;
  const backoffMs = [1000, 2000, 4000];

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await generateText(options);
    } catch (error: any) {
      const status = error.status || error.statusCode || 0;
      const message = error.message || "";
      const isRateLimitOrUnavailable = 
        status === 429 || 
        status === 503 || 
        message.includes("429") || 
        message.includes("503") || 
        message.includes("overloaded") || 
        message.includes("demand") ||
        message.includes("UNAVAILABLE");

      if (isRateLimitOrUnavailable && attempt < maxRetries) {
        const delay = backoffMs[attempt];
        console.warn(`Gemini API warning (Status ${status} / ${message}). Retrying in ${delay}ms... (Attempt ${attempt + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  
  throw new Error("Maximum retry attempts exceeded.");
}
