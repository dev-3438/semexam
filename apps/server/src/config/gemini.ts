import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';
import { HttpError } from '../utils/http.js';

export const geminiConfigured = env.GEMINI_API_KEY.length > 0;

let client: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!geminiConfigured) {
    throw new HttpError(503, 'The AI tutor is not configured. Ask an administrator to add the server-side Gemini API key.');
  }

  client ??= new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return client;
}
