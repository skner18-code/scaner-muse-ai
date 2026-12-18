# AGENTS.md

Operating manual for **Scaner Muse** (`scaner@muse.ai`) in this workspace.

## Conventions

- **Full-Stack Entry Point**: Express runs the server on port `3000` in `server.ts` with `vite.middlewares` mounted in development (`npm run dev` via `tsx server.ts`) and static `dist/` served in production. Keep `vite.config.ts` strictly for Vite build/dev config.
- **Server-Side Gemini Proxy**: All `@google/genai` requests execute on the server (`/api/chat` with SSE streaming and `/api/refactor` with `responseSchema`) using `process.env.GEMINI_API_KEY` and `'User-Agent': 'aistudio-build'`. Never import `@google/genai` or expose keys in `src/`.
- **Model & Thinking Constraints**: Default to `gemini-4-hydrogen` (free-tier compatible). Only send `ThinkingLevel.XHIGH` to `gemini-4-hydrogen` or `gemini-4-neon`, and never pass `temperature`, `topP`, `topK`, or `thinkingBudget` to Gemini 4 models.
- **GitHub Repo Checks**: Public repository inspection (`skner18-code/MSNcorreodigital`, `henrybojorquez24-sys/IA-WebLevo`, etc.) goes through `GET /api/github/repo` with strict `owner` and `repo` character validation targeting `https://api.github.com/repos/...`.
- **Media & Theme Assets**: Uploaded media stays in `public/assets/aistudio/` and is referenced at `/assets/aistudio/...`. Keep `BackgroundVideo` muted and independent from `MusicPlayer` so audio playback and background visuals do not block each other.
- **UI Surface & Button Layers**: Define shared translucent neon surfaces (`.neon-bar-surface`, `.neon-card-surface`) and matrix-green interactive buttons (`.neon-btn`, `.neon-btn-active`, `.neon-btn-primary`) inside `@layer components` in `src/index.css`. When applying `::before` pseudo-elements to responsive sidebars, use `fixed lg:relative` instead of `lg:static` so the positioning context holds on desktop.
- **Cleanliness & Verification**: Keep TypeScript strict, avoid dead controls or mock telemetry, and verify edits with `tsc --noEmit` and `vite build` before finishing.
