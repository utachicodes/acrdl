"""Judge the scripted toy candidates with the local open-source 1.5B model.

Usage:
    .venv/bin/python scripts/judge_toy.py --task toy/average

Prints JSON: {"patch_id": "CORRECT" | "OVERFITTING" | "AMBIGUOUS", ...}
Uses the same model, prompt and parser as the LLM-as-judge baseline in the report.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "scripts"))

from run_llm_judge import make_complete  # noqa: E402

from acrdl.baselines.llm_judge import judge_prompt  # noqa: E402
from acrdl.cli import toy_bugs  # noqa: E402
from acrdl.config import load_config  # noqa: E402
from acrdl.data import toy  # noqa: E402
from acrdl.generation.generator import MockGenerator  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--task", required=True)
    ap.add_argument("--config", default="configs/mac.yaml")
    ap.add_argument("--model", default=None,
                    help="Hugging Face model id; defaults to config generator")
    args = ap.parse_args()

    cfg = load_config(str(ROOT / args.config))
    bugs = toy_bugs(True)
    matches = [b for b in bugs if b.problem.task_id.startswith(args.task)]
    if not matches:
        print(json.dumps({"error": "unknown_task"}))
        return 2
    bug = matches[0]
    base = bug.problem.task_id.split("~")[0]
    sources = toy.SCRIPTED_CANDIDATES.get(base, [])
    patches = MockGenerator(toy.SCRIPTED_CANDIDATES).generate(bug, len(sources), [])
    model = args.model or cfg.generator.model_name
    complete = make_complete(model, cfg.generator.cache_dir)
    out = {}
    for p in patches:
        answer = complete(judge_prompt(p)).strip()
        text = answer.upper()
        if "AMBIGUOUS" in text:
            out[p.patch_id] = "AMBIGUOUS"
        elif "CORRECT" in text:
            out[p.patch_id] = "CORRECT"
        else:
            out[p.patch_id] = "OVERFITTING"
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
