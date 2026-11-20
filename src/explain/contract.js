// Practice #11 – "Explain availability" contract (pure, shared by browser and server).
// The deterministic checker decides availability; this module only validates the
// request/response of the explanation feature and builds the deterministic fallback.

export const REASON_CODES = Object.freeze(['available', 'order', 'past', 'range', 'duration', 'blocked', 'overlap', 'invalid']);
export const MAX_BODY_BYTES = 2048;
export const MAX_EXPLANATION = 280;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;

/** Builds the request from the deterministic result (the page calls this). */
export function buildExplainRequest({ roomLabel, start, end, isAvailable, reasonCode }) {
  return { roomLabel, start, end, isAvailable, reasonCode };
}

/**
 * validateHttpRequest(body) → { ok: true, value: { start, end, blocked } } | { ok: false, error } (AC3).
 * Fix for review finding H1/H2: the browser sends only what the user chose. The decision
 * (isAvailable, reasonCode) and the room label are produced on the server by the deterministic
 * checker, so a client can neither forge the decision nor put free text into the prompt.
 */
export function validateHttpRequest(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Request must be a JSON object.' };
  const extra = Object.keys(body).filter((k) => !['start', 'end', 'blocked'].includes(k));
  if (extra.length) return { ok: false, error: `Unexpected field: ${extra[0]}.` };
  const { start, end, blocked } = body;
  if (typeof start !== 'string' || !TIME.test(start)) return { ok: false, error: 'Invalid start time.' };
  if (typeof end !== 'string' || !TIME.test(end)) return { ok: false, error: 'Invalid end time.' };
  if (typeof blocked !== 'boolean') return { ok: false, error: 'blocked must be a boolean.' };
  return { ok: true, value: { start, end, blocked } };
}

const REASON_TEXT = {
  order: 'the end time is not later than the start time',
  past: 'the start time is not after the current time',
  range: 'the booking would not stay within the same day',
  duration: 'bookings can be at most 2 hours long',
  blocked: 'the room is blocked for maintenance',
  overlap: 'the time overlaps an existing booking',
  invalid: 'the start or end time is not valid',
};

/** Deterministic explanation used whenever the model is unavailable or its output is rejected (AC4). */
export function fallbackExplanation({ roomLabel, start, end, isAvailable, reasonCode }) {
  if (isAvailable) return `${roomLabel} is available from ${start} to ${end} because the request meets every booking rule.`;
  return `${roomLabel} is not available from ${start} to ${end} because ${REASON_TEXT[reasonCode] ?? REASON_TEXT.invalid}.`;
}

const SAYS_UNAVAILABLE = /\b(unavailable|not available|cannot|can't|can not|isn't free|not free|rejected)\b/i;
const SAYS_AVAILABLE = /\b(is available|are available|can be booked|is free|you can book|is bookable)\b/i;

/**
 * validateExplanation(text, request) → { ok: true, value } | { ok: false, error } (AC2).
 * Rejects empty/long text, markup, more than two sentences, times not in the request,
 * and wording that contradicts the deterministic decision.
 */
export function validateExplanation(text, req) {
  if (typeof text !== 'string') return { ok: false, error: 'not_a_string' };
  const t = text.trim().replace(/\s+/g, ' ');
  if (!t) return { ok: false, error: 'empty' };
  if (t.length > MAX_EXPLANATION) return { ok: false, error: 'too_long' };
  if (/[<>{}`]|https?:\/\//i.test(t)) return { ok: false, error: 'markup' };
  const sentences = t.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length > 2) return { ok: false, error: 'too_many_sentences' };
  const times = t.match(/\b\d{1,2}:\d{2}\b/g) ?? [];
  if (times.some((x) => x.padStart(5, '0') !== req.start && x.padStart(5, '0') !== req.end)) return { ok: false, error: 'invented_time' };
  if (req.isAvailable && SAYS_UNAVAILABLE.test(t)) return { ok: false, error: 'contradicts_status' };
  if (!req.isAvailable && SAYS_AVAILABLE.test(t)) return { ok: false, error: 'contradicts_status' };
  return { ok: true, value: t };
}
