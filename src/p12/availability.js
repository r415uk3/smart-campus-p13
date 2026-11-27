// Practice #12 – availability calculation only (AC3, AC4, AC5). Pure: no DOM, no mutation.
import { REASON, parseLocal } from './validate.js';

/**
 * decide({ start, durationMin, blocked, bookings }) → { available, reason, booking? }
 * Precondition: input already passed validateRequest.
 * Overlap uses half-open intervals: touching endpoints are allowed (T7).
 */
export function decide({ start, durationMin, blocked, bookings }) {
  if (blocked) return { available: false, reason: REASON.ROOM_BLOCKED };
  const s = start.getTime();
  const e = s + durationMin * 60_000;
  for (const b of bookings) { // read-only iteration
    const bs = parseLocal(b.start).getTime();
    const be = parseLocal(b.end).getTime();
    if (s < be && e > bs) return { available: false, reason: REASON.OVERLAP, booking: b };
  }
  return { available: true, reason: REASON.OK };
}
