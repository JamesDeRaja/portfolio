/// <reference types="vite/client" />

/** The types cover this entry point only under "react-dom/server". */
declare module "react-dom/server.browser" {
  export { renderToReadableStream } from "react-dom/server";
}

/** What src/loading/start.ts leaves on screen for the real opening to take over. */
interface Window {
  /** Not in every browser yet, nor in the types. */
  navigation?: { currentEntry: { index: number } | null };
  /** Called by the page itself, as soon as the opening is there. */
  startLoadingPixels?: () => void;
  loadingPixels?: {
    /** Brings the loading pixels to these blocks, and resolves once they are there. */
    meet: (places: Float32Array) => Promise<void>;
    leave: () => void;
  };
}
