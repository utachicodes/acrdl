import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { ALLOWED_TASK_IDS, isAllowedTask } from "@/lib/tasks";
import { resolveAcrdl } from "@/lib/server/acrdl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);
const TIMEOUT_MS = 180_000;
const MODELS: Record<string, string> = {
  code: "Qwen/Qwen2.5-Coder-1.5B-Instruct",
  general: "Qwen/Qwen2.5-1.5B-Instruct",
};

function captured(task: string, model: string): Record<string, string> | null {
  try {
    const slug = `${model}_${task.replace(/\//g, "_")}`;
    const file = path.join(process.cwd(), "data", "judge", `${slug}.json`);
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_request", message: "A JSON body is required." }, { status: 400 });
  }
  const payloadBody = body as { task?: unknown; model?: unknown } | null;
  const task = payloadBody?.task;
  const model = typeof payloadBody?.model === "string" && payloadBody.model in MODELS
    ? payloadBody.model
    : "code";
  if (!isAllowedTask(task)) {
    return NextResponse.json(
      { error: "invalid_task", message: "Choose one of the allowlisted toy tasks.", allowedTasks: ALLOWED_TASK_IDS },
      { status: 400 },
    );
  }

  try {
    const invocation = resolveAcrdl();
    const script = path.join(invocation.repoRoot, "scripts", "judge_toy.py");
    const python = process.env.ACRDL_PYTHON || path.join(invocation.repoRoot, ".venv", "bin", "python3");
    const { stdout } = await execFileAsync(
      python,
      [script, "--task", task, "--config", "configs/mac.yaml", "--model", MODELS[model]],
      { cwd: invocation.repoRoot, timeout: TIMEOUT_MS, maxBuffer: 2 * 1024 * 1024, windowsHide: true },
    );
    return NextResponse.json({ taskId: task, model: MODELS[model], source: "live-local-model", verdicts: JSON.parse(stdout) });
  } catch {
    const saved = captured(task, model);
    if (saved) {
      return NextResponse.json({
        taskId: task,
        model: MODELS[model],
        source: "captured-reference",
        verdicts: saved,
        note: "The local model cannot run in this hosted sandbox. These are real verdicts captured from Qwen2.5-Coder-1.5B-Instruct on a machine where it runs.",
      });
    }
    return NextResponse.json(
      { error: "judge_unavailable", message: "No local model backend and no captured verdicts for this task." },
      { status: 503 },
    );
  }
}
