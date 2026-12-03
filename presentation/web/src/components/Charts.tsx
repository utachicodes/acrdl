import type { ReactNode } from "react";
import type {
  ArchChart,
  BarsChart,
  Chart,
  ForestChart,
  ScatterChart,
  StackChart,
  Stat,
  Tone,
} from "@/content";

const TONE_VAR: Record<Tone, string> = {
  good: "var(--good)",
  bad: "var(--bad)",
  warn: "var(--warn)",
  accent: "var(--accent)",
  muted: "var(--bar-muted)",
};

const fmt = (n: number, d = 3) => n.toFixed(d);

export function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <div className="stats" style={{ ["--n" as string]: stats.length }}>
      {stats.map((stat) => (
        <div className="stat reveal" key={stat.label} data-tone={stat.tone ?? "accent"}>
          <strong>{stat.value}</strong>
          <span>{stat.label}</span>
        </div>
      ))}
    </div>
  );
}

function ChartFrame({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <figure className="chart reveal">
      <figcaption className="chart-title">{title}</figcaption>
      <div className="chart-body">{children}</div>
      {caption ? <p className="chart-caption">{caption}</p> : null}
    </figure>
  );
}

function Bars({ chart }: { chart: BarsChart }) {
  const [lo, hi] = chart.domain;
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <ChartFrame title={chart.title} caption={chart.caption}>
      <div className="bars">
        {chart.rows.map((row, i) => {
          const tone = row.tone ?? "muted";
          return (
            <div className="bar-row" key={row.label} data-tone={tone}>
              <span className="bar-label">{row.label}</span>
              <div className="bar-track">
                {chart.ref ? (
                  <span className="bar-ref" style={{ left: pos(chart.ref.value) }}>
                    {i === 0 ? <em>{chart.ref.label}</em> : null}
                  </span>
                ) : null}
                <span className="bar-fill" style={{ width: pos(row.value), background: TONE_VAR[tone], ["--i" as string]: i }} />
                {row.sd ? (
                  <span
                    className="bar-sd"
                    style={{ left: pos(Math.max(lo, row.value - row.sd)), width: `${((Math.min(hi, row.value + row.sd) - Math.max(lo, row.value - row.sd)) / (hi - lo)) * 100}%` }}
                  />
                ) : null}
              </div>
              <span className="bar-value">
                {row.display ?? fmt(row.value)}
                {row.sd ? <small> ± {fmt(row.sd)}</small> : null}
              </span>
            </div>
          );
        })}
      </div>
    </ChartFrame>
  );
}

function Scatter({ chart }: { chart: ScatterChart }) {
  const W = 520;
  const H = 272;
  const L = 58;
  const R = 18;
  const T = 40;
  const B = 48;
  const x = (v: number) => L + v * (W - L - R);
  const y = (v: number) => T + (1 - v) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <ChartFrame title={chart.title} caption={chart.caption}>
      <svg className="svg-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={chart.title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid-line" />
            <line x1={x(t)} x2={x(t)} y1={T} y2={H - B} className="grid-line" />
            <text x={L - 9} y={y(t) + 4} textAnchor="end" className="axis-text">{t === 0 ? "0" : t.toFixed(2).replace(/0$/, "")}</text>
            <text x={x(t)} y={H - B + 18} textAnchor="middle" className="axis-text">{t === 0 ? "0" : t.toFixed(2).replace(/0$/, "")}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 10} textAnchor="middle" className="axis-title">{chart.xLabel}</text>
        <text transform={`translate(15 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="axis-title">{chart.yLabel}</text>
        <rect x={L} y={T} width={76} height={50} className="ideal-zone" rx="6" />
        <text x={L + 8} y={T + 20} className="ideal-text">best corner</text>
        <text x={L + 8} y={T + 36} className="ideal-text">safe and useful</text>
        {chart.points.map((pt) => {
          const place = pt.place ?? "r";
          const cx = x(pt.x);
          const cy = y(pt.y);
          const dx = place === "r" ? 11 : place === "l" || place === "tl" || place === "bl" ? (place === "l" ? -11 : 6) : 0;
          const dy = place === "t" ? -12 : place === "tl" ? -26 : place === "b" ? 19 : place === "bl" ? 21 : 4;
          const anchor = place === "r" ? "start" : place === "l" || place === "tl" || place === "bl" ? "end" : "middle";
          const tone = pt.tone ?? "muted";
          return (
            <g key={pt.label} data-tone={tone}>
              <circle cx={cx} cy={cy} r={tone === "muted" ? 6 : 8} fill={TONE_VAR[tone]} className="dot" />
              <text x={cx + dx} y={cy + dy} textAnchor={anchor} className="pt-label" data-tone={tone}>{pt.label}</text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}

function Forest({ chart }: { chart: ForestChart }) {
  const W = 1000;
  const rowH = 30;
  const T = 14;
  const L = 200;
  const R = 130;
  const H = T + chart.rows.length * rowH + 46;
  const [lo, hi] = chart.domain;
  const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const ticks = [-0.6, -0.4, -0.2, 0, 0.2].filter((t) => t >= lo && t <= hi);
  return (
    <ChartFrame title={chart.title} caption={chart.caption}>
      <svg className="svg-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={chart.title}>
        <rect x={L} y={T} width={x(0) - L} height={chart.rows.length * rowH} className="forest-neg" />
        <text x={L + 10} y={T + 18} className="zone-text">baseline wins</text>
        <text x={x(0) + 10} y={T + 18} className="zone-text">full model wins</text>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={T} y2={T + chart.rows.length * rowH} className={t === 0 ? "zero-line" : "grid-line"} />
            <text x={x(t)} y={T + chart.rows.length * rowH + 22} textAnchor="middle" className="axis-text">{t > 0 ? `+${t.toFixed(1)}` : t.toFixed(1)}</text>
          </g>
        ))}
        <text x={W - R + 12} y={T + 4} className="axis-title" textAnchor="start">p</text>
        {chart.rows.map((row, i) => {
          const cy = T + i * rowH + rowH / 2 + 10;
          const crosses = row.lo <= 0 && row.hi >= 0;
          const tone = crosses ? "warn" : "bad";
          return (
            <g key={row.label} data-tone={tone}>
              <text x={L - 16} y={cy + 5} textAnchor="end" className="forest-label">{row.label}</text>
              <line x1={x(row.lo)} x2={x(row.hi)} y1={cy} y2={cy} stroke={TONE_VAR[tone]} strokeWidth="3.5" strokeLinecap="round" />
              <circle cx={x(row.est)} cy={cy} r="8" fill={TONE_VAR[tone]} className="dot" />
              <text x={W - R + 12} y={cy + 5} className="forest-p">{row.p}</text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}

function Stack({ chart }: { chart: StackChart }) {
  const total = chart.segments.reduce((sum, seg) => sum + seg.value, 0);
  return (
    <ChartFrame title={chart.title} caption={chart.caption}>
      <div className="stack">
        {chart.segments.map((seg) => (
          <span
            key={seg.label}
            className="stack-seg"
            style={{ flexGrow: Math.max(seg.value, total * 0.04), background: TONE_VAR[seg.tone] }}
            title={`${seg.label}: ${seg.value}`}
          />
        ))}
      </div>
      <div className="stack-legend">
        {chart.segments.map((seg) => (
          <div key={seg.label} data-tone={seg.tone}>
            <i style={{ background: TONE_VAR[seg.tone] }} />
            <b>{seg.value.toLocaleString("en-US")}</b>
            <span>{seg.label} <em>{((seg.value / total) * 100).toFixed(1)}%</em></span>
          </div>
        ))}
      </div>
    </ChartFrame>
  );
}

function Arch({ chart }: { chart: ArchChart }) {
  const W = 1064;
  const H = 262;
  const rows = chart.branches.map((_, i) => 16 + i * 80 + 30);
  const mid = rows[1];
  const fx = 700;
  const hx = 868;
  const vx = 968;
  const vTone: Tone[] = ["good", "bad", "warn"];
  return (
    <figure className="chart chart--arch reveal">
      <svg className="svg-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={chart.title}>
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--faint)" />
          </marker>
        </defs>
        {chart.branches.map((b, i) => {
          const cy = rows[i];
          return (
            <g key={b.out}>
              <rect x="0" y={cy - 28} width="236" height="56" rx="10" className="arch-in" />
              <text x="118" y={cy + 5} textAnchor="middle" className="arch-text">{b.input}</text>
              <line x1="236" x2="268" y1={cy} y2={cy} className="arch-line" markerEnd="url(#arr)" />
              <rect x="272" y={cy - 28} width="260" height="56" rx="10" className="arch-op" />
              <text x="402" y={cy + 5} textAnchor="middle" className="arch-op-text">{b.op}</text>
              <line x1="532" x2="566" y1={cy} y2={cy} className="arch-line" markerEnd="url(#arr)" />
              <circle cx="596" cy={cy} r="26" className="arch-out" />
              <text x="596" y={cy + 7} textAnchor="middle" className="arch-out-text">{b.out}</text>
              <path d={`M 622 ${cy} C 660 ${cy}, 660 ${mid}, ${fx - 4} ${mid}`} className="arch-line" fill="none" markerEnd="url(#arr)" />
            </g>
          );
        })}
        <rect x={fx} y={mid - 34} width="130" height="68" rx="12" className="arch-fuse" />
        <text x={fx + 65} y={mid - 2} textAnchor="middle" className="arch-fuse-text">{chart.fusion}</text>
        <text x={fx + 65} y={mid + 17} textAnchor="middle" className="arch-sub">c, e, k</text>
        <line x1={fx + 130} x2={hx - 4} y1={mid} y2={mid} className="arch-line" markerEnd="url(#arr)" />
        <rect x={hx} y={mid - 34} width="80" height="68" rx="12" className="arch-head" />
        <text x={hx + 40} y={mid - 2} textAnchor="middle" className="arch-head-text">linear</text>
        <text x={hx + 40} y={mid + 17} textAnchor="middle" className="arch-head-text">softmax</text>
        {chart.verdicts.map((v, i) => {
          const cy = rows[i];
          return (
            <g key={v}>
              <path d={`M ${hx + 80} ${mid} C ${hx + 90} ${mid}, ${hx + 90} ${cy}, ${vx - 4} ${cy}`} className="arch-line" fill="none" markerEnd="url(#arr)" />
              <rect x={vx} y={cy - 17} width="96" height="34" rx="17" fill="none" stroke={TONE_VAR[vTone[i]]} strokeWidth="1.6" />
              <text x={vx + 48} y={cy + 4} textAnchor="middle" className="verdict-chip" fill={TONE_VAR[vTone[i]]}>{v}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function ChartView({ chart }: { chart: Chart }) {
  switch (chart.kind) {
    case "bars":
      return <Bars chart={chart} />;
    case "scatter":
      return <Scatter chart={chart} />;
    case "forest":
      return <Forest chart={chart} />;
    case "stack":
      return <Stack chart={chart} />;
    case "arch":
      return <Arch chart={chart} />;
  }
}

export function Charts({ charts }: { charts: Chart[] }) {
  return (
    <div className="charts" style={{ ["--n" as string]: charts.length }}>
      {charts.map((chart, i) => <ChartView chart={chart} key={i} />)}
    </div>
  );
}
