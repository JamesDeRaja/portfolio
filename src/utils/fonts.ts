const arrived = new Set<string>();
/** Changes whenever another typeface turns up, so anything measured before can be measured again. */
export const typefacesReady = () => arrived.size;

/** Resolves once the site's typeface can be drawn on a canvas, or after `patience` milliseconds. */
export function typeface(font: string, patience: number): Promise<void> {
  const arrive = async () => {
    const sheet = document.querySelector<HTMLLinkElement>("link[data-fonts]");
    if (sheet && sheet.media !== "all")
      await new Promise((resolve) => {
        sheet.addEventListener("load", resolve, { once: true });
        sheet.addEventListener("error", resolve, { once: true });
      });
    await document.fonts?.load(font);
    arrived.add(font);
  };
  return Promise.race([
    arrive().catch(() => undefined),
    new Promise<void>((resolve) => window.setTimeout(resolve, patience)),
  ]);
}
