"use client";

import { useState } from "react";
import { TOY_TASKS } from "@/lib/tasks";
import type { DemoResponse } from "@/lib/demo-parser";
import type { ParsedBug, ParsedPatch, Verdict } from "@/lib/demo-parser";

type Method = "tests_only" | "disagreement" | "llm_judge" | "general_judge";

const METHODS: Array<{ id: Method; label: string; note: string }> = [
  { id: "tests_only", label: "Tests only", note: "Accepts every patch that passes the visible tests." },
  { id: "disagreement", label: "Disagreement rule", note: "Calls a bug ambiguous when candidates split into behaviours, and rejects patches that disagree with the consensus." },
  { id: "llm_judge", label: "Code model judge, 1.5B", note: "Qwen2.5-Coder-1.5B-Instruct reads the spec, buggy code and patch, then answers CORRECT, OVERFITTING or AMBIGUOUS." },
  { id: "general_judge", label: "General model judge, 1.5B", note: "Qwen2.5-1.5B-Instruct, same size and family but not code-specialised. Comparing the two isolates the effect of code pretraining." },
];

function isOverfitting(p: ParsedPatch): boolean {
  const agree = p.agreement ?? 1;
  const smell = (p.hardcodedLiteral ?? 0) > 0;
  return 1 - agree > 0.05 || (smell && agree < 1);
}

function otherVerdict(method: Method, patch: ParsedPatch, bug: ParsedBug): Verdict {
  if (!patch.plausible) return "FILTERED";
  if (method === "tests_only") return "CORRECT";
  if (isOverfitting(patch)) return "OVERFITTING";
  const clusters = new Set(
    bug.patches.filter((p) => p.plausible && !isOverfitting(p)).map((p) => p.cluster),
  );
  return clusters.size >= 2 ? "AMBIGUOUS" : "CORRECT";
}

function badge(v: Verdict) {
  if (v === "CORRECT") return "verdict verdict-correct";
  if (v === "OVERFITTING") return "verdict verdict-overfitting";
  if (v === "AMBIGUOUS") return "verdict verdict-ambiguous";
  return "verdict verdict-filtered";
}

export default function CompareReview() {
  const [task, setTask] = useState<string>(TOY_TASKS[0].id);
  const [method, setMethod] = useState<Method>("disagreement");
  const [data, setData] = useState<DemoResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [judgeVerdicts, setJudgeVerdicts] = useState<Record<string, string>>({});
  const [judgeSource, setJudgeSource] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    setData(null);
    setJudgeVerdicts({});
    setJudgeSource(null);
    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message || `HTTP ${response.status}`);
      setData(payload as DemoResponse);
      if (method === "llm_judge" || method === "general_judge") {
        const jr = await fetch("/api/judge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ task, model: method === "general_judge" ? "general" : "code" }),
        });
        const jp = await jr.json();
        if (!jr.ok) throw new Error(jp?.message || `Judge HTTP ${jr.status}`);
        setJudgeVerdicts(jp.verdicts as Record<string, string>);
        setJudgeSource(jp.source as string);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The comparison could not be run.");
    } finally {
      setLoading(false);
    }
  }

  const rows = data
    ? data.bugs.flatMap((bug) =>
        bug.patches.map((patch) => ({
          bug: bug.taskId,
          patch: patch.id,
          acrdl: patch.verdict,
          other: (method === "llm_judge" || method === "general_judge")
            ? (judgeVerdicts[patch.id] as Verdict) ?? "UNKNOWN"
            : otherVerdict(method, patch, bug),
          agreement: patch.agreement,
          cluster: patch.cluster,
        })),
      )
    : [];
  const differences = rows.filter((r) => r.acrdl !== r.other).length;
  const chosen = METHODS.find((m) => m.id === method) ?? METHODS[0];

  return (
    <>
      <section className="hero">
        <div className="eyebrow">Comparison workspace</div>
        <h1>Compare two reviewers</h1>
        <p className="hero-lead">
          Run the allowlisted toy bug through acrdl and a second rule on the same candidates.
          Both verdicts are computed from the same real output, so you can see exactly where the
          methods disagree.
        </p>
      </section>

      <section className="card run-card">
        <h2 className="section-title">Choose a run</h2>
        <div className="run-controls">
          <div className="field">
            <label htmlFor="cmp-task">Toy task</label>
            <select id="cmp-task" value={task} onChange={(e) => setTask(e.target.value)} disabled={loading}>
              {TOY_TASKS.map((t) => <option key={t.id} value={t.id}>{t.id} ({t.entryPoint}())</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cmp-method">Second method</label>
            <select id="cmp-method" value={method} onChange={(e) => setMethod(e.target.value as Method)} disabled={loading}>
              {METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <button type="button" className="primary-button" onClick={run} disabled={loading}>
            {loading ? "Running" : "Run comparison"}
          </button>
        </div>
        <p className="fine-print">{chosen.note}</p>
      </section>

      {error ? <div className="notice notice-error" role="alert"><strong>The comparison failed.</strong><span>{error}</span></div> : null}

      {data ? (
        <section className="card">
          <div className="card-head">
            <h2 className="section-title">Verdicts side by side</h2>
            <p className="small muted">
              {rows.length} patches, {differences} disagreements with {chosen.label.toLowerCase()}.
              {judgeSource ? ` Judge source: ${judgeSource}.` : null}
            </p>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr><th>Bug</th><th>Patch</th><th>acrdl</th><th>{chosen.label}</th><th>Agreement</th><th>Cluster</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.patch}-${i}`}>
                    <td><code>{r.bug}</code></td>
                    <td><code>{r.patch}</code></td>
                    <td><span className={badge(r.acrdl)}>{r.acrdl}</span></td>
                    <td><span className={badge(r.other)}>{r.other}</span></td>
                    <td>{r.agreement === null ? "n/a" : r.agreement.toFixed(2)}</td>
                    <td>{r.cluster === null ? "n/a" : r.cluster}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="card interpretation">
        <h2 className="section-title">Comparing against other tools</h2>
        <ul className="interpretation-list">
          <li>
            <strong>What works here.</strong> The rules above are computed from the same evidence
            acrdl reads, so the comparison is exact and reproducible on a laptop.
          </li>
          <li>
            <strong>Closed models.</strong> A hosted model needs an API key and a server-side
            adapter. This deployment has no key, so it cannot call one. Add an adapter with your
            own credentials if you want that comparison.
          </li>
          <li>
            <strong>Open-source tools.</strong> They can run in the same sandbox as acrdl if you
            install them, then produce a verdict per patch in the same table.
          </li>
          <li>
            <strong>Full benchmark.</strong> The Results page lists all six baselines, including
            the semantic-entropy rule and the LLM-as-judge verdicts from the final experiment.
          </li>
        </ul>
      </section>
    </>
  );
}
