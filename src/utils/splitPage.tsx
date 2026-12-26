import { lazy, useState, type ComponentType } from "react";

/** A page open for longer than this may be older than the site, and ask for files that are gone. */
const STALE_MS = 10_000;

/**
 * A page whose code is downloaded only when it is needed. Once `load` has finished it renders at
 * once, like any other component, so a page that arrived as finished HTML is taken over in one go.
 * `source` lets prerender.mjs ask for the same file early.
 */
export function splitPage(source: string, get: () => Promise<{ default: ComponentType }>) {
  let ready: ComponentType | undefined;
  const load = () =>
    get().then((module) => {
      ready = module.default;
      return module;
    });
  const Later = lazy(() =>
    load().catch((error: unknown) => {
      if (performance.now() < STALE_MS) throw error;
      window.location.reload();
      return new Promise<never>(() => undefined);
    }),
  );
  const Page = () => {
    const [Known] = useState(() => ready ?? Later);
    return <Known />;
  };
  return Object.assign(Page, { load, source });
}

export type SplitPage = ReturnType<typeof splitPage>;
