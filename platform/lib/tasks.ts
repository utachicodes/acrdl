/**
 * Allowlisted toy tasks. These ids are taken verbatim from the `PROBLEMS`,
 * `BUGS` and `SCRIPTED_CANDIDATES` tables in `src/acrdl/data/toy.py`.
 * Nothing from a request is ever used to build a command line unless it is a
 * member of this set.
 */

export interface ToyTask {
  id: string;
  entryPoint: string;
  summary: string;
  note?: string;
}

export const TOY_TASKS: readonly ToyTask[] = [
  {
    id: "toy/average",
    entryPoint: "average",
    summary: "Arithmetic mean of a list of numbers.",
    note: "The empty-list clause is removed in the demo, so this task shows controlled underspecification.",
  },
  {
    id: "toy/clip_percent",
    entryPoint: "clip_percent",
    summary: "Clamp a number to the closed interval [0, 100].",
  },
  {
    id: "toy/count_vowels",
    entryPoint: "count_vowels",
    summary: "Count vowels in a string, case-insensitively.",
  },
  {
    id: "toy/is_palindrome",
    entryPoint: "is_palindrome",
    summary: "Decide whether a string reads the same forwards and backwards.",
  },
  {
    id: "toy/max_gap",
    entryPoint: "max_gap",
    summary: "Largest difference between consecutive elements of a list.",
  },
] as const;

export const ALLOWED_TASK_IDS: readonly string[] = TOY_TASKS.map((task) => task.id);

export function isAllowedTask(value: unknown): value is string {
  return typeof value === "string" && ALLOWED_TASK_IDS.includes(value);
}
