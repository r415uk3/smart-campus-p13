export const TIMELINE_START = 480;  // 08:00
export const TIMELINE_END = 1440;   // 24:00

export function endOfDay(end, start) {
  return end === 0 && start > 0 ? 1440 : end;
}

export function barRange(start, end) {
  const from = Math.max(start, TIMELINE_START);
  const to = Math.min(end, TIMELINE_END);
  return from < to ? { from, to } : null;
}
