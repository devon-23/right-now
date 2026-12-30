/**
 * Remembers locked guesses. `storage` is localStorage in the browser.
 * If storage is blocked, the game still works until the tab closes.
 */
export function createProgress(puzzleId, storage) {
  const key = `right-now:progress:${puzzleId}`;
  let memory = { index: 0, guesses: {} };

  function read() {
    try {
      const saved = JSON.parse(storage.getItem(key));
      if (saved && Number.isInteger(saved.index) && saved.guesses) memory = saved;
    } catch {
      // Keep what we have in memory.
    }
    return memory;
  }

  function write(next) {
    memory = next;
    try {
      storage.setItem(key, JSON.stringify(next));
    } catch {
      // Blocked or full: memory will do.
    }
  }

  return {
    read,
    started: () => Object.keys(read().guesses).length > 0,
    /** The first guess wins. Returns whichever guess counts. */
    lock(questionId, guess) {
      const current = read();
      if (current.guesses[questionId] === undefined) {
        write({ ...current, guesses: { ...current.guesses, [questionId]: guess } });
      }
      return read().guesses[questionId];
    },
    goTo: (index) => write({ ...read(), index }),
    clear() {
      memory = { index: 0, guesses: {} };
      try {
        storage.removeItem(key);
      } catch {
        // Nothing saved.
      }
    },
  };
}
