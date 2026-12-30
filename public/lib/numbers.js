const UNITS = [
  { size: 1e9, word: "billion" },
  { size: 1e6, word: "million" },
];

/** 23_000_000 -> { figure: "23", unit: "million" }; 536_890 -> { figure: "536,890", unit: "" } */
export function splitNumber(value) {
  let rounded = Math.round(value);
  if (rounded >= 1e6) rounded = Number(rounded.toPrecision(3));
  const unit = UNITS.find(({ size }) => rounded >= size);
  if (!unit) return { figure: rounded.toLocaleString("en-US"), unit: "" };
  return { figure: String(Number((rounded / unit.size).toPrecision(3))), unit: unit.word };
}

export function formatNumber(value) {
  const { figure, unit } = splitNumber(value);
  return unit ? `${figure} ${unit}` : figure;
}

/** Reads "23 million", "1.5b", "12k" or "1,200". Returns null if it isn't a number of people. */
export function parseNumber(text) {
  const match = text
    .trim()
    .toLowerCase()
    .match(/^(\d[\d,\s]*(?:\.\d+)?|\.\d+)\s*(k|thousand|m|mil|million|b|bn|billion)?$/);
  if (!match) return null;
  const scale = { k: 1e3, t: 1e3, m: 1e6, b: 1e9 }[match[2]?.[0]] ?? 1;
  const value = Math.round(Number(match[1].replace(/[,\s]/g, "")) * scale);
  return value >= 1 ? value : null;
}

/** "2.4x", "37x", "1.2 million times" */
export function formatFactor(factor) {
  if (factor < 9.95) return `${factor.toFixed(1)}x`;
  const text = formatNumber(factor);
  return text.includes(" ") ? `${text} times` : `${text}x`;
}

/** True when a factor would print as a silly-looking "1.0x". */
export const isClose = (factor) => factor < 1.05;
