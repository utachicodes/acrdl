#!/usr/bin/env python3
"""acrdl — single entry point.

Run `python code.py` (or `python3 code.py`). With no arguments it:

  1. loads `dataset.csv` (every labelled plausible patch: code + execution evidence +
     cluster structure + label), applying the documented exclusion list;
  2. cleans and re-prepares the records (no other data source needed);
  3. trains the acrdl neural reviewer (frozen UniXcoder + execution evidence,
     cross-fitting, temperature scaling) and evaluates it against the baselines
     (tests-only, disagreement rule, semantic entropy, PATCH-SIM-style, static GBDT);
  4. writes results/final/results.json and results/final/summary.md and prints the
     same table the report claims.

This reproduces the report's numbers from the shipped, pre-generated patches in
`dataset.csv`, so no GPU, no 1.5B generator model and no original benchmarks are
needed for the reported evaluation. (Re-generating patches from scratch with
Qwen2.5-Coder-1.5B additionally needs torch + a GPU/network and several hours; it is
a separate step, `acrdl build-dataset`, not run by this script.)

AI disclosure: see AI_DISCLOSURE.md. All code and numbers in this
submission are produced by this reproducible pipeline.

Flags:
  --smoke      fast sanity check (hashing encoder, 1 epoch, 1 seed, few records)
  --data PATH  dataset CSV (default dataset.csv next to this file; may be a URL)
  --out DIR    output directory (default results/final)
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import subprocess
import sys
import tempfile
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "src"))  # use the shipped acrdl package, no pip install needed

RECORD_FIELDS = ["problem_id", "bug_id", "patch_id", "code", "evidence", "clusters", "own_cluster", "label"]


def find_dataset(arg: str | None) -> str:
    if arg:
        return arg
    for cand in [os.path.join(HERE, "dataset.csv"), os.path.join(HERE, "data", "dataset.csv"), "dataset.csv"]:
        if os.path.exists(cand):
            return cand
    raise FileNotFoundError("dataset.csv not found; pass --data PATH")


def read_source(path_or_url: str) -> str:
    if path_or_url.startswith(("http://", "https://")):
        with urllib.request.urlopen(path_or_url) as resp:  # noqa: S310
            return resp.read().decode("utf-8")
    with open(path_or_url, newline="", encoding="utf-8") as fh:
        return fh.read()


def dataset_to_jsonl(text: str, limit: int | None = None) -> str:
    """Clean a dataset.csv into acrdl's records.jsonl schema. Returns temp path."""
    tmp = tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False, encoding="utf-8")
    n = 0
    for row in csv.DictReader(text.splitlines()):
        rec = {k: row.get(k, "") for k in RECORD_FIELDS}
        # `evidence` and `clusters` are JSON in the CSV; accept numeric CSV too.
        try:
            rec["evidence"] = [float(x) for x in json.loads(rec["evidence"])] if rec["evidence"].strip().startswith("[") \
                else [float(x) for x in rec["evidence"].split(",") if x.strip() != ""]
        except Exception:
            rec["evidence"] = []
        try:
            rec["clusters"] = json.loads(rec["clusters"]) if rec["clusters"].strip().startswith("[") else []
        except Exception:
            rec["clusters"] = []
        rec["own_cluster"] = int(float(rec["own_cluster"] or 0))
        rec["label"] = int(float(rec["label"] or 0))
        tmp.write(json.dumps(rec) + "\n")
        n += 1
        if limit and n >= limit:
            break
    tmp.close()
    print(f"[code.py] cleaned {n} records from dataset.csv -> {tmp.name}")
    return tmp.name


def main() -> int:
    ap = argparse.ArgumentParser(description="acrdl single-file reproducible pipeline")
    ap.add_argument("--data", default=None)
    ap.add_argument("--out", default=os.path.join(HERE, "results", "final"))
    ap.add_argument("--exclude", default=os.path.join(HERE, "excluded_variants.tsv"))
    ap.add_argument("--smoke", action="store_true")
    args = ap.parse_args()

    dataset = find_dataset(args.data)
    # `dataset.csv` may itself contain only a link to a larger file in its first data cell.
    text = read_source(dataset)
    first = next(csv.reader(text.splitlines()[1:2])) if len(text.splitlines()) > 1 else []
    if len(first) == 1 and first[0].startswith(("http://", "https://")):
        text = read_source(first[0])

    jsonl = dataset_to_jsonl(text, limit=120 if args.smoke else None)
    runner = os.path.join(HERE, "scripts", "run_experiments.py")
    if args.smoke:
        seeds, encoder, epochs = ["0"], "hashing", "1"
        out = os.path.join(HERE, "results", "smoke")
    else:
        seeds, encoder, epochs = ["0", "1", "2"], "hf-frozen", None
        out = args.out
    cmd = [sys.executable, runner, "--data", jsonl, "--out", out,
           "--seeds", *seeds, "--encoder", encoder, "--exclude", args.exclude]
    if epochs:
        cmd += ["--epochs", epochs]
    print("[code.py] running:", " ".join(cmd[:4]), "...")
    rc = subprocess.call(cmd, cwd=HERE)
    os.unlink(jsonl)
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
