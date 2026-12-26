import { StrictMode } from "react";
import { renderToReadableStream } from "react-dom/server.browser";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { ThemeProvider } from "./contexts/ThemeContext";
import { splitPageAt } from "./routes";

/** Renders one route to finished HTML. Used at build time by scripts/prerender.mjs. */
export async function render(path: string): Promise<{ html: string; head: string; source?: string }> {
  const context: { helmet?: HelmetServerState } = {};
  let failure: unknown;
  const stream = await renderToReadableStream(
    <StrictMode>
      <HelmetProvider context={context}>
        <StaticRouter location={path}>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </StaticRouter>
      </HelmetProvider>
    </StrictMode>,
    {
      // Keep lazy pages inline, in reading order, instead of streamed in later.
      progressiveChunkSize: Number.POSITIVE_INFINITY,
      onError: (error) => {
        failure = error;
      },
    },
  );
  await stream.allReady;
  const html = await new Response(stream).text();
  if (failure) throw failure;
  const { helmet } = context;
  if (!helmet) throw new Error(`No page metadata rendered for ${path}`);
  const head = [helmet.title, helmet.meta, helmet.link, helmet.script]
    .map((tag) => tag.toString())
    .join("\n    ");
  return { html, head, source: splitPageAt(path)?.source };
}
