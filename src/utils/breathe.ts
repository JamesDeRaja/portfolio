/** Lets a frame or two through between heavy steps, so setting a scene up never holds up the page. */
export const breathe = () => new Promise<void>((resolve) => window.setTimeout(resolve, 30));
