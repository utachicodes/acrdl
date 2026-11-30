#!/usr/bin/env bash
# Automatic post-generation analysis. Waits for the generation queue started on
# 30 Nov, then runs the wording analysis as soon as the wording pass ends and the
# full experiment table once every benchmark has finished. Resumable: each step
# checks its own output before running.
set -uo pipefail
cd "$(dirname "$0")/.."
L=data/processed/generation.log
M="queue restarted on 30 Nov"
export PYTHONWARNINGS=ignore HF_HUB_OFFLINE=1 PYTHONUNBUFFERED=1

wait_for() {  # marker; no grep -q under pipefail (SIGPIPE would kill this script)
  until sed -n "/$M/,\$p" "$L" | grep "$1" > /dev/null; do
    sleep 60
    if ! pgrep -f "scripts/run_all_generation.sh" > /dev/null; then
      echo "generation queue disappeared while waiting for '$1' at $(date '+%H:%M')"
      return 1
    fi
  done
}

if [ ! -f results/wording_full/summary.json ]; then
  wait_for "=== quixbugs (2026-11-30" || exit 1
  echo "=== wording analysis ($(date '+%H:%M')) ===" | tee -a "$L"
  nice -n 15 .venv/bin/python scripts/wording_analysis.py --out results/wording_full --perm 1000 \
    >> "$L" 2>&1
fi

if [ ! -f results/final/results.json ]; then
  wait_for "=== all generation done ===" || exit 1
  echo "=== final experiments ($(date '+%H:%M')) ===" | tee -a "$L"
  DATA=$(ls data/processed/records_*.jsonl | grep -v '\.done$' | paste -sd, -)
  nice -n 15 .venv/bin/python scripts/run_experiments.py --data "$DATA" --out results/final \
    --seeds 0 1 2 --encoder hf-frozen >> "$L" 2>&1
fi
echo "=== analysis done ($(date '+%H:%M')) ===" | tee -a "$L"
