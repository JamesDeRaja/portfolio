import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import ts from "typescript";

const source = await readFile(
  new URL("../src/data/hiring.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext },
});
const { hiringProfile } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const result = spawnSync(
  process.env.PORTFOLIO_PYTHON || "python3",
  [new URL("./render_hiring_resume.py", import.meta.url).pathname],
  { input: JSON.stringify(hiringProfile), encoding: "utf8" },
);
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
