/**
 * Parser for the human-readable stdout of `acrdl demo`.
 *
 * No values are synthesized: every number and verdict below comes from a line
 * printed by the CLI. Missing or unrecognised fields are preserved as null /
 * UNKNOWN instead of being guessed.
 */

export const VERDICTS = ["CORRECT", "OVERFITTING", "AMBIGUOUS"] as const;
export type Verdict = (typeof VERDICTS)[number] | "FILTERED" | "UNKNOWN";

export interface ParsedPatch {
  id: string;
  plausible: boolean;
  preservation: number | null;
  agreement: number | null;
  cluster: number | null;
  hardcodedLiteral: number | null;
  verdict: Verdict;
}

export interface AmbiguityWitness {
  input: string;
  groups: Array<{ signature: string; patches: string[] }>;
}

export interface ParsedBug {
  taskId: string;
  rawTaskId: string;
  bugId: string;
  underspecified: boolean;
  candidates: number;
  plausible: number;
  inputsExecuted: number;
  behaviourClusters: number;
  patches: ParsedPatch[];
  ambiguityWitnesses: AmbiguityWitness[];
}

export interface ParsedDemo {
  bugs: ParsedBug[];
  summary: Record<(typeof VERDICTS)[number], number>;
}

function numberOrNull(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function parseDemoOutput(stdout: string): ParsedDemo {
  const lines = stdout.split(/\r?\n/);
  const bugs: ParsedBug[] = [];
  let current: ParsedBug | null = null;
  let witness: AmbiguityWitness | null = null;
  let summary: ParsedDemo["summary"] | null = null;

  for (const line of lines) {
    const header = line.match(/^\[([^\]]+)\]\s+bug\s+(.+)$/);
    if (header) {
      const rawTaskId = header[1].trim();
      const underspecified = rawTaskId.endsWith("~underspec");
      current = {
        taskId: underspecified ? rawTaskId.slice(0, -"~underspec".length) : rawTaskId,
        rawTaskId,
        bugId: header[2].trim(),
        underspecified,
        candidates: 0,
        plausible: 0,
        inputsExecuted: 0,
        behaviourClusters: 0,
        patches: [],
        ambiguityWitnesses: [],
      };
      bugs.push(current);
      witness = null;
      continue;
    }

    if (/^\s*summary:/.test(line)) {
      const counts = { CORRECT: 0, OVERFITTING: 0, AMBIGUOUS: 0 };
      const pattern = /(CORRECT|OVERFITTING|AMBIGUOUS)=(\d+)/g;
      let match: RegExpExecArray | null;
      let found = false;
      while ((match = pattern.exec(line)) !== null) {
        counts[match[1] as keyof typeof counts] = Number(match[2]);
        found = true;
      }
      if (!found) throw new Error("The demo summary line could not be parsed.");
      summary = counts;
      current = null;
      witness = null;
      continue;
    }

    if (!current) continue;

    const stats = line.match(
      /candidates:\s*(\d+)\s+plausible:\s*(\d+)\s+inputs executed:\s*(\d+)\s+behaviour clusters:\s*(\d+)/,
    );
    if (stats) {
      current.candidates = Number(stats[1]);
      current.plausible = Number(stats[2]);
      current.inputsExecuted = Number(stats[3]);
      current.behaviourClusters = Number(stats[4]);
      continue;
    }

    const witnessHeader = line.match(/spec ambiguous at input\s+(.*):\s*$/);
    if (witnessHeader) {
      witness = { input: witnessHeader[1].trim(), groups: [] };
      current.ambiguityWitnesses.push(witness);
      continue;
    }

    if (witness && line.includes("<-")) {
      const arrow = line.indexOf("<-");
      witness.groups.push({
        signature: line.slice(0, arrow).trim(),
        patches: line
          .slice(arrow + 2)
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean),
      });
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed || /^patch\s+plausible/.test(trimmed) || trimmed.startsWith("note:")) {
      continue;
    }

    const tokens = trimmed.split(/\s+/);
    if (tokens.length < 7 || (tokens[1] !== "yes" && tokens[1] !== "no")) continue;

    const plausible = tokens[1] === "yes";
    const verdictToken = tokens[6];
    let verdict: Verdict = "UNKNOWN";
    if (plausible && (VERDICTS as readonly string[]).includes(verdictToken)) {
      verdict = verdictToken as Verdict;
    } else if (!plausible && verdictToken === "filtered") {
      verdict = "FILTERED";
    }

    current.patches.push({
      id: tokens[0],
      plausible,
      preservation: plausible ? numberOrNull(tokens[2]) : null,
      agreement: plausible ? numberOrNull(tokens[3]) : null,
      cluster: plausible ? numberOrNull(tokens[4]) : null,
      hardcodedLiteral: plausible ? numberOrNull(tokens[5]) : null,
      verdict,
    });
  }

  if (!summary) throw new Error("The demo output did not contain a summary line.");
  if (!bugs.length) throw new Error("The demo output did not contain any bug reports.");
  return { bugs, summary };
}

/** Response body returned by POST /api/demo. */
export interface DemoResponse extends ParsedDemo {
  taskId: string;
  fuzzInputs: number;
  elapsedMs: number;
  rawOutput: string;
  stderr: string | null;
  generatedAt: string;
}
