import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { copyText } from "../utils/copyText";

/**
 * Opens the device's share sheet where there is one, and copies the text and
 * link everywhere else. An image is attached when the device accepts files.
 */
export default function ShareButton({
  label = "Share",
  title,
  text,
  url,
  image,
}: {
  label?: string;
  title: string;
  text: string;
  url: string;
  image?: () => Promise<File | null>;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        const file = await image?.();
        const files = file ? [file] : undefined;
        await navigator.share(
          files && navigator.canShare?.({ files }) ? { title, text: `${text} ${url}`, files } : { title, text, url },
        );
        return;
      } catch (error) {
        // Closing the share sheet is a choice, not a failure.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    setStatus((await copyText(`${text} ${url}`)) ? "copied" : "failed");
  }

  const Icon = status === "copied" ? Check : Share2;
  return (
    <button type="button" className="share-button" onClick={share}>
      <Icon size={16} aria-hidden="true" />
      <span aria-live="polite">
        {status === "copied" ? "Link copied" : status === "failed" ? "Couldn’t copy" : label}
      </span>
    </button>
  );
}
