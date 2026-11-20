// Smart Campus – pure availability rules (AC1–AC4).
// All times are minutes after midnight on the same day (0–1440).
// No UI text lives here; callers translate violation types into messages.

export const MAX_DURATION = 120; // AC2
export const DAY_END = 1440;

/**
 * violation(input) → null when bookable, otherwise the first failing rule as
 * { type, booking? }. Pure: never modifies `bookings` (AC5).
 */
export function violation({ start, end, now, blocked, bookings }) {
  if (![start, end, now].every(Number.isFinite)) return { type: 'invalid' };

  // AC1: valid interval, not in the past, inside the same day
  if (start >= end) return { type: 'order' };
  if (start <= now) return { type: 'past' };
  if (start < 0 || end > DAY_END) return { type: 'range' };

  // AC2: maximum duration
  if (end - start > MAX_DURATION) return { type: 'duration' };

  // AC3: blocked room
  if (blocked) return { type: 'blocked' };

  // AC4: overlaps are rejected; touching endpoints are allowed
  // Sort so we can stop early once bookings start after the request
  const sorted = [...bookings].sort((a, b) => a.start - b.start); // copy: never touch caller data
  for (const b of sorted) {
    if (b.start > end) break;
    if (start < b.end && end > b.start) return { type: 'overlap', booking: b };
  }
  return null;
}
