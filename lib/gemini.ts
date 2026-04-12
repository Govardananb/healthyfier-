// Gemini API integration - supports 2 API keys for load balancing
import { GoogleGenerativeAI } from '@google/generative-ai';

const keys = [
  process.env.NEXT_PUBLIC_GEMINI_API_KEY_1 || '',
  process.env.NEXT_PUBLIC_GEMINI_API_KEY_2 || '',
].filter(Boolean);

// Round-robin key selector per session
let keyIndex = 0;
function getKey(): string {
  const key = keys[keyIndex % keys.length];
  keyIndex++;
  return key;
}

export interface NutritionResult {
  name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Analyze a food image from a base64 data URL using Gemini Vision.
 */
export async function analyzeFoodImage(imageBase64: string): Promise<NutritionResult> {
  const key = getKey();
  if (!key) throw new Error('No Gemini API key configured');

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = `You are a nutritionist AI. Analyze this food image and respond ONLY with a valid JSON object (no markdown, no code block) in this exact format:
{
  "name": "Food Name",
  "description": "Brief ingredient description",
  "calories": 350,
  "protein": 12,
  "carbs": 45,
  "fat": 14,
  "fiber": 6,
  "confidence": "high"
}
Confidence should be "high", "medium", or "low" based on how clearly the food is visible. Use realistic nutritional estimates for one serving.`;

  // Strip data URL prefix if present
  const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const mimeType = imageBase64.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';

  const result = await model.generateContent([
    prompt,
    { inlineData: { data: base64Data, mimeType } },
  ]);

  const text = result.response.text().trim();
  try {
    return JSON.parse(text);
  } catch {
    // Try to extract JSON from response
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Could not parse Gemini response as JSON');
  }
}

/**
 * Generate a personalized weekly AI nutrition tip based on meal history.
 */
export async function generateWeeklyTip(
  weekData: { day: string; calories: number; protein: number }[]
): Promise<string> {
  const key = getKey();
  if (!key) return 'Keep tracking your meals daily to build healthy habits!';

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const summary = weekData
    .map((d) => `${d.day}: ${d.calories} kcal, ${d.protein}g protein`)
    .join('\n');

  const prompt = `Based on this week's nutrition data:
${summary}

Give ONE short, specific, actionable nutrition tip in 1-2 sentences. Be friendly and encouraging. Do not use bullet points or headers. Just plain text.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}
