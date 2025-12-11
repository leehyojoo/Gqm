import { GoogleGenAI, Type } from "@google/genai";
import { QuizQuestion, Difficulty } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateQuiz = async (difficulty: Difficulty, topic: string): Promise<QuizQuestion[]> => {
  const ai = getClient();
  
  // Define the schema for structured JSON output
  const schema = {
    type: Type.ARRAY,
    description: "A list of 5 quiz questions.",
    items: {
      type: Type.OBJECT,
      properties: {
        question: {
          type: Type.STRING,
          description: "The quiz question text.",
        },
        options: {
          type: Type.ARRAY,
          description: "A list of 4 possible answers.",
          items: { type: Type.STRING },
        },
        correctAnswerIndex: {
          type: Type.INTEGER,
          description: "The zero-based index of the correct answer in the options array.",
        },
        explanation: {
          type: Type.STRING,
          description: "A short explanation of why the answer is correct.",
        },
      },
      required: ["question", "options", "correctAnswerIndex", "explanation"],
    },
  };

  const prompt = `
    Create a fun and engaging quiz in Korean.
    Topic: ${topic}.
    Difficulty level: ${difficulty}.
    Generate exactly 5 questions.
    Ensure the options are plausible but there is clearly only one correct answer.
    The output must be valid JSON matching the schema.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.7, 
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No content generated");
    }

    const questions: QuizQuestion[] = JSON.parse(text);
    return questions;

  } catch (error) {
    console.error("Error generating quiz:", error);
    throw error;
  }
};