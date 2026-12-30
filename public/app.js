import { getAnswer, getPuzzle } from "./lib/api.js";
import { describeMoment, skyAt } from "./lib/moment.js";
import { formatFactor, formatNumber, isClose, parseNumber, splitNumber } from "./lib/numbers.js";
import { createProgress } from "./lib/progress.js";
import { clamp, fromPosition, nudge, toPosition } from "./lib/scale.js";
import { scoreGuess, summarize } from "./lib/scoring.js";

const SLIDER_STEPS = 1000;
const COUNT_UP_MS = 1500;

const screen = document.getElementById("screen");
const barNote = document.getElementById("bar-note");
const announcer = document.getElementById("announcer");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let puzzle;
let progress;

// ------------------------------------------------------------------ helpers

/** Swaps in a template and returns a finder for its data-* hooks. */
function show(templateId, note = "") {
  const content = document.getElementById(templateId).content.cloneNode(true);
  screen.replaceChildren(content);
  barNote.textContent = note;
  announcer.textContent = "";
  scrollTo(0, 0);
  return (hook) => screen.querySelector(`[data-${hook}]`);
}

const focusHeading = () => screen.querySelector("h1").focus({ preventScroll: true });

/** Stretches a number to fill its line: width first, then size. */
function fit(element) {
  const box = element.parentElement;
  const height = Math.min(box.clientHeight, 250);
  const room = box.clientWidth;
  // Measure with 8s so the size holds steady while digits change.
  const text = element.textContent;
  const shape = text.replace(/\d/g, "8");
  const key = `${shape}|${room}|${height}`;
  if (element.dataset.fit === key) return;
  element.dataset.fit = key;
  element.textContent = shape;
  element.style.fontSize = `${height}px`;
  let low = 62;
  let high = 125;
  for (let i = 0; i < 6; i++) {
    const middle = (low + high) / 2;
    element.style.fontStretch = `${middle}%`;
    if (element.offsetWidth <= room) low = middle;
    else high = middle;
  }
  element.style.fontStretch = `${low}%`;
  if (element.offsetWidth > room) {
    element.style.fontSize = `${Math.floor((height * room) / element.offsetWidth)}px`;
  }
  element.textContent = text;
}

function showNumber(find, value) {
  const { figure, unit } = splitNumber(value);
  find("number").textContent = figure;
  find("unit").textContent = unit || (value === 1 ? "person" : "people");
  fit(find("number"));
}

function drawTicks(element) {
  for (const [value, label] of [[1, "1"], [1e3, "1,000"], [1e6, "1 million"], [1e9, "1 billion"]]) {
    const tick = document.createElement("span");
    tick.textContent = label;
    tick.style.left = `${toPosition(value, puzzle.maxGuess) * 100}%`;
    element.append(tick);
  }
}

function verdictFor({ factor, direction }) {
  if (direction === "exact") return "Exactly right. Suspicious.";
  if (isClose(factor)) return `A hair too ${direction}. Basically right.`;
  return `You were ${formatFactor(factor)} too ${direction}`;
}

// ------------------------------------------------------------------ screens

function showIntro() {
  const find = show("intro-template");
  const { day, clock, suffix } = describeMoment(Date.parse(puzzle.moment));
  find("clock").textContent = clock;
  find("when").textContent = `${suffix}, ${/day$/.test(day) && !day.includes(",") ? day.toLowerCase() : day}`;
  fit(find("clock"));
  focusHeading();
  find("start").addEventListener("click", () => showGuess(0));
}

function showGuess(index) {
  const question = puzzle.questions[index];
  const max = puzzle.maxGuess;
  const find = show("guess-template", `${question.category}, ${index + 1} of ${puzzle.questions.length}`);
  const slider = find("slider");
  const text = find("text");
  let guess = null;

  find("prompt").textContent = question.prompt;
  drawTicks(find("ticks"));
  slider.setAttribute("aria-valuetext", "No guess yet");
  fit(find("number"));

  function setGuess(value, from) {
    guess = clamp(value, max);
    showNumber(find, guess);
    slider.setAttribute("aria-valuetext", formatNumber(guess));
    if (from !== "slider") slider.value = Math.round(toPosition(guess, max) * SLIDER_STEPS);
    if (from !== "text") text.value = formatNumber(guess);
    find("hint").textContent = value > max ? "That's more people than exist. We went with everyone." : "";
    find("lock").disabled = false;
  }

  const current = () => guess ?? fromPosition(slider.value / SLIDER_STEPS, max);
  const step = (direction) => {
    setGuess(nudge(current(), direction, max));
    announcer.textContent = formatNumber(guess);
  };

  slider.addEventListener("input", () => setGuess(fromPosition(slider.value / SLIDER_STEPS, max), "slider"));
  slider.addEventListener("keydown", (event) => {
    const moves = {
      ArrowUp: () => nudge(current(), 1, max),
      ArrowRight: () => nudge(current(), 1, max),
      ArrowDown: () => nudge(current(), -1, max),
      ArrowLeft: () => nudge(current(), -1, max),
      PageUp: () => Math.min(max, current() * 10),
      PageDown: () => current() / 10,
      Home: () => 1,
      End: () => max,
    };
    if (!moves[event.key] || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    setGuess(moves[event.key]());
  });
  find("down").addEventListener("click", () => step(-1));
  find("up").addEventListener("click", () => step(1));

  text.addEventListener("focus", () => text.select());
  text.addEventListener("input", () => {
    const value = parseNumber(text.value);
    if (value) return setGuess(value, "text");
    // Never lock in a number the player has since typed over.
    guess = null;
    find("lock").disabled = true;
    find("number").textContent = "?";
    find("unit").textContent = "";
    fit(find("number"));
    slider.setAttribute("aria-valuetext", "No guess yet");
    find("hint").textContent = text.value.trim() ? "Try something like 1,200 or 23 million." : "";
  });

  screen.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (guess === null || find("lock").disabled) return;
    find("lock").disabled = true;
    try {
      const result = await getAnswer(question.id);
      const counted = progress.lock(question.id, guess);
      showReveal(index, counted, result, true);
    } catch {
      find("lock").disabled = false;
      find("hint").textContent = "Couldn't reach the answer. Your guess isn't locked yet, so try again.";
    }
  });

  focusHeading();
}

function showReveal(index, guess, result, animate) {
  const question = puzzle.questions[index];
  const max = puzzle.maxGuess;
  const score = scoreGuess(guess, result.answer);
  const isLast = index === puzzle.questions.length - 1;
  const find = show("reveal-template", `${question.category}, ${index + 1} of ${puzzle.questions.length}`);

  find("prompt").textContent = question.prompt;
  find("answer-text").textContent = `Answer: ${formatNumber(result.answer)}`;
  find("you-label").textContent = `You: ${formatNumber(guess)}`;
  find("verdict").textContent = verdictFor(score);
  find("points").textContent = `${score.points.toLocaleString("en-US")} of 1,000 points`;
  find("confidence").textContent = result.confidence;
  find("explanation").textContent = result.explanation;
  find("sources").append(
    "Source: ",
    ...result.sources.flatMap(({ label, url }, i) => {
      const link = Object.assign(document.createElement("a"), { href: url, textContent: label, target: "_blank", rel: "noopener" });
      return i ? [", ", link] : [link];
    }),
  );
  find("next").textContent = isLast ? "See how you did" : "Next question";
  find("next").addEventListener("click", () => {
    progress.goTo(index + 1);
    if (isLast) showEnd();
    else showGuess(index + 1);
  });
  drawTicks(find("ticks"));

  const yours = toPosition(guess, max);
  const place = (value) => {
    const truth = toPosition(value, max);
    find("truth").style.left = `${truth * 100}%`;
    find("gap").style.left = `${Math.min(yours, truth) * 100}%`;
    find("gap").style.width = `${Math.abs(yours - truth) * 100}%`;
    showNumber(find, value);
  };
  find("you").style.left = `${yours * 100}%`;
  // Keep the label on screen at either end of the scale.
  find("you").style.setProperty("--shift", `${-15 - yours * 70}%`);

  const finish = () => {
    place(result.answer);
    delete find("after").dataset.waiting;
    announcer.textContent = `The answer was ${formatNumber(result.answer)}. ${verdictFor(score).replace(/\.$/, "")}. ${score.points} points.`;
  };

  focusHeading();
  if (!animate || reducedMotion.matches) return finish();

  find("after").dataset.waiting = "";
  const section = screen.firstElementChild;
  const start = performance.now();
  const frame = (now) => {
    if (!section.isConnected) return;
    const t = Math.min(1, Math.max(0, now - start) / COUNT_UP_MS);
    if (t === 1) return finish();
    // Count in log space, so every extra zero gets its moment.
    place(Math.max(1, Math.pow(result.answer, 1 - (1 - t) ** 3)));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

async function showEnd() {
  const { guesses } = progress.read();
  const results = await Promise.all(puzzle.questions.map(({ id }) => getAnswer(id)));
  const scores = results.map(({ answer }, i) => scoreGuess(guesses[puzzle.questions[i].id], answer));
  const { total, factor } = summarize(scores);
  const find = show("end-template", "All five done");

  find("before").textContent = "I was";
  find("number").textContent = formatFactor(factor);
  find("below").textContent = "off humanity today.";
  find("total").textContent = total.toLocaleString("en-US");
  fit(find("number"));

  puzzle.questions.forEach((question, i) => {
    const item = document.createElement("li");
    const add = (className, content) =>
      item.append(Object.assign(document.createElement("span"), { className, textContent: content }));
    add("question", `How many people ${question.prompt}`);
    add("score", scores[i].points.toLocaleString("en-US"));
    add(
      "detail",
      `You said ${formatNumber(guesses[question.id])}. It was ${formatNumber(results[i].answer)}. ${
        scores[i].direction === "exact" ? "Exact." : isClose(scores[i].factor) ? "Basically right." : `${formatFactor(scores[i].factor)} too ${scores[i].direction}.`
      }`,
    );
    find("recap").append(item);
  });
  // Stage 1 only: goes away once there's a new game every day.
  find("again").addEventListener("click", () => {
    progress.clear();
    showIntro();
  });
  focusHeading();
}

// -------------------------------------------------------------------- start

async function start() {
  try {
    puzzle = await getPuzzle();
    let storage = null;
    try {
      storage = localStorage;
    } catch {
      // Storage is blocked; progress lives in memory.
    }
    progress = createProgress(puzzle.id, storage);

    // Stage 1 only: ?reset starts over, for trying the game more than once.
    if (new URLSearchParams(location.search).has("reset")) {
      progress.clear();
      history.replaceState(null, "", location.pathname);
    }

    document.body.dataset.sky = skyAt(Date.parse(puzzle.moment));
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--ground").trim();
    // Wait for the font (briefly) so the big number is measured correctly.
    await Promise.race([document.fonts.load('850 100px "Archivo"'), new Promise((done) => setTimeout(done, 2000))]);

    const { index, guesses } = progress.read();
    if (!progress.started()) return showIntro();
    if (index >= puzzle.questions.length) return await showEnd();
    const { id } = puzzle.questions[index];
    if (guesses[id] === undefined) return showGuess(index);
    showReveal(index, guesses[id], await getAnswer(id), false);
  } catch (error) {
    console.error(error);
    screen.innerHTML = '<p class="notice" role="alert">The game didn\'t load. Refresh and we\'ll both pretend this never happened.</p>';
  }
}

function refit() {
  screen.querySelectorAll(".number").forEach((element) => {
    delete element.dataset.fit;
    fit(element);
  });
}

addEventListener("resize", refit);
document.fonts.addEventListener("loadingdone", refit);
start();
