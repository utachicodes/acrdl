"""Build the academic slide deck as a PowerPoint file from the Next.js deck content.

Usage:
    .venv/bin/python scripts/build_presentation_pptx.py

Reads the compiled `slides.json` produced from presentation/web/src/content.ts:
    cd presentation/web && ./node_modules/.bin/tsc src/content.ts \
        --outDir /tmp/deckdata --module commonjs --target es2019 --skipLibCheck
    node -e "... write JSON ..."
and writes presentation/acrdl-presentation.pptx.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/deckdata/slides.json")
OUT = ROOT / "presentation" / "acrdl-presentation.pptx"

INK = RGBColor(0x1B, 0x1B, 0x1A)
MUTED = RGBColor(0x5C, 0x5C, 0x56)
FAINT = RGBColor(0x8A, 0x8A, 0x82)
ACCENT = RGBColor(0x2C, 0x5D, 0x6F)
PAPER = RGBColor(0xFF, 0xFF, 0xFF)
NAVY = RGBColor(0x12, 0x23, 0x30)
WARN = RGBColor(0x8A, 0x5A, 0x12)
DANGER = RGBColor(0x9C, 0x3B, 0x32)
TINT = RGBColor(0xF3, 0xF6, 0xF6)

HEAD = "Cambria"
BODY = "Calibri"
SW, SH = 13.333, 7.5
M = 0.62
CW = SW - 2 * M


def clean(text: str) -> str:
    text = text.replace("`", "").replace("—", ", ").replace("·", "·")
    return re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"\1", text)


def box(slide, x, y, w, h):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    return tf


def para(tf, text, size=15, bold=False, color=INK, font=BODY, after=7, first=False,
         align=PP_ALIGN.LEFT, italic=False):
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    p.space_after = Pt(after)
    r = p.add_run()
    r.text = clean(str(text))
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.italic = italic
    r.font.name = font
    r.font.color.rgb = color
    return p


def rect(slide, x, y, w, h, fill, line=None):
    from pptx.enum.shapes import MSO_SHAPE
    sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
        sh.line.width = Pt(0.7)
    sh.shadow.inherit = False
    return sh


def header(slide, slide_no, eyebrow, title, badge=None, dark=False):
    tc = PAPER if dark else ACCENT
    para(box(slide, M, 0.42, CW, 0.3), eyebrow, 11, True, tc, first=True, after=0)
    size = 30 if len(title) > 72 else 34
    para(box(slide, M, 0.80, CW - 1.6, 1.3), title, size, True,
         PAPER if dark else INK, HEAD, after=0)
    if badge:
        para(box(slide, SW - M - 2.1, 0.43, 2.1, 0.3), badge, 10, True,
             FAINT if dark else MUTED, first=True, after=0, align=PP_ALIGN.RIGHT)
    para(box(slide, SW - M - 1.2, SH - 0.42, 1.2, 0.25), f"{slide_no:02d} / 22",
         9, False, FAINT if dark else FAINT, first=True, after=0, align=PP_ALIGN.RIGHT)


def bullets(slide, items, y, w=None, size=15, gap=9, height=None):
    tf = box(slide, M, y, w or CW, height if height is not None else SH - y - 0.6)
    for i, item in enumerate(items):
        label = item.get("label") if isinstance(item, dict) else None
        text = item.get("text", "") if isinstance(item, dict) else str(item)
        p = para(tf, ("•  " if not label else "") + clean(str(text)), size,
                 False, INK, after=gap, first=(i == 0))
        if label:
            p.runs[0].text = ""
            r1 = p.add_run()
            r1.text = clean(label) + ": "
            r1.font.size = Pt(size)
            r1.font.bold = True
            r1.font.name = BODY
            r1.font.color.rgb = INK
            r2 = p.add_run()
            r2.text = clean(text)
            r2.font.size = Pt(size)
            r2.font.name = BODY
            r2.font.color.rgb = INK
    return tf


def callout(slide, text, y, tone="accent"):
    h = 0.95 if len(text) < 170 else 1.2
    rect(slide, M, y, CW, h, TINT)
    tf = box(slide, M + 0.2, y + 0.14, CW - 0.4, h - 0.2)
    para(tf, clean(text), 13.5, False, DANGER if tone == "danger" else INK, first=True, after=0)


def table(slide, data, y):
    cols = data["columns"]
    rows = data["rows"]
    w = CW / len(cols)
    for i, c in enumerate(cols):
        para(box(slide, M + i * w, y, w - 0.05, 0.3), c, 10.5, True, MUTED, first=True, after=0)
    ry = y + 0.38
    rh = min(0.38, (SH - ry - 0.75) / max(len(rows), 1))
    for ri, row in enumerate(rows):
        if ri % 2 == 0:
            rect(slide, M, ry - 0.03, CW, rh, TINT)
        for ci, cell in enumerate(row):
            para(box(slide, M + ci * w, ry, w - 0.05, rh), cell, 11.5,
                 ri in set(data.get("highlight", [])), INK, first=True, after=0)
        ry += rh


def build(deck, slides):
    pres = Presentation()
    pres.slide_width = Inches(SW)
    pres.slide_height = Inches(SH)
    blank = pres.slide_layouts[6]

    for n, s in enumerate(slides, 1):
        slide = pres.slides.add_slide(blank)
        layout = s.get("layout")
        if layout == "landing":
            bg = slide.background.fill
            bg.solid()
            bg.fore_color.rgb = NAVY
            para(box(slide, M, 0.75, CW, 0.35), s["eyebrow"], 12, True,
                 RGBColor(0x9C, 0xC7, 0xD2), first=True, after=0)
            para(box(slide, M, 1.35, CW - 0.5, 1.8), clean(s["title"]), 40, True,
                 PAPER, HEAD, after=0)
            para(box(slide, M, 3.35, CW - 1, 0.6),
                 "Ambiguity-aware assessment of LLM-generated patches",
                 19, False, RGBColor(0xD6, 0xE6, 0xEA), first=True, after=0)
            facts = [("6,060", "labelled plausible patches"), ("3", "verdicts per patch"),
                     ("0", "developer fixes needed")]
            fw = CW / 3
            for i, (big, small) in enumerate(facts):
                x = M + i * fw
                para(box(slide, x, 4.4, fw, 0.9), big, 40, True, PAPER, HEAD, first=True, after=0)
                para(box(slide, x, 5.35, fw, 0.4), small, 13, False,
                     RGBColor(0xB8, 0xCD, 0xD5), first=True, after=0)
            para(box(slide, M, 6.35, CW, 0.35), f'{deck["author"]}   |   {clean(deck["course"])}',
                 14, True, PAPER, first=True, after=0)
            para(box(slide, M, 6.78, CW, 0.3), clean(deck["repo"]), 11, False,
                 RGBColor(0x9C, 0xC7, 0xD2), first=True, after=0)
            slide.notes_slide.notes_text_frame.text = clean(deck["subtitle"])
            continue

        bg = slide.background.fill
        bg.solid()
        bg.fore_color.rgb = PAPER
        header(slide, n, s["eyebrow"], s["title"], s.get("badge"))
        lead = s.get("lead", "")
        y = 2.28
        if lead:
            para(box(slide, M, y, CW - 0.3, 0.8), lead, 16, False, MUTED,
                 first=True, after=0)
            y += 0.85

        if layout in ("text", "cards", "thesis", "flow"):
            items = s.get("bullets") or []
            if items and y < SH - 1.4:
                has_callout = bool(s.get("callout"))
                bullets(slide, items, y,
                        size=13.5 if len(items) > 5 else 15,
                        gap=7 if len(items) > 5 else 9,
                        height=(SH - y - 1.75) if has_callout else None)
                y += min(len(items) * 0.55, SH - y - 1.4)
            if s.get("cards") and y < SH - 1.3:
                cards = s["cards"]
                cw = CW / len(cards)
                for i, c in enumerate(cards):
                    x = M + i * cw
                    para(box(slide, x, y, cw - 0.2, 0.35), c.get("tag", ""), 10.5, True,
                         ACCENT, first=True, after=4)
                    para(box(slide, x, y + 0.32, cw - 0.2, 0.5), c["title"], 17, True,
                         INK, HEAD, first=True, after=4)
                    para(box(slide, x, y + 0.86, cw - 0.25, 0.9), c["body"], 13,
                         False, MUTED, first=True, after=0)
            if s.get("table") and y < SH - 2:
                table(slide, s["table"], y)
        elif layout == "split":
            cols = s.get("columns", [])
            cw = (CW - 0.4) / max(len(cols), 1)
            for i, c in enumerate(cols):
                x = M + i * (cw + 0.4)
                para(box(slide, x, y, cw, 0.5), c["heading"], 19, True, INK, HEAD,
                     first=True, after=0)
                if c.get("kicker"):
                    para(box(slide, x, y + 0.52, cw, 0.3), c["kicker"], 11.5, True, ACCENT,
                         first=True, after=0)
                yy = y + 0.95
                if c.get("code"):
                    tf = box(slide, x, yy, cw, 2.0)
                    para(tf, clean(c["code"]), 10.5, False, INK, "Courier New", first=True, after=0)
                    yy += 2.1
                if c.get("bullets"):
                    bullets(slide, c["bullets"], yy, w=cw, size=13)
                    yy += len(c["bullets"]) * 0.5
                if c.get("caption") and yy < SH - 1:
                    para(box(slide, x, yy + 0.1, cw, 0.9), clean(c["caption"]), 13,
                         False, MUTED, first=True, after=0)
        elif layout == "table":
            if s.get("table"):
                table(slide, s["table"], y)
        elif layout == "closing":
            cl = s.get("closing") or {}
            pts = cl.get("points", [])
            pts_tf = box(slide, M, y, CW * 0.62, SH - y - 0.7)
            for i, p in enumerate(pts):
                para(pts_tf, "•  " + clean(p), 14, False, INK,
                     after=9, first=(i == 0))
            rx = M + CW * 0.66
            para(box(slide, rx, y, CW * 0.34, 0.3), "Repository", 11, True, MUTED,
                 first=True, after=0)
            para(box(slide, rx, y + 0.35, CW * 0.34, 0.6), clean(cl.get("repo", "")),
                 12, False, ACCENT, first=True, after=0)
            para(box(slide, rx, y + 1.1, CW * 0.34, 0.3), "Reproduce", 11, True, MUTED,
                 first=True, after=0)
            para(box(slide, rx, y + 1.45, CW * 0.34, 1.3), "\n".join(cl.get("commands", [])),
                 12, False, INK, "Courier New", first=True, after=0)

        if s.get("callout"):
            callout(slide, s["callout"]["text"], SH - 1.55, s["callout"].get("tone", "accent"))
        if s.get("footer"):
            para(box(slide, M, SH - 0.62, CW - 1.4, 0.34), s["footer"], 9.5,
                 False, FAINT, first=True, after=0)
        slide.notes_slide.notes_text_frame.text = clean(s.get("footer", ""))

    pres.save(str(OUT))
    print(f"wrote {OUT} ({len(slides)} slides)")


if __name__ == "__main__":
    data = json.loads(DATA.read_text())
    build(data["deck"], data["slides"])
