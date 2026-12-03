/**
 * Parser for the main results table in the markdown summaries produced by
 * `scripts/run_experiments.py`. If the table is absent or any metric cell is
 * malformed, parsing fails rather than returning invented values.
 */

export const METRIC_KEYS = [
  "macro_f1",
  "false_accept_rate",
  "correct_recall",
  "abstain_precision",
  "abstain_recall",
  "accuracy",
] as const;

export type MetricKey = (typeof METRIC_KEYS)[number];

export interface MetricValue {
  mean: number;
  std: number | null;
  text: string;
}

export type ResultRow = { method: string } & Record<MetricKey, MetricValue>;

export interface ResultsData {
  source: string;
  note: string | null;
  rows: ResultRow[];
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function parseMetric(raw: string): MetricValue {
  const match = raw.match(
    /^(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)(?:\s*\+\/-\s*(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?))?$/i,
  );
  if (!match) throw new Error(`Unrecognised metric value in results table: "${raw}".`);
  return {
    mean: Number(match[1]),
    std: match[2] === undefined ? null : Number(match[2]),
    text: raw,
  };
}

export function parseResultsMarkdown(markdown: string, source: string): ResultsData {
  const lines = markdown.split(/\r?\n/);
  let headerIndex = -1;
  let columns: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].trim().startsWith("|")) continue;
    const cells = splitRow(lines[i]);
    if (cells[0] !== "Method") continue;
    if (METRIC_KEYS.every((key) => cells.includes(key))) {
      headerIndex = i;
      columns = cells;
      break;
    }
  }
  if (headerIndex < 0) {
    throw new Error("The main results table (with all six metric columns) was not found.");
  }

  const columnOf = (name: string): number => {
    const index = columns.indexOf(name);
    if (index < 0) throw new Error(`Results table is missing the "${name}" column.`);
    return index;
  };
  const methodIndex = columnOf("Method");
  const metricColumns = METRIC_KEYS.map((key) => [key, columnOf(key)] as const);

  const rows: ResultRow[] = [];
  for (let i = headerIndex + 2; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim().startsWith("|")) break;
    const cells = splitRow(line);
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) continue;
    const method = cells[methodIndex];
    if (!method) throw new Error("A results row is missing its method name.");

    const row = { method } as ResultRow;
    for (const [key, index] of metricColumns) {
      row[key] = parseMetric(cells[index] ?? "");
    }
    rows.push(row);
  }
  if (!rows.length) throw new Error("The main results table contains no data rows.");

  const recordsLine = lines.find((line) => /^Records:/.test(line.trim())) ?? "";
  const count = recordsLine.match(/Records:\s*(\d+)/);
  const seeds = recordsLine.match(/Seeds:\s*\[([^\]]+)\]/);
  const note = count
    ? `${Number(count[1]).toLocaleString("en-US")} labelled plausible patches${
        seeds ? `, ${seeds[1].split(",").length} seeds` : ""
      }. Mean +/- standard deviation on the test split.`
    : null;
  return { source, note, rows };
}
