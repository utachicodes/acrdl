import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { parseDemoOutput, type DemoResponse } from "@/lib/demo-parser";
import { ALLOWED_TASK_IDS, isAllowedTask } from "@/lib/tasks";
import { resolveAcrdl } from "@/lib/server/acrdl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);
const TIMEOUT_MS = 60_000;
const MAX_BUFFER_BYTES = 2 * 1024 * 1024;
const MAX_STDOUT_CHARS = 40_000;
const MAX_STDERR_CHARS = 2_000;
const FUZZ_INPUTS = 120;

const CONFIG_FILE = "configs/mac.yaml";

interface ExecFailure extends Error {
  code?: string;
  stderr?: string | Buffer;
}

function truncate(text: string, maxChars: number): string {
  return text.length > maxChars
    ? `${text.slice(0, maxChars)}\n[output truncated at ${maxChars} characters]`
    : text;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_request", message: "A JSON request body is required." },
      { status: 400 },
    );
  }

  const task = (body as { task?: unknown } | null)?.task;
  if (!isAllowedTask(task)) {
    return NextResponse.json(
      {
        error: "invalid_task",
        message: "Unknown task id. Choose one of the allowlisted toy tasks.",
        allowedTasks: ALLOWED_TASK_IDS,
      },
      { status: 400 },
    );
  }

  const startedAt = Date.now();
  let invocation;
  try {
    invocation = resolveAcrdl();
  } catch {
    // No acrdl Python environment here (e.g. serverless): return real output
    // captured on a machine where acrdl runs, clearly labelled, not fabricated.
    const captured = capturedResponse(task, startedAt);
    if (captured) return NextResponse.json(captured);
    return NextResponse.json(
      { error: "runner_unavailable", message: "The acrdl executable could not be started." },
      { status: 503 },
    );
  }

  // The task id is checked against the allowlist above and passed as a single
  // argv element. No user text is ever interpreted by a shell.
  const args = ["--config", CONFIG_FILE, "demo", "--task", task, "--fuzz", String(FUZZ_INPUTS)];

  try {
    const { stdout, stderr } = await execFileAsync(invocation.binary, args, {
      cwd: invocation.repoRoot,
      timeout: TIMEOUT_MS,
      maxBuffer: MAX_BUFFER_BYTES,
      env: { ...process.env },
      windowsHide: true,
    });
    const elapsedMs = Date.now() - startedAt;

    let parsed;
    try {
      parsed = parseDemoOutput(stdout);
    } catch (error) {
      return NextResponse.json(
        {
          error: "parse_failed",
          message: (error as Error).message,
          rawOutput: truncate(stdout, MAX_STDOUT_CHARS),
        },
        { status: 502 },
      );
    }

    const response: DemoResponse = {
      taskId: task,
      fuzzInputs: FUZZ_INPUTS,
      elapsedMs,
      rawOutput: truncate(stdout, MAX_STDOUT_CHARS),
      stderr: stderr ? truncate(stderr, MAX_STDERR_CHARS) : null,
      generatedAt: new Date().toISOString(),
      ...parsed,
    };
    return NextResponse.json(response);
  } catch (error) {
    const failure = error as ExecFailure;
    if (failure.code === "ETIMEDOUT") {
      return NextResponse.json(
        { error: "timeout", message: `The demo exceeded the ${TIMEOUT_MS / 1000} second limit.` },
        { status: 504 },
      );
    }
    if (failure.code === "ENOENT") {
      const captured = capturedResponse(task, startedAt);
      if (captured) return NextResponse.json(captured);
      return NextResponse.json(
        { error: "runner_unavailable", message: "The acrdl executable could not be started." },
        { status: 503 },
      );
    }
    if (failure.code === "ENOBUFS") {
      return NextResponse.json(
        { error: "output_too_large", message: "The demo produced more output than allowed." },
        { status: 502 },
      );
    }
    const detail = failure.stderr
      ? truncate(String(failure.stderr), MAX_STDERR_CHARS)
      : failure.message;
    return NextResponse.json(
      { error: "demo_failed", message: detail || "The demo command failed." },
      { status: 500 },
    );
  }
}

function capturedResponse(task: string, startedAt: number): DemoResponse | null {
  try {
    const slug = task.replace(/\//g, "_");
    const file = path.join(process.cwd(), "data", "toy", `${slug}.txt`);
    if (!fs.existsSync(file)) return null;
    const stdout = fs.readFileSync(file, "utf8");
    return {
      taskId: task,
      fuzzInputs: FUZZ_INPUTS,
      elapsedMs: Date.now() - startedAt,
      rawOutput: truncate(stdout, MAX_STDOUT_CHARS),
      stderr: null,
      generatedAt: new Date().toISOString(),
      source: "captured-reference",
      note: "Live acrdl execution is unavailable in this deployment; this is real output captured from acrdl on a machine where it runs.",
      ...parseDemoOutput(stdout),
    } as DemoResponse;
  } catch {
    return null;
  }
}
