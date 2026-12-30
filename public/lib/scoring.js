/** How many times too high or too low a guess is. Always 1 or more. */
export function factorOf(guess, answer) {
  if (!(guess >= 1) || !(answer >= 1) || !Number.isFinite(guess) || !Number.isFinite(answer)) {
    throw new RangeError("Guess and answer must be finite and at least 1");
  }
  return Math.max(guess / answer, answer / guess);
}

/** Exact is 1000, 10x off is 500, 100x off or worse is 0. */
export function pointsFor(factor) {
  return Math.round(1000 * Math.max(0, 1 - Math.log10(factor) / 2));
}

export function scoreGuess(guess, answer) {
  const factor = factorOf(guess, answer);
  const direction = guess === answer ? "exact" : guess > answer ? "high" : "low";
  return { factor, points: pointsFor(factor), direction };
}

/** Total points and the geometric mean of the factors. */
export function summarize(scores) {
  if (!scores.length) throw new RangeError("Nothing to summarize");
  const logs = scores.reduce((sum, { factor }) => sum + Math.log(factor), 0);
  return {
    total: scores.reduce((sum, { points }) => sum + points, 0),
    factor: Math.exp(logs / scores.length),
  };
}
