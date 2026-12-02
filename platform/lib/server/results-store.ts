import fs from "node:fs";
import path from "node:path";
import { parseResultsMarkdown, type ResultsData } from "@/lib/results-parser";
import { findRepoRoot } from "@/lib/server/acrdl";

export type LoadedResults = ResultsData & { isPrimary: boolean };

export class ResultsUnavailableError extends Error {
  readonly code = "results_not_generated";

  constructor() {
    super(
      "Results not generated yet. Run the experiments to produce results/final/summary.md.",
    );
    this.name = "ResultsUnavailableError";
  }
}

/**
 * Reads the final summary when present, otherwise the most recent complete
 * run. A summary that exists but cannot be parsed is an error: we never fall
 * back to a different set of numbers silently.
 */
export function loadResults(): LoadedResults {
  const primary = "results/final/summary.md";
  const fallback = "results/underspec_entropy_check/summary.md";

  // Bundled copy inside platform/ works on serverless hosts (Vercel) where the
  // acrdl repository root is not present on disk.
  const bundled = path.join(process.cwd(), "data", "summary.md");
  if (fs.existsSync(bundled)) {
    const text = fs.readFileSync(bundled, "utf8");
    return { ...parseResultsMarkdown(text, "data/summary.md"), isPrimary: true };
  }

  let repoRoot: string | null = null;
  try {
    repoRoot = findRepoRoot();
  } catch {
    repoRoot = null;
  }

  if (repoRoot && fs.existsSync(path.join(repoRoot, primary))) {
    const text = fs.readFileSync(path.join(repoRoot, primary), "utf8");
    return { ...parseResultsMarkdown(text, primary), isPrimary: true };
  }

  if (repoRoot && fs.existsSync(path.join(repoRoot, fallback))) {
    const text = fs.readFileSync(path.join(repoRoot, fallback), "utf8");
    return { ...parseResultsMarkdown(text, fallback), isPrimary: false };
  }

  throw new ResultsUnavailableError();
}
