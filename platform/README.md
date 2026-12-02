# acrdl review platform

An interactive testing platform for the `acrdl` final project. It runs the real
offline toy demo in a time-limited local subprocess and parses the benchmark
summary produced by the experiments. No values are invented: if the underlying
command or summary is unavailable, the UI says so.

## Requirements

- Node.js 20.9 or newer (Node 26 was used during development).
- The Python repository one level above this folder, with its virtualenv
  installed: `../.venv/bin/acrdl` and `../configs/mac.yaml`.
- No network access is needed at runtime.

## Setup and run

```bash
cd platform
npm install
npm run dev
```

Open <http://localhost:3000>. Other pages: `/results` and `/about`.

For a production build:

```bash
npm run build
npm start
```

`npm run typecheck` runs the TypeScript compiler without emitting files.

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `ACRDL_BIN` | `.venv/bin/acrdl` (relative to the repo root) | Path to the CLI executable. Absolute paths are allowed. |
| `ACRDL_REPO_ROOT` | auto-detected | Override repo-root detection; must contain `src/acrdl/cli.py` and `configs/mac.yaml`. |

Repo-root detection checks `ACRDL_REPO_ROOT`, the process working directory and
its parent, in that order.

## Pages and API

| Route | Description |
|---|---|
| `/` | Task selector, run button, structured verdicts, verdict legend and collapsible raw output. |
| `/results` | Sortable main results table parsed from the markdown summary, with an honest interpretation. |
| `/about` | Architecture, datasets, research questions and repository link. |
| `POST /api/demo` | Runs `acrdl --config configs/mac.yaml demo --task <id> --fuzz 120` and returns parsed JSON. |
| `GET /api/results` | Returns the parsed main results table, or an explicit error when it is not generated. |

Example:

```bash
curl -s -X POST http://localhost:3000/api/demo \
  -H 'Content-Type: application/json' \
  -d '{"task":"toy/average"}'

curl -s http://localhost:3000/api/results
```

## Safety properties

- The only accepted task ids are the five toy ids hardcoded in `lib/tasks.ts`,
  derived from `src/acrdl/data/toy.py`. Unknown ids are rejected with HTTP 400.
- `child_process.execFile` is called with an argv array and no shell. No request
  field is interpolated into a command string.
- The executable path comes from the server environment or a fixed default; it
  is never taken from a request.
- The subprocess runs in the repository root with a 60-second timeout and a
  2 MiB output buffer. Returned stdout is additionally truncated to 40,000
  characters and stderr to 2,000.
- Results are read with `node:fs` from fixed relative paths. A malformed summary
  is an explicit error rather than a source of default numbers.

## Notes on the data

- The demo is intentionally offline: it uses scripted candidates and the
  disagreement-rule predictor, not a model download.
- The results page reads `results/final/summary.md` when present, otherwise
  `results/underspec_entropy_check/summary.md`. The source path is shown on the
  page so the reader knows which run they are looking at.
- Wall time shown after a run is measured by the server around the subprocess;
  it is not a model inference time reported by `acrdl`.
