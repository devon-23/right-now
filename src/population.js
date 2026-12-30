// UN World Population Prospects 2024, medium variant, World rows.
// Source file: WPP2024_Demographic_Indicators_Medium.csv.gz on population.un.org
// (columns TPopulation1Jan, Births, Deaths; published in thousands).
const WORLD = {
  2026: { jan1: 8_266_245_291, births: 132_503_469, deaths: 63_637_314 },
  2027: { jan1: 8_335_111_500, births: 132_590_971, deaths: 64_625_684 },
  2028: { jan1: 8_403_077_189, births: 132_761_183, deaths: 65_677_933 },
};

const yearStart = (year) => Date.UTC(year, 0, 1);

function row(year) {
  const found = WORLD[year];
  if (!found) throw new Error(`No UN population data loaded for ${year}`);
  return found;
}

/** World population at a moment, interpolated between 1 January figures. */
export function worldPopulation(timestamp) {
  const year = new Date(timestamp).getUTCFullYear();
  const { jan1, births, deaths } = row(year);
  // Worldwide, nobody migrates in or out, so next January is births minus deaths away.
  const next = WORLD[year + 1]?.jan1 ?? jan1 + births - deaths;
  const elapsed = (timestamp - yearStart(year)) / (yearStart(year + 1) - yearStart(year));
  return jan1 + (next - jan1) * elapsed;
}

export function birthsPerMinute(timestamp) {
  const year = new Date(timestamp).getUTCFullYear();
  return row(year).births / ((yearStart(year + 1) - yearStart(year)) / 60_000);
}
