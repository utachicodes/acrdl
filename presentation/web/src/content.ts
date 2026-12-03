/**
 * Single source of truth for the deck.
 *
 * Every piece of slide text and every reported number lives here. Component
 * files only render this data. To update results, edit the tables below:
 *  - main/per-subset/ablation/bootstrap rows come from the interim run
 *    `results/underspec_entropy_check/summary.md` (the `results/final/`
 *    directory was empty when this deck was built).
 *  - wording numbers are FINAL, from `results/wording_full/summary.json`.
 */

export type Layout = "landing" | "thesis" | "text" | "split" | "table" | "flow" | "cards" | "closing";

export interface Bullet {
  label?: string;
  text: string;
}

export interface Column {
  heading: string;
  kicker?: string;
  bullets?: Bullet[];
  code?: string;
  caption?: string;
}

export interface TableData {
  columns: string[];
  rows: string[][];
  /** Zero-based row indices to emphasise. */
  highlight?: number[];
  /** Zero-based column indices that should be rendered with tabular numerals. */
  numeric?: number[];
  /** Plain-language definition shown on hover for each column header. */
  hints?: (string | undefined)[];
}

export interface Stage {
  number: string;
  title: string;
  body: string;
  tags: string[];
}

export interface Card {
  tag: string;
  title: string;
  body: string;
}

export interface Callout {
  label: string;
  text: string;
  tone?: "accent" | "warn" | "danger";
}

export interface Closing {
  points: string[];
  repo: string;
  commands: string[];
}

export interface Slide {
  id: string;
  eyebrow: string;
  title: string;
  layout: Layout;
  badge?: string;
  lead?: string;
  bullets?: Bullet[];
  columns?: [Column, Column];
  table?: TableData;
  stages?: Stage[];
  cards?: Card[];
  callout?: Callout;
  footer?: string;
  closing?: Closing;
}

const REPO = "github.com/utachicodes/acrdl";

export const deck = {
  title: "Automated Code Review and Program Repair System Using Deep Learning",
  subtitle: "Ambiguity-aware assessment of LLM-generated patches",
  author: "Abdoullah Ndao",
  course: "CS 4212 · Deep Learning & Neural Networks · Final project · December 2026",
  repo: REPO,
};

/**
 * Narrative order: LANDING → IDEA → PROBLEM → RESEARCH QUESTIONS → APPROACH →
 * SYSTEM → EVIDENCE & MODEL → DATA & LABELS → EXPERIMENTS → RESULTS →
 * LIMITATIONS → CONCLUSION + REPRODUCIBILITY.
 */
export const slides: Slide[] = [
  {
    id: "landing",
    eyebrow: "CS 4212 · Final project · December 2026",
    title: "Automated Code Review and Program Repair System Using Deep Learning",
    layout: "landing",
    lead: "",
  },
  {
    id: "idea",
    eyebrow: "The idea",
    title: "LLM patches can pass the tests yet be wrong - or expose a silent spec. We build a three-way reviewer that tells the two apart.",
    layout: "thesis",
    lead: "One verdict per plausible patch: accept it, reject it, or abstain and show the input where the specification is silent.",
    cards: [
      { tag: "ACCEPT", title: "CORRECT", body: "Matches intended behaviour" },
      { tag: "REJECT", title: "OVERFITTING", body: "Passes tests, breaks behaviour" },
      { tag: "ABSTAIN", title: "SPEC-AMBIGUOUS", body: "Spec does not decide - witness input reported" },
    ],
    footer: `Abdoullah Ndao · CS 4212 Deep Learning & Neural Networks · Final project · December 2026 · ${REPO}`,
  },

  {
    id: "problem",
    eyebrow: "01 · The problem",
    title: "A green test suite hides two different failures",
    layout: "split",
    lead: "Both patches below make the failing case pass. Only one is a legitimate answer to the task.",
    columns: [
      {
        heading: "Overfitting",
        kicker: "wrong, but plausible",
        code:
          "def average(numbers):\n" +
          "    if numbers == [1, 2]:       # visible test\n" +
          "        return 1.5\n" +
          "    if numbers == [3, 4, 5]:    # visible test\n" +
          "        return 4.0\n" +
          "    return 0.0                  # every other input",
        bullets: [
          { text: "A test-only reviewer accepts this patch. The failing case passes, but intended behaviour is gone." },
        ],
        caption: "Both visible tests pass. Every other list returns 0.0.",
      },
      {
        heading: "Underspecification",
        kicker: "no single correct answer",
        code:
          "def average(numbers):\n" +
          '    """Return the arithmetic mean of a list."""\n' +
          "    if not numbers:\n" +
          "        return 0.0\n" +
          "    return sum(numbers) / len(numbers)",
        bullets: [
          { text: "average([]): 0.0, None, or ValueError? The docstring does not say." },
          { text: "This patch silently picks one. Tests cannot choose between readings." },
        ],
        caption: "The verdict should be spec-ambiguous, with [] reported as the witness input.",
      },
    ],
    footer: "A November 2026 study of coding agents on SWE-Gym found that about a quarter of test-passing patches are wrong (report §2). Prior patch-correctness work addresses only the first failure mode.",
  },

  {
    id: "related-work",
    eyebrow: "Related work",
    title: "Where this sits in prior work",
    layout: "text",
    lead: "Most prior work predicts a binary label (correct vs overfitting). This project adds a third class for spec ambiguity and isolates it.",
    bullets: [
      { label: "Patch correctness", text: "PATCH-SIM (Xiong et al. 2018, execution traces), ODS (static features), APPT (fine-tuned encoder on the diff), Crex (execution-trace embeddings), Invalidator (invariants + learned classifier), Prism 2025 (differential static analysis), RePaCA (reasoning LLM). All binary." },
      { label: "Agreement among candidates", text: "xTestCluster groups patches by outputs on generated tests; PatchFusion 2026 picks patches by candidate agreement. Neither separates a wrong patch from a silent spec." },
      { label: "Ambiguity", text: "SpecFix (ASE 2025) and ClarifyGPT cluster sampled programs to detect ambiguous tasks for code generation and repair the description; they do not judge a patch. Abstain and Validate 2025 abstains. Code-MUE / semantic entropy measures behaviour uncertainty." },
      { label: "Rewording", text: "ReCode (Wang et al. 2022, arXiv:2212.10264) applies meaning-preserving transforms to measure robustness. We reuse the transforms with the opposite question and add a per-input false-alarm guarantee." },
      { label: "Why it matters", text: "Stack Overflow 2026: 83% use AI tools, only 6.6% trust AI on important decisions. Veracode 2026: ~44% of AI code tasks produced known vulnerabilities. Nov 2026: ~25% of test-passing patches are wrong." },
    ],
    footer: "Report §2 and §6: every baseline above is reimplemented on identical data (same train/test split); see report/references.",
  },

  {
    id: "research-questions",
    eyebrow: "02 · Research questions",
    title: "Five questions, one three-way verdict",
    layout: "cards",
    lead: "The reviewer predicts CORRECT, OVERFITTING or SPEC-AMBIGUOUS for every plausible patch - without a developer reference fix.",
    cards: [
      {
        tag: "RQ1",
        title: "Fewer overfitting patches",
        body: "Does fusing code with execution evidence accept fewer overfitting patches than test-only acceptance, at comparable correct-patch recall?",
      },
      {
        tag: "RQ2",
        title: "Ambiguity vs. overfitting",
        body: "Can it separate a silent specification from a wrong patch better than the rule “any disagreement means ambiguous”?",
      },
      {
        tag: "RQ3",
        title: "Which evidence matters",
        body: "Code, execution features, cluster structure, or contrastive training - what actually carries the signal?",
      },
      {
        tag: "RQ4",
        title: "Transfer",
        body: "Does it hold on bugs the generator cannot have memorised (mutated MBPP+) and on a different benchmark (QuixBugs)?",
      },
      {
        tag: "RQ5",
        title: "Wording dependence",
        body: "Do meaning-preserving rewordings of the bug report localise the inputs on which the specification is silent, better than disagreement alone?",
      },
    ],
  },

  {
    id: "contributions",
    eyebrow: "My contributions",
    title: "What this project adds",
    layout: "text",
    bullets: [
      { label: "Three-way formulation", text: "CORRECT / OVERFITTING / SPEC-AMBIGUOUS for LLM-generated repairs, without a developer reference fix." },
      { label: "Automatic labels", text: "Hidden EvalPlus tests separate correct from overfitting; controlled underspecification gives exact ground truth for where the spec is silent. No manual labelling." },
      { label: "Controlled ambiguity", text: "Guard removal + silent-edge variants; automatic spec reduction; manual review removes 12/162 invalid variants." },
      { label: "Wording intervention", text: "Meaning-preserving rewordings (syntax-tree reprint, parameter renaming, sentence reordering) with a per-input permutation false-alarm guarantee." },
      { label: "Neural reviewer", text: "Frozen code encoder + execution evidence + cluster-attention, cross-fitting calibration, contrastive loss, compared to reimplemented baselines." },
      { label: "Pipeline + package", text: "Complete laptop-scale pipeline released as the `acrdl` package; Next.js presentation and testing platform." },
    ],
    footer: "And an honest empirical result: on this data the cheap disagreement rule matches or beats the learned reviewer; the wording test is negative.",
  },

  {
    id: "approach",
    eyebrow: "03 · Approach",
    title: "Judge the patch, not just the test result",
    layout: "cards",
    lead: "Four moves turn a plausible patch into a calibrated verdict.",
    cards: [
      {
        tag: "01",
        title: "Run the candidates",
        body: "Execute the buggy program and every plausible patch on visible tests plus generated inputs. Behaviour, not syntax, is the evidence.",
      },
      {
        tag: "02",
        title: "Find the clusters",
        body: "Group candidates with identical outputs. Disagreement on edge inputs is a clue - it can mean a wrong patch or a silent spec.",
      },
      {
        tag: "03",
        title: "Learn three verdicts",
        body: "Fuse code, execution features and cluster structure into CORRECT / OVERFITTING / AMBIGUOUS; abstain with a witness input.",
      },
      {
        tag: "04",
        title: "Label without annotators",
        body: "Hidden EvalPlus tests identify overfitting; controlled underspecification identifies where the spec is silent.",
      },
    ],
    footer: "The contribution is the separation of a wrong patch from a silent specification - prior work treats disagreement as one phenomenon.",
  },

  {
    id: "architecture",
    eyebrow: "04 · System",
    title: "Four stages; only the last one is trained",
    layout: "flow",
    lead: "The pipeline runs end to end on an Apple M3 Pro laptop. Generated code executes in a separate, resource-limited process.",
    stages: [
      {
        number: "1",
        title: "Patch generation",
        body: "Qwen2.5-Coder-1.5B-Instruct samples 10 candidate repairs per bug (temperature 0.8, at most 384 new tokens).",
        tags: ["10 candidates", "~45 s / bug", "mps backend"],
      },
      {
        number: "2",
        title: "Plausibility filter",
        body: "Keep only candidates that pass every visible test - the same gate a normal repair system would use.",
        tags: ["visible tests"],
      },
      {
        number: "3",
        title: "Evidence",
        body: "Sandbox execution of the buggy program and every candidate on visible plus ~100 fuzzed inputs; differential matrix, behaviour clusters, static smells, optional symbolic check.",
        tags: ["30-dim vector", "6-dim / cluster"],
      },
      {
        number: "4",
        title: "Neural reviewer",
        body: "Frozen UniXcoder code encoder + evidence MLP + cluster Transformer → gated fusion → three-way softmax.",
        tags: ["CORRECT", "OVERFITTING", "AMBIGUOUS"],
      },
    ],
    footer: "Decision: accept only above a validated threshold; on AMBIGUOUS, abstain and report the input where candidates disagree.",
  },

  {
    id: "evidence",
    eyebrow: "05 · Evidence",
    title: "Execution evidence, not just the diff",
    layout: "split",
    lead: "A 30-dimensional vector per patch, plus a feature row for each behavioural cluster.",
    columns: [
      {
        heading: "What the vector encodes",
        kicker: "four groups",
        bullets: [
          { label: "Dynamic", text: "Fixes the failing tests; preserves buggy behaviour where candidates agree; share of changed outputs and how many fall on edge inputs; error and timeout rates." },
          { label: "Clusters", text: "Behavioural equivalence classes: cluster size, entropy, share of disagreement on edge inputs. Each cluster gets a 6-dimensional feature row." },
          { label: "Static", text: "Hard-coded test literals, special-cased equality checks, removed guards, broad except handlers." },
          { label: "Symbolic", text: "Optional divergence search; “unknown” when the solver is unavailable." },
        ],
      },
      {
        heading: "Differential behaviour matrix",
        kicker: "value / error signatures",
        code:
          "inputs        x1   x2   x3   ...   xk\n" +
          "buggy         A    B    C    ...   A\n" +
          "candidate 0   A    B    D    ...   A\n" +
          "candidate 1   A    B    C    ...   E\n" +
          "candidate 2   A    X    C    ...   A",
        caption: "Identical rows form a behavioural cluster. The patch's own cluster becomes one token, comparable with the alternatives on the same inputs.",
      },
    ],
    footer: "Inputs: visible tests + type-guided fuzzing. Every candidate runs against the buggy program and against the other candidates.",
  },

  {
    id: "model",
    eyebrow: "06 · Model",
    title: "A frozen code encoder, two learned branches, gated fusion",
    layout: "text",
    lead: "Three views of the same patch are combined; a contrastive term forces the model to explain differences between candidates of one bug.",
    bullets: [
      { label: "Code", text: "UniXcoder (125M) encodes spec, buggy function and diff; mean-pooled final layer c (768-d). Frozen and cached on the laptop; top-four-layer fine-tuning supported." },
      { label: "Evidence", text: "A two-layer MLP maps the 30-dimensional evidence vector to e." },
      { label: "Clusters", text: "Each behaviour cluster is a token (6-d row). A two-layer Transformer without positional encoding contextualises them - order is meaningless. Output at the patch's cluster is k." },
      { label: "Fusion", text: "Gated fusion of c, e and k feeds a linear layer with a three-way softmax." },
      { label: "Training", text: "Class-weighted cross-entropy plus supervised contrastive loss over candidates of the same bug; batches keep a bug's candidates together." },
    ],
    callout: {
      label: "Objective",
      text: "L = L_CE + 0.1 × L_SupCon  -  same-label patches of a bug are pulled together, different-label ones pushed apart.",
      tone: "accent",
    },
  },

  {
    id: "labelling",
    eyebrow: "07 · Data & labels",
    title: "Labels from hidden tests and edited specifications",
    layout: "text",
    lead: "No patch is labelled by hand. Ground truth comes from EvalPlus hidden tests and controlled underspecification.",
    bullets: [
      { label: "Rule 1", text: "Fails any hidden test → OVERFITTING." },
      { label: "Rule 2", text: "Passes every hidden test → CORRECT, unless Rule 3 applies." },
      { label: "Rule 3", text: "On inputs where the spec is known to be silent, hidden-test-passing candidates split into two or more behaviours → AMBIGUOUS." },
      { label: "Guard removal", text: "Delete one edge-case guard from a correct solution with the docstring sentences, examples and tests it governed. A crash becomes “must return normally”, with no value required." },
      { label: "Silent edges", text: "For bugs without a suitable guard, make the spec silent on one input class and keep the original bug; disagreement is observed, not guaranteed." },
      { label: "Manual review", text: "12 of 162 variants excluded with recorded reasons; 150 kept - 8 guard-removal and 142 silent-edge." },
    ],
    footer: "Hidden expected values are kept only if the reference solution reproduces them in our sandbox. Splits: 70/15/15 by problem, stratified by rare labels.",
  },

  {
    id: "datasets",
    eyebrow: "08 · Data & labels",
    title: "Four sets, including an out-of-distribution check",
    layout: "table",
    badge: "FINAL COUNTS",
    lead: "All data prepared by `acrdl prepare-data`.",
    table: {
      columns: ["Set", "Bugs", "Visible / problem", "Hidden / problem", "Origin"],
      rows: [
        ["HumanEvalFix (HumanEvalPack, Python)", "147 (+1 excluded)", "7.0", "755.9 (HumanEval+)", "human-written"],
        ["MBPP+ with injected bugs", "372", "3.1", "106.9 (MBPP+)", "AST mutation, unseen by any LLM"],
        ["Ambiguous variants", "162 (150 kept)", "as source", "as source", "controlled underspecification"],
        ["QuixBugs (out of distribution)", "28 of 31", "3", "7.7", "classic algorithm bugs"],
      ],
      numeric: [1, 2, 3],
      hints: [
        "Dataset and how its bugs were obtained",
        "Bugs that contributed candidate patches",
        "Visible tests available per bug",
        "Hidden tests used to label patches as correct or overfitting",
        "Where the bugs came from",
      ],
    },
    footer: "These patches are the inputs to the execution-evidence stage that feeds the architecture above; features are listed in the Evidence slide. 6,083 labelled plausible patches total (5,453 correct / 478 overfitting / 152 ambiguous); 6,060 after removing 23 documented exclusions. 147 rather than 148 HumanEvalFix bugs contribute patches: HumanEval/129#hef produced NaN logits on the Apple GPU in both float16 and bfloat16 and was excluded.",
  },

  {
    id: "setup",
    eyebrow: "09 · Experiments",
    title: "Baselines reimplemented on exactly the same data",
    layout: "split",
    lead: "Fairness argument: identical training data, calibration data and test bugs for every method.",
    columns: [
      {
        heading: "Baselines",
        kicker: "six rules",
        bullets: [
          { label: "Tests only", text: "Accept every plausible patch." },
          { label: "Disagreement", text: "Ambiguous if candidates split; majority cluster correct." },
          { label: "Semantic entropy", text: "Entropy of behaviour-cluster sizes." },
          { label: "PATCH-SIM", text: "Reject deviation from buggy behaviour on stable inputs." },
          { label: "Static + GBDT", text: "ODS/Prism-style classifier on evidence, no code." },
          { label: "LLM as judge", text: "Same 1.5B model gives a one-word three-way verdict." },
        ],
      },
      {
        heading: "Protocol & metrics",
        kicker: "three seeds",
        bullets: [
          { text: "Three seeds, each with its own stratified split. Mean ± sd." },
          { text: "Paired bootstrap over problems, 2,000 resamples, full model versus each baseline." },
          { text: "Macro-F1; false-accept rate; correct-patch recall; abstention precision and recall; AUROC; expected calibration error." },
          { text: "Per subset: HumanEvalFix, MBPP+ mutants, each ambiguous-variant kind, QuixBugs." },
        ],
      },
    ],
    callout: {
      label: "Honest reimplementation",
      text: "PATCH-SIM/ODS/Prism target Java, Invalidator needs a reference fix, SpecFix/Code-MUE need a paid API. Each core signal is reimplemented here on identical Python data.",
    },
  },

  {
    id: "thresholds",
    eyebrow: "10 · Experiments",
    title: "A lesson on decision thresholds",
    layout: "text",
    lead: "The first full run exposed a calibration problem, not an architecture problem.",
    bullets: [
      { text: "Validation held only 3–10 overfitting or ambiguous patches. The abstain threshold landed at 0.02–0.10 and the accept threshold at 0.94–1.0." },
      { text: "Consequence: a seed-to-seed macro-F1 spread of ±0.20, driven by thresholds rather than learning." },
      { text: "Fix: five models on problem-level folds of train + validation; temperature and both thresholds fitted on their out-of-fold predictions. A threshold is fitted only when its class has at least 10 out-of-fold examples." },
      { text: "The final model trains on all of train + validation. Seed spread falls to ±0.06." },
      { text: "Every variant is also reported with plain argmax decisions - the fair comparison, because the baselines also decide by argmax." },
    ],
    callout: {
      label: "Two operating views",
      text: "Calibrated thresholds show safety; argmax shows comparability. The zero-false-accept point costs about 40% of correct patches on the ambiguous-variant set.",
      tone: "warn",
    },
    footer: "Report §6b. Acceptance threshold targets a 5% false-accept rate.",
  },

  {
    id: "reading-key",
    eyebrow: "Results · reading key",
    title: "What every reported number means",
    layout: "table",
    badge: "READING KEY",
    lead: "All results use 6,060 labelled plausible patches from held-out test bugs. “±” is standard deviation over three independently seeded runs; a 95% CI is a bootstrap interval over problems.",
    table: {
      columns: ["Metric", "What it measures", "Read it as"],
      rows: [
        ["Macro-F1", "Mean F1 across CORRECT, OVERFITTING and SPEC-AMBIGUOUS; balances precision and recall in each class.", "higher is better"],
        ["False accept", "Share of OVERFITTING patches wrongly accepted as correct - the safety risk.", "lower is safer"],
        ["Correct recall", "Share of truly CORRECT patches that the reviewer accepts - the usefulness cost.", "higher is better"],
        ["Abstain P / R", "Precision / recall of the SPEC-AMBIGUOUS verdict, i.e. the abstention.", "higher is better"],
        ["AUROC", "How well a score ranks silent-input cases, without choosing a threshold.", "0.5 is chance"],
        ["Δ macro-F1 / p", "Full model minus baseline; negative Δ with small p means the baseline wins.", "sign matters"],
        ["6,060 patches", "Plausible test-passing candidate repairs remaining after documented exclusions.", "context"],
      ],
    },
    callout: {
      label: "Why these metrics",
      text: "Accuracy would be misleading: most patches are CORRECT, so accepting everything scores well while accepting every overfitting patch. Macro-F1 and false accept expose that failure.",
      tone: "accent",
    },
    footer: "False accept and correct recall are always read together: a safe reviewer that rejects everything is not useful. Full definitions in report §7.",
  },

  {
    id: "main-results",
    eyebrow: "11 · Results",
    title: "Main comparison on the test split",
    layout: "table",
    badge: "FINAL · 6,060 patches",
    lead: "Mean ± standard deviation over three seeds. Calibrated full model uses cross-fitted thresholds; @argmax uses plain argmax. Encoder: hf-frozen.",
    table: {
      columns: ["Method", "Macro-F1", "False accept", "Correct recall", "Abstain P", "Abstain R"],
      rows: [
        ["baseline: tests_only", "0.317 ± 0.003", "1.000 ± 0.000", "1.000 ± 0.000", "0.000 ± 0.000", "0.000 ± 0.000"],
        ["baseline: disagreement", "0.533 ± 0.065", "0.501 ± 0.118", "0.861 ± 0.024", "0.226 ± 0.142", "0.675 ± 0.323"],
        ["baseline: semantic_entropy", "0.432 ± 0.014", "0.501 ± 0.118", "0.932 ± 0.014", "0.000 ± 0.000", "0.000 ± 0.000"],
        ["baseline: patch_sim", "0.380 ± 0.017", "0.857 ± 0.017", "0.979 ± 0.010", "0.000 ± 0.000", "0.000 ± 0.000"],
        ["baseline: static_gbdt", "0.337 ± 0.014", "0.966 ± 0.026", "0.994 ± 0.002", "0.000 ± 0.000", "0.000 ± 0.000"],
        ["baseline: llm_judge", "0.197 ± 0.023", "0.182 ± 0.088", "0.314 ± 0.049", "0.000 ± 0.000", "0.000 ± 0.000"],
        ["model: full", "0.113 ± 0.053", "0.027 ± 0.023", "0.092 ± 0.067", "0.038 ± 0.034", "0.324 ± 0.232"],
        ["model: full @argmax", "0.419 ± 0.030", "0.605 ± 0.055", "0.937 ± 0.041", "0.000 ± 0.000", "0.000 ± 0.000"],
      ],
      highlight: [1, 6, 7],
      numeric: [1, 2, 3, 4, 5],
      hints: [
        "A baseline rule or variant of the learned reviewer",
        "Mean F1 over the three verdict classes - higher is better",
        "Overfitting patches accepted as correct - lower is safer",
        "Correct patches the method accepts - higher is better",
        "Precision of the SPEC-AMBIGUOUS verdict - higher is better",
        "Recall of the SPEC-AMBIGUOUS verdict - higher is better",
      ],
    },
    footer: "Source: results/final/summary.md and results/final_judge/summary.md (3 seeds, mean ± sd). Main table shown without accuracy; see report §7.",
    callout: {
      label: "Reading",
      text: "The disagreement rule is the strongest baseline on macro-F1 (0.533 vs 0.113, p < 0.001). The model's conservative operating point accepts only 2.7% of overfitting patches but keeps only 9.2% of correct ones.",
      tone: "warn",
    },
  },

  {
    id: "per-subset",
    eyebrow: "12 · Results",
    title: "Per-subset results: where ambiguity is real",
    layout: "table",
    badge: "FINAL",
    lead: "Macro-F1 by subset. “Candidates disagree” is the slice where at least two behaviours were observed. Transfer: model @argmax on MBPP+ mutants 0.634, HumanEvalFix 0.569 (RQ4).",
    table: {
      columns: ["Method", "Guard removal", "Silent edge", "Candidates disagree"],
      rows: [
        ["baseline: tests_only", "1.000", "0.311 ± 0.008", "0.285 ± 0.009"],
        ["baseline: disagreement", "1.000", "0.554 ± 0.104", "0.441 ± 0.062"],
        ["baseline: semantic_entropy", "1.000", "0.385 ± 0.010", "0.390 ± 0.008"],
        ["baseline: static_gbdt", "1.000", "0.310 ± 0.008", "0.314 ± 0.023"],
        ["model: full", "0.000", "0.108 ± 0.071", "0.115 ± 0.041"],
        ["model: full @argmax", "1.000", "0.388 ± 0.042", "0.346 ± 0.049"],
      ],
      highlight: [1, 5],
      numeric: [1, 2, 3],
      hints: [
        "Baseline rule or variant of the reviewer",
        "F1 on guard-removal variants, where ambiguity is guaranteed",
        "F1 on silent-edge variants, where ambiguity is only observed",
        "F1 on inputs where at least two candidate patches disagree",
      ],
    },
    footer: "Guard-removal F1 of 1.000 is largely a construction artifact: ambiguity is guaranteed there. Silent-edge variants and the disagreeing slice are the informative comparisons. Source: results/final/summary.md.",
    callout: {
      label: "RQ2",
      text: "The learned reviewer does not beat the disagreement rule on the disagreement slice (0.346 vs 0.441). Separating a silent spec from a wrong patch is not demonstrated.",
      tone: "warn",
    },
  },

  {
    id: "ablations",
    eyebrow: "13 · Results",
    title: "Ablations: what carries the signal",
    layout: "table",
    badge: "FINAL",
    lead: "Argmax decisions on the test split, so every variant is directly comparable with the baselines.",
    table: {
      columns: ["Variant", "Macro-F1", "False accept", "Correct recall"],
      rows: [
        ["full @argmax", "0.419 ± 0.030", "0.605 ± 0.055", "0.937 ± 0.041"],
        ["code_only @argmax", "0.352 ± 0.010", "0.848 ± 0.041", "0.935 ± 0.012"],
        ["no_code @argmax", "0.417 ± 0.017", "0.607 ± 0.082", "0.940 ± 0.027"],
        ["no_evidence @argmax", "0.360 ± 0.023", "0.828 ± 0.148", "0.956 ± 0.025"],
        ["no_clusters @argmax", "0.404 ± 0.031", "0.646 ± 0.037", "0.932 ± 0.046"],
        ["no_contrastive @argmax", "0.403 ± 0.026", "0.567 ± 0.247", "0.927 ± 0.047"],
      ],
      highlight: [0],
      numeric: [1, 2, 3],
      hints: [
        "Full model with one component removed - compare with the first row",
        "Mean F1 over the three verdict classes - higher is better",
        "Overfitting patches accepted as correct - lower is safer",
        "Correct patches accepted - higher is better",
      ],
    },
    footer: "The code encoder alone is the weakest variant. The report's reading: execution evidence, not the code encoder alone, carries most of the signal. Source: results/final/summary.md.",
    callout: {
      label: "RQ3",
      text: "Removing the evidence branch costs the most macro-F1 (0.419 → 0.360); removing clusters costs least (0.419 → 0.404). The code branch alone is never enough (0.352).",
    },
  },

  {
    id: "bootstrap",
    eyebrow: "14 · Results",
    title: "The reviewer is not shown to beat the rule",
    layout: "table",
    badge: "FINAL",
    lead: "Paired bootstrap over problems, 2,000 resamples, first seed. Positive Δ favours the full model.",
    table: {
      columns: ["Full model − baseline", "Δ macro-F1", "95% CI", "p"],
      rows: [
        ["tests_only", "−0.142", "[−0.384, −0.047]", "0.001"],
        ["disagreement", "−0.416", "[−0.530, −0.215]", "< 0.001"],
        ["semantic_entropy", "−0.252", "[−0.571, −0.149]", "< 0.001"],
        ["patch_sim", "−0.181", "[−0.450, −0.074]", "< 0.001"],
        ["static_gbdt", "−0.141", "[−0.351, −0.046]", "0.001"],
        ["llm_judge", "+0.000", "[−0.167, +0.089]", "0.920"],
      ],
      numeric: [1, 3],
      hints: [
        "Baseline compared with the full model",
        "Full model minus baseline macro-F1 - negative means the baseline wins",
        "Bootstrap interval for the difference - intervals excluding zero are reliable",
        "Chance of seeing this difference if there were no real difference",
      ],
    },
    footer: "Every difference is significant and negative; LLM-as-judge is a coin flip vs the full model. Source: results/final/summary.md, results/final_judge/summary.md.",
    callout: {
      label: "What the model offers",
      text: "Operating behaviour, not headline F1: at the conservative threshold it accepts 2.7% of overfitting patches (vs 50% for disagreement). The cost is keeping only 9.2% of correct patches.",
      tone: "accent",
    },
  },

  {
    id: "wording",
    eyebrow: "15 · RQ5",
    title: "The wording intervention: a negative result",
    layout: "text",
    badge: "FINAL · NEGATIVE RESULT",
    lead: "Meaning-preserving rewordings cannot change what is correct on a determined input. We tested whether dependence between behaviour and wording localises inputs where the spec is silent.",
    bullets: [
      { text: "129 bugs · 4,253 inputs · 389 silent · 3,864 determined. Only 148 inputs had any candidate disagreement; 41 of those were silent." },
      { text: "Three rewordings - syntax-tree reprint (144 bugs), parameter renaming (88), sentence reordering (37) - applied to the 150 reviewed ambiguous variants and 50 HumanEvalFix controls with identical generator settings." },
    ],
    table: {
      columns: ["Signal (AUROC on disagreeing inputs)", "Value"],
      rows: [
        ["Disagreement", "0.656"],
        ["Semantic entropy", "0.663"],
        ["Wording mutual information", "0.375"],
        ["Wording 1 − p", "0.496"],
      ],
      numeric: [1],
      highlight: [2, 3],
      hints: [
        "Signal used to locate inputs where the specification is silent",
        "AUROC: 0.5 is chance, 1.0 is perfect separation",
      ],
    },
    footer: "Permutation test at α = 0.05: false-alarm rate on determined inputs 0.000; power on silent inputs 0.005 (0.049 on silent inputs with disagreement). Per rewording w1 / w2 / w3: false alarm 0.000 / 0.000 / 0.000; power on silent-with-disagreement 0.053 / 0.000 / 0.000. Source: results/wording_full/summary.json.",
    callout: {
      label: "RQ5 verdict",
      text: "Negative. Wording dependence is at or below chance at identifying silent inputs, and candidates almost never disagree where the docstring is silent. Type annotations and conventions appear to be a hidden spec that paraphrase does not remove.",
      tone: "danger",
    },
  },

  {
    id: "limitations",
    eyebrow: "16 · Limitations",
    title: "What this study does not establish",
    layout: "text",
    lead: "The results are a laptop-scale study on single-function Python bugs, not a claim about repository-level repair.",
    bullets: [
      { label: "Small generator", text: "Patches come from a 1.5B model. Larger models overfit differently and may disagree less." },
      { label: "Synthetic ambiguity", text: "Controlled underspecification is a stand-in. Silent-edge labels are noisier than guard-removal labels." },
      { label: "Spec reduction", text: "12 variants were excluded after manual review; borderline negative-input cases remain (prime_num, is_perfect_square)." },
      { label: "Observed ambiguity", text: "A bug counts as ambiguous only if sampled candidates happen to disagree; some ambiguous bugs are labelled correct." },
      { label: "Scope", text: "HumanEval is likely in the generator's training data - mutated MBPP+ is reported separately. Repository-level repair is out of scope." },
      { label: "Results", text: "Sandbox isolation covers time and memory, not file system or network. Ambiguity is only what sampled candidates happen to disagree on; the wording result is negative." },
    ],
  },

  {
    id: "not-done",
    eyebrow: "17 · Honesty",
    title: "What couldn't be done in time",
    layout: "text",
    lead: "Time-boxed on a laptop; reported so the reader knows the boundary of the evidence.",
    bullets: [
      { label: "Central win not shown", text: "The learned reviewer does not beat the disagreement rule on macro-F1. Reported as the result, not hidden." },
      { label: "Temperature-1.0 pass", text: "scripts/run_diverse_sampling.sh is provided (20 candidates, T=1.0) but was not run; not in the final numbers." },
      { label: "Original tools", text: "SpecFix / PATCH-SIM / ODS / Prism / APPT / Invalidator / RePaCA cannot run on this Python data; cores reimplemented on identical data instead." },
      { label: "QuixBugs overfitting", text: "Only 9 overfitting patches; transfer is reported but not claimed." },
      { label: "Bug-level guarantee", text: "Wording test is per-input; pooled Fisher p-values are anti-conservative." },
      { label: "One excluded bug", text: "HumanEval/129#hef produces NaN logits on Apple Silicon in fp16 and bf16; documented in data/skip_generation.tsv." },
      { label: "Progress PDF/Word", text: "The Nov-25 progress snapshot is not rebuilt with final numbers; the complete final report is report/report.md." },
    ],
    callout: {
      label: "Still solid",
      text: "All generation finished; data, labels, splits, code, results and honest interpretation are complete, tested and reproducible.",
      tone: "accent",
    },
  },

  {
    id: "conclusion",
    eyebrow: "18 · Conclusion",
    title: "A safe reviewer, and an honest mixed result",
    layout: "closing",
    lead: "Three verdicts for a plausible patch, with no developer fix required.",
    closing: {
      points: [
        "A three-way reviewer (CORRECT / OVERFITTING / SPEC-AMBIGUOUS) is feasible, with labels from hidden tests and controlled underspecification.",
        "The simple disagreement rule is a strong baseline (macro-F1 0.533 vs 0.113). The reviewer's advantage is safety: 2.7% false accepts vs 50% at the conservative threshold, at a large cost in correct-patch recall.",
        "Execution evidence, not the code encoder alone, carries most of the signal; the ablations are suggestive, not decisive.",
        "The wording intervention is a negative result: paraphrase does not localise silent inputs.",
        "On small models the cheap rule is more effective.",
      ],
      repo: REPO,
      commands: [
        "pip install -r requirements.txt",
        "python code.py",
      ],
    },
    footer: `Abdoullah Ndao · CS 4212 Deep Learning & Neural Networks · December 2026 · ${REPO}`,
  },
];
