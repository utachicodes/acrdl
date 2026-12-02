"use client";

import { useCallback, useEffect, useState } from "react";
import { slides } from "@/content";
import SlideRenderer from "./SlideRenderer";

const SLIDE_W = 1200;
const SLIDE_H = 720;

export default function Deck() {
  const [index, setIndex] = useState(0);
  const [overview, setOverview] = useState(false);
  const [scale, setScale] = useState(1);

  const step = useCallback((delta: number) => {
    setIndex((current) => Math.max(0, Math.min(slides.length - 1, current + delta)));
  }, []);

  useEffect(() => {
    const fromHash = Number(window.location.hash.replace("#", ""));
    if (Number.isFinite(fromHash) && fromHash >= 1 && fromHash <= slides.length) setIndex(fromHash - 1);
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", `#${index + 1}`);
  }, [index]);

  useEffect(() => {
    const fit = () => {
      const width = window.innerWidth / SLIDE_W;
      const height = window.innerHeight / SLIDE_H;
      setScale(Math.max(0.2, Math.min(width, height)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          event.preventDefault();
          step(1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          step(-1);
          break;
        case "Home":
          event.preventDefault();
          setIndex(0);
          break;
        case "End":
          event.preventDefault();
          setIndex(slides.length - 1);
          break;
        case "o":
        case "O":
        case "g":
        case "G":
          event.preventDefault();
          setOverview((open) => !open);
          break;
        case "Escape":
          setOverview(false);
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const current = slides[index];
  const progress = ((index + 1) / slides.length) * 100;

  return (
    <main className="deck">
      <div className="topbar deck-chrome">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">acrdl</span>
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-sub">code review &amp; program repair</span>
        </div>
        <div className="topbar-right">
          <span className="topbar-label">{current.eyebrow}</span>
          <span className="counter mono">
            {String(index + 1).padStart(2, "0")} <span>/ {String(slides.length).padStart(2, "0")}</span>
          </span>
        </div>
      </div>

      <div className="stage-shell">
        <div
          className="stage"
          style={{ width: SLIDE_W * scale, height: SLIDE_H * scale }}
        >
          <div
            className="slide-shell"
            style={{ width: SLIDE_W, height: SLIDE_H, transform: `scale(${scale})` }}
          >
            <SlideRenderer slide={current} index={index} total={slides.length} />
          </div>
        </div>
      </div>

      <div className="controls deck-chrome">
        <div className="nav-buttons">
          <button type="button" onClick={() => step(-1)} disabled={index === 0} aria-label="Previous slide">
            ←
          </button>
          <button type="button" onClick={() => step(1)} disabled={index === slides.length - 1} aria-label="Next slide">
            →
          </button>
        </div>
        <div className="progress deck-chrome" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={slides.length}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <button type="button" className="overview-button" onClick={() => setOverview(true)}>
          Overview <kbd>O</kbd>
        </button>
        <span className="hint">
          <kbd>←</kbd><kbd>→</kbd> navigate · <kbd>Home</kbd><kbd>End</kbd> jump · <kbd>O</kbd> overview
        </span>
      </div>

      {overview ? (
        <div className="overview-backdrop" onClick={() => setOverview(false)}>
          <div
            className="overview"
            role="dialog"
            aria-modal="true"
            aria-label="Slide overview"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="overview-head">
              <div>
                <span className="eyebrow">All slides</span>
                <h2>Deck overview</h2>
              </div>
              <button type="button" onClick={() => setOverview(false)} aria-label="Close overview">
                Close <kbd>Esc</kbd>
              </button>
            </div>
            <div className="overview-grid">
              {slides.map((slide, i) => (
                <button
                  type="button"
                  key={slide.id}
                  className="overview-card"
                  data-active={i === index || undefined}
                  onClick={() => {
                    setIndex(i);
                    setOverview(false);
                  }}
                >
                  <span className="overview-index mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="overview-eyebrow">{slide.eyebrow}</span>
                  <span className="overview-title">{slide.title}</span>
                  {slide.badge ? <span className="overview-badge">{slide.badge}</span> : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
