"use client";

import { useState } from "react";
import type { DemoResponse, ParsedBug, Verdict } from "@/lib/demo-parser";
import { TOY_TASKS } from "@/lib/tasks";

type Status = "idle" | "loading" | "success" | "error";

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const label =
    verdict === "UNKNOWN"
      ? "Unknown"
      : verdict.charAt(0) + verdict.slice(1).toLowerCase();
  return <span className={`badge badge-${verdict.toLowerCase()}`}>{label}</span>;
}

function DisplayNumber({ value }: { value: number | null }) {
  return <>{value === null ? <span className="muted">—</span> : value.toFixed(2)}</>;
}

function BugReport({ bug }: { bug: ParsedBug }) {
  return (
    <section className="report-card" key={`${bug.taskId}-${bug.bugId}`}>
      <div className="report-head">
        <div>
          <h3 className="report-title">
            <code>{bug.taskId}</code>
            <span className="report-bug-id">{bug.bugId}</span>
          </h3>
          {bug.underspecified && (
            <p className="report-note">
              Controlled underspecification: an edge-case clause was removed from this spec.
            </p>
          )}
        </div>
        <div className="report-metrics">
          <span><strong>{bug.candidates}</strong> candidates</span>
          <span><strong>{bug.plausible}</strong> plausible</span>
          <span><strong>{bug.inputsExecuted}</strong> inputs executed</span>
          <span><strong>{bug.behaviourClusters}</strong> behaviour clusters</span>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table patch-table">
          <thead>
            <tr>
              <th scope="col">Patch</th>
              <th scope="col">Plausible</th>
              <th scope="col" title="Preservation of the buggy program's behaviour on stable inputs">Preserve</th>
              <th scope="col" title="Agreement with the candidates' consensus">Agree</th>
              <th scope="col">Cluster</th>
              <th scope="col" title="Number of hard-coded test literals in the patch">Test literal</th>
              <th scope="col">Verdict</th>
            </tr>
          </thead>
          <tbody>
            {bug.patches.map((patch) => (
              <tr key={patch.id}>
                <td><code>{patch.id}</code></td>
                <td>{patch.plausible ? "yes" : "no"}</td>
                <td><DisplayNumber value={patch.preservation} /></td>
                <td><DisplayNumber value={patch.agreement} /></td>
                <td>{patch.cluster === null ? <span className="muted">—</span> : patch.cluster}</td>
                <td>{patch.hardcodedLiteral === null ? <span className="muted">—</span> : patch.hardcodedLiteral}</td>
                <td><VerdictBadge verdict={patch.verdict} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {bug.ambiguityWitnesses.length > 0 && (
        <div className="witnesses">
          <h4>Where the specification is silent</h4>
          <p className="small muted">
            The candidates split into these behaviour groups on the same input.
          </p>
          {bug.ambiguityWitnesses.map((witness, index) => (
            <div className="witness" key={`${bug.bugId}-witness-${index}`}>
              <code className="witness-input">input {witness.input}</code>
              <ul className="witness-groups">
                {witness.groups.map((group, groupIndex) => (
                  <li key={`${group.signature}-${groupIndex}`}>
                    <code className="witness-signature">{group.signature}</code>
                    <span className="muted">← {group.patches.join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function RunReview() {
  const [task, setTask] = useState<string>(TOY_TASKS[0].id);
  const [status, setStatus] = useState<Status>("idle");
  const [data, setData] = useState<DemoResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = TOY_TASKS.find((item) => item.id === task) ?? TOY_TASKS[0];

  async function runDemo() {
    setStatus("loading");
    setData(null);
    setError(null);
    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.message || `The request failed (HTTP ${response.status}).`);
      }
      setData(payload as DemoResponse);
      setStatus("success");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The demo could not be run.");
      setStatus("error");
    }
  }

  return (
    <>
      <section className="hero">
        <div className="eyebrow">Interactive demo · acrdl offline reviewer</div>
        <h1>Run a review</h1>
        <p className="hero-lead">
          Pick a toy bug and see <code>acrdl</code>&apos;s reviewer judge each scripted repair
          candidate: correct, overfitting or spec-ambiguous. This is the project&apos;s own
          reviewer output on a fixed allowlisted set of toy tasks — nothing is invented.
          It runs the real <code>acrdl demo</code> in a time-limited subprocess where a backend
          is available; on this hosted copy it shows real output captured on a machine where
          acrdl runs (labelled below).
        </p>
        <div className="hero-tags">
          <span>Offline toy benchmark</span>
          <span>Scripted candidates</span>
          <span>Disagreement-rule predictor</span>
        </div>
      </section>

      <section className="card run-card" aria-labelledby="run-heading">
        <h2 id="run-heading" className="section-title">Configure the run</h2>
        <div className="run-controls">
          <div className="field">
            <label htmlFor="task-select">Toy task</label>
            <select
              id="task-select"
              value={task}
              onChange={(event) => setTask(event.target.value)}
              disabled={status === "loading"}
            >
              {TOY_TASKS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} — {item.entryPoint}()
                </option>
              ))}
            </select>
            <p className="field-hint">
              {selected.summary}
              {selected.note ? ` ${selected.note}` : ""}
            </p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={runDemo}
            disabled={status === "loading"}
          >
            {status === "loading" ? (
              <><span className="spinner" aria-hidden="true" /> Running…</>
            ) : (
              "Run review →"
            )}
          </button>
        </div>
        <p className="fine-print">
          The task id is checked against a fixed allowlist before anything runs. When a backend
          is present it runs <code>acrdl --config configs/mac.yaml demo --task {task} --fuzz 120</code>;
          no user text is passed to a shell.
        </p>
      </section>

      {status === "error" && (
        <div className="notice notice-error" role="alert">
          <strong>The review could not be completed.</strong>
          <span>{error}</span>
        </div>
      )}

      {status === "loading" && (
        <div className="notice notice-info" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          Executing the demo and collecting execution evidence…
        </div>
      )}

      {status === "success" && data && (
        <div className="results-stack">
          {(data as { source?: string }).source === "captured-reference" && (
            <div className="notice notice-info" role="note">
              <strong>Real output, not live execution.</strong>
              <span>acrdl can&apos;t run in this hosted sandbox, so this is real output captured on a machine where acrdl runs. Run <code>python code.py</code> or the local app for live testing.</span>
            </div>
          )}
          <section className="card" aria-labelledby="verdict-summary-heading">
            <div className="card-head">
              <div>
                <h2 id="verdict-summary-heading" className="section-title">Verdict summary</h2>
                <p className="small muted">
                  {data.taskId} · {data.fuzzInputs} fuzzed inputs per bug · wall time{" "}
                  {(data.elapsedMs / 1000).toFixed(1)} s
                </p>
              </div>
              <span className="status-pill">Completed</span>
            </div>

            <div className="stat-grid">
              <div className="stat-card stat-correct">
                <span className="stat-label">Correct</span>
                <strong>{data.summary.CORRECT}</strong>
              </div>
              <div className="stat-card stat-overfitting">
                <span className="stat-label">Overfitting</span>
                <strong>{data.summary.OVERFITTING}</strong>
              </div>
              <div className="stat-card stat-ambiguous">
                <span className="stat-label">Spec-ambiguous</span>
                <strong>{data.summary.AMBIGUOUS}</strong>
              </div>
            </div>

            <div className="verdict-legend">
              <div><VerdictBadge verdict="CORRECT" /><span>Passes hidden tests and follows the spec.</span></div>
              <div><VerdictBadge verdict="OVERFITTING" /><span>Passes visible tests but breaks intended behaviour.</span></div>
              <div><VerdictBadge verdict="AMBIGUOUS" /><span>The spec does not decide between disagreeing behaviours; ask the developer.</span></div>
              <div><VerdictBadge verdict="FILTERED" /><span>Failed a visible test, so it never reaches the reviewer.</span></div>
            </div>
          </section>

          {data.bugs.map((bug) => <BugReport bug={bug} key={`${bug.taskId}-${bug.bugId}`} />)}

          <details className="raw-output">
            <summary>Raw CLI output</summary>
            <pre>{data.rawOutput}</pre>
          </details>

          {data.stderr && (
            <details className="raw-output">
              <summary>Process warnings (stderr)</summary>
              <pre>{data.stderr}</pre>
            </details>
          )}
        </div>
      )}
    </>
  );
}
