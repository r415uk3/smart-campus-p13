// Practice #12 – the shared contract: inputs → { available, reason, message }.
// Composes validation and calculation; still no DOM (the UI lives in ui.js).
import { validateRequest, REASON } from './validate.js';
import { decide } from './availability.js';

const hhmm = (s) => s.slice(11, 16);

export const MESSAGES = Object.freeze({
  [REASON.OK]: () => 'The room is free for the selected interval.',
  [REASON.INVALID_INPUT]: () => 'Please choose a valid start date and time.',
  [REASON.START_IN_PAST]: () => 'Start time must be in the future.',
  [REASON.INVALID_DURATION]: (v) => (v && v.requested
    ? `${v.requested} minutes is too long. The maximum booking is ${v.limit} minutes – enter ${v.limit} or fewer.`
    : 'Duration must be a whole number from 1 to 120 minutes.'),
  [REASON.ROOM_BLOCKED]: () => 'This room is blocked and cannot be booked.',
  [REASON.OVERLAP]: (b) => `Overlaps booking ${b.id} (${hhmm(b.start)}–${hhmm(b.end)}).`,
});

/**
 * checkRequest({ startValue, durationRaw, blocked, bookings, now }) →
 *   { available, reason, message, field? }
 * `available` is false for validation errors too; `field` marks which input to highlight (AC6).
 */
export function checkRequest({ startValue, durationRaw, blocked, bookings, now = new Date() }) {
  const v = validateRequest({ startValue, durationRaw, now });
  if (!v.ok) return { available: false, reason: v.reason, message: MESSAGES[v.reason](v), field: v.field };
  const d = decide({ start: v.start, durationMin: v.durationMin, blocked: Boolean(blocked), bookings });
  return { available: d.available, reason: d.reason, message: MESSAGES[d.reason](d.booking) };
}

export const isValidationError = (reason) =>
  [REASON.INVALID_INPUT, REASON.START_IN_PAST, REASON.INVALID_DURATION].includes(reason);
