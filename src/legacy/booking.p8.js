// FROZEN COPY of src/booking.js at tag p8-final. Used ONLY by availability.test.js
// to prove the refactor did not change any decision. Do not edit.
// Smart Campus – room availability rules (AC1–AC5).
// All times are minutes after midnight on the same day (0–1440).

export const MAX_DURATION = 120; // AC2
export const DAY_END = 1440;

/**
 * canBook({ start, end, now, blocked, bookings })
 * Returns true (Available) or false (Unavailable).
 * Must never modify `bookings` (AC5).
 */
export function canBook({ start, end, now, blocked, bookings }) {
  if (![start, end, now].every(Number.isFinite)) return false;

  // AC1: valid interval, not in the past, inside the same day
  if (start >= end) return false;
  if (start <= now) return false;
  if (start < 0 || end > DAY_END) return false;

  // AC2: maximum duration
  if (end - start > MAX_DURATION) return false;

  // AC3: blocked room
  if (blocked) return false;

  // AC4: overlaps are rejected; touching endpoints are allowed
  // Sort so we can stop early once bookings start after the request
  const sorted = [...bookings].sort((a, b) => a.start - b.start); // copy: never touch caller data
  for (const b of sorted) {
    if (b.start > end) break;
    if (start < b.end && end > b.start) return false;
  }
  return true;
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
