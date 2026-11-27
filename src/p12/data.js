// Practice #12 shared contract – fixed fictional data (identical in the low-code version).
// Times are local wall-clock strings (YYYY-MM-DDTHH:MM). Never modified by checks (AC5).
export const ROOM_LABEL = 'Room 204 (fictional)';
export const BOOKINGS = Object.freeze([
  Object.freeze({ id: 'B-1', start: '2027-03-01T10:00', end: '2027-03-01T11:00' }),
  Object.freeze({ id: 'B-2', start: '2027-03-01T13:00', end: '2027-03-01T14:30' }),
]);
