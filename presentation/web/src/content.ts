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

export type Tone = "good" | "bad" | "warn" | "accent" | "muted";

export interface Stat {
  value: string;
  label: string;
  tone?: Tone;
}

export interface BarRow {
  label: string;
  value: number;
  sd?: number;
  tone?: Tone;
  /** Optional text shown instead of the formatted value. */
  display?: string;
}

export interface BarsChart {
  kind: "bars";
  title: string;
  caption?: string;
  domain: [number, number];
  rows: BarRow[];
  /** Vertical reference line, e.g. chance level. */
  ref?: { value: number; label: string };
}

export interface ScatterPoint {
  label: string;
  x: number;
  y: number;
  tone?: Tone;
  /** Label placement relative to the dot. */
  place?: "r" | "l" | "t" | "b" | "tl" | "bl";
}

export interface ScatterChart {
  kind: "scatter";
  title: string;
  caption?: string;
  xLabel: string;
  yLabel: string;
  points: ScatterPoint[];
}

export interface ForestRow {
  label: string;
  est: number;
  lo: number;
  hi: number;
  p: string;
}

export interface ForestChart {
  kind: "forest";
  title: string;
  caption?: string;
  domain: [number, number];
  rows: ForestRow[];
}

export interface SplitBarSegment {
  label: string;
  value: number;
  tone: Tone;
}

export interface StackChart {
  kind: "stack";
  title: string;
  caption?: string;
  segments: SplitBarSegment[];
}

export interface ArchBranch {
  input: string;
  op: string;
  out: string;
}

export interface ArchChart {
  kind: "arch";
  title: string;
  branches: ArchBranch[];
  fusion: string;
  head: string;
  verdicts: string[];
}

export type Chart = BarsChart | ScatterChart | ForestChart | StackChart | ArchChart;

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
  /** "grid" renders labelled bullets as a card grid instead of rows. */
  style?: "grid";
  /** Larger type for slides with only a little content. */
  roomy?: boolean;
  /** Big-number tiles shown under the lead. */
  stats?: Stat[];
  /** Parts of the slide to leave off the web version (they stay in the data for PowerPoint export). */
  hide?: ("bullets" | "table")[];
  /** When present, the web deck draws these; the table is hidden if listed in `hide`; the table stays for PowerPoint export. */
  charts?: Chart[];
  /** Long-form detail shown in the notes drawer (press N). Kept out of the slide face. */
  notes?: string;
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
 * Narrative order: LANDING to IDEA to PROBLEM to RESEARCH QUESTIONS to APPROACH
 * SYSTEM to EVIDENCE & MODEL to DATA & LABELS to EXPERIMENTS to RESULTS
 * LIMITATIONS to CONCLUSION + REPRODUCIBILITY.
 */
const baseSlides: Slide[] = [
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
    title: "Passing the tests is not the same as being right. I built a reviewer that tells you which patches to trust.",
    layout: "thesis",
    lead: "Every patch that survives the tests gets one of three verdicts: accept it, reject it, or \"I honestly cannot tell, and here is the input that confuses me.\"",
    cards: [
      { tag: "ACCEPT", title: "CORRECT", body: "Does what the task actually meant" },
      { tag: "REJECT", title: "OVERFITTING", body: "Passes the tests, breaks everything else" },
      { tag: "ABSTAIN", title: "SPEC-AMBIGUOUS", body: "The spec does not decide, so I show the input that proves it" },
    ],
    footer: `Abdoullah Ndao · CS 4212 Deep Learning & Neural Networks · Final project · December 2026 · ${REPO}`,
  },

  {
    id: "problem",
    eyebrow: "01 · The problem",
    title: "A green test suite can lie to your face, in two different ways",
    layout: "split",
    lead: "Both patches below turn the red test green. Neither deserves a gold star, but for very different reasons.",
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
          { text: "A reviewer that only reads test results waves this through. It is basically a lookup table wearing a function costume." },
        ],
        caption: "Both visible tests pass. Every other list gets 0.0.",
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
          { text: "What should average([]) return? 0.0, None, or an error? The docstring shrugs." },
          { text: "This patch quietly picks one answer. The tests cannot tell you whether it picked right." },
        ],
        caption: "The right verdict is spec-ambiguous, with [] as the input that exposes it.",
      },
    ],
    footer: "About a quarter of test-passing agent patches are wrong (Nov 2026, SWE-Gym). Prior work addresses only the first failure mode.",
    notes: "A November 2026 study of coding agents on SWE-Gym found that about a quarter of test-passing patches are wrong (report section 2). Prior patch-correctness work addresses only the first failure mode: overfitting. Nobody separates it from a silent specification.",
  },

  {
    id: "related-work",
    eyebrow: "Related work",
    title: "Where this fits in the literature",
    layout: "text",
    lead: "Almost everyone before me predicts two labels: correct or overfitting. I add a third, for when the task itself is unclear.",
    bullets: [
      { label: "Patch correctness", text: "PATCH-SIM (Xiong et al. 2018, execution traces), ODS (static features), APPT (fine-tuned encoder on the diff), Crex (execution-trace embeddings), Invalidator (invariants + learned classifier), Prism 2025 (differential static analysis), RePaCA (reasoning LLM). All binary." },
      { label: "Agreement among candidates", text: "xTestCluster groups patches by outputs on generated tests; PatchFusion 2026 picks patches by candidate agreement. Neither separates a wrong patch from a silent spec." },
      { label: "Ambiguity", text: "SpecFix (ASE 2025) and ClarifyGPT cluster sampled programs to detect ambiguous tasks for code generation and repair the description; they do not judge a patch. Abstain and Validate 2025 abstains. Code-MUE / semantic entropy measures behaviour uncertainty." },
      { label: "Rewording", text: "ReCode (Wang et al. 2022, arXiv:2212.10264) applies meaning-preserving transforms to measure robustness. We reuse the transforms with the opposite question and add a per-input false-alarm guarantee." },
      { label: "Why it matters", text: "Stack Overflow 2026: 83% use AI tools, but only 6.6% trust AI on important decisions. Veracode 2026: about 44% of AI code tasks produced known vulnerabilities. Nov 2026: about 25% of test-passing patches are wrong. People are right to be nervous." },
    ],
    footer: "Every baseline above is reimplemented on identical data (same train/test split). Report sections 2 and 6.",
  },

  {
    id: "research-questions",
    eyebrow: "02 · Research questions",
    title: "Five questions I wanted answered",
    layout: "cards",
    lead: "One verdict per plausible patch (CORRECT, OVERFITTING or SPEC-AMBIGUOUS), and no developer-written fix to peek at.",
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
        body: "Code, execution features, cluster structure or contrastive training: which one is actually doing the work?",
      },
      {
        tag: "RQ4",
        title: "Transfer",
        body: "Does it hold on bugs the generator cannot have memorised (mutated MBPP+) and on a different benchmark (QuixBugs)?",
      },
      {
        tag: "RQ5",
        title: "Wording dependence",
        body: "If I reword the bug report without changing its meaning, does behaviour wobble exactly where the spec is silent?",
      },
    ],
  },

  {
    id: "contributions",
    eyebrow: "My contributions",
    title: "What I actually built",
    layout: "text",
    style: "grid",
    bullets: [
      { label: "Three-way formulation", text: "CORRECT / OVERFITTING / SPEC-AMBIGUOUS for LLM-generated repairs, without a developer reference fix." },
      { label: "Automatic labels", text: "Hidden EvalPlus tests separate correct from overfitting; controlled underspecification gives exact ground truth for where the spec is silent. No manual labelling." },
      { label: "Controlled ambiguity", text: "Guard removal + silent-edge variants; automatic spec reduction; manual review removes 12/162 invalid variants." },
      { label: "Wording intervention", text: "Meaning-preserving rewordings (syntax-tree reprint, parameter renaming, sentence reordering) with a per-input permutation false-alarm guarantee." },
      { label: "Neural reviewer", text: "Frozen code encoder + execution evidence + cluster-attention, cross-fitting calibration, contrastive loss, compared to reimplemented baselines." },
      { label: "Pipeline + package", text: "Complete laptop-scale pipeline released as the `acrdl` package; Next.js presentation and testing platform." },
    ],
    footer: "The honest empirical result: on this data the cheap disagreement rule beats the learned reviewer, and the wording test came back negative.",
  },

  {
    id: "approach",
    eyebrow: "03 · Approach",
    title: "How the reviewer works, in four steps",
    layout: "cards",
    lead: "Instead of trusting the green check, I look at what the patches actually do.",
    cards: [
      {
        tag: "01",
        title: "Run the candidates",
        body: "Run the buggy program and every patch that passes the tests on lots of extra inputs. What the code does matters more than how it looks.",
      },
      {
        tag: "02",
        title: "Find the clusters",
        body: "Patches that behave the same go in one group. If the groups disagree on an edge input, something is off, but I cannot yet say whether it is a wrong patch or a vague task.",
      },
      {
        tag: "03",
        title: "Learn three verdicts",
        body: "A small neural network looks at the code and everything I measured, then picks one of three verdicts. If it says ambiguous, it shows the input that caused trouble.",
      },
      {
        tag: "04",
        title: "Label without annotators",
        body: "Hidden tests catch the patches that only fooled the visible ones. The deliberately vague tasks tell me where the spec went quiet. Nobody labels anything by hand.",
      },
    ],
    footer: "The part I care about is telling a wrong patch apart from a vague task. Earlier work treats both as plain disagreement.",
  },

  {
    id: "architecture",
    eyebrow: "04 · System",
    title: "Four stages, and only the last one learns anything",
    layout: "flow",
    lead: "The whole pipeline runs on one Apple M3 Pro laptop. Generated code runs in a separate, resource-limited process, because I like my laptop.",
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
        body: "Keep only candidates that pass every visible test, the same gate a normal repair system uses.",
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
        body: "Frozen UniXcoder code encoder, evidence MLP and cluster Transformer, then gated fusion and a three-way softmax.",
        tags: ["CORRECT", "OVERFITTING", "AMBIGUOUS"],
      },
    ],
    footer: "Decision rule: accept only above a validated threshold. On AMBIGUOUS, abstain and report the input where candidates disagree.",
  },

  {
    id: "evidence",
    eyebrow: "05 · Evidence",
    title: "Run the code. Do not just read the diff.",
    layout: "split",
    lead: "Each patch gets a 30-number evidence vector, and each behaviour cluster gets its own small feature row.",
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
    title: "A frozen code encoder, two learned branches, one gate",
    layout: "text",
    hide: ["bullets"],
    charts: [
      {
        kind: "arch",
        title: "Three views of one patch, fused",
        branches: [
          { input: "spec + buggy function + diff", op: "UniXcoder, frozen (125M)", out: "c" },
          { input: "30-d evidence vector", op: "2-layer MLP", out: "e" },
          { input: "behaviour clusters (6-d tokens)", op: "2-layer Transformer, no positions", out: "k" },
        ],
        fusion: "gated fusion",
        head: "linear + softmax",
        verdicts: ["CORRECT", "OVERFITTING", "AMBIGUOUS"],
      },
    ],
    lead: "The code encoder is frozen and cached so the laptop survives. Everything after it (evidence MLP, cluster Transformer, fusion, head) is trained.",
    bullets: [
      { label: "Code", text: "UniXcoder (125M) encodes spec, buggy function and diff; mean-pooled final layer c (768-d). Frozen and cached on the laptop; top-four-layer fine-tuning supported." },
      { label: "Evidence", text: "A two-layer MLP maps the 30-dimensional evidence vector to e." },
      { label: "Clusters", text: "Each behaviour cluster is a token (6-d row). A two-layer Transformer without positional encoding contextualises them, since order is meaningless. Output at the patch's cluster is k." },
      { label: "Fusion", text: "Gated fusion of c, e and k feeds a linear layer with a three-way softmax." },
      { label: "Training", text: "Class-weighted cross-entropy plus supervised contrastive loss over candidates of the same bug; batches keep a bug's candidates together." },
    ],
    notes: "Code: UniXcoder (125M) encodes spec, buggy function and diff; mean-pooled final layer c (768-d); frozen and cached, top-four-layer fine-tuning supported. Evidence: two-layer MLP over the 30-d vector gives e. Clusters: each behaviour cluster is a 6-d token; a two-layer Transformer without positional encoding (order is meaningless) contextualises them, and the output at the patch's own cluster is k. Fusion: gated fusion of c, e, k into a linear layer with three-way softmax. Training: class-weighted cross-entropy plus supervised contrastive loss over candidates of the same bug; batches keep a bug's candidates together.",
    callout: {
      label: "Objective",
      text: "L = L_CE + 0.1 x L_SupCon. Class-weighted cross-entropy, plus a contrastive term that pulls same-label patches of one bug together and pushes different-label ones apart.",
      tone: "accent",
    },
  },

  {
    id: "labelling",
    eyebrow: "07 · Data & labels",
    title: "Labels without hiring anyone to label things",
    layout: "text",
    lead: "Not one patch was labelled by hand. Ground truth comes from EvalPlus hidden tests and deliberately underspecified tasks.",
    bullets: [
      { label: "Rule 1", text: "Fails any hidden test: OVERFITTING." },
      { label: "Rule 2", text: "Passes every hidden test: CORRECT, unless Rule 3 applies." },
      { label: "Rule 3", text: "On inputs where the spec is known to be silent, hidden-test-passing candidates split into two or more behaviours: AMBIGUOUS." },
      { label: "Guard removal", text: "Delete one edge-case guard from a correct solution with the docstring sentences, examples and tests it governed. A crash becomes “must return normally”, with no value required." },
      { label: "Silent edges", text: "For bugs without a suitable guard, make the spec silent on one input class and keep the original bug; disagreement is observed, not guaranteed." },
      { label: "Manual review", text: "I read all 162 variants and threw out 12, with reasons recorded. That leaves 150: 8 guard-removal and 142 silent-edge." },
    ],
    footer: "Hidden expected values are kept only if the reference solution reproduces them in our sandbox. Splits: 70/15/15 by problem, stratified by rare labels.",
  },

  {
    id: "datasets",
    eyebrow: "08 · Data & labels",
    title: "Four datasets, including one built to be unfamiliar",
    layout: "table",
    badge: "FINAL COUNTS",
    lead: "Four sources, all prepared automatically. Hidden tests supply the labels.",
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
    charts: [
      {
        kind: "stack",
        title: "6,060 labelled plausible patches, by class",
        caption: "Class imbalance is the point: accuracy would reward accepting everything.",
        segments: [
          { label: "CORRECT", value: 5433, tone: "good" },
          { label: "OVERFITTING", value: 477, tone: "bad" },
          { label: "AMBIGUOUS", value: 150, tone: "warn" },
        ],
      },
    ],
    footer: "All data prepared by one command: acrdl prepare-data. 147 of 148 HumanEvalFix bugs contribute patches.",
    notes: "6,083 labelled plausible patches in total (5,453 correct / 478 overfitting / 152 ambiguous); 6,060 after removing 23 documented exclusions. 147 rather than 148 HumanEvalFix bugs contribute patches: HumanEval/129#hef produced NaN logits on the Apple GPU in both float16 and bfloat16 and was excluded (data/skip_generation.tsv).",
  },

  {
    id: "setup",
    eyebrow: "09 · Experiments",
    title: "Every baseline gets the same data, no favourites",
    layout: "split",
    lead: "Identical training data, calibration data and test bugs for every method. If my model loses, it loses fairly.",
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
      label: "Why I reimplemented them",
      text: "PATCH-SIM, ODS and Prism target Java, Invalidator needs a reference fix, and SpecFix and Code-MUE need a paid API. So I rebuilt each core signal on the same Python data.",
    },
  },

  {
    id: "thresholds",
    eyebrow: "10 · Experiments",
    title: "The bug was in my thresholds, not my model",
    layout: "text",
    lead: "My first full run looked terrible. It was a calibration problem, not an architecture problem.",
    stats: [
      { value: "3 to 10", label: "overfitting or ambiguous patches in validation", tone: "warn" },
      { value: "\u00b10.20", label: "seed-to-seed macro-F1 spread before the fix", tone: "bad" },
      { value: "5 folds", label: "problem-level cross-fitting of threshold and temperature", tone: "accent" },
      { value: "\u00b10.06", label: "seed spread after the fix", tone: "good" },
    ],
    bullets: [
      { label: "Problem", text: "With so few rare-class examples the abstain threshold landed at 0.02 to 0.10 and the accept threshold at 0.94 to 1.0. The spread came from thresholds, not learning." },
      { label: "Fix", text: "Five models on problem-level folds; temperature and both thresholds fitted on out-of-fold predictions, and only when a class has at least 10 such examples." },
      { label: "Final model", text: "Trains on all of train + validation. Every variant is also reported with plain argmax, the fair comparison, since the baselines decide by argmax too." },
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
    title: "How to read the numbers, before the numbers",
    layout: "table",
    badge: "READING KEY",
    lead: "Everything uses 6,060 labelled plausible patches from held-out test bugs. The ± is the standard deviation over three seeded runs. A 95% CI is a bootstrap interval over problems.",
    table: {
      columns: ["Metric", "What it measures", "Read it as"],
      rows: [
        ["Macro-F1", "Mean F1 across CORRECT, OVERFITTING and SPEC-AMBIGUOUS; balances precision and recall in each class.", "higher is better"],
        ["False accept", "Share of OVERFITTING patches wrongly accepted as correct. This is the safety risk.", "lower is safer"],
        ["Correct recall", "Share of truly CORRECT patches the reviewer accepts. This is the usefulness cost.", "higher is better"],
        ["Abstain P / R", "Precision / recall of the SPEC-AMBIGUOUS verdict, i.e. the abstention.", "higher is better"],
        ["AUROC", "How well a score ranks silent-input cases, without choosing a threshold.", "0.5 is chance"],
        ["Δ macro-F1 / p", "Full model minus baseline; a negative delta with a small p means the baseline wins.", "sign matters"],
        ["6,060 patches", "Plausible test-passing candidate repairs remaining after documented exclusions.", "context"],
      ],
    },
    callout: {
      label: "Why these metrics",
      text: "Accuracy is a trap here. Most patches are CORRECT, so \"accept everything\" scores about 91% while waving through every overfitting patch. Macro-F1 and false accept catch that.",
      tone: "accent",
    },
    footer: "Read false accept and correct recall together. A reviewer that rejects everything is perfectly safe and perfectly useless. Definitions in report section 7.",
  },

  {
    id: "main-results",
    eyebrow: "11 · Results",
    title: "Plot twist: the boring baseline wins",
    layout: "table",
    hide: ["table"],
    badge: "FINAL · 6,060 patches",
    lead: "A one-line rule (do the patches disagree?) beat my neural network on overall score. What my model does have is caution: it almost never lets a wrong patch through.",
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
        "Mean F1 over the three verdict classes: higher is better",
        "Overfitting patches accepted as correct: lower is safer",
        "Correct patches the method accepts: higher is better",
        "Precision of the SPEC-AMBIGUOUS verdict: higher is better",
        "Recall of the SPEC-AMBIGUOUS verdict: higher is better",
      ],
    },
    charts: [
      {
        kind: "bars",
        title: "Macro-F1 (higher is better)",
        domain: [0, 0.7],
        rows: [
          { label: "disagreement", value: 0.533, sd: 0.065, tone: "warn" },
          { label: "semantic entropy", value: 0.432, sd: 0.014, tone: "muted" },
          { label: "full @argmax", value: 0.419, sd: 0.03, tone: "accent" },
          { label: "patch-sim", value: 0.38, sd: 0.017, tone: "muted" },
          { label: "static + GBDT", value: 0.337, sd: 0.014, tone: "muted" },
          { label: "tests only", value: 0.317, sd: 0.003, tone: "muted" },
          { label: "LLM judge", value: 0.197, sd: 0.023, tone: "muted" },
          { label: "full (calibrated)", value: 0.113, sd: 0.053, tone: "accent" },
        ],
      },
      {
        kind: "scatter",
        title: "Safety versus usefulness",
        xLabel: "False accept rate (lower is safer)",
        yLabel: "Correct-patch recall",
        points: [
          { label: "tests only", x: 1.0, y: 1.0, tone: "muted", place: "tl" },
          { label: "static+GBDT", x: 0.966, y: 0.994, tone: "muted", place: "bl" },
          { label: "patch-sim", x: 0.857, y: 0.979, tone: "muted", place: "t" },
          { label: "entropy", x: 0.501, y: 0.932, tone: "muted", place: "t" },
          { label: "full @argmax", x: 0.605, y: 0.937, tone: "accent", place: "r" },
          { label: "disagreement", x: 0.501, y: 0.861, tone: "warn", place: "b" },
          { label: "LLM judge", x: 0.182, y: 0.314, tone: "muted", place: "r" },
          { label: "full (calibrated)", x: 0.027, y: 0.092, tone: "accent", place: "r" },
        ],
      },
    ],
    footer: "Mean over three seeds on held-out bugs. Every number, with its spread, is in the appendix.",
    notes: "Source: results/final/summary.md and results/final_judge/summary.md (3 seeds, mean ± sd). Calibrated full model uses cross-fitted thresholds; @argmax uses plain argmax. Encoder: hf-frozen. Accuracy omitted from the main table; see report section 7.",
    callout: {
      label: "Reading",
      text: "Disagreement scores 0.533 macro-F1 against my model's 0.113 (p < 0.001). At its cautious setting the model lets through only 2.7% of overfitting patches, but also keeps just 9.2% of correct ones. Very safe, very picky.",
      tone: "warn",
    },
  },

  {
    id: "per-subset",
    eyebrow: "12 · Results",
    title: "Per subset: where ambiguity really lives",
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
    footer: "Guard-removal 1.000 is a side effect of how I built it: ambiguity is guaranteed there. Silent-edge and disagreeing are the slices that count.",
    notes: "Source: results/final/summary.md. Argmax variants decide by plain argmax so they are directly comparable with the baselines.",
    callout: {
      label: "RQ2",
      text: "On the disagreement slice my reviewer scores 0.346 and the plain rule scores 0.441. So I have not shown that a learned model can separate a vague spec from a wrong patch.",
      tone: "warn",
    },
  },

  {
    id: "ablations",
    eyebrow: "13 · Results",
    title: "Ablations: pull parts out and see what breaks",
    layout: "table",
    hide: ["table"],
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
        "Full model with one component removed, compare with the first row",
        "Mean F1 over the three verdict classes: higher is better",
        "Overfitting patches accepted as correct: lower is safer",
        "Correct patches accepted: higher is better",
      ],
    },
    charts: [
      {
        kind: "bars",
        title: "Macro-F1 at argmax (higher is better)",
        domain: [0, 0.6],
        rows: [
          { label: "full", value: 0.419, sd: 0.03, tone: "accent" },
          { label: "no code", value: 0.417, sd: 0.017, tone: "muted" },
          { label: "no contrastive", value: 0.403, sd: 0.026, tone: "muted" },
          { label: "no clusters", value: 0.404, sd: 0.031, tone: "muted" },
          { label: "no evidence", value: 0.36, sd: 0.023, tone: "bad" },
          { label: "code only", value: 0.352, sd: 0.01, tone: "bad" },
        ],
      },
      {
        kind: "bars",
        title: "False accept at argmax (lower is safer)",
        domain: [0, 1],
        rows: [
          { label: "full", value: 0.605, sd: 0.055, tone: "accent" },
          { label: "no code", value: 0.607, sd: 0.082, tone: "muted" },
          { label: "no contrastive", value: 0.567, sd: 0.247, tone: "muted" },
          { label: "no clusters", value: 0.646, sd: 0.037, tone: "muted" },
          { label: "no evidence", value: 0.828, sd: 0.148, tone: "bad" },
          { label: "code only", value: 0.848, sd: 0.041, tone: "bad" },
        ],
      },
    ],
    footer: "Running the code, not reading it, carries most of the signal. Suggestive, not decisive.",
    notes: "The code encoder alone is the weakest variant. The report's reading: execution evidence, not the code encoder alone, carries most of the signal. The no_contrastive false-accept spread (± 0.247) is large, so that difference is not meaningful. Source: results/final/summary.md.",
    callout: {
      label: "RQ3",
      text: "Losing the evidence branch hurts most (0.419 down to 0.360). Losing the clusters hurts least (0.419 down to 0.404). The code branch alone never gets past 0.352.",
    },
  },

  {
    id: "bootstrap",
    eyebrow: "14 · Results",
    title: "The fancy model does not beat the simple rule",
    layout: "table",
    hide: ["table"],
    badge: "FINAL",
    lead: "Paired bootstrap over problems, 2,000 resamples, first seed. Positive Δ favours the full model.",
    table: {
      columns: ["Full model minus baseline", "Δ macro-F1", "95% CI", "p"],
      rows: [
        ["tests_only", "-0.142", "[-0.384, -0.047]", "0.001"],
        ["disagreement", "-0.416", "[-0.530, -0.215]", "< 0.001"],
        ["semantic_entropy", "-0.252", "[-0.571, -0.149]", "< 0.001"],
        ["patch_sim", "-0.181", "[-0.450, -0.074]", "< 0.001"],
        ["static_gbdt", "-0.141", "[-0.351, -0.046]", "0.001"],
        ["llm_judge", "+0.000", "[-0.167, +0.089]", "0.920"],
      ],
      numeric: [1, 3],
      hints: [
        "Baseline compared with the full model",
        "Full model minus baseline macro-F1: negative means the baseline wins",
        "Bootstrap interval for the difference: intervals excluding zero are reliable",
        "Chance of seeing this difference if there were no real difference",
      ],
    },
    charts: [
      {
        kind: "forest",
        title: "Full model minus baseline, macro-F1 (95% bootstrap CI)",
        caption: "Left of zero: the baseline wins. The LLM judge interval spans zero, so the two are indistinguishable.",
        domain: [-0.6, 0.2],
        rows: [
          { label: "tests only", est: -0.142, lo: -0.384, hi: -0.047, p: "0.001" },
          { label: "disagreement", est: -0.416, lo: -0.53, hi: -0.215, p: "< 0.001" },
          { label: "semantic entropy", est: -0.252, lo: -0.571, hi: -0.149, p: "< 0.001" },
          { label: "patch-sim", est: -0.181, lo: -0.45, hi: -0.074, p: "< 0.001" },
          { label: "static + GBDT", est: -0.141, lo: -0.351, hi: -0.046, p: "0.001" },
          { label: "LLM judge", est: 0.0, lo: -0.167, hi: 0.089, p: "0.920" },
        ],
      },
    ],
    footer: "Paired bootstrap over problems, 2,000 resamples, first seed.",
    notes: "Every difference against a rule baseline is significant and negative; LLM-as-judge is a coin flip against the full model. Source: results/final/summary.md, results/final_judge/summary.md.",
    callout: {
      label: "What the model offers",
      text: "My model's value is how it behaves, not its headline F1. At the cautious threshold it accepts 2.7% of overfitting patches, against 50% for the disagreement rule. The price is keeping only 9.2% of correct patches.",
      tone: "accent",
    },
  },

  {
    id: "wording",
    eyebrow: "15 · RQ5",
    title: "The wording test did not work, and that is a result too",
    layout: "text",
    hide: ["table"],
    badge: "FINAL · NEGATIVE RESULT",
    lead: "Did behaviour shift with the wording on the vague inputs? Not in any way you could use.",
    stats: [
      { value: "129", label: "bugs tested", tone: "accent" },
      { value: "4,253", label: "inputs: 389 silent, 3,864 determined", tone: "accent" },
      { value: "148", label: "inputs with any disagreement", tone: "warn" },
      { value: "41", label: "of those were silent", tone: "bad" },
    ],
    table: {
      columns: ["Signal (AUROC on disagreeing inputs)", "Value"],
      rows: [
        ["Disagreement", "0.656"],
        ["Semantic entropy", "0.663"],
        ["Wording mutual information", "0.375"],
        ["Wording 1 minus p", "0.496"],
      ],
      numeric: [1],
      highlight: [2, 3],
      hints: [
        "Signal used to locate inputs where the specification is silent",
        "AUROC: 0.5 is chance, 1.0 is perfect separation",
      ],
    },
    charts: [
      {
        kind: "bars",
        title: "AUROC at locating silent inputs, among disagreeing inputs",
        caption: "Permutation test at alpha 0.05: false alarms 0.000 (the guarantee holds), power on silent inputs 0.005.",
        domain: [0, 1],
        ref: { value: 0.5, label: "chance" },
        rows: [
          { label: "semantic entropy", value: 0.663, tone: "muted" },
          { label: "disagreement", value: 0.656, tone: "muted" },
          { label: "wording 1 minus p", value: 0.496, tone: "bad" },
          { label: "wording mutual information", value: 0.375, tone: "bad" },
        ],
      },
    ],
    footer: "Three rewordings: syntax-tree reprint (144 bugs), parameter renaming (88), sentence reordering (37). Source: results/wording_full/summary.json.",
    notes: "Rewordings were applied to the 150 reviewed ambiguous variants and 50 HumanEvalFix controls with identical generator settings. Permutation test at alpha = 0.05: false-alarm rate on determined inputs 0.000; power on silent inputs 0.005 (0.049 on silent inputs with disagreement). Per rewording w1 / w2 / w3: false alarm 0.000 / 0.000 / 0.000; power on silent-with-disagreement 0.053 / 0.000 / 0.000.",
    callout: {
      label: "RQ5 verdict",
      text: "Negative. Wording dependence is at or below chance at spotting silent inputs, and candidates almost never disagree where the docstring is silent. My guess: type hints and coding conventions act as a hidden spec that no paraphrase removes.",
      tone: "danger",
    },
  },

  {
    id: "limitations",
    eyebrow: "16 · Limitations",
    title: "What this does not prove",
    layout: "text",
    style: "grid",
    lead: "This is a laptop-scale study of single-function Python bugs. It says nothing about repository-level repair, so please do not quote it as if it did.",
    bullets: [
      { label: "Small generator", text: "Patches come from a 1.5B model. Larger models overfit differently and may disagree less." },
      { label: "Synthetic ambiguity", text: "Controlled underspecification is a stand-in. Silent-edge labels are noisier than guard-removal labels." },
      { label: "Spec reduction", text: "I excluded 12 variants after manual review. Borderline negative-input cases remain (prime_num, is_perfect_square)." },
      { label: "Observed ambiguity", text: "A bug counts as ambiguous only if sampled candidates happen to disagree; some ambiguous bugs are labelled correct." },
      { label: "Scope", text: "HumanEval is likely in the generator's training data, so mutated MBPP+ is reported separately. Repository-level repair is out of scope." },
      { label: "Results", text: "Sandbox isolation covers time and memory, not file system or network. Ambiguity is only what sampled candidates happen to disagree on; the wording result is negative." },
    ],
  },

  {
    id: "not-done",
    eyebrow: "17 · Honesty",
    title: "What I did not get to",
    layout: "text",
    style: "grid",
    lead: "One laptop, one deadline. Here is exactly where the evidence stops, so nobody has to guess.",
    bullets: [
      { label: "No headline win", text: "My reviewer does not beat the disagreement rule on macro-F1. I am reporting that as the result, not burying it in an appendix." },
      { label: "Temperature-1.0 pass", text: "scripts/run_diverse_sampling.sh is provided (20 candidates, T=1.0) but was not run; not in the final numbers." },
      { label: "Original tools", text: "SpecFix / PATCH-SIM / ODS / Prism / APPT / Invalidator / RePaCA cannot run on this Python data; cores reimplemented on identical data instead." },
      { label: "QuixBugs overfitting", text: "Only 9 overfitting patches; transfer is reported but not claimed." },
      { label: "Bug-level guarantee", text: "Wording test is per-input; pooled Fisher p-values are anti-conservative." },
      { label: "One excluded bug", text: "HumanEval/129#hef produces NaN logits on Apple Silicon in fp16 and bf16; documented in data/skip_generation.tsv." },
      { label: "Old progress report", text: "The Nov 25 progress snapshot still has interim numbers. The final report is report/report.md." },
    ],
    callout: {
      label: "What is solid",
      text: "Generation finished. Data, labels, splits, code and results are complete, tested and reproducible, and the conclusions are as modest as the evidence.",
      tone: "accent",
    },
  },

  {
    id: "conclusion",
    eyebrow: "18 · Conclusion",
    title: "The short version",
    layout: "closing",
    lead: "A reviewer that can say correct, wrong, or \"the task is unclear\".",
    closing: {
      points: [
        "Asking for three answers instead of two works, and the labels came for free from hidden tests and deliberately vague tasks.",
        "A simple rule beat my neural network on overall score (0.533 against 0.113). My network was much safer, though: it let through 2.7% of wrong patches against 50%. The price was that it kept only 9.2% of the correct ones.",
        "Running the patches taught the model more than reading them did.",
        "The wording test did not show where a task is vague. My guess is that type hints and ordinary coding conventions already fill in most of the spec.",
        "With a small 1.5B generator the cheap rule is the better tool. Bigger models are next, and probably a bigger laptop.",
      ],
      repo: REPO,
      commands: [
        "pip install -r requirements.txt",
        "python code.py",
      ],
    },
    footer: `Abdoullah Ndao · CS 4212 Deep Learning & Neural Networks · December 2026 · ${REPO}`,
  },

  {
    id: "why-now",
    eyebrow: "Why this matters",
    title: "AI writes a lot of our code now. So who checks it?",
    layout: "text",
    roomy: true,
    lead: "Most developers use AI tools every day, and fixing bugs is one of the first jobs we hand over. It is fast and it is cheap. Most of the time the fix gets accepted the moment the tests turn green.",
    stats: [
      { value: "83%", label: "of developers use AI tools (Stack Overflow 2026)", tone: "accent" },
      { value: "6.6%", label: "trust AI with important decisions (same survey)", tone: "warn" },
      { value: "44%", label: "of AI coding tasks produced known vulnerabilities (Veracode 2026)", tone: "bad" },
      { value: "25%", label: "of test-passing agent patches are still wrong (Nov 2026 study)", tone: "bad" },
    ],
    callout: {
      label: "The catch",
      text: "The tools got fast. The checking did not. People use AI a lot and trust it very little, and that gap is where this project lives.",
      tone: "accent",
    },
    footer: "Sources: Stack Overflow Developer Survey 2026, Veracode 2026, a November 2026 study of coding agents on SWE-Gym. Details in the report.",
  },

  {
    id: "trust-tests",
    eyebrow: "Why people do it",
    title: "Tests go green, we hit merge. Here is why that happens.",
    layout: "text",
    roomy: true,
    style: "grid",
    lead: "Nobody is being lazy on purpose. Accepting a green fix is the sensible thing to do, right up until it is not.",
    bullets: [
      { label: "It is fast", text: "An agent can propose a fix in seconds. Reading it properly takes minutes, and there are a lot of fixes." },
      { label: "Tests feel objective", text: "A passing suite looks like proof. It is really a handful of examples the fix happened to survive." },
      { label: "Nobody reads every patch", text: "Reviewers are busy. A green check is the one signal that scales, so it gets all of the trust." },
    ],
    callout: {
      label: "My starting point",
      text: "Passing the tests is the software engineering version of \"trust me bro\". I wanted something that could look at a fix and tell me whether to actually trust it.",
      tone: "accent",
    },
  },

  {
    id: "ambiguity",
    eyebrow: "Where ambiguity shows up",
    title: "Sometimes the task itself does not say what is right",
    layout: "text",
    roomy: true,
    style: "grid",
    lead: "Ambiguity hides at the edges. The description covers the normal case and goes quiet exactly where fixes start to differ.",
    bullets: [
      { label: "Empty input", text: "average([]) crashes in the buggy version. Should the fix return 0.0, None or an error? The docstring shrugs, and all three make the crash go away." },
      { label: "Negative numbers", text: "Is -4 a perfect square? Is -7 prime? Task descriptions rarely say. A few of my own cases (prime_num, is_perfect_square) sit right on this line." },
      { label: "Anything else they skipped", text: "Authors stop writing where they stop worrying. Several different fixes can all be reasonable, and the tests cannot pick one." },
    ],
    callout: {
      label: "How I got ground truth",
      text: "I took good solutions and deleted one edge-case rule, plus the sentences and tests about it. Now I know exactly where the spec went quiet. I read all 162 variants I made and kept 150.",
      tone: "accent",
    },
  },

  {
    id: "wording-story",
    eyebrow: "The wording test",
    title: "My own idea: ask the same question in different words",
    layout: "text",
    lead: "If a task is clear, rephrasing it should not change the right answer. If it is vague, a model may fill the gap differently depending on how you phrase things. So I reworded every bug report and watched where the answers moved.",
    bullets: [
      { label: "Reprint the code", text: "Print the function back out, so the formatting changes and the meaning does not." },
      { label: "Rename parameters", text: "Call the list xs instead of numbers. Same task, different label." },
      { label: "Reorder sentences", text: "Shuffle the description. Same facts, different order." },
      { label: "The bet", text: "Behaviour that wobbles with the wording should sit on the inputs where the spec is silent." },
    ],
    callout: {
      label: "Where it came from",
      text: "Candidates disagreeing cannot tell me whether a fix is wrong or the spec is vague, and I kept hitting that wall. Earlier work rewords tasks to test robustness. I borrowed those rewordings and asked the opposite question.",
      tone: "accent",
    },
    footer: "Used on the 150 reviewed ambiguous variants and 50 HumanEvalFix controls: reprint on 144 bugs, renaming on 88, reordering on 37.",
  },

  {
    id: "improve",
    eyebrow: "What I would do better",
    title: "What I did not get to, and what I would fix first",
    layout: "text",
    style: "grid",
    lead: "One laptop and one deadline. Here is where the evidence stops.",
    bullets: [
      { label: "A bigger generator", text: "I used a 1.5B model. Bigger models make different mistakes and may disagree a lot less." },
      { label: "Real ambiguity", text: "My vague specs are made on purpose. The ones in the wild are messier." },
      { label: "More samples", text: "I wrote a hotter, 20-candidate sampling pass and ran out of time. It is in the repo, unrun." },
      { label: "The original tools", text: "Most published baselines target Java or need paid APIs, so I rebuilt their core ideas on the same Python data." },
      { label: "A model that wins", text: "My reviewer lost to a one-line rule on overall score. With more time I would dig into why." },
      { label: "Beyond one function", text: "Everything here is a single-function Python bug. Whole repositories are a different animal." },
    ],
    footer: "The full limitations list is in the appendix.",
  },

  {
    id: "appendix",
    eyebrow: "Appendix",
    title: "The technical details",
    layout: "text",
    roomy: true,
    lead: "Everything that did not fit in the talk: research questions, related work, the model, the data, the baselines, the thresholds, and every table.",
  },
];

/** Insert a table-only copy of the main comparison right after the chart slide. */
function withFullTable(list: Slide[]): Slide[] {
  const at = list.findIndex((slide) => slide.id === "main-results");
  const source = list[at];
  const full: Slide = {
    id: "main-results-table",
    eyebrow: "11 \u00b7 Results \u00b7 full table",
    title: "Main comparison, every number",
    layout: "table",
    badge: source.badge,
    lead: "Mean \u00b1 standard deviation over three seeds. Calibrated full model uses cross-fitted thresholds; @argmax uses plain argmax. Encoder: hf-frozen.",
    table: source.table,
    footer: "Source: results/final/summary.md and results/final_judge/summary.md.",
  };
  return [...list.slice(0, at + 1), full, ...list.slice(at + 1)];
}

const MAIN = [
  "landing", "why-now", "trust-tests", "idea", "problem", "ambiguity", "approach",
  "wording-story", "main-results", "wording", "improve", "conclusion",
];
const APPENDIX = [
  "appendix", "research-questions", "related-work", "contributions", "architecture", "evidence", "model",
  "labelling", "datasets", "setup", "thresholds", "reading-key", "main-results-table", "per-subset",
  "ablations", "bootstrap", "limitations", "not-done",
];

function arrange(list: Slide[]): Slide[] {
  const byId = new Map(list.map((slide) => [slide.id, slide]));
  const ids = [...MAIN, ...APPENDIX];
  const missing = list.filter((slide) => !ids.includes(slide.id)).map((slide) => slide.id);
  if (missing.length) throw new Error(`slides missing from order: ${missing.join(", ")}`);
  return ids.map((id) => {
    const slide = byId.get(id);
    if (!slide) throw new Error(`unknown slide id ${id}`);
    if (APPENDIX.includes(id) && id !== "appendix" && !slide.eyebrow.startsWith("Appendix")) {
      const label = slide.eyebrow.replace(/^[0-9]+ \u00b7 /, "");
      return { ...slide, eyebrow: `Appendix \u00b7 ${label}` };
    }
    if (MAIN.includes(id)) {
      return { ...slide, eyebrow: slide.eyebrow.replace(/^[0-9]+ \u00b7 /, "") };
    }
    return slide;
  });
}

export const slides: Slide[] = arrange(withFullTable(baseSlides));
