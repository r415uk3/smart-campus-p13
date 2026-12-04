// Practice #12 – input validation only (AC1, AC2, AC6). No availability logic, no DOM.
import { MAX_DURATION } from '../availability.js'; // reuse the existing 120-minute rule

export const REASON = Object.freeze({
  OK: 'OK',
  INVALID_INPUT: 'INVALID_INPUT',
  START_IN_PAST: 'START_IN_PAST',
  INVALID_DURATION: 'INVALID_DURATION',
  ROOM_BLOCKED: 'ROOM_BLOCKED',
  OVERLAP: 'OVERLAP',
});

const LOCAL_DT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Parses "YYYY-MM-DDTHH:MM" as local time; returns a Date or null. */
export function parseLocal(value) {
  if (typeof value !== 'string' || !LOCAL_DT.test(value)) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * validateRequest({ startValue, durationRaw, now }) →
 *   { ok: true, start: Date, durationMin }  or  { ok: false, reason, field }
 * Check order (shared contract): start format → start in future → duration range.
 */
export function validateRequest({ startValue, durationRaw, now }) {
  const start = parseLocal(startValue);
  if (!start) return { ok: false, reason: REASON.INVALID_INPUT, field: 'start' };
  if (start.getTime() <= now.getTime()) return { ok: false, reason: REASON.START_IN_PAST, field: 'start' };
  const raw = typeof durationRaw === 'string' ? durationRaw.trim() : durationRaw;
  const d = raw === '' || raw === null || raw === undefined ? NaN : Number(raw);
  if (Number.isInteger(d) && d > MAX_DURATION) {
    // Same decision and reason as before (AC2); `requested`/`limit` only let the message say what is wrong (#1).
    return { ok: false, reason: REASON.INVALID_DURATION, field: 'duration', requested: d, limit: MAX_DURATION };
  }
  if (!Number.isInteger(d) || d <= 0 || d > MAX_DURATION) {
    return { ok: false, reason: REASON.INVALID_DURATION, field: 'duration' };
  }
  return { ok: true, start, durationMin: d };
}
