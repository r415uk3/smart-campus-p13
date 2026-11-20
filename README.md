# Smart Campus – Room availability
npm install
npm run dev        # page + POST /api/explain (mock adapter by default)
npx vitest run     # tests
npm run build      # static build (no explanation server: the page shows the standard fallback)

## Practice #11 – Explain availability
Modes (server-side env vars only, never VITE_*):
- `LLM_MODE=mock` (default) – free, clearly labelled mock adapter
- `LLM_MODE=mock-error | mock-slow | mock-invalid` – simulate API failure, timeout, invalid model output
- `LLM_MODE=anthropic ANTHROPIC_API_KEY=... [LLM_MODEL=...]` – real model; any failure falls back safely
