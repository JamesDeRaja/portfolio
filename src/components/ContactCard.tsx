import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { hiringProfile } from "../data/hiring";
import { copyText } from "../utils/copyText";
import { swapInPixels } from "../utils/pixelSwap";

/**
 * Ways to get in touch, under the header. A mail link alone does nothing on a computer without a
 * mail app, so the address is always there to read and to copy.
 */
export default function ContactCard({ card, from, onClose }: { card: RefObject<HTMLDivElement>; from: [number, number]; onClose: () => void }) {
  const copy = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [start] = useState(from);

  useLayoutEffect(() => {
    if (card.current) swapInPixels(card.current, () => undefined, { from: start, arriving: true });
    copy.current?.focus({ preventScroll: true });
  }, [card, start]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const onPress = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest(".contact-card-frame, [data-opens-contact]")) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [onClose]);
  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  const Icon = status === "copied" ? Check : Copy;
  return (
    <div className="contact-card-frame">
      <div ref={card} className="contact-card" id="contact-card" role="dialog" aria-label="Contact James De Raja">
        <p className="contact-card-title">Let’s talk.</p>
        <p className="contact-card-address">{hiringProfile.email}</p>
        <button
          ref={copy}
          type="button"
          className="button-primary"
          onClick={async () => setStatus((await copyText(hiringProfile.email)) ? "copied" : "failed")}
        >
          <span aria-live="polite">
            {status === "copied" ? "Copied" : status === "failed" ? "Couldn’t copy" : "Copy address"}
          </span>
          <Icon size={16} aria-hidden="true" />
        </button>
        <ul>
          {hiringProfile.contactOptions.map(({ label, href }) => (
            <li key={label}>
              <a href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
                {label}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
