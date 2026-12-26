/**
 * What the opening blocks spell out, in order. Figures match src/data/hiring.ts.
 * Keep lines to about seven letters: a phone is only 74 blocks across.
 */
export interface OpeningFact {
  id: string;
  lines: string[];
  caption: string;
  /** Colour of the caption and button, as a hex value. */
  color: string;
  /** Block colours at the top and bottom of the words. */
  blocks: [string, string];
  /** How the words before this one come apart. */
  exit: "burst" | "swirl" | "drop" | "implode" | "type";
}

export const openingFacts: OpeningFact[] = [
  { id: "name", lines: ["JAMES", "DE RAJA"], caption: "Games that ship. Frames that hold up.", color: "#ffb938", blocks: ["#ffd23d", "#ff6a13"], exit: "implode" },
  { id: "games", lines: ["100+", "GAMES"], caption: "released on mobile since 2013", color: "#ff7a59", blocks: ["#ff9a3d", "#ff2a63"], exit: "burst" },
  { id: "downloads", lines: ["HALF A", "MILLION"], caption: "downloads across my published games", color: "#43e2b5", blocks: ["#5cffa0", "#0aa5ff"], exit: "swirl" },
  { id: "runs", lines: ["5M+", "A DAY"], caption: "workflow runs, on Zoho CRM systems I built", color: "#6fa8ff", blocks: ["#4cc9ff", "#6a3dff"], exit: "drop" },
  { id: "first", lines: ["#1", "GLOBAL"], caption: "in Round 1 of Supersonic’s hypercasual competition", color: "#c79bff", blocks: ["#c98bff", "#ff3d9a"], exit: "burst" },
];

/** Shown under words that arrive in a link, before the opening moves on to the name. */
export const sentCaption = "Somebody built this for you. Smash it.";

/** The wall near the end of the page, where visitors build their own words. */
export const nameWall = {
  title: "Now smash your own name.",
  placeholder: ["YOUR", "NAME"],
  shareText: "I built this out of blocks for you. Tap to smash it:",
  clipCaption: "Smash yours at",
  clipSite: "jamesderaja.com",
  clipEnding: ["YOUR", "TURN"],
};
