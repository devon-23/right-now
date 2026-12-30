const TIME_ZONE = "America/New_York";

const parts = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h23",
});
const monthDay = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, month: "long", day: "numeric" });
const weekday = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long" });

/** New York wall-clock parts for a moment. */
export function etParts(timestamp) {
  const found = Object.fromEntries(parts.formatToParts(timestamp).map(({ type, value }) => [type, value]));
  return {
    year: Number(found.year),
    month: Number(found.month),
    day: Number(found.day),
    hour: Number(found.hour),
    minute: Number(found.minute),
    monthDay: monthDay.format(timestamp),
  };
}

const dayNumber = ({ year, month, day }) => Date.UTC(year, month - 1, day) / 86_400_000;

/** { day: "Yesterday", clock: "8:14", suffix: "pm ET" } */
export function describeMoment(timestamp, now = Date.now()) {
  const then = etParts(timestamp);
  const daysAgo = dayNumber(etParts(now)) - dayNumber(then);
  const names = { 0: "Today", 1: "Yesterday" };
  return {
    day: names[daysAgo] ?? `${weekday.format(timestamp)}, ${then.monthDay}`,
    clock: `${then.hour % 12 || 12}:${String(then.minute).padStart(2, "0")}`,
    suffix: `${then.hour < 12 ? "am" : "pm"} ET`,
  };
}

/** Which flat color the day wears. */
export function skyAt(timestamp) {
  const { hour } = etParts(timestamp);
  if (hour >= 5 && hour < 9) return "dawn";
  if (hour >= 9 && hour < 16) return "day";
  if (hour >= 16 && hour < 20) return "dusk";
  return "night";
}
