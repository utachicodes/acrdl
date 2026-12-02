import fs from "node:fs";
import path from "node:path";

/**
 * Locates the Python repository that owns this platform and resolves the
 * acrdl executable. Both locations are derived from the server environment
 * and the filesystem layout, never from an HTTP request.
 */

const REPO_MARKERS = [
  path.join("src", "acrdl", "cli.py"),
  path.join("configs", "mac.yaml"),
];

function looksLikeRepoRoot(candidate: string | undefined): candidate is string {
  if (!candidate) return false;
  return REPO_MARKERS.every((marker) => fs.existsSync(path.join(candidate, marker)));
}

export function findRepoRoot(): string {
  const candidates = [
    process.env.ACRDL_REPO_ROOT,
    process.cwd(),
    path.resolve(process.cwd(), ".."),
  ];
  const found = candidates.find(looksLikeRepoRoot);
  if (!found) {
    throw new Error(
      "Could not locate the acrdl repository root (expected src/acrdl/cli.py and configs/mac.yaml).",
    );
  }
  return path.resolve(found);
}

export interface AcrdlInvocation {
  repoRoot: string;
  binary: string;
}

export function resolveAcrdl(): AcrdlInvocation {
  const repoRoot = findRepoRoot();
  const configured = process.env.ACRDL_BIN || path.join(".venv", "bin", "acrdl");
  const binary = path.isAbsolute(configured) ? configured : path.resolve(repoRoot, configured);

  if (!fs.existsSync(binary)) {
    throw new Error(
      `acrdl executable not found at ${path.relative(repoRoot, binary)}. Set ACRDL_BIN or install the project virtualenv.`,
    );
  }
  return { repoRoot, binary };
}
