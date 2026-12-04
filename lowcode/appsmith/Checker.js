export default {
  bookings: [
    { id: "B-1", room: "Room 204 (fictional)", start: "2027-03-01T10:00:00", end: "2027-03-01T11:00:00" },
    { id: "B-2", room: "Room 204 (fictional)", start: "2027-03-01T13:00:00", end: "2027-03-01T14:30:00" }
  ],
  MAX_MIN: 120,

  // Pure rule: no widget access, no mutation
  check(startValue, durationRaw, blocked, now = new Date()) {
    const start = new Date(startValue);
    if (!startValue || isNaN(start.getTime()))
      return { available: false, reason: "INVALID_INPUT", message: "Please choose a valid start date and time." };
    if (start <= now)
      return { available: false, reason: "START_IN_PAST", message: "Start time must be in the future." };
    const d = Number(durationRaw);
    if (durationRaw !== "" && Number.isInteger(d) && d > this.MAX_MIN)
      return { available: false, reason: "INVALID_DURATION", message: `${d} minutes is too long. The maximum booking is ${this.MAX_MIN} minutes – enter ${this.MAX_MIN} or fewer.` };
    if (durationRaw === "" || !Number.isInteger(d) || d <= 0 || d > this.MAX_MIN)
      return { available: false, reason: "INVALID_DURATION", message: "Duration must be a whole number from 1 to 120 minutes." };
    if (blocked)
      return { available: false, reason: "ROOM_BLOCKED", message: "This room is blocked and cannot be booked." };
    const end = new Date(start.getTime() + d * 60000);
    const clash = this.bookings.find(b => start < new Date(b.end) && end > new Date(b.start));
    if (clash)
      return { available: false, reason: "OVERLAP", message: `Overlaps booking ${clash.id} (${clash.start.slice(11,16)}–${clash.end.slice(11,16)}).` };
    return { available: true, reason: "OK", message: "The room is free for the selected interval." };
  },

  run() {
    const r = this.check(DatePicker1.selectedDate, Input_duration.text, Switch_blocked.isSwitchedOn);
    storeValue("result", r);
    return r;
  }
}
