// Practice #11 – POST /api/explain. Validates input, calls the adapter with a timeout,
// validates the output and falls back to a deterministic explanation on any failure.
import { MAX_BODY_BYTES, validateExplainRequest, validateExplanation, fallbackExplanation } from '../src/explain/contract.js';

export const TIMEOUT_MS = 4000;

/** handleExplain(rawBody, { adapter, timeoutMs }) → { status, body } */
export async function handleExplain(rawBody, { adapter, timeoutMs = TIMEOUT_MS }) {
  if (typeof rawBody !== 'string' || rawBody.length === 0) return { status: 400, body: { error: 'Empty request.' } };
  if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) return { status: 413, body: { error: 'Request too large.' } };
  let parsed;
  try { parsed = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'Malformed JSON.' } }; }
  const v = validateExplainRequest(parsed);
  if (!v.ok) return { status: 400, body: { error: v.error } };
  const req = v.value;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const raw = await Promise.race([
      adapter.explain(req, { signal: controller.signal }),
      new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(new Error('timeout')), { once: true })),
    ]);
    const out = validateExplanation(raw, req);
    if (!out.ok) return fallback(req, 'invalid_output');
    return { status: 200, body: { explanation: out.value, source: adapter.label } };
  } catch (err) {
    return fallback(req, err.message === 'timeout' ? 'timeout' : 'error');
  } finally {
    clearTimeout(timer);
  }
}

function fallback(req, reason) {
  return { status: 200, body: { explanation: fallbackExplanation(req), source: 'fallback', fallbackReason: reason } };
}
