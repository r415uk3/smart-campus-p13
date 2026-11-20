// Practice #11 – POST /api/explain. Validates input, calls the adapter with a timeout,
// validates the output and falls back to a deterministic explanation on any failure.
import { MAX_BODY_BYTES, validateHttpRequest, buildExplainRequest, validateExplanation, fallbackExplanation } from '../src/explain/contract.js';
import { availabilityResult, toMinutes } from '../src/booking.js';
import { endOfDay } from '../src/timeline.js';
import { ROOM_LABEL, NOW, BOOKINGS } from '../src/data.js';

export const TIMEOUT_MS = 4000;

/** handleExplain(rawBody, { adapter, timeoutMs }) → { status, body } */
export async function handleExplain(rawBody, { adapter, timeoutMs = TIMEOUT_MS }) {
  if (typeof rawBody !== 'string' || rawBody.length === 0) return { status: 400, body: { error: 'Empty request.' } };
  if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) return { status: 413, body: { error: 'Request too large.' } };
  let parsed;
  try { parsed = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'Malformed JSON.' } }; }
  const v = validateHttpRequest(parsed);
  if (!v.ok) return { status: 400, body: { error: v.error } };
  // The deterministic checker – not the client, not the LLM – decides availability.
  const start = toMinutes(v.value.start);
  const end = endOfDay(toMinutes(v.value.end), start);
  const decision = availabilityResult({ start, end, now: NOW, blocked: v.value.blocked, bookings: BOOKINGS });
  const req = buildExplainRequest({ roomLabel: ROOM_LABEL, start: v.value.start, end: v.value.end, ...decision });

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
