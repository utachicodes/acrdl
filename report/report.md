# Automated Code Review and Program Repair System Using Deep Learning

Ambiguity-aware assessment of LLM-generated patches: final report

Abdoullah Ndao

CS 4212 · Deep Learning & Neural Networks · Final project  |  3 December 2026

## Abstract

AI tools write a lot of code now, and increasingly they also try to fix our bugs. The reason I picked this project is that I was never that interested in AI on its own. I came from software engineering, and what caught my attention was how quickly we accept a fix once the tests go green. Passing the tests is the software engineering equivalent of saying "trust me bro", and we all know how that ends. A study published in November 2026 found that about a quarter of patches that pass the tests are still wrong.

I built a code reviewer, a neural network, that looks at every fix an LLM proposes and gives one of three answers: the fix is correct, it is overfitting (it passes the tests but is wrong), or the specification itself does not say what the right behaviour is, in which case the reviewer should ask the developer instead of guessing. The reviewer combines a frozen code encoder with execution evidence: it runs every plausible fix on generated inputs, groups fixes that behave the same way, and looks for signs of hard-coded test values. Labels need no human annotators. Hidden tests separate correct from overfitting fixes, and controlled underspecification, where I delete an edge-case clause and its tests, gives exact ground truth for where a specification is silent.

I prepared 978 bug instances from HumanEvalFix, MBPP+, QuixBugs and controlled ambiguous variants, generated 6,083 plausible patches with Qwen2.5-Coder-1.5B on my laptop, and trained the reviewer with three seeds and problem-level splits. On 6,060 patches after the documented exclusions, the honest result is that the simple disagreement rule is stronger than the neural reviewer. The reviewer reaches macro-F1 0.113 against 0.533 for the disagreement rule, with a paired bootstrap delta of -0.416 and p below 0.001. What the reviewer does offer is safety: it accepts 2.7% of overfitting patches against 50.1% for the disagreement rule, but it also keeps only 9.2% of correct patches against 86.1%. That is a conservative operating point, not an acceptance policy. The wording test I came up with is a negative result: meaning-preserving rewordings do not reveal where the specification is silent, because the type signature and ordinary conventions appear to act as a hidden spec. I report both outcomes as they are. The contribution is the three-way formulation, the automatic labels, the wording experiment and the honest comparison, not a claimed win over every baseline.

## 1  Why I Picked This Problem

Coding assistants are everywhere now and they are good at what they do. In the Stack Overflow Developer Survey 2026, 83% of developers said they use at least one AI tool, but only 6.6% trust it with important decisions and 48% trust its output only when they can easily check it [19]. That last number is the one that stuck with me: the real bottleneck is checking. Checking is weakest exactly where AI is being pushed hardest, in automatic bug fixing, where a fix is usually accepted as soon as the failing test passes.

There are two very different ways a fix that passes the tests can still be a problem.

**Overfitting.** The fix games the tests. It hard-codes a test value or quietly breaks inputs that used to work. About one in four test-passing agent patches on SWE-Gym is wrong [13].

**An unclear specification.** Sometimes the description never says what should happen. Take `average(numbers)`, which crashes on `[]`. Returning `0.0`, returning `None` and raising `ValueError` all make the crash go away, and the docstring does not say which one is wanted. Picking one silently is making a design decision for the developer. This is not rare: human reviewers could not decide on 51 of 77 sampled SWE-bench patches that behaved differently from the developer's fix [12].

What makes this hard is that both cases look the same from the outside. The candidate fixes disagree with each other. That is the question this project is built around.

**Research questions.**

RQ1. Can a reviewer that combines code and execution evidence accept fewer overfitting fixes than "tests pass", without throwing away good ones?

RQ2. When the candidates disagree, can it tell "some fixes are wrong" apart from "the specification is silent", better than a rule that calls every disagreement ambiguous?

RQ3. Which kind of evidence matters most?

RQ4. Does it still work on bugs the model cannot have memorised (freshly mutated MBPP+) and on a different benchmark (QuixBugs)?

RQ5. Does the way a model's answer changes when I reword the bug report, without changing its meaning, show where the specification is silent?

**What I am contributing.** (1) A three-way way of judging fixes, correct, overfitting or spec-ambiguous, that needs no reference fix from a developer. (2) Controlled underspecification, a way to build ambiguous bugs on purpose so I know exactly where the specification is silent. (3) A neural reviewer with a branch that looks at groups of candidates that behave the same way. (4) The wording test, a controlled experiment with a per-input false-alarm guarantee (Section 5). (5) The whole pipeline as a working package, `acrdl`, that runs on a laptop, plus a web testing platform and a PowerPoint deck.

## 2  What I Read

I started with the five papers from the ICSE 2026 session "AI for Software Engineering 9", then on 20 November I searched specifically for work on patch correctness and ambiguity, because I wanted to be sure I was not rebuilding something that already exists. Below is what each paper did and how this project is different.

### 2.1  ICSE 2026, AI for Software Engineering session

**LoopRepair** (Ye, Sun, Cao, Bo and Li. Well Begun is Half Done: Location-Aware and Trace-Guided Iterative Automated Vulnerability Repair. ICSE 2026, Distinguished Paper, arXiv:2512.20203). What it did: an LLM vulnerability-repair approach that first predicts where a patch should go, then scores test-failing candidate patches by whether they introduce new vulnerabilities and by taint-statement coverage, to pick the patch to refine next. It produced 27 plausible patches on 40 C/C++ vulnerabilities. How mine differs: its patch-quality scores are hand-designed, specific to vulnerabilities and used on failing patches to steer the search. I learn a three-way judge for patches that already pass the tests, including the case where the specification itself is ambiguous.

**Rethinking fine-tuned vulnerability repair** (Han et al. ICSE 2026, arXiv:2512.22633). What it did: re-evaluated fine-tuned repair models with semantic-preserving transformations of the test sets and showed that exact-match metrics and train/test overlap overstate what the models can do. How mine differs: less a competitor than a warning I took seriously. My labels come from running hidden tests rather than matching text, I split by problem, and I report a contamination-free subset of freshly mutated MBPP+ bugs separately.

**INTENTFIX** (Heo, Choi, Kim, Kim and Lee. INTENTFIX: Automated Logic Vulnerability Repair via LLM-Driven Intent Modeling. ICSE 2026). What it did: uses an LLM to turn the developer's implicit intent into a structured model, compares it with the code to find semantic gaps, then synthesises and refines a patch, reporting 64.5% patch accuracy on 1,107 real CVEs. How mine differs: INTENTFIX assumes the intent can be recovered and builds a fix from it. I judge fixes and try to notice when the specification does not pin the intent down, and in that case I ask instead of choosing.

**MGDebugger** (Shi, Wang, Wan, Wang and Gu. From Code to Correctness: Closing the Last Mile of Code Generation with Hierarchical Debugging. ICSE 2026, arXiv:2410.01215). What it did: breaks buggy code into a tree of subfunctions and debugs them bottom-up with LLM-simulated execution, reporting 97.6% repair success on HumanEvalFix. How mine differs: it counts a repair as successful when the tests pass, which is exactly the signal I argue is not enough. The two fit together: a reviewer like mine could sit on top of a strong generator like MGDebugger.

**LANTERN** (Luo et al. Unlocking LLM Repair Capabilities Through Cross-Language Translation and Multi-Agent Refinement. ICSE 2026, arXiv:2503.22512). What it did: translates a bug into a language in which the LLM repairs better, fixes it there and translates the fix back, on 5,068 bugs in 11 languages. How mine differs: it improves how fixes are generated. I work on how fixes are judged, so my reviewer does not care where the candidates came from.

### 2.2  Patch correctness and ambiguity

**PATCH-SIM** (Xiong et al. ICSE 2018, arXiv:1706.09120). Compares execution traces of the buggy and patched programs: passing tests should behave alike and failing tests differently. A hand-written heuristic, evaluated on Java. I use behaviour preservation as one of my input features, not as my contribution, and I learn from it with a third class.

**ODS** (Ye et al. arXiv:1910.12057). Classifies patches as correct or overfitting from static features of the code change, without running them. Binary and static only. A static-features classifier is one of my baselines.

**APPT** (Zhang et al. arXiv:2301.12453). Fine-tunes a pretrained language model on the code change to predict whether a patch is correct. Code text only, no execution evidence, two classes. My code branch is similar in spirit, and my ablations measure what execution evidence adds on top.

**Invalidator** (Le-Cong et al. arXiv:2301.01113). Infers program invariants from the buggy and developer-fixed programs and flags patches that break them. It needs the developer's reference fix, which a real reviewer would not have, and predicts two classes. My system never needs a reference fix.

**Crex** (Predicting Patch Correctness in Automated Repair of C Programs through Transfer Learning of Execution Semantics, Information and Software Technology). Learns embeddings of execution micro-traces with transfer learning and classifies C patches. Learned execution semantics, but binary labels and no notion of an ambiguous specification.

**Prism** (A Semantic-Based Approach to Overfitting Patch Detection, OOPSLA 2025). Trains a classifier on 66 semantic features from differential static analysis. Static and binary. I combine static smells with execution and cluster evidence and predict three classes.

**RePaCA** (arXiv:2507.22580). Fine-tunes a reasoning LLM with reinforcement learning to read the buggy and fixed code and decide whether a patch is correct or overfitting. No execution and two classes. I include an LLM-as-judge baseline in my evaluation.

**xTestCluster** (arXiv:2207.11082). Groups candidate patches by their outputs on generated tests so that developers review one patch per group. Their clusters are a tool for human review. I feed the cluster structure into a learned model that decides what the disagreement means.

**PatchFusion** (A Single Patch Is Not Enough: Deterministic Fusion of Repair Candidates, 2026, arXiv:2607.01597). Selects a patch by how strongly the other candidates agree with it, on SWE-bench. It treats agreement as evidence of correctness. In my data, disagreement can also mean the specification is silent, so I model both causes.

**SpecFix** (Automated Repair of Ambiguous Problem Descriptions for LLM-Based Code Generation, ASE 2025, arXiv:2505.07270). Samples many programs from a task description, clusters them by behaviour, treats a split as a sign of ambiguity and repairs the description. This is the closest idea I found, but it is about code generation, not repair, and it fixes the description rather than judging a patch. It cannot tell ambiguity apart from wrong programs, which is the question my project is built around.

**Abstain and Validate** (arXiv:2510.03217). An agent abstains on bugs it is unlikely to fix and rejects unlikely candidate patches. It abstains because a bug is hard. I abstain because the specification is ambiguous, and I report the exact input where it is silent.

**Evidence audit** (Wu et al. arXiv:2611.10837, November 2026). Audits what evidence supports patch-correctness claims and calls for an explicit "uncertain" label. It proposes a reporting protocol but no detector. I am trying to build the automatic detector it points toward.

**SWE-Gym data study** (arXiv:2611.30207, November 2026). Finds that wrong patches that pass the tests make up about a quarter of all passing patches. It measures the problem I am working on but does not propose a way to catch these patches.

**Code-MUE and ensemble semantic entropy** (arXiv:2607.12273, arXiv:2603.27098). Measure uncertainty from how differently sampled programs behave. I use the same semantic-entropy idea as a baseline and as one signal in the wording analysis, but I apply it to repair patches and to the question of silent inputs.

**ClarifyGPT** (Clarity Is Not Assumed: Understanding LLM-Based Code Generation under Ambiguous Requirements, arXiv:2604.21505). Detects ambiguous task descriptions for code generation. Like SpecFix, it works on the description, not on a repair patch.

After going through all of these papers I did not find one that treats an ambiguous specification as its own verdict in program repair, or that tries to separate the two reasons candidate fixes can disagree. Table 1 sums up the difference.

| Aspect | Prior work | My project |
|---|---|---|
| What is judged | Correct or overfitting (two classes) | Correct, overfitting or spec-ambiguous (three classes) |
| Ambiguity detection | Only for code generation (SpecFix) | For program repair, with the silent input reported |
| Candidate disagreement | A single signal of wrongness or agreement | A learned split into "some patches are wrong" and "the specification is silent" |
| Reference fix needed | Often (Invalidator, differential testing) | Never: spec, buggy program and visible tests only |
| Ground truth for ambiguity | None, human "uncertain" labels at best | Controlled underspecification gives exact silent inputs |

Table 1. How my project differs from what I read.

## 3  How my System Works

The system has four stages and only the last one is trained.

**Generating fixes.** I use Qwen2.5-Coder-1.5B-Instruct to write 10 candidate fixes per bug, at temperature 0.8 with at most 384 new tokens. I had access to a cloud GPU but chose to run it on my laptop's Apple M3 Pro GPU through PyTorch's `mps` backend, at roughly 45 seconds per bug. The prompt gives the model the specification, the buggy function and the failing tests written out in words, for example `f([]) raises IndexError; should return normally`. One bug, `HumanEval/129#hef`, produced NaN logits on the Apple GPU in both float16 and bfloat16. It is excluded and the reason is recorded in `data/skip_generation.tsv`.

**Filtering by visible tests.** Candidates that fail any visible test are discarded before the reviewer sees them. On HumanEvalFix only 27 of 858 plausible patches overfit. On MBPP+ mutants, which have about three visible tests per problem, 287 of 2,456 plausible patches overfit. That is where the overfitting class comes from.

**Collecting evidence.** Every fix that passes the visible tests is run, together with the buggy program and the other candidates, on the visible inputs plus about 100 generated inputs. All of this happens in a separate, isolated Python process with time and memory limits, because LLM-written code should never run inside my own program. From the outputs I compute a 30-number evidence vector per fix (does it keep the old behaviour where the old behaviour was fine, how many outputs it changes and whether those are edge cases, error rates, how the candidates cluster, and code smells such as hard-coded test values) and a 6-number summary of every group of candidates that behave identically.

**The model.** UniXcoder reads the specification, the buggy code and the diff of the fix. A small MLP reads the evidence vector. A two-layer Transformer, with no positional encoding because the groups have no order, reads the behaviour groups and asks how the fix's own group compares with the others. A gated fusion combines the three and outputs three probabilities. I train it with class-weighted cross-entropy plus a supervised contrastive loss over fixes of the same bug:

L = L_CE + 0.1 * L_SupCon

After training I calibrate the probabilities with temperature scaling. The reviewer accepts a fix only when it is confident enough to keep the false-accept rate at 5% on validation data, and it says "ambiguous" when that probability passes a second threshold tuned on validation data. Thresholds are fitted on out-of-fold predictions with cross-fitting, because the first validation split held only 3 to 10 examples of the rare classes and the tuned thresholds were unstable. Cross-fitting cut the seed-to-seed spread of macro-F1 from about 0.20 to about 0.05. Every model is also reported with plain argmax decisions, because the baselines decide by argmax too.

**How I compare against existing tools.** Most patch-correctness tools (PATCH-SIM, ODS, Prism, Invalidator) only run on Java bugs from Defects4J, and some need the developer's fix, so I cannot run them on my Python bugs. Instead I reimplement the core idea of each one on exactly my data: a PATCH-SIM-style behaviour rule, an ODS and Prism-style static-features classifier, a code-only encoder for APPT, the same 1.5B model as an LLM judge for RePaCA, and a semantic-entropy rule for SpecFix and Code-MUE. Every baseline sees the same training data, calibration data and test bugs as my model, which makes the comparison fairer than quoting numbers from papers that used different data.

## 4  Data and Labels

| Set | Bugs | Plausible patches | Correct | Overfitting | Ambiguous |
|---|---:|---:|---:|---:|---:|
| HumanEvalFix | 147 (+1 excluded) | 858 | 831 | 27 | 0 |
| MBPP+ with injected bugs | 372 | 2,456 | 2,169 | 287 | 0 |
| Ambiguous variants | 162 (150 kept) | 938 | 790 | 92 | 56 |
| QuixBugs (different benchmark) | 28 | 157 | 148 | 9 | 0 |
| Meaning-preserving rewordings | 269 | 1,674 | 1,515 | 63 | 96 |
| Total | 978 | 6,083 | 5,453 | 478 | 152 |

Table 2. The data I prepared. A further 23 records are removed by `data/excluded_variants.tsv`, leaving 6,060 labelled patches for the experiments below.

**Labels, without hand-labelling.** A fix that fails any hidden test is overfitting. A fix that passes everything is correct, unless its problem has inputs where I know the specification is silent and the passing candidates behave differently on them, in which case they are ambiguous. Hidden tests from HumanEval+ and MBPP+ are only kept if the reference solution reproduced them in my sandbox.

**Building ambiguous bugs on purpose.** To know exactly where a specification is silent, I create the silence myself. Guard removal takes a correct solution and deletes one edge-case check, an `if` that just returns or raises. The inputs whose behaviour changes are exactly the ones that check handled. I delete the parts of the docstring and the examples that describe those inputs, remove every test on them, and keep one crash as the bug report, which recreates the `average([])` situation. Silent edge classes do the same for empty, zero or negative inputs while keeping the original bug. I did not fully trust the automatic version, so I read the variants myself. 12 of 162 were broken: in some the docstring still gave the answer away, in others the script had cut out the whole description, and one used a boolean as a number. I excluded those and wrote down why. Data is split 70/15/15 by problem, stratified by which rare labels a problem contains, so a problem and its variants never end up in both training and testing.

## 5  A New Idea: the Wording Test

While looking at real cases I kept getting stuck on the same question. When the candidates disagree, is it because some of them are wrong, or because the specification never said? Counting disagreement cannot tell. One real example from my data: after I removed the sentence "Empty sum should be equal to 0 and empty product should be equal to 1" from `sum_product`, nine of ten candidates still returned `(0, 1)` on `[]` and one raised an error. Is that an ambiguous specification, or one bad fix?

My idea is to treat this as an experiment. I reword the bug report without changing what it means, generate new candidates, and see whether their answers move. If the specification decides what `f(x)` should be, rewording it cannot change the right answer, so the candidates' behaviour on `x` should not depend on the wording. Mistakes still happen, but equally often under every wording. If the specification is silent on `x`, the model is guessing, and a guess can follow small changes in the wording.

So instead of asking "do the candidates disagree?", I ask "does their behaviour depend on wording that should not matter?" I measure this as the mutual information between a candidate's behaviour `B` on an input and the wording `W` it was generated from:

I(B; W | x) = H(B | x) - H(B | W, x)

Wrong fixes add noise inside every wording. A silent specification shows up as a difference between wordings. I use three rewordings that cannot change the meaning, and I check every one automatically: the reference solution must still pass every test and the bug must still show.

| Rewording | What changes | Bugs |
|---|---|---:|
| w1, reformat | the buggy function is re-printed from its syntax tree, same program, different text | 144 |
| w2, rename | parameters get synonyms everywhere, for example `numbers` to `values` | 88 |
| w3, reorder | independent docstring sentences after the first appear in reverse order | 37 |

Table 3. The rewordings, applied to the 150 ambiguous variants and to 50 HumanEvalFix bugs with complete specifications as controls, 269 reworded bugs in total.

**What I can actually guarantee.** If, on inputs the specification decides, the wording really cannot matter (my one assumption, A1), then a permutation test over the wording labels wrongly flags such an input as ambiguous at most 5% of the time. What I cannot guarantee is that the model's guesses actually follow the wording. That is the experiment, and because I built the ambiguity myself, I know exactly which inputs are silent and can measure it.

**The result is negative.** 129 bugs had candidates from at least two wordings, giving 4,253 inputs, of which 389 are known-silent and 148 have candidate disagreement. On those 148 inputs:

| Signal | AUROC for silent versus determined |
|---|---:|
| Disagreement | 0.656 |
| Semantic entropy | 0.663 |
| Wording mutual information | 0.375 |
| 1 minus permutation p value | 0.496 |

The dependence signal is at or below chance and worse than the two behaviour-only signals. At alpha 0.05 the false-alarm rate on determined inputs is 0.000, so A1 is not contradicted at the level of individual inputs, but the power on silent inputs is only 0.005. Each rewording separately has zero false alarms, but w2 and w3 have no power at all. Pooling per-input p values with Fisher's method is anti-conservative, with 14.3% of determined bugs below 0.05, so I make no bug-level claim.

The model almost never changes its behaviour on a silent input when the wording changes. A concrete reason is that the type signature survives every rewording: a docstring that no longer says what to do on an empty list still carries `-> Optional[str]`, and the model returns `None`, as it does under the original wording. That is an informative negative result. For a small code model, conventions and types behave as a hidden spec that rewording cannot remove.

## 6  What I Actually Ran

The generation run was the hardest part of the project, and it is worth recording what happened. The first overnight run died when my development session closed. Running other GPU work at the same time slowed generation from 45 seconds to more than 13 minutes per bug. Everything now runs detached and saves after every bug, so nothing was lost, but it cost me most of a day. A memory fix, a skip-and-continue rule and a watchdog followed. One bug, `HumanEval/129#hef`, had to be skipped entirely because each attempt left GPU memory in a state that slowed every later bug to a crawl.

By 30 November all generation had finished: 6,083 plausible patches across 978 bug instances. I then ran the wording analysis on the full 269 reworded bugs and the final experiments with three seeds. The LLM-as-judge baseline needed 2,371 verdicts from the same 1.5B model, at about 0.55 seconds each. The judge turned out to be weak: it labels 1,679 of 2,371 patches overfitting and reaches only 0.197 macro-F1.

## 7  Results

All numbers below come from `results/final/results.json` and `results/final_judge/results.json`, three seeds, 70/15/15 problem-level splits, mean +/- standard deviation on the test split.

| Method | Macro-F1 | False accept | Correct recall | Abstain precision | Abstain recall | Accuracy |
|---|---:|---:|---:|---:|---:|---:|
| Tests only | 0.317 +/- 0.003 | 1.000 | 1.000 | 0.000 | 0.000 | 0.907 |
| Disagreement rule | **0.533 +/- 0.065** | 0.501 | 0.861 | 0.226 | 0.675 | 0.832 |
| Semantic entropy | 0.432 +/- 0.014 | 0.501 | 0.932 | 0.000 | 0.000 | 0.874 |
| PATCH-SIM style | 0.380 +/- 0.017 | 0.857 | 0.979 | 0.000 | 0.000 | 0.897 |
| Static GBDT | 0.337 +/- 0.014 | 0.966 | 0.994 | 0.000 | 0.000 | 0.904 |
| LLM as judge | 0.197 +/- 0.023 | 0.182 | 0.314 | 0.000 | 0.000 | 0.330 |
| Full model | 0.113 +/- 0.053 | **0.027** | 0.092 | 0.038 | 0.324 | 0.139 |
| Full model @argmax | 0.419 +/- 0.030 | 0.605 | 0.937 | 0.000 | 0.000 | 0.872 |

Table 4. Main comparison. The disagreement rule wins on macro-F1 by a wide margin. The reviewer's calibrated operating point is far safer but keeps only 9.2% of correct patches.

| Method | HumanEvalFix | MBPP+ mutants | Guard removal | Silent edge | Candidates disagree |
|---|---:|---:|---:|---:|---:|
| Tests only | 0.492 | 0.471 | 1.000 | 0.311 | 0.285 |
| Disagreement | 0.408 | 0.422 | 1.000 | **0.554** | **0.441** |
| Semantic entropy | **0.665** | **0.646** | 1.000 | 0.385 | 0.390 |
| PATCH-SIM style | 0.606 | 0.564 | 1.000 | 0.310 | 0.363 |
| Static GBDT | 0.599 | 0.435 | 1.000 | 0.310 | 0.314 |
| Full model @argmax | 0.569 | 0.634 | 1.000 | 0.388 | 0.346 |

Table 5. Macro-F1 by subset. Guard-removal F1 of 1.000 is largely a construction artifact because ambiguity is guaranteed there. The silent-edge and disagreeing slices are the informative comparisons.

| Variant | Macro-F1 | False accept | Correct recall |
|---|---:|---:|---:|
| Full @argmax | 0.419 | 0.605 | 0.937 |
| Code only @argmax | 0.352 | 0.848 | 0.935 |
| No code @argmax | 0.417 | 0.607 | 0.940 |
| No evidence @argmax | 0.360 | 0.828 | 0.956 |
| No clusters @argmax | 0.404 | 0.646 | 0.932 |
| No contrastive @argmax | 0.403 | 0.567 | 0.927 |

Table 6. Ablations with argmax decisions. Removing the evidence branch costs the most. The code encoder alone is never enough.

| Baseline | Delta macro-F1 | 95% CI | p |
|---|---:|---:|---:|
| Tests only | -0.142 | [-0.384, -0.047] | 0.001 |
| Disagreement | -0.416 | [-0.530, -0.215] | < 0.001 |
| Semantic entropy | -0.252 | [-0.571, -0.149] | < 0.001 |
| PATCH-SIM style | -0.181 | [-0.450, -0.074] | < 0.001 |
| Static GBDT | -0.141 | [-0.351, -0.046] | 0.001 |
| LLM as judge | +0.000 | [-0.167, +0.089] | 0.920 |

Table 7. Paired bootstrap over problems, 2,000 resamples, first seed, calibrated full model minus each baseline.

**Answering the questions.** RQ1: the reviewer is much safer than test-based acceptance, 2.7% false accepts against 100%, but it keeps only 9.2% of correct patches against 100%, so it is not a drop-in replacement. RQ2: not achieved. On the disagreeing slice the disagreement rule reaches 0.441 and the reviewer 0.346. RQ3: execution evidence carries most of the signal; removing it drops macro-F1 from 0.419 to 0.360, and code only reaches 0.352. RQ4: the reviewer transfers about as well as the learned baselines, with 0.634 on mutated MBPP+ and 0.569 on HumanEvalFix at argmax, but it does not beat them. QuixBugs has only 9 overfitting patches, so that result is reported but not claimed. RQ5: negative, as described in Section 5.

**Honest summary.** Every difference against a baseline is significant and negative. These numbers do not support the claim that a learned reviewer beats a simple rule on this data. They do support a narrower claim: a three-way reviewer can be trained without human labels, it can be made very conservative, and the execution evidence is where its signal lives.

## 8  What Could Not Be Done In Time

The central win is not shown. The learned reviewer does not beat the disagreement rule on macro-F1. I report that as the result.

A higher-temperature pass with 20 candidates at temperature 1.0 is provided as `scripts/run_diverse_sampling.sh` but was not run, so it is not part of the final numbers. The original external tools cannot run on this Python data, so their cores were reimplemented on identical splits. QuixBugs has only 9 overfitting patches, so transfer there is too noisy for a claim. The wording guarantee is per input; pooled p values are anti-conservative, so I make no bug-level claim. One bug, `HumanEval/129#hef`, was excluded for NaN logits on Apple Silicon in both float16 and bfloat16. The November progress PDF and Word snapshot were not rebuilt with the final numbers; this document is the final report.

## 9  Risks and Limitations

**Small generator.** Patches come from a 1.5B model on a laptop. Larger models overfit differently and may disagree less, so these results may not carry over.

**Synthetic ambiguity.** Controlled underspecification is a stand in for real ambiguity. Silent-edge labels are noisier than guard-removal labels because some docstrings still imply the edge behaviour. I report them separately.

**Automatic spec reduction is imperfect.** Manual review removed 12 of 162 variants. Borderline cases remain, such as negative inputs to `prime_num` and `is_perfect_square`, where mathematics suggests `False` but raising an error is also a reasonable design.

**Observed ambiguity.** A bug counts as ambiguous only if sampled candidates happen to disagree. With few samples, some ambiguous bugs are labelled correct.

**Scope.** Single-function Python bugs. Repository-level repair is out of scope.

**Contamination.** HumanEval is likely in the generator's training data. Mutated MBPP+ is reported separately for this reason.

**Sandbox.** Generated code runs in a separate process with time and memory limits but without file-system or network isolation.

## Reproducibility

Everything runs from the repository on an Apple Silicon laptop:

```bash
pip install -e ".[data,ml,dev]"
acrdl prepare-data --out data/processed
scripts/run_all_generation.sh        # full queue, resumable, restarts every 15 bugs
python scripts/wording_analysis.py --out results/wording_full --perm 1000
python scripts/run_llm_judge.py --data ... --bugs ... --out results/llm_judge.json
python scripts/run_experiments.py --data ... --llm-judge results/llm_judge.json
python scripts/build_presentation_pptx.py
```

The single-file submission is `code.py` with `dataset.csv` and `report.pdf`. Running `python code.py` rebuilds the reported evaluation from the shipped patches. Figures are generated by `scripts/make_figures.py` into `report/figures/`. The web apps are in `presentation/web/` and `platform/`.

## References

[1] Xiong et al. Identifying Patch Correctness in Test-Based Program Repair. ICSE 2018.

[2] Ye et al. Automated Classification of Overfitting Patches with Statically Extracted Code Features. arXiv:1910.12057.

[3] Zhang et al. APPT: Boosting Automated Patch Correctness Prediction via Fine-tuning Pre-trained Models. arXiv:2301.12453.

[4] Le-Cong et al. Invalidator: Automated Patch Correctness Assessment via Semantic and Syntactic Reasoning. arXiv:2301.01113.

[5] Crex: Predicting Patch Correctness in Automated Repair of C Programs through Transfer Learning of Execution Semantics. Information and Software Technology.

[6] A Semantic-Based Approach to Overfitting Patch Detection (Prism). OOPSLA 2025.

[7] RePaCA: Leveraging Reasoning Large Language Models for Static Automated Patch Correctness Assessment. arXiv:2507.22580.

[8] Test-based Patch Clustering for Automatically-Generated Patches Assessment. arXiv:2207.11082.

[9] A Single Patch Is Not Enough: Deterministic Fusion of Repair Candidates. arXiv:2607.01597.

[10] Automated Repair of Ambiguous Problem Descriptions for LLM-Based Code Generation (SpecFix). ASE 2025.

[11] Abstain and Validate: A Dual-LLM Policy for Reducing Noise in Agentic Program Repair. arXiv:2510.03217.

[12] Wu et al. Patch Correctness in Automated Program Repair: A Five-Dimensional Evidence Framework and Cross-Benchmark Audit. arXiv:2611.10837.

[13] What Makes Good Data for Training Coding Agents? A Systematic Study on SWE-Gym. arXiv:2611.30207.

[14] Muennighoff et al. OctoPack: Instruction Tuning Code Large Language Models (HumanEvalPack).

[15] Liu et al. Is Your Code Generated by ChatGPT Really Correct? (EvalPlus). NeurIPS 2023.

[16] Lin et al. QuixBugs: A Multi-Lingual Program Repair Benchmark Set.

[17] Guo et al. UniXcoder: Unified Cross-Modal Pre-training for Code Representation. ACL 2022.

[18] Khosla et al. Supervised Contrastive Learning. NeurIPS 2020.

[19] Stack Overflow Developer Survey 2026, AI section.

[20] Ye, Sun, Cao, Bo and Li. Well Begun is Half Done: Location-Aware and Trace-Guided Iterative Automated Vulnerability Repair. ICSE 2026.

[21] Han et al. Rethinking the Capability of Fine-Tuned Language Models for Automated Vulnerability Repair. ICSE 2026.

[22] Heo et al. INTENTFIX: Automated Logic Vulnerability Repair via LLM-Driven Intent Modeling. ICSE 2026.

[23] Shi et al. From Code to Correctness: Closing the Last Mile of Code Generation with Hierarchical Debugging. ICSE 2026.

[24] Luo et al. Unlocking LLM Repair Capabilities Through Cross-Language Translation and Multi-Agent Refinement. ICSE 2026.

[25] Code-MUE: Measuring Code LLMs' Uncertainty through Execution-based Semantic Interaction Graphs. arXiv:2607.12273.

[26] Predicting Program Correctness By Ensemble Semantic Entropy. arXiv:2603.27098.

[27] Clarity Is Not Assumed: Understanding LLM-Based Code Generation under Ambiguous Requirements. arXiv:2604.21505.
