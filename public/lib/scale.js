// A logarithmic scale from 1 to max. Positions run from 0 to 1.

export const clamp = (value, max) => Math.min(max, Math.max(1, Math.round(value)));

export const toPosition = (value, max) => Math.log(clamp(value, max)) / Math.log(max);

/** Slider positions land on two-figure numbers: 23 million, not 23,184,402. */
export function fromPosition(position, max) {
  if (position >= 1) return max;
  return clamp(Number(Math.pow(max, Math.max(0, position)).toPrecision(2)), max);
}

/** The next two-figure number up (direction 1) or down (-1). */
export function nudge(value, direction, max) {
  const digits = (n) => String(Math.max(1, n)).length;
  if (direction > 0) {
    const step = 10 ** Math.max(0, digits(value) - 2);
    return clamp((Math.floor(value / step) + 1) * step, max);
  }
  const step = 10 ** Math.max(0, digits(value - 1) - 2);
  return clamp((Math.ceil(value / step) - 1) * step, max);
}
