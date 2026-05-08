# AgriVision

AgriVision is an AI-integrated web portal that supports farmers across the full agricultural workflow — from soil and weather analysis, to crop and fertilizer recommendations, disease detection, harvest planning, market intelligence, and warehouse management.

It combines Google Gemini, OpenAI, and a Hugging Face plant-disease model behind a Next.js 14 App Router frontend, with Clerk for authentication and MongoDB for persistent state.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Project Structure](#project-structure)
- [Routes](#routes)
- [API Endpoints](#api-endpoints)
- [AI Provider Strategy](#ai-provider-strategy)
- [License](#license)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 14](https://nextjs.org/) (App Router) + React 18 + TypeScript |
| Auth | [Clerk](https://clerk.com/) (`@clerk/nextjs`) |
| Styling | Tailwind CSS, `tailwind-merge`, `tailwindcss-animate`, MUI, Emotion |
| UI primitives | Radix UI, shadcn/ui, Aceternity UI, Lucide / Tabler / FontAwesome icons |
| Animation | Framer Motion, tsParticles, Cobe (3D globe) |
| Charts | Recharts, Chart.js + react-chartjs-2 |
| AI — text & vision | Google Gemini (`@google/generative-ai`), OpenAI (`openai`) |
| AI — image classification | Hugging Face Inference API (`linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification`) |
| Database | MongoDB (`mongodb` driver) |
| Voice / Telephony | Twilio (`twilio`, `@twilio/voice-sdk`) |
| Forms | `react-hook-form`, `react-dropzone`, `formidable` |
| i18n | `i18next`, `next-intl` |

---

## Features

- **Authentication** — Clerk-based sign-in, with public access to the landing page and disease-detection routes; everything else is protected by middleware.
- **Crop Dashboards** — Crop recommendation, yield estimation, vegetative-stage tracking, harvest planning, and per-crop detail pages.
- **Soil Analysis** — Upload soil images or input parameters to get AI-driven soil-quality reports and dashboards.
- **Weather Suite** — Current weather, forecasts, astronomy data, and analysis pages backed by location-aware APIs.
- **Disease Detection** — Image-based diagnosis for 14+ crops (wheat, rice, maize, potato, tomato, sugarcane, soyabean, pulses, groundnut, cotton, barley, apple, lemon, plus a generic pest detector).
- **Plant Identification** — General plant ID with Gemini/OpenAI vision and enrichment from Perenual/Trefle plant databases.
- **Fertilizer Recommendation** — AI-generated fertilizer advice based on crop and soil inputs.
- **Crop Roadmap Builder** — Generates a step-by-step crop plan from a form or an uploaded reference image.
- **Economic Tools** — Market prices, profit forecasts, and economic forecast pages.
- **Voice Interface** — Voice recording + Twilio integration for hands-free interactions.
- **Robofarmer** — Status, schedule, and maintenance pages for automated-farming hardware integrations.
- **Warehouse Management (WMS)** — Inventory, orders, movement logs, demand forecasting, and an AI assistant for warehouse operations, persisted in MongoDB.
- **Resource Dashboards** — Water and electricity consumption tracking.

---

## Installation

```bash
# 1. Clone
git clone https://github.com/bighnesh0007/agrivision
cd agrivision

# 2. Install
npm install

# 3. Configure (see Environment Variables below)
cp .env.example .env.local   # or create .env.local manually

# 4. Run
npm run dev
```

The dev server runs with an increased Node heap (`--max-old-space-size=4096`) for the bundler.

---

## Environment Variables

Create a `.env.local` file in the project root:

```bash
# --- Auth (Clerk) ---
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# --- Database ---
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.av0ma.mongodb.net/?appName=Cluster0
MONGODB_DB_NAME=agrivision

# --- AI Providers ---
GEMINI_API_KEY=your_gemini_key          # primary vision/text provider
OPENAI_API_KEY=your_openai_key          # automatic fallback
HF_API_TOKEN=hf_...                     # optional, for plant-disease classifier

# --- Optional model overrides ---
GEMINI_MODEL=gemini-2.5-flash
OPENAI_MODEL=gpt-4o-mini

# --- External plant databases (optional, used by /api/identify) ---
PERENUAL_API_KEY=...
TREFLE_API_KEY=...

# --- Twilio (voice features) ---
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...
```

If `GEMINI_API_KEY` is missing or fails, AI calls automatically fall back to OpenAI when configured.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js dev server (with 4 GB heap). |
| `npm run build` | Production build. |
| `npm start` | Run the production build. |
| `npm run lint` | Run ESLint with `eslint-config-next`. |

---

## Project Structure

```
agrivision/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── page.tsx              # Landing page
│   │   ├── layout.tsx            # Root layout (Clerk provider, global styles)
│   │   ├── middleware.ts         # Route protection (see src/middleware.ts)
│   │   ├── home/                 # Authenticated home
│   │   ├── CropDashboard/        # Per-crop dashboard
│   │   ├── CropRecommendation/   # AI crop recommender
│   │   ├── CropRoadMapBuilder/   # Roadmap generator (form + image input)
│   │   ├── CropYeild/            # Yield estimator
│   │   ├── SoilDashboard/        # Soil overview
│   │   ├── SoilQualityAnalysis/  # Soil quality report
│   │   ├── VegetativeStage/      # Crop growth-stage tracker
│   │   ├── WeatherDashboard/     # Weather UI
│   │   ├── analysis/             # soil / crop / weather analysis pages
│   │   ├── crops/[cropId]/       # Dynamic per-crop page
│   │   ├── disease/              # 14+ crop disease pages
│   │   ├── economic/             # forecast / market / profit
│   │   ├── fertilizerRecommendation/
│   │   ├── harvest/
│   │   ├── identify/             # General plant identification
│   │   ├── robofarmer/           # status / schedule / maintenance
│   │   ├── soil/, voice/, wms/   # Other top-level pages
│   │   └── api/                  # Route handlers (see API Endpoints)
│   ├── components/
│   │   ├── ui/                   # shadcn/Aceternity primitives
│   │   ├── Navbar.tsx, Sidebar.tsx, Parent.tsx
│   │   ├── ChatInterface.tsx, chatbot.tsx
│   │   ├── CropForm.tsx, CropRecommendationForm.tsx
│   │   ├── FertilizerRecommendationForm.tsx
│   │   ├── ImageUpload.tsx, VoiceRecorder.tsx
│   │   ├── RoadmapDisplay.tsx, Weather.tsx
│   ├── lib/
│   │   ├── gemini.ts             # Gemini client + multi-model fallback
│   │   ├── openai.ts             # OpenAI client + multi-model fallback
│   │   ├── huggingface.ts        # Plant-disease classifier
│   │   ├── plant-profile.ts      # Perenual / Trefle enrichment
│   │   ├── mongodb.ts            # Cached Mongo client promise
│   │   ├── wmsStore.ts           # WMS snapshot persistence
│   │   └── utils.ts
│   ├── data/                     # Static/seed data
│   ├── types/                    # Global TS types
│   └── middleware.ts             # Clerk middleware
├── public/
├── tailwind.config.ts
├── tsconfig.json
├── components.json               # shadcn config
└── package.json
```

---

## Routes

### Public (no auth required)
- `/` — landing page
- `/disease/*` — disease detection pages (also publicly callable APIs)

### Protected (Clerk-gated)
All other routes — the middleware in [src/middleware.ts](src/middleware.ts) calls `auth().protect()` for anything outside the public matcher.

---

## API Endpoints

### AI / Analysis
| Route | Purpose |
|---|---|
| `POST /api/identify` | General plant identification (Gemini → OpenAI fallback, enriched with Perenual/Trefle). |
| `POST /api/identify/ml` | Hugging Face plant-disease classifier path. |
| `POST /api/analyze-soil` | Soil image analysis. |
| `POST /api/soil-analysis/image` | Soil image → structured report. |
| `POST /api/soil-analysis/parameters` | Soil parameter form → recommendation. |
| `POST /api/recommend` | Crop recommendation. |
| `POST /api/recommend-fertilizer` | Fertilizer recommendation. |
| `POST /api/crop-road-map/generate-form` | Roadmap from form input. |
| `POST /api/crop-road-map/process-image` | Roadmap from uploaded image. |
| `POST /api/chat` | Conversational AI endpoint. |

### Disease Detection (image upload, per crop)
`POST /api/disease/{crop}` for: `barley`, `cotton-leaf`, `groundnut`, `maize`, `peast` (pest), `potato`, `pulses`, `rice`, `soyabean`, `sugarcane`, `tomato`, `wheat`. All share the handler factory in [src/app/api/disease/shared.ts](src/app/api/disease/shared.ts) — try Gemini Vision first, fall back to OpenAI Vision on failure.

### Environmental / Operational
| Route | Purpose |
|---|---|
| `GET /api/weather` | Current weather. |
| `GET /api/future` | Forecast. |
| `GET /api/astronomy` | Sun/moon data. |
| `GET /api/location` | Reverse geolocation. |
| `GET /api/dashboard` | Aggregated dashboard data. |
| `GET /api/water-consumption` | Water usage metrics. |
| `GET /api/electric-consumption` | Electric usage metrics. |

### Warehouse Management (WMS)
| Route | Purpose |
|---|---|
| `GET/POST /api/wms/state` | Read/write WMS snapshot in MongoDB (see [src/lib/wmsStore.ts](src/lib/wmsStore.ts)). |
| `POST /api/wms/forecast` | Demand forecasting for SKUs. |
| `POST /api/wms/assistant` | AI assistant for warehouse queries. |

### Voice
| Route | Purpose |
|---|---|
| `/api/initiate-call` | Twilio outbound call trigger. |

---

## AI Provider Strategy

The app uses a layered fallback approach so it stays functional even if a single provider is rate-limited or misconfigured:

1. **Gemini first** — [src/lib/gemini.ts](src/lib/gemini.ts) iterates through a list of models (`gemini-2.5-flash` → `gemini-2.0-flash` → `gemini-1.5-pro-latest`, etc.) and retries on transient errors (429/500/503) or model-not-found responses.
2. **OpenAI fallback** — [src/lib/openai.ts](src/lib/openai.ts) tries `gpt-4o-mini` then `gpt-4o`. Used automatically by the disease-detection handler when Gemini fails.
3. **Hugging Face classifier** — [src/lib/huggingface.ts](src/lib/huggingface.ts) calls a MobileNetV2 plant-disease model, with anonymous fallback if a token-based call returns 401, plus a heuristic fallback report if inference fails entirely.
4. **Plant database enrichment** — [src/lib/plant-profile.ts](src/lib/plant-profile.ts) augments identification results with Perenual / Trefle metadata when API keys are present.

---

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.
