// The only place that knows where puzzles come from. Stage 1 reads a fixed file,
// so its answers are visible to anyone who looks. Stage 2 swaps these two
// functions for Worker calls, and the answer stays on the server until lock-in.

let file;

async function load() {
  file ??= fetch("puzzle.json").then((response) => {
    if (!response.ok) throw new Error(`Puzzle failed to load (${response.status})`);
    return response.json();
  });
  return file;
}

export async function getPuzzle() {
  const { questions, ...puzzle } = await load();
  return { ...puzzle, questions: questions.map(({ id, prompt, category }) => ({ id, prompt, category })) };
}

export async function getAnswer(questionId) {
  const { questions } = await load();
  const { answer, confidence, explanation, sources, checked } = questions.find(({ id }) => id === questionId);
  return { answer, confidence, explanation, sources, checked };
}
