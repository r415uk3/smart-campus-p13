// Practice #11 – browser side of "Explain availability". No keys here: it only calls our own server.
import { validateExplanation, fallbackExplanation } from './contract.js';

export const CLIENT_TIMEOUT_MS = 6000;

/**
 * Fix for review finding H4: each availability check gets a number; a reply that belongs
 * to an older check is ignored instead of being shown under the new status.
 */
export function createLatestGuard() {
  let current = 0;
  return { next: () => ++current, isCurrent: (token) => token === current };
}

/**
 * requestExplanation(req) → { text, source: 'mock' | 'model' | 'fallback' }.
 * `req` is the locally computed decision plus `blocked`; only start/end/blocked are sent.
 * Never throws: any network error, timeout, bad status or bad response shape gives the deterministic fallback.
 */
export async function requestExplanation(req, { fetchImpl = fetch, timeoutMs = CLIENT_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl('/api/explain', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ start: req.start, end: req.end, blocked: req.blocked }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`status_${res.status}`);
    const data = await res.json();
    const out = validateExplanation(data?.explanation, req); // model output stays untrusted on the client too
    if (!out.ok) throw new Error('invalid_response');
    const source = ['mock', 'model', 'fallback'].includes(data.source) ? data.source : 'fallback';
    return { text: out.value, source };
  } catch {
    return { text: fallbackExplanation(req), source: 'fallback' };
  } finally {
    clearTimeout(timer);
  }
}
