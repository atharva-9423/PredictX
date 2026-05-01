import { GoogleGenAI, Type } from "@google/genai";

const DEFAULT_KEY = "AIzaSyDT038NtjcKKYsiJDbiGT0CJVBpgYFR4zc";
let ai = new GoogleGenAI({ 
  apiKey: (typeof window !== 'undefined' && localStorage.getItem('predictx_api_key')) || DEFAULT_KEY 
});

export function updateApiKey(key: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('predictx_api_key', key);
    ai = new GoogleGenAI({ apiKey: key });
  }
}

export interface AnalyzedQuestion {
  id: string;
  originalText: string;
  btLevel: string;
  coMapping: string;
  poMapping: string[];
  probability: number;
  reasoning: string;
  isPredicted: boolean;
  answer?: string;
}

export interface AnalysisSummary {
  totalQuestions: number;
  predictedCount: number;
  coDistribution: Record<string, number>;
  btDistribution: Record<string, number>;
}

export interface AnalysisResult {
  questions: AnalyzedQuestion[];
  summary: AnalysisSummary;
}

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          originalText: { type: Type.STRING },
          btLevel: { type: Type.STRING }, // Enum validation is handled by prompt
          coMapping: { type: Type.STRING },
          poMapping: { type: Type.ARRAY, items: { type: Type.STRING } },
          probability: { type: Type.NUMBER },
          reasoning: { type: Type.STRING },
          isPredicted: { type: Type.BOOLEAN }
        },
        required: ["originalText", "btLevel", "coMapping", "poMapping", "probability", "reasoning", "isPredicted"]
      }
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        totalQuestions: { type: Type.INTEGER },
        predictedCount: { type: Type.INTEGER },
        coDistribution: { 
          type: Type.OBJECT,
          properties: {
            CO1: { type: Type.INTEGER },
            CO2: { type: Type.INTEGER },
            CO3: { type: Type.INTEGER },
            CO4: { type: Type.INTEGER },
            CO5: { type: Type.INTEGER },
            CO6: { type: Type.INTEGER }
          }
        },
        btDistribution: {
          type: Type.OBJECT,
          properties: {
            Remember: { type: Type.INTEGER },
            Understand: { type: Type.INTEGER },
            Apply: { type: Type.INTEGER },
            Analyze: { type: Type.INTEGER },
            Evaluate: { type: Type.INTEGER },
            Create: { type: Type.INTEGER }
          }
        }
      },
      required: ["totalQuestions", "predictedCount", "coDistribution", "btDistribution"]
    }
  },
  required: ["questions", "summary"]
};

export async function analyzeQuestions(
  input: { text?: string; imageBase64?: string; mimeType?: string }
): Promise<AnalysisResult> {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are an expert academic auditor and exam paper setter for autonomous engineering institutes in Maharashtra, India.
    Your task is to analyze a question bank (provided as text or image) and perform CO-PO mapping and BT (Bloom's Taxonomy) level classification.
    
    Autonomous institutes in Maharashtra follow a specific pattern:
    1. They prioritize Course Outcomes (COs) and Programme Outcomes (POs) defined by NBA.
    2. They use Bloom's Taxonomy (BT) to balance the paper (usually 20% Knowledge, 40% Understanding/Application, 40% Higher Order Thinking).
    3. Questions are predictable because they often follow a rotation based on CO coverage and previous frequency.
    
    For each question identified:
    - Map it to a Course Outcome (CO1 to CO6).
    - Map it to relevant Programme Outcomes (PO1 to PO12).
    - Identify its BT Level.
    - Calculate the probability (0-100) of it appearing in the next exam based on CO-PO importance.
    - Identify if it is a "Predicted" question (isPredicted: true) if probability > 85%.
    
    Provide the response in strict JSON format.
  `;

  const parts: any[] = [];
  if (input.text) {
    parts.push({ text: `Analyze these questions:\n${input.text}` });
  }
  if (input.imageBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        data: input.imageBase64,
        mimeType: input.mimeType,
      },
    });
    parts.push({ text: "Identify the questions in this image and analyze them." });
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      // @ts-ignore - The SDK handles the schema but the type definition might be slightly off in some versions
      responseSchema: ANALYSIS_SCHEMA as any,
    },
  });

  const content = JSON.parse(response.text);
  
  // Add IDs for React keys
  content.questions = content.questions.map((q: any, index: number) => ({
    ...q,
    id: `q-${index}-${Date.now()}`
  }));

  return content as AnalysisResult;
}

export async function generateAnswer(question: string): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are an expert engineering professor specializing in academic auditing for autonomous colleges in Maharashtra. 
    Provide a detailed, high-quality answer for the given engineering question.
    
    Guidelines:
    1. The answer must be structured for 5-6 marks (substantial length).
    2. STRICTLY provide the answer in logical, point-wise format with headings.
    3. Include technical definitions, mathematical expressions (if applicable), and real-world engineering applications.
    4. Focus on clarity and technical depth (Autonomous degree level).
    5. Start with a brief introduction and end with a summary or application point.
    6. Use professional terminology expected in University-level engineering exams.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: { parts: [{ text: `Provide a 6-mark point-wise answer for this question: "${question}"` }] },
    config: {
      systemInstruction,
    },
  });

  return response.text;
}
