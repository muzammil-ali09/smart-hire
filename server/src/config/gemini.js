import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let geminiClientInstance = null;

export function getGeminiClient() {
  if (!env.GEMINI_API_KEY) {
    return null;
  }
  if (!geminiClientInstance) {
    geminiClientInstance = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return geminiClientInstance;
}

export function getGeminiModelName() {
  return env.GEMINI_MODEL || 'gemini-3.8-flash';
}

export function resetGeminiClient() {
  geminiClientInstance = null;
}
