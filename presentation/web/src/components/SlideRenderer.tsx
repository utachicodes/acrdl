import type { ReactNode } from "react";
import { deck, type Bullet, type Callout, type Column, type Slide, type TableData } from "@/content";
import { Charts, StatTiles } from "./Charts";

function hidden(slide: Slide, part: "bullets" | "table"): boolean {
  return slide.hide?.includes(part) ?? false;
}

/** The shared body: lead, stat tiles, charts, bullets, table and callout in a fixed reading order. */
function Common({ slide, tableFirst = false }: { slide: Slide; tableFirst?: boolean }) {
  const table = slide.table && !hidden(slide, "table") ? <Table data={slide.table} /> : null;
  const charts = slide.charts ? <Charts charts={slide.charts} /> : null;
  const bullets =
    slide.bullets && !hidden(slide, "bullets")
      ? slide.style === "grid" ? <BulletGrid items={slide.bullets} /> : <Bullets items={slide.bullets} />
      : null;
  return (
    <>
      {slide.lead ? <p className="lead reveal"><Rich text={slide.lead} /></p> : null}
      {slide.stats ? <StatTiles stats={slide.stats} /> : null}
      {tableFirst ? table : null}
      {charts}
      {bullets}
      {tableFirst ? null : table}
      {slide.callout ? <CalloutBox callout={slide.callout} /> : null}
    </>
  );
}

/** Render `backticked` text as inline code; ordinary text stays plain. */
function Rich({ text }: { text: string }): ReactNode {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`")
      ? <code className="inline-code" key={i}>{part.slice(1, -1)}</code>
      : <span key={i}>{part}</span>,
  );
}

function badgeTone(badge: string): string {
  if (badge.includes("NEGATIVE")) return "danger";
  if (badge.includes("INTERIM")) return "warn";
  return "accent";
}

function Bullets({ items }: { items: Bullet[] }) {
  const labelled = items.some((item) => item.label);
  return (
    <ul className="bullets" data-labelled={labelled || undefined}>
      {items.map((item, i) => (
        <li key={i} className="reveal">
          {labelled ? <span className="bullet-label">{item.label ?? ""}</span> : <span className="bullet-dot" aria-hidden="true" />}
          <span className="bullet-text"><Rich text={item.text} /></span>
        </li>
      ))}
    </ul>
  );
}

function BulletGrid({ items }: { items: Bullet[] }) {
  return (
    <div className="bullet-grid" data-many={items.length > 6 || undefined}>
      {items.map((item, i) => (
        <div className="bullet-card reveal" key={i}>
          <span className="bullet-card-n mono">{String(i + 1).padStart(2, "0")}</span>
          <h3>{item.label}</h3>
          <p><Rich text={item.text} /></p>
        </div>
      ))}
    </div>
  );
}

function CalloutBox({ callout }: { callout: Callout }) {
  return (
    <div className="callout reveal" data-tone={callout.tone ?? "accent"}>
      <span className="callout-label">{callout.label}</span>
      <p><Rich text={callout.text} /></p>
    </div>
  );
}

function Table({ data }: { data: TableData }) {
  const numeric = new Set(data.numeric ?? []);
  const highlight = new Set(data.highlight ?? []);
  return (
    <div className="table-wrap reveal">
      <table>
        <thead>
          <tr>
            {data.columns.map((c, i) => (
              <th key={i} className={numeric.has(i) ? "num" : undefined} title={data.hints?.[i]}>
                <Rich text={c} />
                {data.hints?.[i] ? <span className="th-help" aria-hidden="true">?</span> : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, r) => (
            <tr key={r} data-highlight={highlight.has(r) || undefined}>
              {row.map((cell, c) => (
                <td key={c} className={numeric.has(c) ? "num" : undefined}>
                  <Rich text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Panel({ column }: { column: Column }) {
  return (
    <div className="panel reveal">
      <div className="panel-head">
        <h3>{column.heading}</h3>
        {column.kicker ? <span className="panel-kicker">{column.kicker}</span> : null}
      </div>
      {column.code ? <pre className="code-block">{column.code}</pre> : null}
      {column.bullets ? <Bullets items={column.bullets} /> : null}
      {column.caption ? <p className="panel-caption"><Rich text={column.caption} /></p> : null}
    </div>
  );
}

function VerdictGlyph({ tone }: { tone: string }) {
  return (
    <svg className="glyph" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="2" />
      {tone === "accent" ? <path d="M11 21 l6 6 l12 -13" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {tone === "danger" ? <path d="M13 13 l14 14 M27 13 l-14 14" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" /> : null}
      {tone === "warn" ? <path d="M15 15.5 c0 -6 10 -6 10 0 c0 4 -5 4 -5 8 M20 29 v0.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" /> : null}
    </svg>
  );
}

function ThesisBody({ slide }: { slide: Slide }) {
  return (
    <div className="thesis-body">
      {slide.lead ? <p className="lead reveal"><Rich text={slide.lead} /></p> : null}
      <div className="verdicts">
        {slide.cards?.map((card) => {
          const tone = card.tag === "ACCEPT" ? "accent" : card.tag === "REJECT" ? "danger" : "warn";
          return (
            <div className="verdict reveal" key={card.tag} data-tone={tone}>
              <VerdictGlyph tone={tone} />
              <span className="verdict-tag">{card.tag}</span>
              <h3>{card.title}</h3>
              <p><Rich text={card.body} /></p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TextBody({ slide }: { slide: Slide }) {
  return <Common slide={slide} />;
}

function SplitBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead reveal"><Rich text={slide.lead} /></p> : null}
      <div className="split">
        {slide.columns?.map((column, i) => <Panel key={i} column={column} />)}
      </div>
      {slide.callout ? <CalloutBox callout={slide.callout} /> : null}
    </>
  );
}

function TableBody({ slide }: { slide: Slide }) {
  return <Common slide={slide} tableFirst />;
}

function FlowBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead"><Rich text={slide.lead} /></p> : null}
      <div className="flow">
        {slide.stages?.map((stage) => (
          <div className="stage-card reveal" key={stage.number}>
            <span className="stage-number">{stage.number}</span>
            <h3>{stage.title}</h3>
            <p>{stage.body}</p>
            <div className="tags">
              {stage.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function CardsBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead"><Rich text={slide.lead} /></p> : null}
      <div className="cards">
        {slide.cards?.map((card, i) => (
          <div className="rq-card reveal" key={card.tag} data-wide={((slide.cards?.length ?? 0) % 2 === 1 && i === (slide.cards?.length ?? 0) - 1) || undefined}>
            <span className="rq-tag">{card.tag}</span>
            <div>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function LandingBody() {
  return (
    <div className="landing-body">
      <p className="landing-subtitle reveal"><Rich text={deck.subtitle} /></p>
      <div className="landing-verdicts reveal">
        <span data-tone="good">CORRECT</span>
        <span data-tone="bad">OVERFITTING</span>
        <span data-tone="warn">SPEC-AMBIGUOUS</span>
      </div>
      <div className="landing-facts">
        <div className="reveal"><strong>6,060</strong><span>labelled plausible patches</span></div>
        <div className="reveal"><strong>3</strong><span>verdicts per patch</span></div>
        <div className="reveal"><strong>0</strong><span>developer fixes needed</span></div>
      </div>
      <div className="landing-author reveal">
        <span className="landing-name">{deck.author}</span>
        <span className="landing-course"><Rich text={deck.course} /></span>
        <span className="repo-url mono">{deck.repo}</span>
      </div>
    </div>
  );
}

function ClosingBody({ slide }: { slide: Slide }) {
  const closing = slide.closing;
  if (!closing) return null;
  return (
    <div className="closing-body">
      <div className="closing-left">
        {slide.lead ? <p className="lead reveal"><Rich text={slide.lead} /></p> : null}
        <ul className="closing-points">
          {closing.points.map((point, i) => (
            <li key={i} className="reveal">
              <span className="point-mark mono" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <span><Rich text={point} /></span>
            </li>
          ))}
        </ul>
      </div>
      <div className="closing-right">
        <div className="repo-block reveal">
          <span className="meta-key">Repository</span>
          <span className="repo-url mono">{closing.repo}</span>
        </div>
        <div className="command-block reveal">
          <span className="meta-key">Reproduce</span>
          <pre className="mono">{closing.commands.join("\n")}</pre>
        </div>
      </div>
    </div>
  );
}

export default function SlideRenderer({
  slide,
  index,
  total,
}: {
  slide: Slide;
  index: number;
  total: number;
}) {
  let body: ReactNode;
  switch (slide.layout) {
    case "landing":
      body = <LandingBody />;
      break;
    case "thesis":
      body = <ThesisBody slide={slide} />;
      break;
    case "split":
      body = <SplitBody slide={slide} />;
      break;
    case "table":
      body = <TableBody slide={slide} />;
      break;
    case "flow":
      body = <FlowBody slide={slide} />;
      break;
    case "cards":
      body = <CardsBody slide={slide} />;
      break;
    case "closing":
      body = <ClosingBody slide={slide} />;
      break;
    default:
      body = <TextBody slide={slide} />;
  }

  return (
    <article className={`slide slide--${slide.layout}${slide.roomy ? " roomy" : ""}`} aria-label={slide.title}>
      <header className="slide-head">
        <div className="eyebrow-row">
          <span className="eyebrow">{slide.eyebrow}</span>
          {slide.badge ? (
            <span className="badge" data-tone={badgeTone(slide.badge)}>{slide.badge}</span>
          ) : null}
        </div>
        <h2 className="slide-title">{slide.title}</h2>
      </header>
      <div className="slide-body">{body}</div>
      {slide.footer ? <footer className="slide-foot"><Rich text={slide.footer ?? ""} /></footer> : null}
      <span className="slide-number" aria-hidden="true">
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
    </article>
  );
}
