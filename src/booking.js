// Smart Campus – public booking API (AC1–AC6).
// Re-exports the rule constants and wraps the pure violation logic from
// availability.js into the decision/label/explain helpers the page and tests use.

export { MAX_DURATION, DAY_END } from './availability.js';
import { violation } from './availability.js';

function _fmt(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * canBook({ start, end, now, blocked, bookings })
 * Returns true (Available) or false (Unavailable).
 * Must never modify `bookings` (AC5).
 */
export function canBook(input) {
  return violation(input) === null;
}

/**
 * explainBooking(input, fmt) → null when available, otherwise a human-readable
 * reason string. `fmt` maps minutes → "HH:MM" (defaults to an internal formatter).
 */
export function explainBooking(input, fmt = _fmt) {
  const v = violation(input);
  if (!v) return null;
  switch (v.type) {
    case 'order': return 'End time must be later than start time.';
    case 'past': return `Start must be after the current time (${fmt(input.now)}).`;
    case 'range': return 'Bookings must stay within the same day.';
    case 'duration': return 'Bookings can be at most 2 hours long.';
    case 'blocked': return 'The room is blocked for maintenance.';
    case 'overlap': return `It overlaps the booking ${fmt(v.booking.start)}–${fmt(v.booking.end)}.`;
    default: return 'Enter a valid start and end time.';
  }
}

/**
 * availabilityResult(input) → { isAvailable, reasonCode } – the deterministic decision in the
 * shape the Practice #11 explanation contract expects. reasonCode is 'available' or a violation type.
 */
export function availabilityResult(input) {
  const v = violation(input);
  return { isAvailable: v === null, reasonCode: v ? v.type : 'available' };
}

// AC5: user-facing label
export function availabilityLabel(input) {
  return canBook(input) ? 'Available' : 'Unavailable';
}

// "HH:MM" -> minutes, or NaN when empty/invalid (used by the page)
export function toMinutes(hhmm) {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm ?? '');
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}
