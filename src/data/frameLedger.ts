import { xrStressLabResults } from "./xrStressLabResults";

/** Plain-language names for the two captures behind each recorded comparison. */
const captures: Record<string, { title: string; before: string; after: string }> = {
  "overdraw-stress-toggle": {
    title: "Stacking transparent layers",
    before: "Baseline scene",
    after: "40 layers of overdraw",
  },
  "msaa-cost-edge-density": {
    title: "Smoothing dense edges",
    before: "MSAA off",
    after: "MSAA 4×",
  },
  "msaa-overdraw-interaction": {
    title: "Doing both at once",
    before: "MSAA 4×",
    after: "MSAA 4× and 40 layers",
  },
  "instancing-vs-non-instancing": {
    title: "Instancing 10,000 cubes",
    before: "Separate draws",
    after: "Instanced",
  },
};

export interface LedgerCapture {
  label: string;
  cpu: number;
  gpu: number;
}

export const frameLedger = xrStressLabResults.flatMap((result) => {
  const names = captures[result.id];
  if (!names || result.stressCpu === null || result.stressGpu === null) return [];
  const rows: LedgerCapture[] = [
    { label: names.before, cpu: result.baselineCpu, gpu: result.baselineGpu },
    { label: names.after, cpu: result.stressCpu, gpu: result.stressGpu },
  ];
  return [{ id: result.id, title: names.title, href: result.labPath ?? "/game-labs", rows }];
});

export const refreshRates = [60, 72, 90, 120];
