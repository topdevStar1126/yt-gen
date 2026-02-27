import { GoogleGenAI } from '@google/genai';

export const apiConfig = {
  gemini: {
    apiKey: process.env.GEMINI_API_KEY!,
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  },
  tts: {
    apiKey: process.env.GOOGLE_TTS_API_KEY,
  },
  assemblyai: {
    apiKey: process.env.ASSEMBLYAI_API_KEY!,
  },
  pexels: {
    apiKey: process.env.PEXELS_API_KEY!,
  },
  youtube: {
    clientId: process.env.YOUTUBE_CLIENT_ID!,
    clientSecret: process.env.YOUTUBE_CLIENT_SECRET!,
    redirectUri: process.env.YOUTUBE_REDIRECT_URI || 'http://localhost:3001/api/auth/youtube/callback',
  },
};

// ── Lazy Singletons ──

let genai: GoogleGenAI | null = null;

export function getGenAI(): GoogleGenAI {
  if (!genai) {
    genai = new GoogleGenAI({ vertexai: true, apiKey: apiConfig.gemini.apiKey });
  }
  return genai;
}
