import { birthsPerMinute, worldPopulation } from "./population.js";
import { etParts } from "../public/lib/moment.js";

const CHECKED = "2026-12-30";
const UN = { label: "UN World Population Prospects 2024", url: "https://population.un.org/wpp/" };

/** Estimates don't deserve nine digits of confidence. */
export function roundTo(value, figures) {
  return Number(value.toPrecision(figures));
}

/*
 * calculate(timestamp, readings) returns the answer.
 * prompt and explanation are strings, or functions of the timestamp.
 */
export const questions = [
  {
    id: "births-minute",
    prompt: "were born in the next minute?",
    category: "grounded",
    method: "rate",
    calculate: (timestamp) => roundTo(birthsPerMinute(timestamp), 3),
    confidence: "ESTIMATED",
    explanation: "The UN projects 132.5 million births for 2026. We divided by the minutes in a year.",
    sources: [UN],
    checked: CHECKED,
  },
  {
    id: "steam-cs2",
    prompt: "were playing Counter-Strike 2 on Steam?",
    category: "live",
    method: "live",
    calculate: (_timestamp, readings) => readings.steam["730"],
    confidence: "COUNTED",
    explanation: "Steam publishes a live player count. We wrote it down.",
    sources: [
      {
        label: "Steam Web API",
        url: "https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=730",
      },
    ],
    checked: CHECKED,
  },
  {
    id: "birthday",
    prompt: (timestamp) => `have their birthday on ${etParts(timestamp).monthDay}?`,
    category: "grounded",
    method: "rate",
    calculate: (timestamp) => {
      const { month, day } = etParts(timestamp);
      // Feb 29 comes round once every 1,461 days; other dates four times.
      const share = month === 2 && day === 29 ? 1 / 1461 : 1 / 365.25;
      return roundTo(worldPopulation(timestamp) * share, 3);
    },
    confidence: "ESTIMATED",
    explanation: "World population divided by 365.25. It assumes birthdays are spread evenly, which they aren't quite.",
    sources: [UN],
    checked: CHECKED,
  },
  {
    id: "toilet",
    prompt: "were on the toilet? Number twos only.",
    category: "zany",
    method: "rate",
    // ZOE calls 3.53 minutes the overall average, but that is its female figure (male: 5.26)
    // and its respondents were 77% female. We take the midpoint of the two instead.
    // Assumes UK adults stand in for everyone, and that visits are spread evenly over the day.
    // The stage 2 clock model will add time of day.
    calculate: (timestamp) => {
      const minutesPerDay = 1.66 * ((3.53 + 5.26) / 2);
      return roundTo((worldPopulation(timestamp) * minutesPerDay) / (24 * 60), 2);
    },
    confidence: "NAPKIN MATH",
    explanation:
      "A UK survey suggests 1.66 visits a day at about 4.4 minutes each. We assumed the whole planet is like that, at all hours.",
    sources: [
      {
        label: "ZOE Big Poo Review",
        url: "https://zoe.com/learn/fascinating-insights-from-the-big-poo-review",
      },
      { label: "UN population", url: UN.url },
    ],
    checked: CHECKED,
  },
  {
    id: "space",
    prompt: "were in space?",
    category: "wildcard",
    method: "live",
    calculate: (_timestamp, { space }) => {
      if (space.corquaid !== space.launchLibrary) throw new Error("Crew lists disagree: needs review");
      return space.corquaid;
    },
    confidence: "COUNTED",
    explanation: "Two crew lists agree. One also includes Laika and a mannequin in a Tesla. We don't.",
    sources: [
      {
        label: "People in Space",
        url: "https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json",
      },
      { label: "Launch Library 2", url: "https://ll.thespacedevs.com/2.3.0/astronauts/?in_space=true" },
    ],
    checked: CHECKED,
  },
];
