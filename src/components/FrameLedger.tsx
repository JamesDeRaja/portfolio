import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { frameLedger, refreshRates } from "../data/frameLedger";

const AXIS_MS = 22;

/** Recorded captures against a frame budget the reader can change. */
export default function FrameLedger() {
  const [rate, setRate] = useState(60);
  const budget = 1000 / rate;
  const captures = frameLedger.flatMap((entry) => entry.rows);
  const passing = captures.filter((row) => Math.max(row.cpu, row.gpu) <= budget).length;
  return (
    <div className="ledger">
      <div className="ledger-controls">
        <div className="mode-switch" role="group" aria-label="Target refresh rate">
          {refreshRates.map((value) => (
            <button key={value} type="button" aria-pressed={rate === value} onClick={() => setRate(value)}>
              {value} Hz
            </button>
          ))}
        </div>
        <p aria-live="polite">
          At {rate} Hz a frame has <strong>{budget.toFixed(1)} ms</strong>. {passing} of{" "}
          {captures.length} captures make it.
        </p>
      </div>
      <div className="ledger-rows">
        {frameLedger.map((entry) => (
          <div className="ledger-entry" key={entry.id}>
            <h3>
              <Link to={entry.href}>
                {entry.title}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </h3>
            <ul>
              {entry.rows.map((row) => {
                const ms = Math.max(row.cpu, row.gpu);
                const over = ms > budget;
                return (
                  <li key={row.label} className={over ? "is-over" : undefined}>
                    <span>{row.label}</span>
                    <span className="ledger-track">
                      <i
                        className="ledger-bar"
                        style={{ clipPath: `inset(0 ${100 - (ms / AXIS_MS) * 100}% 0 0)` }}
                      />
                      <i className="ledger-budget" style={{ left: `${(budget / AXIS_MS) * 100}%` }} />
                    </span>
                    <span className="ledger-value">
                      {ms.toFixed(2)} ms <small>{over ? "over budget" : "in budget"}</small>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="ledger-note">
        Each bar is the slower of the CPU and GPU times in a recorded Unity capture. Test hardware is
        not documented in the published notes.
      </p>
    </div>
  );
}
