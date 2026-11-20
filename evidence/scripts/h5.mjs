import { validateExplanation } from '/home/claude/sc/src/explain/contract.js';
const busy = { roomLabel:'Room 404', start:'10:30', end:'11:30', isAvailable:false, reasonCode:'overlap' };
const free = { roomLabel:'Room 404', start:'11:00', end:'12:00', isAvailable:true, reasonCode:'available' };
const cases = [
  ['busy', busy, 'Good news, Room 404 is open for you from 10:30 to 11:30.'],
  ['busy', busy, 'Room 404 is not available because of the booking from 10.00 to 11.00.'],
  ['busy', busy, 'Room 404 is not available; it is booked by Professor Smith.'],
  ['free', free, 'Room 404 is available from 11:00 to 12:00, and nothing else cannot stop you.'],
];
for (const [k, r, t] of cases) console.log(k.padEnd(5), JSON.stringify(validateExplanation(t, r)).padEnd(44), '|', t);
