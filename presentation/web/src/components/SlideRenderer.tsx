import type { ReactNode } from "react";
import type { Bullet, Callout, Column, Slide, TableData } from "@/content";

function badgeTone(badge: string): string {
  if (badge.includes("NEGATIVE")) return "danger";
  if (badge.includes("INTERIM")) return "warn";
  return "accent";
}

function Bullets({ items }: { items: Bullet[] }) {
  return (
    <ul className="bullets">
      {items.map((item, i) => (
        <li key={i}>
          {item.label ? <span className="bullet-label">{item.label}</span> : null}
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

function CalloutBox({ callout }: { callout: Callout }) {
  return (
    <div className="callout" data-tone={callout.tone ?? "accent"}>
      <span className="callout-label">{callout.label}</span>
      <p>{callout.text}</p>
    </div>
  );
}

function Table({ data }: { data: TableData }) {
  const numeric = new Set(data.numeric ?? []);
  const highlight = new Set(data.highlight ?? []);
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {data.columns.map((c, i) => (
              <th key={i} className={numeric.has(i) ? "num" : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, r) => (
            <tr key={r} data-highlight={highlight.has(r) || undefined}>
              {row.map((cell, c) => (
                <td key={c} className={numeric.has(c) ? "num" : undefined}>
                  {cell}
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
    <div className="panel">
      <div className="panel-head">
        <h3>{column.heading}</h3>
        {column.kicker ? <span className="panel-kicker">{column.kicker}</span> : null}
      </div>
      {column.code ? <pre className="code-block">{column.code}</pre> : null}
      {column.bullets ? <Bullets items={column.bullets} /> : null}
      {column.caption ? <p className="panel-caption">{column.caption}</p> : null}
    </div>
  );
}

function ThesisBody({ slide }: { slide: Slide }) {
  return (
    <div className="thesis-body">
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      <div className="verdicts">
        {slide.cards?.map((card) => {
          const tone = card.tag === "ACCEPT" ? "accent" : card.tag === "REJECT" ? "danger" : "warn";
          return (
            <div className="verdict" key={card.tag} data-tone={tone}>
              <span className="verdict-tag">{card.tag}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TextBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      {slide.bullets ? <Bullets items={slide.bullets} /> : null}
      {slide.table ? <Table data={slide.table} /> : null}
      {slide.callout ? <CalloutBox callout={slide.callout} /> : null}
    </>
  );
}

function SplitBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      <div className="split">
        {slide.columns?.map((column, i) => <Panel key={i} column={column} />)}
      </div>
      {slide.callout ? <CalloutBox callout={slide.callout} /> : null}
    </>
  );
}

function TableBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      {slide.table ? <Table data={slide.table} /> : null}
      {slide.callout ? <CalloutBox callout={slide.callout} /> : null}
    </>
  );
}

function FlowBody({ slide }: { slide: Slide }) {
  return (
    <>
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      <div className="flow">
        {slide.stages?.map((stage) => (
          <div className="stage-card" key={stage.number}>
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
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      <div className="cards">
        {slide.cards?.map((card, i) => (
          <div className="rq-card" key={card.tag} data-wide={i === (slide.cards?.length ?? 0) - 1 || undefined}>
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

function ClosingBody({ slide }: { slide: Slide }) {
  const closing = slide.closing;
  if (!closing) return null;
  return (
    <div className="closing-body">
      {slide.lead ? <p className="lead">{slide.lead}</p> : null}
      <ul className="closing-points">
        {closing.points.map((point, i) => (
          <li key={i}>
            <span className="point-mark" aria-hidden="true" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <div className="closing-bottom">
        <div className="repo-block">
          <span className="meta-key">Repository</span>
          <span className="repo-url mono">{closing.repo}</span>
        </div>
        <div className="command-block">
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
    <article className={`slide slide--${slide.layout}`} aria-label={slide.title}>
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
      {slide.footer ? <footer className="slide-foot">{slide.footer}</footer> : null}
      <span className="slide-number" aria-hidden="true">
        {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
    </article>
  );
}
