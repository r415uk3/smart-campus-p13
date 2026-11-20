// Practice #11 – server-side LLM adapters. Runs in Node only (Vite middleware); never bundled for the browser.
// Every adapter has the same contract: explain(request, { signal }) → Promise<string> (raw model text).
import { SYSTEM_PROMPTS, CHOSEN, buildUserMessage, REASON_MEANING } from '../src/explain/prompts.js';

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new Error('aborted')); }, { once: true });
});

/**
 * Mock adapter (default, free). Builds the explanation from the structured data only.
 * mode: 'mock' | 'mock-slow' | 'mock-error' | 'mock-invalid' (the last three simulate failures for testing).
 */
export function createMockAdapter({ mode = 'mock', delayMs = 150 } = {}) {
  return {
    label: 'mock',
    async explain(req, { signal } = {}) {
      if (mode === 'mock-error') throw new Error('simulated API failure');
      await sleep(mode === 'mock-slow' ? 60_000 : delayMs, signal);
      if (mode === 'mock-invalid') return 'Good news: the room is available at 10:00! Booked by Alice. Enjoy.';
      const why = REASON_MEANING[req.reasonCode];
      return req.isAvailable
        ? `${req.roomLabel} is available from ${req.start} to ${req.end}. The checker found that ${why}.`
        : `${req.roomLabel} is not available from ${req.start} to ${req.end}. The reason is that ${why}.`;
    },
  };
}

/** Real adapter (optional). Uses the Anthropic Messages API with a server-side key. */
export function createAnthropicAdapter({ apiKey, model = 'claude-haiku-5-5', fetchImpl = fetch } = {}) {
  return {
    label: 'model',
    async explain(req, { signal } = {}) {
      if (!apiKey) throw new Error('no_api_key');
      const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model, max_tokens: 150, temperature: 0,
          system: SYSTEM_PROMPTS[CHOSEN],
          messages: [{ role: 'user', content: buildUserMessage(req) }],
        }),
      });
      if (!res.ok) throw new Error(`api_status_${res.status}`);
      const data = await res.json();
      const text = (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      return JSON.parse(text).explanation;
    },
  };
}

/** Picks the adapter from server environment variables. Mock unless explicitly configured. */
export function adapterFromEnv(env = process.env) {
  const mode = env.LLM_MODE ?? 'mock';
  if (mode === 'anthropic') return createAnthropicAdapter({ apiKey: env.ANTHROPIC_API_KEY, model: env.LLM_MODEL });
  return createMockAdapter({ mode });
}
