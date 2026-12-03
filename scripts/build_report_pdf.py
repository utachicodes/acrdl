"""Render report/report.md to a print-ready PDF with fpdf2 (Python 3.9+).

Usage:
    .venv/bin/python scripts/build_report_pdf.py [output.pdf]
"""

from __future__ import annotations

import os
import re
import sys

from fpdf import FPDF

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "report", "report.md")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "..", "submission", "report.pdf"
)

pdf = FPDF()
pdf.set_auto_page_break(True, margin=15)
pdf.add_page()
pdf.set_font("Helvetica", size=9)
W = pdf.w - pdf.l_margin - pdf.r_margin


def safe(t: str) -> str:
    t = t.encode("latin-1", "replace").decode("latin-1")
    t = re.sub(r"`([^`]+)`", r"\1", t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"\1", t)
    t = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"\1", t)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^\)]+)\)", r"\1", t)
    return t


def emit(t: str, size: float = 9, style: str = "", h: float = 4.8,
         before: float = 0, after: float = 1) -> None:
    pdf.set_font("Helvetica", style, size)
    if before:
        pdf.ln(before)
    pdf.multi_cell(W, h, safe(t))
    if after:
        pdf.ln(after)


in_code = False
code: list[str] = []
table: list[str] = []
table_on = False


def flush_table(rows: list[str]) -> None:
    txt = "\n".join(r for r in rows if not re.match(r"^\|?\s*-{2,}", r))
    pdf.set_font("Courier", size=7.5)
    pdf.set_fill_color(243, 242, 238)
    pdf.multi_cell(W, 4.2, safe(txt), fill=True)
    pdf.ln(2)
    pdf.set_font("Helvetica", size=9)


for line in open(SRC, encoding="utf-8").read().splitlines():
    if line.strip().startswith("```"):
        if in_code:
            pdf.set_font("Courier", size=8)
            pdf.set_fill_color(243, 242, 238)
            pdf.multi_cell(W, 4.4, safe("\n".join(code)), fill=True)
            pdf.ln(2)
            code = []
            in_code = False
            pdf.set_font("Helvetica", size=9)
        else:
            in_code = True
        continue
    if in_code:
        code.append(line)
        continue
    if line.startswith("|"):
        table.append(line)
        table_on = True
        continue
    if table_on:
        flush_table(table)
        table = []
        table_on = False
    s = line.strip()
    if not s:
        pdf.ln(1.5)
        continue
    if s.startswith("# "):
        emit(s[2:], size=16, style="B", h=8, before=6, after=2)
    elif s.startswith("## "):
        emit(s[3:], size=12, style="B", h=6, before=5, after=1)
    elif s.startswith("### "):
        emit(s[4:], size=10.5, style="B", h=5, before=4, after=1)
    elif s.startswith("- ") or s.startswith("* "):
        emit("- " + s[2:], h=4.6, after=0.5)
    elif re.match(r"^\d+\.\s+", s):
        emit(s, h=4.6, after=0.5)
    else:
        emit(s, h=4.8)

if table_on:
    flush_table(table)

pdf.output(OUT)
print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")
