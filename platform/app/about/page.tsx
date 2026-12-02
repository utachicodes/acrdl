import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About" };

const ARCHITECTURE = [
  {
    number: "01",
    title: "Patch generator",
    body: "Qwen2.5-Coder-1.5B-Instruct samples repair candidates from the specification, buggy function and failing tests in plain words (10 candidates, temperature 0.8).",
  },
  {
    number: "02",
    title: "Plausibility filter",
    body: "Candidates that fail any visible test are discarded before the reviewer sees them.",
  },
  {
    number: "03",
    title: "Evidence collection",
    body: "Each plausible candidate, the buggy program and the other candidates run in an isolated process on visible and fuzzed inputs. Their outputs give dynamic features, behaviour clusters and static overfitting smells.",
  },
  {
    number: "04",
    title: "Neural reviewer",
    body: "A frozen UniXcoder code encoder, an evidence MLP and a cluster-attention branch are fused into a three-way verdict: correct, overfitting or spec-ambiguous. Temperature scaling and validation-fitted thresholds set the operating point.",
  },
];

const DATASETS = [
  {
    set: "HumanEvalFix",
    bugs: "148 of 164",
    visible: "7.0",
    hidden: "755.9 (HumanEval+)",
    origin: "human-written",
  },
  {
    set: "MBPP+ with injected bugs",
    bugs: "372",
    visible: "3.1",
    hidden: "106.9 (MBPP+)",
    origin: "AST mutation, unseen by the generator",
  },
  {
    set: "Ambiguous variants",
    bugs: "162 produced, 150 kept",
    visible: "as source problem",
    hidden: "as source problem",
    origin: "controlled underspecification",
  },
  {
    set: "QuixBugs (out of distribution)",
    bugs: "28 of 31",
    visible: "3",
    hidden: "7.7",
    origin: "classic algorithm bugs",
  },
];

const RESEARCH_QUESTIONS = [
  {
    id: "RQ1",
    question:
      "Does a reviewer that fuses code and execution evidence accept fewer overfitting patches than test-only acceptance, at a comparable rate of keeping correct patches?",
  },
  {
    id: "RQ2",
    question:
      "Can it separate spec ambiguity from wrong patches when candidates disagree, better than a rule that treats any disagreement as ambiguity?",
  },
  {
    id: "RQ3",
    question: "Which evidence matters most (code, execution features, cluster structure, contrastive training)?",
  },
  {
    id: "RQ4",
    question:
      "Does the reviewer transfer to bugs the generator cannot have memorised (mutated MBPP+) and to a different benchmark (QuixBugs)?",
  },
  {
    id: "RQ5",
    question:
      "Does the dependence between a candidate's behaviour and meaning-preserving rewordings of the bug report localise inputs on which the specification is silent, better than disagreement alone?",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="hero hero-compact">
        <div className="eyebrow">System overview</div>
        <h1>About acrdl</h1>
        <p className="hero-lead">
          A research prototype for ambiguity-aware assessment of LLM-generated patches.
          The reviewer separates two reasons a patch can be suspicious: it passes the
          visible tests while breaking intended behaviour, or the specification simply
          does not decide what the intended behaviour is.
        </p>
        <a
          className="primary-button inline-button"
          href="https://github.com/utachicodes/acrdl"
          target="_blank"
          rel="noreferrer"
        >
          View the repository on GitHub ↗
        </a>
      </section>

      <section className="card">
        <h2 className="section-title">Architecture</h2>
        <ol className="architecture-list">
          {ARCHITECTURE.map((step) => (
            <li key={step.number}>
              <span className="step-number">{step.number}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="fine-print">
          Only the last stage is trained. Labels come automatically from hidden EvalPlus
          tests and from controlled underspecification, so no manual patch labelling is needed.
        </p>
      </section>

      <section className="card">
        <h2 className="section-title">Data and labels</h2>
        <p className="small muted">
          Counts below are those reported in <code>report/report.md</code>. A patch that
          fails hidden tests is overfitting; one that passes them is correct unless the
          specification is known to be silent and hidden-test-passing candidates split
          into several behaviours, in which case it is ambiguous.
        </p>
        <div className="table-scroll">
          <table className="data-table about-table">
            <thead>
              <tr>
                <th scope="col">Set</th>
                <th scope="col">Bugs</th>
                <th scope="col">Visible tests / problem</th>
                <th scope="col">Hidden tests / problem</th>
                <th scope="col">Origin</th>
              </tr>
            </thead>
            <tbody>
              {DATASETS.map((dataset) => (
                <tr key={dataset.set}>
                  <td>{dataset.set}</td>
                  <td>{dataset.bugs}</td>
                  <td>{dataset.visible}</td>
                  <td>{dataset.hidden}</td>
                  <td>{dataset.origin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">Research questions</h2>
        <dl className="rq-list">
          {RESEARCH_QUESTIONS.map((item) => (
            <div key={item.id}>
              <dt>{item.id}</dt>
              <dd>{item.question}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card about-links">
        <h2 className="section-title">Explore the project</h2>
        <div className="link-grid">
          <a href="https://github.com/utachicodes/acrdl" target="_blank" rel="noreferrer">
            <strong>Source code ↗</strong>
            <span>acrdl package, configs, scripts and tests</span>
          </a>
          <Link href="/results">
            <strong>Benchmark results →</strong>
            <span>The parsed main comparison table</span>
          </Link>
          <Link href="/">
            <strong>Run a review →</strong>
            <span>Execute the offline toy demo in your browser</span>
          </Link>
        </div>
      </section>
    </>
  );
}
