<div align="center">

# YTGen

**Automated YouTube Video Production System**

Idea to published video — zero manual intervention.

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

</div>

---

## Pipeline

```
 1. Content Planning    Research niche, pick topic, set target length
                        ↓
 2. Script Generation   Generate full script via Gemini (Vertex AI)
                        ↓
 3. Audio Generation    Convert script to voiceover via Google TTS
                        ↓
 4. Timing Extraction   Get word-level timestamps via AssemblyAI
                        ↓
 5. Asset Gathering     Pull stock footage + music from Pexels
                        ↓
 6. Composition         Build scene-by-scene JSON blueprint
                        ↓
 7. Rendering           Render final video with Remotion
                        ↓
 8. Optimization        Generate SEO title, description, tags
                        ↓
 9. Upload              Publish to YouTube via Data API v3
                        ↓
10. Monitoring          Track views, CTR, watch time, engagement
```

Each step is an independent module — run individually or chain the full pipeline via BullMQ.

## Content Strategy

| Duration | Category | Frequency |
|:--------:|----------|-----------|
| 2–3 min | News / Quick Tips | Daily |
| 5–7 min | Entertainment | 1–2x daily |
| 8–12 min | Tech / Business | Daily |
| 12–18 min | Philosophy / Deep Dives | 3–5x/week |
| 20+ min | Courses / Tutorials | 1–2x/week |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **API** | Express, Zod, Helmet, CORS |
| **Database** | PostgreSQL, Prisma ORM |
| **Queue** | Redis, BullMQ |
| **AI** | Google Gemini (Vertex AI) |
| **TTS** | Google Cloud Text-to-Speech |
| **Transcription** | AssemblyAI |
| **Assets** | Pexels API |
| **Video** | Remotion |
| **Upload** | YouTube Data API v3 |
| **Frontend** | React 18, Vite, React Router |
| **Language** | TypeScript (strict) |

## Project Structure

```
ytgen-v0/
├── backend/
│   ├── prisma/                       Database schema & migrations
│   ├── remotion/src/                  Video rendering engine
│   │   ├── compositions/              Main composition + scenes
│   │   └── components/                Text overlay, background video, progress bar
│   └── src/
│       ├── config/                    Database, Redis, APIs, constants
│       ├── jobs/                      BullMQ queues & workers
│       ├── middleware/                Auth, validation, error handling, rate limiting
│       ├── modules/
│       │   ├── content-planning/      Step 1   Research & targeting
│       │   ├── script-generation/     Step 2   AI script writing
│       │   ├── audio-generation/      Step 3   Text-to-speech
│       │   ├── timing-extraction/     Step 4   Word-level timestamps
│       │   ├── asset-gathering/       Step 5   Stock footage & music
│       │   ├── composition/           Step 6   Scene composition
│       │   ├── rendering/             Step 7   Video rendering
│       │   ├── optimization/          Step 8   SEO metadata
│       │   ├── upload/                Step 9   YouTube publish
│       │   ├── monitoring/            Step 10  Analytics tracking
│       │   └── pipeline/              Orchestrator
│       ├── routes/                    API route aggregator
│       ├── types/                     Shared TypeScript types
│       └── utils/                     Logger, error classes, helpers
├── frontend/
│   └── src/                           React + Vite dashboard
└── package.json                       Root scripts (concurrently)
```

Module pattern: `controller.ts` | `service.ts` | `routes.ts` | `types.ts` | `index.ts`

## Getting Started

### Prerequisites

- Node.js >= 18
- PostgreSQL
- Redis

### Installation

```bash
# Install all dependencies (root + backend + frontend)
npm run install:all

# Configure environment
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your API keys:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/ytgen
REDIS_URL=redis://localhost:6379
GOOGLE_API_KEY=your-gemini-key
ASSEMBLYAI_API_KEY=your-assemblyai-key
PEXELS_API_KEY=your-pexels-key
```

### Database Setup

```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

### Development

```bash
# From root — starts both backend (:3001) and frontend (:3000)
npm run dev
```

## Scripts

| Scope | Command | Description |
|-------|---------|-------------|
| Root | `npm run dev` | Start backend + frontend concurrently |
| Root | `npm run build` | Build both for production |
| Root | `npm run install:all` | Install all dependencies |
| Backend | `npm run dev` | Start with hot reload (nodemon) |
| Backend | `npm run build` | Compile TypeScript |
| Backend | `npm start` | Run compiled production build |
| Backend | `npm run db:migrate` | Run Prisma migrations |
| Backend | `npm run db:studio` | Open Prisma Studio GUI |
| Frontend | `npm run dev` | Vite dev server |
| Frontend | `npm run build` | Production build |
| Frontend | `npm run preview` | Preview production build |

## API Endpoints

Base URL: `http://localhost:3001`

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Health check |
| `/api/planning/*` | Content planning |
| `/api/script/*` | Script generation |
| `/api/audio/*` | Audio generation |
| `/api/timing/*` | Timing extraction |
| `/api/assets/*` | Asset gathering |
| `/api/composition/*` | Composition prep |
| `/api/rendering/*` | Video rendering |
| `/api/optimization/*` | Metadata optimization |
| `/api/upload/*` | YouTube upload |
| `/api/monitoring/*` | Analytics |
| `/api/pipeline/*` | Full pipeline orchestration |

## Environment Variables

| Variable | Service | Required |
|----------|---------|:--------:|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `GOOGLE_API_KEY` | Gemini — script generation | Yes |
| `GOOGLE_PROJECT_ID` | Google Cloud project | No |
| `GOOGLE_TTS_API_KEY` | Google Cloud TTS | Yes |
| `ASSEMBLYAI_API_KEY` | AssemblyAI — timing extraction | Yes |
| `PEXELS_API_KEY` | Pexels — stock footage | Yes |
| `YOUTUBE_CLIENT_ID` | YouTube OAuth | Yes |
| `YOUTUBE_CLIENT_SECRET` | YouTube OAuth | Yes |
| `YOUTUBE_REDIRECT_URI` | YouTube OAuth callback | No |
| `STORAGE_PATH` | Local file storage directory | No |

## License

Private. All rights reserved.
