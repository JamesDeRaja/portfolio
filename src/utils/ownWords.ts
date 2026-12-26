import type { OpeningFact } from "../data/opening";

/** Words a visitor builds for themselves, and passes on in a link. */
export const WORDS_LIMIT = 16;
const PARAM = "say";
const LONGEST_LINE = 9;
/** A part this short would tower over the other line, so it stays beside it. */
const TINY_PART = 2;
const REFUSED_ANYWHERE = /F+U+C+K|N+I+G+G+(E|A)|F+A+G+G+O+T|H+I+T+L+E+R/;
/** Refused only as whole words, since real names contain them. */
const REFUSED_WORDS = /^(SHIT|CUNT|BITCH|WHORE|SLUT|RAPE|RAPIST|PORN|COCK|PUSSY|NAZIS?)$/;

/** Letters, numbers and a little punctuation, in capitals. */
export function cleanWords(text: string): string {
  const words = text
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N} !?&+#.'’♥-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, WORDS_LIMIT)
    .trim();
  const plain = words.replace(/[^\p{L} ]/gu, "");
  const refused =
    REFUSED_ANYWHERE.test(plain.replace(/ /g, "")) || plain.split(" ").some((word) => REFUSED_WORDS.test(word));
  return refused ? "" : words;
}

/** Where a long single word breaks: near the middle, and after a vowel if it can. */
function breakPoint(word: string): number {
  const middle = Math.ceil(word.length / 2);
  const good = [middle, middle + 1, middle - 1].find(
    (cut) => /[AEIOU]/.test(word[cut - 1]) && !/[AEIOU]/.test(word[cut]),
  );
  return good ?? middle;
}

/** One line for a short name, two for anything longer. */
export function layWords(words: string): string[] {
  const parts = words.split(" ");
  if (parts.length === 1) {
    if (words.length <= LONGEST_LINE) return [words];
    const cut = breakPoint(words);
    return [words.slice(0, cut), words.slice(cut)];
  }
  if (words.length <= LONGEST_LINE + 2 && parts.some((part) => part.length <= TINY_PART)) return [words];
  let best = 1;
  const width = (cut: number) => Math.max(parts.slice(0, cut).join(" ").length, parts.slice(cut).join(" ").length);
  for (let cut = 2; cut < parts.length; cut++) if (width(cut) < width(best)) best = cut;
  return [parts.slice(0, best).join(" "), parts.slice(best).join(" ")];
}

export const ownFact = (words: string, caption: string): OpeningFact => ({
  id: "own",
  lines: layWords(words),
  caption,
  color: "#ff9cc0",
  blocks: ["#ff4f9a", "#ffb02e"],
  exit: "type",
});

export const readWords = (search: string) => cleanWords(new URLSearchParams(search).get(PARAM) ?? "");
export const wordsLink = (words: string) => `${window.location.origin}/?${PARAM}=${encodeURIComponent(words)}`;
