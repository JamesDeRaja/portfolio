import { useEffect, useRef, useState, type FormEvent } from "react";
import { Download, Share2, Video } from "lucide-react";
import { nameWall } from "../data/opening";
import { clipType, startClip, type Clip } from "../utils/clip";
import { cleanWords, layWords, ownFact, WORDS_LIMIT, wordsLink } from "../utils/ownWords";
import { useBlockScene } from "../utils/useBlockScene";
import ShareButton from "./ShareButton";
import SoundButton from "./SoundButton";

const TYPING_MS = 140;
/** When the film smashes the name, builds the ending, and stops. */
const CLIP_SMASH_MS = 4300;
const CLIP_END_MS = 8200;

const waiting = { ...ownFact("YOUR NAME", ""), lines: nameWall.placeholder };
const ending = { ...ownFact("YOUR TURN", ""), lines: nameWall.clipEnding };

/** A wall that closes as it scrolls in, then spells whatever the visitor types. */
export default function NameWall() {
  const [typed, setTyped] = useState("");
  const [film, setFilm] = useState<"idle" | "filming" | "failed">("idle");
  const [file, setFile] = useState<File | null>(null);
  const [canFilm, setCanFilm] = useState(false);
  const view = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const clip = useRef<Clip | null>(null);
  const timers = useRef<number[]>([]);
  const built = useRef("");

  const words = cleanWords(typed);
  const refused = typed.trim() !== "" && !words;
  const scene = words ? { ...ownFact(words, ""), lines: layWords(words) } : waiting;

  const { stage, still, drawn } = useBlockScene({
    host: view,
    surface: canvas,
    panel,
    words: scene,
    // Open while it is far away, shut by the time it fills most of the screen.
    dive: (host) => {
      const height = window.innerHeight;
      return (host.getBoundingClientRect().top - height * 0.2) / (height * 0.7);
    },
    onSmash(at, power) {
      if (!clip.current) stage.current?.show(scene, at, power);
    },
    onFrame: () => clip.current?.frame(),
  });

  useEffect(() => {
    setCanFilm(clipType() !== null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer));
      clip.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (built.current === words) return;
    const timer = window.setTimeout(() => {
      built.current = words;
      stage.current?.show(words ? ownFact(words, "") : waiting);
      if (still.current) {
        stage.current?.settle();
        stage.current?.draw(0);
      }
    }, TYPING_MS);
    return () => window.clearTimeout(timer);
  }, [words, stage, still]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (!clip.current && !still.current) stage.current?.show(scene, [0, 0.2], 1.2);
  }

  function record() {
    const wall = stage.current;
    if (!wall || !canvas.current || !words) return;
    const started = startClip(canvas.current, `${words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}-in-blocks`, [
      nameWall.clipCaption,
      nameWall.clipSite,
    ]);
    if (!started) {
      setFilm("failed");
      return;
    }
    clip.current = started;
    setFile(null);
    setFilm("filming");
    wall.point(null);
    wall.show(scene, [0, 0.2], 1.1);
    timers.current = [
      window.setTimeout(() => stage.current?.show(ending, [0.1, 0.15], 1.5), CLIP_SMASH_MS),
      window.setTimeout(() => {
        clip.current = null;
        started.finish().then(
          (video) => {
            setFile(video);
            setFilm("idle");
          },
          () => setFilm("failed"),
        );
        stage.current?.show(scene);
      }, CLIP_END_MS),
    ];
  }

  async function passOn() {
    if (!file) return;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  const filming = film === "filming";
  return (
    <section
      ref={view}
      id="your-name"
      className={`name-wall${drawn ? " is-live" : ""}${filming ? " is-filming" : ""}`}
      aria-labelledby="your-name-title"
    >
      <canvas ref={canvas} className="opening-stage" aria-hidden="true" />
      <div ref={panel} className="opening-panel">
        <div className="portfolio-container name-panel">
          <h2 id="your-name-title">{nameWall.title}</h2>
          <form onSubmit={submit}>
            <label className="sr-only" htmlFor="own-words">
              Your name
            </label>
            <input
              id="own-words"
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                setFile(null);
                setFilm("idle");
              }}
              maxLength={WORDS_LIMIT}
              disabled={filming}
              placeholder="Type a name"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="go"
            />
            <button type="submit" className="button-primary" disabled={filming}>
              Smash it
            </button>
          </form>
          <div className="name-actions">
            {words && !filming && (
              <ShareButton label="Send it to them" title={words} text={nameWall.shareText} url={wordsLink(words)} />
            )}
            {words && canFilm && !file && (
              <button type="button" className="share-button" onClick={record} disabled={filming}>
                <Video size={16} aria-hidden="true" />
                {filming ? "Filming…" : film === "failed" ? "Couldn’t film it. Try again" : "Make a video"}
              </button>
            )}
            {file && (
              <button type="button" className="share-button" onClick={passOn}>
                {"canShare" in navigator && navigator.canShare({ files: [file] }) ? (
                  <Share2 size={16} aria-hidden="true" />
                ) : (
                  <Download size={16} aria-hidden="true" />
                )}
                Save or post the video
              </button>
            )}
            <p role="status">
              {refused
                ? "That one won’t build. Try another."
                : filming
                  ? "Eight seconds. Keep this on screen."
                  : words
                    ? ""
                    : "Yours, your team’s, or somebody who needs cheering up."}
            </p>
            <SoundButton />
          </div>
        </div>
      </div>
    </section>
  );
}
