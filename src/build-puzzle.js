import { questions, roundTo } from "./questions.js";
import { worldPopulation } from "./population.js";

const resolve = (value, timestamp) => (typeof value === "function" ? value(timestamp) : value);

export function buildPuzzle(readings) {
  const timestamp = Date.parse(readings.takenAt);
  return {
    id: "stage-1",
    moment: readings.takenAt,
    maxGuess: roundTo(worldPopulation(timestamp), 3),
    questions: questions.map((question) => {
      const answer = question.calculate(timestamp, readings);
      if (!(answer >= 1)) throw new Error(`${question.id}: answer must be at least 1, got ${answer}`);
      return {
        id: question.id,
        prompt: resolve(question.prompt, timestamp),
        category: question.category,
        answer,
        confidence: question.confidence,
        explanation: resolve(question.explanation, timestamp),
        sources: question.sources,
        checked: question.checked,
      };
    }),
  };
}
