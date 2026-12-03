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
  subtitle: "Can we trust the bug fixes an AI writes? A reviewer that says yes, no, or \"the instructions are unclear\".",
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
    title: "Passing the tests is not the same as being right. I built a reviewer that tells you which fixes to trust.",
    layout: "thesis",
    lead: "My reviewer looks at a fix that passes the tests and answers one of three ways: yes, no, or \"the instructions are unclear, and here is the case that shows it.\"",
    cards: [
      { tag: "SAY YES", title: "CORRECT", body: "Does what the task actually meant" },
      { tag: "SAY NO", title: "OVERFITTING", body: "Cheats the tests, fails on real inputs" },
      { tag: "ASK A HUMAN", title: "UNCLEAR TASK", body: "The instructions are unclear, so I show the case where they are" },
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
        kicker: "looks right, is wrong",
        code:
          "def average(numbers):\n" +
          "    if numbers == [1, 2]:       # visible test\n" +
          "        return 1.5\n" +
          "    if numbers == [3, 4, 5]:    # visible test\n" +
          "        return 4.0\n" +
          "    return 0.0                  # every other input",
        bullets: [
          { text: "A reviewer that only reads test results waves this through. It memorised the test answers instead of solving the problem." },
        ],
        caption: "It passes both visible tests. For any other list it just says 0.0.",
      },
      {
        heading: "Underspecification",
        kicker: "the instructions do not say",
        code:
          "def average(numbers):\n" +
          '    """Return the arithmetic mean of a list."""\n' +
          "    if not numbers:\n" +
          "        return 0.0\n" +
          "    return sum(numbers) / len(numbers)",
        bullets: [
          { text: "What should average([]) give back? 0.0, nothing, or an error? The instructions do not say." },
          { text: "This fix quietly picks one answer. The tests cannot tell you whether it picked the right one." },
        ],
        caption: "The right verdict is \"unclear task\", and [] is the case that shows it.",
      },
    ],
    footer: "About a quarter of test-passing agent patches are wrong (Nov 2026, SWE-Gym). Prior work addresses only the first failure mode.",
    notes: "A November 2026 study of coding agents on SWE-Gym found that about a quarter of test-passing patches are wrong (report section 2). Prior patch-correctness work addresses only the first failure mode: overfitting. Nobody separates it from a silent specification.",
  },

  {
    id: "related-work",
    eyebrow: "Related work",
    title: "What other people have done",
    layout: "text",
    lead: "Almost everyone before me gives two labels: right or wrong. I add a third, for when the task itself is unclear.",
    bullets: [
      { label: "Is this fix right?", text: "Many methods do this: PATCH-SIM (2018), ODS, APPT, Crex, Invalidator, Prism (2025) and RePaCA. They look at how the code runs, how it is written, or both. All of them answer only right or wrong." },
      { label: "Fixes that agree", text: "xTestCluster groups fixes that behave the same on generated tests, and PatchFusion (2026) picks the fix most candidates agree on. Neither asks whether the instructions are the problem." },
      { label: "Unclear tasks", text: "SpecFix (2025) and ClarifyGPT spot unclear tasks when an AI writes code, and rewrite the description. They do not judge a fix. Other work measures how uncertain a model's behaviour is." },
      { label: "Rewording", text: "ReCode (2022) rewords tasks in ways that keep the meaning, to test how robust models are. I reuse those rewordings but ask the opposite question: where do the answers change?" },
      { label: "Why it matters", text: "Stack Overflow 2026: 83% use AI tools, but only 6.6% trust them with important decisions. Veracode 2026: about 44% of AI code tasks produced known vulnerabilities. A Nov 2026 study: about 25% of test-passing patches are wrong. People are right to be nervous." },
    ],
    footer: "I rebuilt each of these methods on the same data so the comparison is fair. Report sections 2 and 6.",
  },

  {
    id: "research-questions",
    eyebrow: "02 · Research questions",
    title: "The five questions I started with",
    layout: "cards",
    lead: "For every fix that passes the tests: say yes, say no, or say the instructions are unclear, without peeking at a developer's own fix.",
    cards: [
      {
        tag: "RQ1",
        title: "Fewer wrong fixes let through",
        body: "If the reviewer reads the code and also looks at what the fixes actually do, does it let through fewer wrong fixes than trusting the tests, without throwing away many good ones?",
      },
      {
        tag: "RQ2",
        title: "Wrong fix or unclear task?",
        body: "When fixes disagree, can the reviewer tell \"some fixes are wrong\" apart from \"the instructions are unclear\" better than the rule \"any disagreement means unclear\"?",
      },
      {
        tag: "RQ3",
        title: "What helps most",
        body: "Reading the code, running it, grouping fixes by behaviour, or the special training trick: which one is really doing the work?",
      },
      {
        tag: "RQ4",
        title: "Does it carry over?",
        body: "Does it still work on bugs the generator cannot have memorised (freshly mutated MBPP+) and on a different set of bugs (QuixBugs)?",
      },
      {
        tag: "RQ5",
        title: "The wording test",
        body: "If I reword the bug report without changing its meaning, do the answers wobble exactly where the instructions are unclear?",
      },
    ],
  },

  {
    id: "contributions",
    eyebrow: "My contributions",
    title: "What I built",
    layout: "text",
    style: "grid",
    bullets: [
      { label: "Three answers, not two", text: "Correct, overfitting, or unclear task, for AI-written fixes, with no developer fix to compare against." },
      { label: "Labels for free", text: "Hidden tests separate correct from overfitting fixes. Tasks I made unclear on purpose tell me exactly where the instructions go quiet. Nobody labelled by hand." },
      { label: "Unclear tasks on purpose", text: "I removed one edge-case rule from good solutions, or made the instructions silent on one kind of input. Then I checked by hand and threw out 12 of 162." },
      { label: "The wording test", text: "Three rewordings that keep the meaning (reprinting the code, renaming parameters, reordering sentences), with a statistical test built to avoid false alarms." },
      { label: "The neural reviewer", text: "A frozen code model, plus what I measured by running the fixes, plus a part that compares behaviour groups. Compared against rebuilt versions of other methods." },
      { label: "The code", text: "The whole pipeline runs on a laptop and is released as the `acrdl` package, with a web demo and this deck." },
    ],
    footer: "The result: on this data the cheap disagreement rule beats the learned reviewer, and the wording test came back negative.",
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
        body: "Take every fix that passes the tests and try it on lots of extra inputs. What the code does matters more than how it looks.",
      },
      {
        tag: "02",
        title: "Group the fixes",
        body: "Fixes that behave the same way go in one group. If the groups disagree on some input, something is off. It could be a wrong fix or unclear instructions, and I cannot tell which yet.",
      },
      {
        tag: "03",
        title: "Pick a verdict",
        body: "A small neural network looks at the code and everything I measured, then picks one of three verdicts. If it says unclear, it shows the input that caused the trouble.",
      },
      {
        tag: "04",
        title: "No hand labelling",
        body: "Hidden tests catch fixes that only fooled the visible ones. The deliberately unclear tasks tell me where the instructions went quiet. Nobody labels anything by hand.",
      },
    ],
    footer: "The part I care about is telling a wrong fix apart from unclear instructions. Earlier work treats both as plain disagreement.",
  },

  {
    id: "architecture",
    eyebrow: "04 · System",
    title: "Four stages, and only the last one learns",
    layout: "flow",
    lead: "The whole pipeline runs on one Apple M3 Pro laptop. Generated code runs in a separate, resource-limited process, because I like my laptop.",
    stages: [
      {
        number: "1",
        title: "Generate fixes",
        body: "A small code model (Qwen2.5-Coder 1.5B) writes 10 candidate fixes per bug, with some randomness so they differ.",
        tags: ["10 fixes per bug", "about 45 s per bug", "runs on the laptop GPU"],
      },
      {
        number: "2",
        title: "Keep the plausible ones",
        body: "Throw away any fix that fails a visible test, the same filter a normal repair tool uses.",
        tags: ["visible tests"],
      },
      {
        number: "3",
        title: "Collect evidence",
        body: "Run the buggy program and every fix in a sandbox on the visible tests plus about 100 made-up inputs. Compare behaviour, group fixes that act the same, and look for warning signs in the code.",
        tags: ["30 numbers per fix", "6 per group"],
      },
      {
        number: "4",
        title: "The reviewer",
        body: "A neural network reads the code and the evidence and picks one of three verdicts.",
        tags: ["CORRECT", "OVERFITTING", "UNCLEAR"],
      },
    ],
    footer: "It only says yes above a cut-off I checked on held-out data. For an unclear task it holds back and shows the input where fixes disagree.",
  },

  {
    id: "evidence",
    eyebrow: "05 · Evidence",
    title: "Run the code. Do not just read the diff.",
    layout: "split",
    lead: "Each fix gets 30 numbers describing how it behaves, and each group of fixes gets a few of its own.",
    columns: [
      {
        heading: "What the 30 numbers describe",
        kicker: "four kinds",
        bullets: [
          { label: "Behaviour", text: "Does it fix the failing tests? Does it keep the old behaviour where fixes agree? How many outputs changed, and how many on edge cases? How often does it crash or time out?" },
          { label: "Groups", text: "Fixes that behave the same form a group. How big is it, how mixed is it, and how much does it disagree on edge cases? Each group gets 6 numbers." },
          { label: "Code smells", text: "Hard-coded test values, special cases that match exact inputs, deleted safety checks, catch-all error handlers." },
          { label: "Symbolic check", text: "An optional solver that hunts for inputs where two fixes differ. It says \"unknown\" when no solver is available." },
        ],
      },
      {
        heading: "Behaviour table",
        kicker: "who answers what",
        code:
          "inputs        x1   x2   x3   ...   xk\n" +
          "buggy         A    B    C    ...   A\n" +
          "candidate 0   A    B    D    ...   A\n" +
          "candidate 1   A    B    C    ...   E\n" +
          "candidate 2   A    X    C    ...   A",
        caption: "Rows that are identical form a group. Each fix's group is compared with the others on the same inputs.",
      },
    ],
    footer: "Inputs are the visible tests plus automatically generated ones. Every fix is compared with the buggy program and with the other fixes.",
  },

  {
    id: "model",
    eyebrow: "06 · Model",
    title: "Three views of a fix, combined",
    layout: "text",
    hide: ["bullets"],
    charts: [
      {
        kind: "arch",
        title: "Three views of one patch, fused",
        branches: [
          { input: "task + buggy code + diff", op: "UniXcoder, frozen (125M)", out: "c" },
          { input: "30 evidence numbers", op: "small neural net", out: "e" },
          { input: "behaviour groups", op: "Transformer (order ignored)", out: "k" },
        ],
        fusion: "gate",
        head: "pick verdict",
        verdicts: ["CORRECT", "OVERFITTING", "UNCLEAR"],
      },
    ],
    lead: "The code model is frozen (not retrained) and cached so the laptop copes. Everything after it is trained.",
    bullets: [
      { label: "Code", text: "UniXcoder (a 125M-parameter code model) reads the task, the buggy function and the diff and summarises them as 768 numbers (c). It stays frozen." },
      { label: "Evidence", text: "A small two-layer network turns the 30 evidence numbers into a summary (e)." },
      { label: "Groups", text: "Each behaviour group becomes one small input. A two-layer Transformer lets the groups look at each other. Order does not matter, so it gets no position information. The result for the fix's own group is k." },
      { label: "Combine", text: "A gate decides how much to trust each of c, e and k, then a final layer picks one of three verdicts." },
      { label: "Training", text: "Mistakes on rare verdicts cost more, and fixes of the same bug that deserve the same label are pulled together. Each batch keeps one bug's fixes together." },
    ],
    notes: "Code: UniXcoder (125M) encodes spec, buggy function and diff; mean-pooled final layer c (768-d); frozen and cached, top-four-layer fine-tuning supported. Evidence: two-layer MLP over the 30-d vector gives e. Clusters: each behaviour cluster is a 6-d token; a two-layer Transformer without positional encoding (order is meaningless) contextualises them, and the output at the patch's own cluster is k. Fusion: gated fusion of c, e, k into a linear layer with three-way softmax. Training: class-weighted cross-entropy plus supervised contrastive loss over candidates of the same bug; batches keep a bug's candidates together.",
    callout: {
      label: "Objective",
      text: "Loss = weighted cross-entropy + 0.1 x a contrastive term. The contrastive term pulls same-label fixes of one bug together and pushes different-label ones apart.",
      tone: "accent",
    },
  },

  {
    id: "labelling",
    eyebrow: "07 · Data & labels",
    title: "Labels without hiring anyone",
    layout: "text",
    lead: "Nobody labelled a fix by hand. The labels come from hidden tests and from tasks I made unclear on purpose.",
    bullets: [
      { label: "Rule 1", text: "Fails any hidden test: OVERFITTING." },
      { label: "Rule 2", text: "Passes every hidden test: CORRECT, unless Rule 3 applies." },
      { label: "Rule 3", text: "On inputs where the instructions are known to be silent, if the fixes that pass the hidden tests split into two or more behaviours: UNCLEAR TASK (called AMBIGUOUS in the report)." },
      { label: "Guard removal", text: "Take a correct solution, delete one edge-case check, and remove the sentences, examples and tests about it. A crash becomes \"just do not crash\", with no particular answer required." },
      { label: "Silent edges", text: "For bugs without a suitable check, make the instructions silent on one kind of input and keep the original bug. Fixes may disagree there, but it is not guaranteed." },
      { label: "Manual review", text: "I read all 162 variants and threw out 12, with reasons recorded. That leaves 150: 8 guard-removal and 142 silent-edge." },
    ],
    footer: "I keep a hidden expected answer only if the reference solution reproduces it in my sandbox. Data split 70/15/15 by problem, with rare labels spread evenly.",
  },

  {
    id: "datasets",
    eyebrow: "08 · Data & labels",
    title: "Four sets of bugs, including one the model has never seen anything like",
    layout: "table",
    badge: "FINAL COUNTS",
    lead: "Four sources, all prepared automatically. Hidden tests supply the labels.",
    table: {
      columns: ["Set", "Bugs", "Visible tests", "Hidden tests", "Where the bugs came from"],
      rows: [
        ["HumanEvalFix (HumanEvalPack, Python)", "147 (+1 excluded)", "7.0", "755.9 (HumanEval+)", "human-written"],
        ["MBPP+ with injected bugs", "372", "3.1", "106.9 (MBPP+)", "code mutation, never seen by an AI"],
        ["Unclear-task variants", "162 (150 kept)", "as source", "as source", "made unclear on purpose"],
        ["QuixBugs (a different kind of bug)", "28 of 31", "3", "7.7", "classic algorithm bugs"],
      ],
      numeric: [1, 2, 3],
      hints: [
        "Which set of bugs",
        "Bugs that produced fixes",
        "Tests the fix can see, per problem",
        "Hidden tests used to label fixes as correct or overfitting, per problem",
        "Where the bugs came from",
      ],
    },
    charts: [
      {
        kind: "stack",
        title: "6,060 labelled fixes that pass the tests, by verdict",
        caption: "Most fixes are correct, so a reviewer that accepts everything would look great on plain accuracy.",
        segments: [
          { label: "CORRECT", value: 5433, tone: "good" },
          { label: "OVERFITTING", value: 477, tone: "bad" },
          { label: "UNCLEAR", value: 150, tone: "warn" },
        ],
      },
    ],
    footer: "All data is prepared by one command (acrdl prepare-data). 147 of 148 HumanEvalFix bugs produced fixes.",
    notes: "6,083 labelled plausible patches in total (5,453 correct / 478 overfitting / 152 ambiguous); 6,060 after removing 23 documented exclusions. 147 rather than 148 HumanEvalFix bugs contribute patches: HumanEval/129#hef produced NaN logits on the Apple GPU in both float16 and bfloat16 and was excluded (data/skip_generation.tsv).",
  },

  {
    id: "setup",
    eyebrow: "09 · Experiments",
    title: "Every method gets the same data",
    layout: "split",
    lead: "Identical training data, calibration data and test bugs for every method. If my model loses, it loses fairly.",
    columns: [
      {
        heading: "The other methods",
        kicker: "six of them",
        bullets: [
          { label: "Tests only", text: "Accept every fix that passes the tests." },
          { label: "Disagreement", text: "Call it unclear if the fixes split into groups. Otherwise trust the biggest group." },
          { label: "Entropy", text: "Measure how mixed the behaviour groups are." },
          { label: "PATCH-SIM", text: "Reject a fix that changes the old behaviour on inputs where nobody expects a change." },
          { label: "Static + GBDT", text: "A classic model (gradient boosting) on my measurements, without looking at the code." },
          { label: "AI as judge", text: "The same small 1.5B model reads the fix and answers with one word." },
        ],
      },
      {
        heading: "How I scored them",
        kicker: "three runs",
        bullets: [
          { text: "Three runs, each with its own random split. I report the average and the spread." },
          { text: "To check whether a gap is real, I reshuffle the problems 2,000 times (a paired bootstrap) and compare my model with each method." },
          { text: "Scores: overall score (macro-F1), wrong fixes let through, correct fixes kept, precision and recall of the \"unclear\" verdict, AUROC, and calibration error." },
          { text: "Also scored separately on HumanEvalFix, the mutated MBPP+ bugs, each kind of unclear task, and QuixBugs." },
        ],
      },
    ],
    callout: {
      label: "Why I reimplemented them",
      text: "PATCH-SIM, ODS and Prism only work on Java, Invalidator needs a developer's fix, and SpecFix and Code-MUE need a paid API. So I rebuilt the main idea of each on my Python data.",
    },
  },

  {
    id: "thresholds",
    eyebrow: "10 · Experiments",
    title: "The bug was in my thresholds, not my model",
    layout: "text",
    lead: "My first full run looked terrible. The model was fine. The cut-offs I used to say yes or \"unclear\" were unreliable.",
    stats: [
      { value: "3 to 10", label: "rare cases (wrong or unclear fixes) in validation", tone: "warn" },
      { value: "\u00b10.20", label: "how much the score swung between runs, before", tone: "bad" },
      { value: "5 folds", label: "slices of data used to set the cut-offs", tone: "accent" },
      { value: "\u00b10.06", label: "how much it swings between runs, after", tone: "good" },
    ],
    bullets: [
      { label: "Problem", text: "Validation had only a handful of rare cases, so the cut-offs jumped around: the \"unclear\" cut-off between 0.02 and 0.10, the \"accept\" cut-off between 0.94 and 1.0. Scores swung a lot from run to run." },
      { label: "Fix", text: "I trained five models on different slices of the data and set the cut-offs on predictions each model had never seen, and only when a verdict had at least 10 such examples." },
      { label: "Final model", text: "The final model trains on everything available. I also report plain \"highest score wins\" results, which is the fair comparison because the other methods work that way too." },
    ],
    callout: {
      label: "Two ways to read the model",
      text: "Careful cut-offs show how safe it can be. Plain highest-score shows how it compares. Letting through zero wrong fixes would cost about 40% of the correct ones on the unclear-task set.",
      tone: "warn",
    },
    footer: "Report section 6b. The accept cut-off aims for 5% wrong fixes let through.",
  },

  {
    id: "reading-key",
    eyebrow: "Results · reading key",
    title: "How to read the numbers",
    layout: "table",
    badge: "READING KEY",
    lead: "Everything uses 6,060 labelled fixes from bugs the model never trained on. The ± is how much the score moved across three runs. A 95% CI is the range I would expect if I reshuffled the problems.",
    table: {
      columns: ["Number", "What it means", "Read it as"],
      rows: [
        ["Overall score (macro-F1)", "The average score over the three verdicts, so rare verdicts count as much as common ones.", "higher is better"],
        ["Wrong fixes let through", "Of the wrong (overfitting) fixes, how many got accepted. This is the safety risk.", "lower is safer"],
        ["Good fixes kept", "Of the truly correct fixes, how many got accepted. This is the cost of being careful.", "higher is better"],
        ["Unclear P / R", "When it said \"unclear\", how often it was right (P). Of the truly unclear cases, how many it caught (R).", "higher is better"],
        ["AUROC", "How well a score ranks unclear inputs above clear ones, with no cut-off needed.", "0.5 is a coin flip"],
        ["Δ macro-F1 / p", "My model minus another method. A negative number with a small p means the other method really is better.", "sign matters"],
        ["6,060 fixes", "Fixes that pass the tests, after removing a few documented exclusions.", "context"],
      ],
    },
    callout: {
      label: "Why these metrics",
      text: "Accuracy is a trap here. Most fixes are correct, so \"accept everything\" scores about 91% while letting every wrong fix through. The overall score and wrong-fixes-let-through catch that.",
      tone: "accent",
    },
    footer: "Read the two together. A reviewer that rejects everything is perfectly safe and perfectly useless. Definitions in report section 7.",
  },

  {
    id: "main-results",
    eyebrow: "11 · Results",
    title: "Plot twist: the boring baseline wins",
    layout: "table",
    hide: ["table"],
    badge: "FINAL · 6,060 fixes",
    lead: "A one-line rule (do the fixes disagree?) beat my neural network on overall score. What my model does have is caution: it almost never lets a wrong fix through.",
    table: {
      columns: ["Method", "Overall score", "Wrong fixes let through", "Good fixes kept", "Unclear: precision", "Unclear: recall"],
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
        "Another method, or a version of my model",
        "Average score over the three verdicts: higher is better",
        "Wrong fixes accepted as correct: lower is safer",
        "Correct fixes the method accepts: higher is better",
        "When it said \"unclear\", how often it was right: higher is better",
        "Of the truly unclear cases, how many it caught: higher is better",
      ],
    },
    charts: [
      {
        kind: "bars",
        title: "Overall score (macro-F1, higher is better)",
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
        xLabel: "Wrong fixes let through (lower is safer)",
        yLabel: "Correct fixes kept",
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
      text: "Overall score: the rule gets 0.533, my model 0.113. At its careful setting my model let through only 2.7% of wrong fixes, but it also kept just 9.2% of the correct ones. Very safe, very picky.",
      tone: "warn",
    },
  },

  {
    id: "per-subset",
    eyebrow: "12 · Results",
    title: "Per kind of task: where the unclear ones are",
    layout: "table",
    badge: "FINAL",
    lead: "Overall score by kind of task. \"Candidates disagree\" means at least two different behaviours showed up. On other sets, my model @argmax scores 0.634 on the mutated MBPP+ bugs and 0.569 on HumanEvalFix.",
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
        "Another method, or a version of my model",
        "Score on guard-removal tasks, where the instructions are guaranteed unclear",
        "Score on silent-edge tasks, where they are only probably unclear",
        "Score on inputs where at least two fixes disagree",
      ],
    },
    footer: "A 1.000 on guard removal is a side effect of how I built it. Silent edge and disagreeing are the columns that count.",
    notes: "Source: results/final/summary.md. Argmax variants decide by plain argmax so they are directly comparable with the baselines.",
    callout: {
      label: "Wrong fix or unclear task?",
      text: "On the disagreement slice my model scores 0.346 and the plain rule scores 0.441. So I have not shown that a learned model can tell an unclear task from a wrong fix.",
      tone: "warn",
    },
  },

  {
    id: "ablations",
    eyebrow: "13 · Results",
    title: "Taking parts out to see what breaks",
    layout: "table",
    hide: ["table"],
    badge: "FINAL",
    lead: "Each row removes one part of the model. All rows use \"highest score wins\", so they compare fairly with the other methods.",
    table: {
      columns: ["Variant", "Overall score", "Wrong fixes let through", "Good fixes kept"],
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
        "Full model with one part removed; compare with the first row",
        "Average score over the three verdicts: higher is better",
        "Wrong fixes accepted as correct: lower is safer",
        "Correct fixes accepted: higher is better",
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
    footer: "Running the fixes, not reading them, carries most of the signal. Suggestive, not decisive.",
    notes: "The code encoder alone is the weakest variant. The report's reading: execution evidence, not the code encoder alone, carries most of the signal. The no_contrastive false-accept spread (± 0.247) is large, so that difference is not meaningful. Source: results/final/summary.md.",
    callout: {
      label: "Which part matters?",
      text: "Without the evidence the score drops the most (0.419 to 0.360). Without the groups it drops the least (0.419 to 0.404). The code model alone never gets past 0.352.",
    },
  },

  {
    id: "bootstrap",
    eyebrow: "14 · Results",
    title: "The fancy model does not beat the simple rule",
    layout: "table",
    hide: ["table"],
    badge: "FINAL",
    lead: "I reshuffled the problems 2,000 times to see whether the gaps are real. A positive number means my model wins.",
    table: {
      columns: ["My model minus the other method", "Difference in overall score", "95% range", "p"],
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
        "The other method",
        "My model's score minus theirs: negative means they win",
        "The range the difference stays in for 95% of reshuffles; if it excludes zero the gap is real",
        "How likely a gap this big would be pure luck",
      ],
    },
    charts: [
      {
        kind: "forest",
        title: "My model minus the other method, overall score (95% range)",
        caption: "Left of zero: the other method wins. The AI judge's range crosses zero, so my model and the AI judge cannot be told apart.",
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
    footer: "2,000 reshuffles of the problems, first run.",
    notes: "Every difference against a rule baseline is significant and negative; LLM-as-judge is a coin flip against the full model. Source: results/final/summary.md, results/final_judge/summary.md.",
    callout: {
      label: "What the model offers",
      text: "My model's value is how it behaves, not its headline score. At the careful setting it lets through 2.7% of wrong fixes, against 50% for the disagreement rule. The price is keeping only 9.2% of the correct ones.",
      tone: "accent",
    },
  },

  {
    id: "wording",
    eyebrow: "The wording test: result",
    title: "The wording test did not work, and that is a result too",
    layout: "text",
    hide: ["table"],
    badge: "FINAL · NEGATIVE RESULT",
    lead: "Did the answers move with the wording on the unclear inputs? Not in any way you could use.",
    stats: [
      { value: "129", label: "bugs tested", tone: "accent" },
      { value: "4,253", label: "inputs checked (389 unclear, 3,864 clear)", tone: "accent" },
      { value: "148", label: "inputs where fixes disagreed", tone: "warn" },
      { value: "41", label: "of those were unclear ones", tone: "bad" },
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
        title: "How well each signal spots the unclear inputs (0.5 is a coin flip)",
        caption: "The wording test never raised a false alarm, which is good. But it caught only 0.5% of the unclear inputs.",
        domain: [0, 1],
        ref: { value: 0.5, label: "chance" },
        rows: [
          { label: "how spread out the groups are", value: 0.663, tone: "muted" },
          { label: "do the fixes disagree?", value: 0.656, tone: "muted" },
          { label: "wording test, p-value", value: 0.496, tone: "bad" },
          { label: "wording test, information", value: 0.375, tone: "bad" },
        ],
      },
    ],
    footer: "Three rewordings: syntax-tree reprint (144 bugs), parameter renaming (88), sentence reordering (37). Source: results/wording_full/summary.json.",
    notes: "Rewordings were applied to the 150 reviewed ambiguous variants and 50 HumanEvalFix controls with identical generator settings. Permutation test at alpha = 0.05: false-alarm rate on determined inputs 0.000; power on silent inputs 0.005 (0.049 on silent inputs with disagreement). Per rewording w1 / w2 / w3: false alarm 0.000 / 0.000 / 0.000; power on silent-with-disagreement 0.053 / 0.000 / 0.000.",
    callout: {
      label: "RQ5 verdict",
      text: "Negative. The wording signal is no better than a coin flip at spotting unclear inputs, and fixes almost never disagree where the instructions are unclear anyway. My guess: type hints and coding habits quietly fill in the gaps, and rewording cannot remove them.",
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
      { label: "Small generator", text: "The fixes come from a 1.5B model. Bigger models go wrong in different ways and may disagree less." },
      { label: "Made-up ambiguity", text: "Tasks I made unclear on purpose are a stand-in for real ones. Silent-edge labels are noisier than guard-removal labels." },
      { label: "Judgement calls", text: "I threw out 12 variants after reading them. A few borderline negative-number cases remain (prime_num, is_perfect_square)." },
      { label: "Only seen ambiguity", text: "A task counts as unclear only if the sampled fixes happened to disagree, so some unclear tasks are labelled correct." },
      { label: "Scope", text: "HumanEval is probably in the generator's training data, so I report the mutated MBPP+ bugs separately. Whole-repository repair is out of scope." },
      { label: "Safety and results", text: "The sandbox limits time and memory but not files or network. And the wording test was negative." },
    ],
  },

  {
    id: "not-done",
    eyebrow: "Not done",
    title: "What I did not get to",
    layout: "text",
    style: "grid",
    lead: "One laptop, one deadline. Here is exactly where the evidence stops, so nobody has to guess.",
    bullets: [
      { label: "No headline win", text: "My reviewer does not beat the disagreement rule on macro-F1. I am reporting that as the result, not burying it in an appendix." },
      { label: "Second sampling run", text: "scripts/run_diverse_sampling.sh (20 fixes per bug, more random) is in the repo but I did not run it, so it is not in the numbers." },
      { label: "Original tools", text: "SpecFix, PATCH-SIM, ODS, Prism, APPT, Invalidator and RePaCA cannot run on this Python data, so I rebuilt their main ideas instead." },
      { label: "QuixBugs", text: "Only 9 wrong fixes, so I report the transfer result but do not claim it." },
      { label: "Per-bug guarantee", text: "The wording test's false-alarm guarantee holds per input, not per bug. Pooling inputs across a bug makes it too lenient." },
      { label: "One excluded bug", text: "HumanEval/129#hef gave broken outputs (NaN) on the Apple GPU in both float16 and bfloat16, so I left it out (data/skip_generation.tsv)." },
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
    lead: "A reviewer that can say yes, no, or \"the instructions are unclear\".",
    closing: {
      points: [
        "Asking for three answers instead of two works. The labels came for free from hidden tests and deliberately unclear tasks.",
        "A simple rule beat my neural network on overall score (0.533 against 0.113). But my network was much safer: it let through 2.7% of wrong fixes against 50%. The catch is that it kept only 9.2% of the correct ones.",
        "Running the fixes taught the model more than just reading the code.",
        "The wording test did not show where a task is unclear. My guess is that type hints and normal coding habits already fill in most of the gaps.",
        "With a small model the cheap rule wins. Bigger models are next, and probably a bigger laptop.",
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
      text: "The tools got fast. The checking did not. People use AI a lot and trust it very little, and that gap is what my project is about.",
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
    lead: "Nobody is being lazy. A green check feels like a good reason to say yes. Usually it is. Sometimes it is not.",
    bullets: [
      { label: "It is fast", text: "An agent can propose a fix in seconds. Reading it properly takes minutes, and there are a lot of fixes." },
      { label: "Tests feel objective", text: "A passing test suite looks like proof. It is really a few examples that the fix happened to get right." },
      { label: "Nobody reads every patch", text: "Reviewers are busy. The green check is the one signal that is quick, so it gets all the trust." },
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
    lead: "Say you ask someone to find the average of a list, and you never say what to do when the list is empty. Two people can answer differently and both be reasonable. That is ambiguity.",
    bullets: [
      { label: "Empty input", text: "average([]) crashed in the buggy code. Should the fix give back 0, nothing, or an error? The instructions do not say, and all three stop the crash." },
      { label: "Negative numbers", text: "Is -4 a perfect square? Is -7 prime? The instructions usually never say, so different fixes give different answers." },
      { label: "Anything they skipped", text: "People writing instructions stop where they stop worrying. Whatever they did not think about is where fixes can disagree." },
    ],
    callout: {
      label: "How I got ground truth",
      text: "I started with good solutions and removed one rule about an odd case, along with the sentences and tests that mentioned it. Now I know exactly where the instructions go quiet. I made 162 of these, checked each by hand, and kept 150.",
      tone: "accent",
    },
  },

  {
    id: "wording-story",
    eyebrow: "The wording test",
    title: "My own idea: ask the same question in different words",
    layout: "text",
    lead: "If the instructions are clear, saying them differently should not change the right answer. If they are unclear, a model might fill the gap differently depending on how it was asked. So I reworded every bug report and watched where the answers moved.",
    bullets: [
      { label: "Reprint the code", text: "Print the function back out so the formatting changes and the meaning does not." },
      { label: "Rename parameters", text: "Call the list xs instead of numbers. Same task, different label." },
      { label: "Reorder sentences", text: "Shuffle the description. Same facts, different order." },
      { label: "The bet", text: "If the answers wobble when I reword things, that is probably where the instructions are unclear." },
    ],
    callout: {
      label: "Where it came from",
      text: "Fixes disagreeing cannot tell me whether a fix is wrong or the instructions are unclear, and I kept hitting that wall. Earlier researchers reword tasks to test whether models are robust. I borrowed their rewordings and asked the opposite question.",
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
      { label: "A bigger generator", text: "I used a small 1.5B model. Bigger models make different mistakes and may disagree a lot less." },
      { label: "Real ambiguity", text: "I made my unclear tasks on purpose. The real ones out there are messier." },
      { label: "More samples", text: "I wrote a second, more varied run (20 fixes per bug) and ran out of time. The code is in the repo, unused." },
      { label: "The original tools", text: "Most published methods only work on Java or need paid APIs, so I rebuilt their main ideas on my Python data." },
      { label: "A model that wins", text: "My network lost to a one-line rule. With more time I would find out why." },
      { label: "Beyond one function", text: "Every bug here is one small Python function. Big real projects are a different story." },
    ],
    footer: "The full limitations list is in the appendix.",
  },

  {
    id: "appendix",
    eyebrow: "Appendix",
    title: "The details",
    layout: "text",
    roomy: true,
    lead: "Everything that did not fit in the talk: the questions I started with, what other people have done, how the model and data work, and every table in full.",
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
    lead: "Average and spread over three runs. \"full\" uses carefully set cut-offs. \"@argmax\" just takes the highest score. Code model: frozen UniXcoder.",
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
