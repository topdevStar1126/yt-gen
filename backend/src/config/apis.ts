export const apiConfig = {
  gemini: {
    apiKey: process.env.GOOGLE_API_KEY!,
    projectId: process.env.GOOGLE_PROJECT_ID,
    location: process.env.GOOGLE_LOCATION || 'us-central1',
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
