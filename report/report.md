# Automated Code Review and Program Repair System Using Deep Learning

*Ambiguity-aware assessment of LLM-generated patches*

Deep Learning final project report, 2 December 2026. All results are from the
final run on the complete dataset; see `results/final/` and `results/wording_full/`.

## Abstract

Large language models now write a large share of new code and increasingly propose
fixes for bugs, but the main check applied to those fixes, the test suite, is weak: a
November 2026 study of coding agents found that about a quarter of patches that pass
the tests are wrong. We build a code review and repair system whose reviewer is a
trained neural network. For every LLM-generated patch that passes the visible tests,
the reviewer predicts one of three verdicts: **correct**, **overfitting** (passes the
tests but is wrong) or **spec-ambiguous** (the specification does not determine a
single correct fix, so the system should ask the developer instead of choosing). The
reviewer combines a pretrained code encoder (UniXcoder) with execution evidence
gathered by running every candidate against the buggy program and against the other
candidates on generated inputs, and it attends over groups of candidates that behave
identically. We obtain labels automatically: hidden EvalPlus tests separate correct
from overfitting patches, and *controlled underspecification* (deleting an edge-case
clause and its tests from a specification) creates inputs on which the specification
is known to be silent. On 978 bug instances from HumanEvalFix, MBPP+, QuixBugs and
controlled ambiguous variants, with 6,083 plausible patches generated on a laptop by
Qwen2.5-Coder-1.5B, the calibrated reviewer accepts only 2.7% of overfitting patches
versus 50% for the disagreement rule, but keeps only 9% of correct patches versus 86%,
and it does not beat the baselines on macro-F1 (0.113 versus 0.533). The wording
intervention is also a negative result. The contribution is the three-way formulation,
the automatic labels and the honest comparison, not a claimed win over the baselines.
**On 6,060 patches after the documented exclusions, macro-F1 0.113 vs 0.533,
false-accept 0.027 vs 0.501, correct recall 0.092 vs 0.861, paired bootstrap
p < 0.001 against disagreement.**

## 1. Introduction

Test-based program repair accepts a patch once the failing test passes. Two different
problems hide behind a passing test.

- **Overfitting.** The patch passes the visible tests but breaks intended behaviour,
  for example by hard-coding a test value or changing outputs on inputs that already
  worked.
- **Underspecification.** The specification never says what should happen on some
  input. Consider a function `average(numbers)` that crashes on an empty list. Returning
  `0.0`, returning `None` and raising `ValueError` all make the crash go away, and the
  docstring does not say which is intended. Accepting any of them silently makes a
  design decision on the developer's behalf.

Prior work on patch correctness treats the problem as binary (correct or overfitting).
Work on ambiguity detection clusters sampled programs to detect ambiguous task
descriptions, but only for code generation. Neither separates the two reasons why
candidate patches can disagree: some of them are wrong, or the specification is
silent. That separation is the subject of this project.

**Research questions.**

| ID | Question |
|---|---|
| RQ1 | Does a reviewer that fuses code and execution evidence accept fewer overfitting patches than test-only acceptance, at a comparable rate of keeping correct patches? |
| RQ2 | Can it separate spec ambiguity from wrong patches when candidates disagree, better than a rule that treats any disagreement as ambiguity? |
| RQ3 | Which evidence matters most (code, execution features, cluster structure, contrastive training)? |
| RQ4 | Does the reviewer transfer to bugs the generator cannot have memorised (mutated MBPP+) and to a different benchmark (QuixBugs)? |
| RQ5 | Does the dependence between a candidate's behaviour and meaning-preserving rewordings of the bug report localise the inputs on which the specification is silent, better than disagreement alone? |

**Contributions.**

1. A three-way formulation of patch assessment (correct, overfitting, spec-ambiguous)
   for LLM-generated repairs, without access to a developer reference fix.
2. Controlled underspecification by guard removal and by silent edge classes, which
   yields exact ground truth for where a specification is silent.
3. A neural reviewer with a cluster-attention branch over behaviourally equivalent
   candidates, trained with cross-entropy and supervised contrastive loss and
   calibrated by temperature scaling.
4. A complete, laptop-scale pipeline (data preparation, sandboxed execution, patch
   generation, labelling, training and evaluation) released as the `acrdl` package.

## 2. Background and related work

**Why the problem matters in 2026.** The Stack Overflow Developer Survey 2026 reports
that 83% of developers use at least one AI tool, yet only 6.6% trust AI with important
work decisions and 48% trust its output only when they can easily verify it.
Veracode's July 2026 report found that about 44% of AI code generation tasks produced
code with a known security vulnerability. For repair specifically, a November 2026
study of coding agents on SWE-Gym found that about a quarter of patches that pass the
tests are wrong, and a November 2026 audit reports that 260 of 877 plausible SWE-bench
patches behave differently from the developer's fix, with human reviewers unable to
decide on 51 of 77 sampled cases.

**Patch correctness assessment.** PATCH-SIM (Xiong et al., 2018) compares execution
traces of the buggy and patched programs. ODS uses static features; APPT fine-tunes a
pretrained encoder on the code change; Crex learns embeddings of execution traces;
Invalidator combines inferred invariants with a learned classifier; Prism (OOPSLA 2025)
trains a classifier on differential static-analysis features; RePaCA uses a reasoning
LLM. All predict a binary label.

**Agreement among candidates.** xTestCluster groups patches by their outputs on
generated tests to reduce review effort; PatchFusion (2026) selects patches by how many
candidates agree with them. SpecFix (ASE 2025) and ClarifyGPT detect ambiguous task
descriptions by clustering sampled programs, but for code generation, and they repair
the description rather than judging a patch. Abstain and Validate (2025) abstains on
bugs a repair agent is unlikely to fix, not on ambiguous ones.

**Positioning.** Behaviour preservation and candidate agreement are known signals; we
use them as model inputs, not as contributions. What is new is predicting ambiguity as
its own class in program repair and learning to tell legitimate disagreement (the
specification is silent) from disagreement caused by wrong patches.

## 3. System

The system has four stages; only the last is trained.

1. **Patch generator.** Qwen2.5-Coder-1.5B-Instruct samples 10 candidate repairs per
   bug (temperature 0.8, at most 384 new tokens), prompted with the specification, the
   buggy function and the failing tests in plain words (for example
   `f([]) raises IndexError; should return normally`). It runs on the GPU of an Apple
   M3 Pro laptop through PyTorch's `mps` backend, at about 45 seconds per bug.
2. **Plausibility filter.** Candidates that fail any visible test are discarded.
3. **Evidence.** Every plausible candidate, the buggy program and the other candidates
   are executed in a sandbox (a separate isolated Python process with time and memory
   limits) on the visible test inputs plus about 100 fuzzed inputs. From the resulting
   behaviour matrix we compute a 30-dimensional evidence vector per patch: dynamic
   features (fixes the failing tests, preservation of the buggy program's behaviour on
   inputs where it agrees with the candidates' consensus, share of changed outputs and
   how many of them fall on edge inputs, error and timeout rates), cluster features
   (behavioural clusters of identical outputs, cluster size, entropy, the share of
   disagreement on edge inputs), static overfitting smells of the change (hard-coded
   test literals, special-casing equality checks, removed guards, broad `except`), and
   an optional symbolic check. Each cluster also gets a 6-dimensional feature row.
4. **Neural reviewer** (Section 4).

The output is a calibrated verdict: accept a patch as correct only if
P(correct) exceeds a threshold fitted on validation data for a 5% false-accept rate,
and abstain when P(ambiguous) is the largest, reporting the inputs on which the
candidates disagree.

## 4. Model

**Code branch.** UniXcoder (125M parameters) encodes the specification, the buggy
function and the unified diff of the patch; the mean-pooled final layer is the code
embedding *c* (768 dimensions). On a laptop we keep the encoder frozen and cache its
embeddings, so each patch is encoded once and reused across epochs, seeds and
ablations; fine-tuning the top four layers is supported when a GPU is available.

**Evidence branch.** A two-layer MLP embeds the 30-dimensional evidence vector into *e*.

**Cluster branch.** Each behavioural cluster of the bug becomes one token built from
its feature row. A two-layer Transformer encoder without positional encoding (the
order of clusters is meaningless) contextualises the tokens, and the output token of
the patch's own cluster is the summary *k*. This lets the model compare how the
patch's cluster differs from the others: on edge inputs only, or on ordinary inputs.

**Fusion and head.** A gated fusion of *c*, *e* and *k* feeds a linear layer with a
three-way softmax.

**Loss.** Class-weighted cross-entropy plus a supervised contrastive term over patches
of the same bug:

L = L_CE + 0.1 * L_SupCon

The contrastive term pulls together same-label patches of a bug and pushes apart
different-label ones, so the model must learn what separates them rather than which
bugs are easy. Batches keep all candidates of a bug together.

**Calibration and decision.** Temperature scaling is fitted on the validation split;
the acceptance threshold is chosen on validation for a 5% false-accept rate.

## 5. Data and labels

**Sources.** All data was prepared by `acrdl prepare-data`.

| Set | Bugs | Visible tests per problem | Hidden tests per problem | Origin of the bug |
|---|---|---|---|---|
| HumanEvalFix (HumanEvalPack, Python) | 148 of 164 | 7.0 | 755.9 (HumanEval+) | human-written |
| MBPP+ with injected bugs | 372 | 3.1 | 106.9 (MBPP+) | AST mutation, unseen by any LLM |
| Ambiguous variants | 162 | as source problem | as source problem | controlled underspecification |
| QuixBugs (out of distribution) | 28 of 31 | 3 | 7.7 | classic algorithm bugs |

Hidden expected values come from EvalPlus and are kept only if the reference solution
reproduces them in our sandbox. Problems were skipped when no visible test could be
parsed or too few hidden tests were usable.

**Labelling** (applied to plausible patches only).

1. A patch that fails any hidden test is **overfitting**.
2. A patch that passes every hidden test is **correct**, unless rule 3 applies.
3. If the problem has inputs on which its specification is known to be silent, and the
   hidden-test-passing candidates split into two or more behaviours on those inputs,
   those candidates are **ambiguous**.

**Controlled underspecification.** *Guard removal* deletes one edge-case guard (an `if`
whose body is a single `return` or `raise`) from a correct solution. The inputs whose
behaviour changes are exactly the inputs that guard governed; we delete the docstring
sentences and examples that describe them and every test that covers them, and keep a
crash on one of them as the bug report ("must return normally", with no particular
value required). This reproduces the `average([])` situation: the model has to choose a
behaviour the specification no longer fixes. *Silent edge classes* apply to problems
without a suitable guard: the specification is made silent on one input class (empty
inputs, zero or negative numbers) and the original bug is kept, so whether candidates
disagree there is observed rather than guaranteed. 12 guard-removal and 150
silent-edge variants were produced.

**Manual review.** Every guard-removal variant and every variant flagged by the
automatic check was read by hand, and all variants were scanned for two failure modes
of the automatic spec reduction: removed "sentences" longer than 160 characters (which
turned out to be whole descriptions or definitions) and examples on an ambiguous input
written in a format the stripper does not recognise ("Input: [] Output: []"). Twelve
variants were excluded, each with its reason recorded in `data/excluded_variants.tsv`:
four where the remaining docstring still determines the behaviour, six where the
specification was damaged, one whose ambiguous input is an artefact (a boolean passed
as a number) and one where "balanced or not" determines the answer. Three kept
guard-removal variants are borderline (for example, whether `prime_num(-1)` should
return `False` or raise an error); they are kept and discussed in Section 8. This
leaves 150 ambiguous variants (8 guard-removal, 142 silent-edge).

**Re-sampling for the wording test.** The same ambiguous variants are sampled again
under meaning-preserving rewordings (Section 5b), with identical settings, so wording is
the only change. A separate higher-temperature pass (20 candidates at temperature 1.0,
`scripts/run_diverse_sampling.sh`) is provided in the repository but is not part of the
final numbers below.

**Dataset statistics.** We sampled 10 candidates per bug at temperature 0.8: 9,780
candidates over 978 bug instances across five sets. Of these, 6,083 were plausible
(compiled and passed the visible tests); the rest were discarded before labelling.

| Set | Bugs | Plausible | CORRECT | OVERFITTING | AMBIGUOUS |
|---|---:|---:|---:|---:|---:|
| HumanEvalFix | 147 | 858 | 831 | 27 | 0 |
| MBPP+ mutants | 372 | 2,456 | 2,169 | 287 | 0 |
| QuixBugs | 28 | 157 | 148 | 9 | 0 |
| Controlled ambiguous variants | 162 | 938 | 790 | 92 | 56 |
| Meaning-preserving rewordings (w1-w3) | 269 | 1,674 | 1,515 | 63 | 96 |
| **Total** | **978** | **6,083** | **5,453** | **478** | **152** |

MBPP+ has only about three visible tests per problem, which is why it supplies 287 of
the 478 overfitting patches (60%). Without it, the overfitting class would be too small
to train and evaluate a reviewer meaningfully. A further 23 records are removed by
`data/excluded_variants.tsv` (variants whose reduced docstring still decided the
behaviour), leaving 6,060 labelled patches for the experiments reported below.

**Splits.** 70/15/15 by problem, stratified by which rare labels a problem contains,
so that every split sees ambiguous and overfitting patches. Ambiguous variants share
the problem id of their source problem and therefore never straddle two splits.

## 5b. The wording intervention

**Idea.** When candidates disagree on an input, the disagreement has two possible causes:
some candidates are wrong, or the specification is silent there. Disagreement alone cannot
tell them apart. We intervene on the wording of the bug report while keeping its meaning
fixed. If the specification determines the output on input *x*, a meaning-preserving
rewording cannot change what is correct on *x*, so a candidate's behaviour there should not
depend on the wording (mistakes still occur, but at the same rate under every wording). If
the specification is silent on *x*, the generator guesses, and its guess may follow the
wording.

**Rewordings.** Three transformations that preserve meaning by construction, each checked
(the reference still passes every test, the bug still fails a visible test):

| Wording | Transformation | Bugs |
|---|---|---|
| w1 | the buggy function re-printed from its syntax tree (identical program, different text) | 144 |
| w2 | parameters renamed to synonyms in signature, body and docstring (`numbers` to `values`) | 88 |
| w3 | independent docstring sentences after the first reversed, examples kept in place | 37 |

They were applied to the 150 reviewed ambiguous variants and, as controls with a complete
specification, to 50 HumanEvalFix bugs. Each rewording is sampled with exactly the settings
of the original pass (10 candidates, temperature 0.8), so the wording is the only change.

**Statistic.** For input *x*, let *B* be a candidate's behaviour (output signature) and *W*
the wording it was generated from. We measure

I(B; W | x) = H(B | x) - H(B | W, x)

Wrong candidates raise H(B | x) inside every wording; a silent specification adds dependence
between *B* and *W*. A permutation test over wording labels gives a p-value.

**Guarantee.** Assume (A1) that on inputs the specification determines, the wording label is
exchangeable with respect to behaviour. Under A1 the permutation test flags a determined
input with probability at most alpha, the chosen false-alarm rate. Whether silent inputs are
flagged (power) depends on how strongly the generator follows the wording; it is measured on
inputs whose silence is known exactly from controlled underspecification. Both A1 (via the
false-alarm rate on determined inputs) and the power are reported.

**Relation to ReCode.** The closest use of the same tool is ReCode (Wang et al., 2022,
[arXiv:2212.10264](https://arxiv.org/abs/2212.10264)), which applies more than 30
meaning-preserving transformations to code-generation prompts (docstring rewording, renaming,
reformatting) on HumanEval and MBPP and measures the drop in accuracy, treating any change in
output as a lack of robustness of the model. We use the same kind of intervention for the
opposite purpose: a change in behaviour on a particular input is evidence about the
specification, not only about the model. ReCode also gives a warning we take seriously: models
react to such changes even where the answer is fixed, most of all to reformatting. That
violates our exchangeability assumption on determined inputs, so we report the false-alarm
rate on determined inputs for each rewording separately (`per_rewording_vs_original` in the
analysis output) and drop any rewording that raises false alarms on its own.

**Relation to prior work.** Behaviour-based uncertainty for code (Code-MUE, ensemble semantic
entropy) and prompt rewording for LLM uncertainty exist, and SpecFix detects ambiguous task
descriptions from disagreement. To our knowledge no prior work uses meaning-preserving
rewording as a controlled intervention to decide, per input, whether disagreement among repair
candidates reflects wrong patches or a silent specification, with a false-alarm guarantee and
exact ground truth.

**Analysis.** `scripts/wording_analysis.py` reports, on inputs where candidates disagree, the
AUROC of disagreement, of I(B; W) and of 1 minus the p-value for "silent versus determined",
the false-alarm rate and power at alpha = 0.05, and a pooled per-bug version (Fisher's method).

**Result: the intervention is negative.** 129 bugs had candidates from at least two
wordings, giving 4,253 inputs, of which 389 are known-silent and 148 have candidate
disagreement (41 of them silent). On those 148 inputs:

| Signal | AUROC for "silent vs determined" |
|---|---:|
| Disagreement | 0.656 |
| Semantic entropy | 0.663 |
| Wording mutual information I(B; W) | 0.375 |
| 1 - permutation p-value | 0.496 |

The dependence signal is no better than chance, and worse than the two behaviour-only
signals. At alpha = 0.05 the false-alarm rate on determined inputs is **0.000**, so A1 is
not contradicted at the level of individual inputs, but the power on silent inputs is only
**0.005** (**0.049** on silent inputs with disagreement). Each rewording separately has zero
false alarms, so none has to be dropped, but w2 and w3 have no power at all. Pooling
per-input p-values with Fisher's method is anti-conservative: 14.3% of 14 determined bugs
fall below 0.05, so we do not make bug-level claims.

The model almost never changes its behaviour on a silent input when the wording changes.
A concrete reason is that the type signature survives every rewording: a docstring that
no longer says what to do on an empty list still carries `-> Optional[str]`, and the model
returns `None`, as it does under the original wording. The negative result is therefore
informative: for a small code model, conventions and types behave as a hidden specification
that rewording cannot remove. Where the model *does* disagree, semantic entropy (0.663) is
slightly ahead of the plain disagreement rule (0.656), but both are far from perfect.

## 6. Experimental setup

**Baselines.**

| Baseline | Idea |
|---|---|
| Tests only | Accept every plausible patch (the status quo) |
| Disagreement rule | Ambiguous whenever candidates split into several behaviours; majority cluster correct |
| Semantic entropy | SpecFix / Code-MUE style: entropy of the behaviour-cluster sizes; high entropy means ambiguous |
| PATCH-SIM style | Reject patches whose behaviour on stable inputs deviates from the buggy program |
| Static features + gradient boosting | ODS/Prism-style classifier on the evidence vector, no code |
| LLM as judge | The same 1.5B model asked for a one-word three-way verdict |

Most existing patch-correctness tools cannot be run directly on our data: PATCH-SIM,
ODS and Prism target Java and Defects4J; APPT is built for Java; Invalidator needs the
developer's reference fix, which our setting does not have; SpecFix and Code-MUE need a
paid LLM API or cluster programs generated for a different task. Rather than quote
numbers from papers that used different bugs and different data, we reimplement the
core signal of each tool on exactly our Python benchmark: a PATCH-SIM-style behaviour
rule, an ODS/Prism-style static classifier, a code-only encoder for APPT, the same
1.5B model as an LLM judge for RePaCA, and a semantic-entropy rule for SpecFix and
Code-MUE, whose threshold is tuned on the training split as in the original work.
Every baseline and every model variant sees the same training data, the same
calibration data and the same test bugs, which makes the comparison fairer than a
comparison against published figures.

**Metrics.** Macro-F1 over the three classes; false-accept rate (overfitting patches
accepted as correct, the safety metric); recall of correct patches; abstention
precision and recall on the ambiguous class; one-vs-rest AUROC and expected
calibration error for the model.

**Ablations.** Code branch only; no code branch; no evidence branch; no cluster branch;
no contrastive loss.

**Protocol.** Three seeds, each with its own stratified split. Mean and standard
deviation are reported; the full model is compared with each baseline by a paired
bootstrap over problems (2,000 resamples). Results are also reported per subset:
HumanEvalFix, MBPP+ mutants (contamination check), each kind of ambiguous variant, and
QuixBugs.

**Data quality checks.** Every label is derived from an executable check rather than
from a human guess: a patch is overfitting only when it passes the visible tests and
fails a hidden EvalPlus test, and a patch is ambiguous only when candidates disagree on
an input whose silence was created by deleting a clause and its tests and verified by
manual review (12 of 162 variants were removed for still being determined or for
losing their main description). Splits are by problem, so variants of the same problem
never appear on both sides. HumanEvalFix is likely contaminated by the generator's
training data, so the contaminated benchmark is reported separately from mutated MBPP+,
which the generator cannot have memorised. The class counts above are large enough for
per-class macro-F1 and paired bootstrap tests, but the ambiguous class is the smaller of
the two rare classes (152 patches), so its intervals are wider.

**A note on the disagreement baseline.** Because the ambiguous label is defined by
observed disagreement, the disagreement rule recovers part of it by construction. The
learned reviewer adds value only if it separates edge-input disagreement from
overfitting, which is why per-subset results and bugs with both kinds of disagreement
are reported.

## 6b. A lesson on decision thresholds

The first full run exposed a methodological problem worth reporting. The two decision
thresholds (accept at a 5% false-accept rate; abstain above a tuned P(ambiguous)) were tuned on
the validation split, which held only 3 to 10 overfitting or ambiguous patches. The tuned
abstention threshold landed between 0.02 and 0.10 (the model abstained on almost everything) and
the accept threshold between 0.94 and 1.0 (most correct patches were rejected), giving a
seed-to-seed spread of plus or minus 0.20 in macro-F1. We therefore cross-fit: five models are
trained on problem-level folds of train plus validation, calibration and both thresholds are
fitted on their out-of-fold predictions, and the final model is trained on all of train plus
validation; a threshold is fitted only when its class has at least 10 out-of-fold examples.
This cut the spread to plus or minus 0.06. We also report every model with plain argmax
decisions, which is the fair comparison with the baselines (they predict by argmax too), and
the false-accept rate against correct-patch recall as a curve rather than a single point,
because the safe operating point accepts only 2.7% of overfitting patches but keeps just
9.2% of correct patches on the full benchmark.

## 7. Results

All numbers below come from `results/final/results.json` (three seeds, 70/15/15
problem-level splits, mean +/- standard deviation on the test split). The full model
is reported both with the calibrated decision rule and with plain argmax, because the
baselines predict by argmax. Figures are generated by `scripts/make_figures.py` into
[`report/figures/`](figures/): label counts by subset, macro-F1 by method, the
safety/recall trade-off, the full model's confusion matrix and its reliability diagram.

**Main comparison.**

| Method | macro-F1 | false-accept | correct recall | abstain precision | abstain recall | accuracy |
|---|---:|---:|---:|---:|---:|---:|
| Tests only | 0.317 ± 0.003 | 1.000 | 1.000 | 0.000 | 0.000 | 0.907 |
| Disagreement rule | **0.533 ± 0.065** | 0.501 | 0.861 | 0.226 | 0.675 | 0.832 |
| Semantic entropy | 0.432 ± 0.014 | 0.501 | 0.932 | 0.000 | 0.000 | 0.874 |
| PATCH-SIM style | 0.380 ± 0.017 | 0.857 | 0.979 | 0.000 | 0.000 | 0.897 |
| Static GBDT | 0.337 ± 0.014 | 0.966 | 0.994 | 0.000 | 0.000 | 0.904 |
| LLM as judge (same 1.5B model) | 0.197 ± 0.023 | 0.182 | 0.314 | 0.000 | 0.000 | 0.330 |
| Full model | 0.113 ± 0.053 | **0.027** | 0.092 | 0.038 | 0.324 | 0.139 |
| Full model @argmax | 0.419 ± 0.030 | 0.605 | 0.937 | 0.000 | 0.000 | 0.872 |
| Code only | 0.067 ± 0.032 | 0.019 | 0.049 | 0.000 | 0.000 | 0.101 |
| No code | 0.221 ± 0.099 | 0.022 | 0.313 | 0.080 | 0.609 | 0.330 |
| No evidence | 0.063 ± 0.037 | 0.019 | 0.042 | 0.000 | 0.000 | 0.095 |
| No clusters | 0.068 ± 0.023 | 0.000 | 0.001 | 0.058 | 0.708 | 0.058 |
| No contrastive | 0.069 ± 0.024 | 0.008 | 0.023 | 0.031 | 0.124 | 0.077 |

The disagreement rule wins on macro-F1 by a wide margin. The reviewer's calibrated
operating point is much safer (2.7% false accepts) but keeps only 9.2% of correct
patches, so it is not a viable acceptance policy on this data. At argmax the reviewer
is competitive with the learned baselines (0.419) but still below the disagreement
rule.

**Per-subset and RQ2.** Macro-F1 on each subset; "candidates disagree" holds only
bugs whose sampled patches split into at least two behaviour clusters.

| Method | HumanEvalFix | MBPP+ mutants | guard removal | silent edge | candidates disagree |
|---|---:|---:|---:|---:|---:|
| Tests only | 0.492 | 0.471 | 1.000 | 0.311 | 0.285 |
| Disagreement | 0.408 | 0.422 | 1.000 | **0.554** | **0.441** |
| Semantic entropy | **0.665** | **0.646** | 1.000 | 0.385 | 0.390 |
| PATCH-SIM style | 0.606 | 0.564 | 1.000 | 0.310 | 0.363 |
| Static GBDT | 0.599 | 0.435 | 1.000 | 0.310 | 0.314 |
| Full model @argmax | 0.569 | 0.634 | 1.000 | 0.388 | 0.346 |

The disagreement rule is strongest where candidates disagree (RQ2), which is exactly
the situation it was designed for. Semantic entropy is strongest on the clean
benchmarks, where most candidates agree. Every method scores 1.000 on guard-removal
ambiguities because those labels are defined by disagreement; only the silent-edge
subset distinguishes the methods.

**Ablations (RQ3).** Removing the evidence branch drops calibrated macro-F1 from
0.113 to 0.063 and code-only reaches 0.067, so the execution features carry most of
the signal. Removing clusters (0.068) or contrastive training (0.069) also hurts.
With argmax decisions the ordering is similar: full 0.419, no code 0.417, no
contrastive 0.403, no clusters 0.404, no evidence 0.360, code only 0.352. The code
branch alone is never enough.

**Transfer (RQ4).** On mutated MBPP+ bugs the generator cannot have memorised, the
reviewer at argmax reaches 0.634 ± 0.031 macro-F1, close to semantic entropy (0.646)
and ahead of the disagreement rule (0.422). On HumanEvalFix it reaches 0.569 versus
0.665 for semantic entropy. On QuixBugs the overfitting class has only 9 patches, so
estimates are reported but are too noisy for a claim. The reviewer therefore transfers
to unseen problems about as well as the learned baselines, but does not beat them.

**Significance and calibration.** Paired bootstrap of the calibrated full model minus
each baseline on the first seed:

| Baseline | Δ macro-F1 | 95% CI | p |
|---|---:|---:|---:|
| Tests only | -0.142 | [-0.384, -0.047] | 0.001 |
| Disagreement | -0.416 | [-0.530, -0.215] | < 0.001 |
| Semantic entropy | -0.252 | [-0.571, -0.149] | < 0.001 |
| PATCH-SIM style | -0.181 | [-0.450, -0.074] | < 0.001 |
| Static GBDT | -0.141 | [-0.351, -0.046] | 0.001 |
| LLM as judge | +0.000 | [-0.167, +0.089] | 0.920 |

All differences are significant and negative except LLM-as-judge, which is a coin flip
(+0.000, p = 0.920). LLM-as-judge is itself far weaker than expected (macro-F1 0.197,
0.182 false-accept), mostly labelling patches overfitting. Cross-fitting reduced the seed-to-seed
spread of the calibrated thresholds from about ±0.20 to about ±0.05; the mechanism is
described in Section 6b.

### 7.1 A real ambiguous case

After the sentence "Empty sum should be equal to 0 and empty product should be equal to
1" was removed from `sum_product`, nine of ten candidates still returned `(0, 1)` for an
empty list and one raised `ValueError`. The labelling rule marks all ten ambiguous
because they disagree, yet `(0, 1)` is arguably the natural reading. Cases like this
show both why disagreement alone is not enough and where our labels are noisy.

## 8. Discussion and limitations

- **Class support.** The final dataset has 478 overfitting and 152 ambiguous plausible
  patches, enough to train a reviewer and to report per-class metrics with bootstrap
  intervals. The overfitting class is dominated by MBPP+ mutants (287 of 478), because
  those problems have only about three visible tests; on HumanEvalFix only 27 of 858
  plausible patches overfit. Any claim about overfitting detection therefore rests
  mainly on the weak-test regime, which is also the regime where the problem matters.
- **Small generator.** Patches come from a 1.5B model run on a laptop. Larger models
  overfit differently and may disagree less; results may not carry over.
- **Synthetic ambiguity.** Controlled underspecification is a stand-in for real
  ambiguity. Silent-edge labels are noisier than guard-removal labels, because some
  docstrings still imply the edge behaviour and a crashing candidate can be wrong rather
  than an equally valid reading. Results are reported separately for the two.
- **Automatic spec reduction is imperfect.** Manual review removed 12 of 162 variants
  in which the reduced docstring still decided the behaviour or had lost its main
  description. Borderline cases remain, such as negative inputs to `prime_num` or
  `is_perfect_square`, where mathematics suggests `False` but raising an error is also a
  reasonable design.
- **Observed ambiguity.** A bug counts as ambiguous only if the sampled candidates
  happen to disagree; with few samples, some ambiguous bugs are labelled correct.
- **Scope.** Single-function Python bugs; repository-level repair (SWE-bench) is out of
  scope.
- **Contamination.** HumanEval is likely in the generator's training data; the mutated
  MBPP+ subset is reported separately for this reason.
- **Sandbox.** Generated code runs in a separate process with time and memory limits but
  without file-system or network isolation.
- **One excluded bug.** `HumanEval/129#hef` was never sent to the generator: the Apple
  GPU produced NaN logits for that prompt in both float16 and bfloat16, and each
  attempt left GPU memory in a state that slowed every later bug. The bug id and the
  reason are recorded in `data/skip_generation.tsv`, so 147 rather than 148
  HumanEvalFix bugs contribute patches.

## 9. Conclusion

We built an automated reviewer for LLM-generated repairs that separates two reasons a
patch can be suspicious: it may pass the visible tests while breaking intended
behaviour, or the specification may not decide what the intended behaviour is. The
reviewer combines a pretrained code encoder with execution evidence gathered by
running every candidate on generated inputs, groups candidates by behaviour, and
returns one of three verdicts — correct, overfitting or spec-ambiguous — without a
reference fix. Labels come from hidden tests and from controlled underspecification,
so no manual labelling was needed.

On 6,060 labelled plausible patches (5,433 correct, 477 overfitting, 150 ambiguous
after exclusions), the empirical picture is clearly negative for the learned model:
the simple disagreement rule reaches macro-F1 0.533 +/- 0.065, while the calibrated
reviewer reaches 0.113 +/- 0.053 and even its argmax variant only 0.419 +/- 0.030.
The paired bootstrap against disagreement gives delta -0.416 with p < 0.001 on the
first seed. The reviewer's distinct advantage is safety: it accepts 2.7% of
overfitting patches versus 50% for the disagreement rule. That safety costs almost
all correct-patch recall (9.2% versus 86.1%), so the conservative operating point is
not competitive as an acceptance policy. The ablations show that the execution
evidence, not the code encoder alone, carries most of the signal: without it macro-F1
falls from 0.113 to 0.063, and code-only reaches 0.067.
On the wording intervention, candidates almost never disagreed on inputs where the
docstring was silent; type annotations and natural conventions appear to act as a
hidden specification that rewording does not remove. We report this negative result
alongside the positive ones: the three-way formulation and its automatic labels are
feasible, but on this data the cheap rule is *more* effective than the learned
reviewer, and locating a silent specification may need something stronger than
paraphrase. Future work should test a larger generator, more visible-test-poor bugs
and a wording intervention that changes the type signature as well as the prose.

## Reproducibility

Everything runs from the repository on an Apple Silicon laptop:

```bash
.venv/bin/pip install -e ".[data,ml,dev]"
.venv/bin/acrdl prepare-data --out data/processed
.venv/bin/acrdl prepare-data --out data/processed --quixbugs data/raw/QuixBugs
scripts/run_all_generation.sh        # full queue, resumable, restarts every 15 bugs
scripts/wording_analysis.py --out results/wording_full --perm 1000
.venv/bin/python scripts/run_llm_judge.py --data ... --bugs ... --out results/llm_judge.json
.venv/bin/python scripts/run_experiments.py --data ... --llm-judge results/llm_judge.json
```

## References

1. Xiong et al. Identifying Patch Correctness in Test-Based Program Repair. ICSE 2018. arXiv:1706.09120.
2. Ye et al. Automated Classification of Overfitting Patches with Statically Extracted Code Features (ODS). arXiv:1910.12057.
3. Zhang et al. APPT: Boosting Automated Patch Correctness Prediction via Fine-tuning Pre-trained Models. arXiv:2301.12453.
4. Le-Cong et al. Invalidator: Automated Patch Correctness Assessment via Semantic and Syntactic Reasoning. arXiv:2301.01113.
5. Crex: Predicting Patch Correctness in Automated Repair of C Programs through Transfer Learning of Execution Semantics. Information and Software Technology.
6. A Semantic-Based Approach to Overfitting Patch Detection (Prism). OOPSLA 2025.
7. RePaCA: Leveraging Reasoning Large Language Models for Static Automated Patch Correctness Assessment. arXiv:2507.22580.
8. Test-based Patch Clustering for Automatically-Generated Patches Assessment (xTestCluster). arXiv:2207.11082.
9. A Single Patch Is Not Enough: Deterministic Fusion of Repair Candidates (PatchFusion). arXiv:2607.01597.
10. Automated Repair of Ambiguous Problem Descriptions for LLM-Based Code Generation (SpecFix). ASE 2025. arXiv:2505.07270.
11. Abstain and Validate: A Dual-LLM Policy for Reducing Noise in Agentic Program Repair. arXiv:2510.03217.
12. Wu et al. Patch Correctness in Automated Program Repair: A Five-Dimensional Evidence Framework and Cross-Benchmark Audit. arXiv:2611.10837, November 2026.
13. What Makes Good Data for Training Coding Agents? A Systematic Study on SWE-Gym. arXiv:2611.30207, November 2026.
14. Muennighoff et al. OctoPack: Instruction Tuning Code Large Language Models (HumanEvalPack).
15. Liu et al. Is Your Code Generated by ChatGPT Really Correct? Rigorous Evaluation of Large Language Models for Code Generation (EvalPlus). NeurIPS 2023.
16. Lin et al. QuixBugs: A Multi-Lingual Program Repair Benchmark Set Based on the Quixey Challenge.
17. Guo et al. UniXcoder: Unified Cross-Modal Pre-training for Code Representation. ACL 2022.
18. Khosla et al. Supervised Contrastive Learning. NeurIPS 2020.
19. Stack Overflow Developer Survey 2026, AI section (October 2026).
20. Veracode. 2026 GenAI Code Security Report (July 2026).
21. Wang et al. ReCode: Robustness Evaluation of Code Generation Models. ACL 2023. arXiv:2212.10264.
