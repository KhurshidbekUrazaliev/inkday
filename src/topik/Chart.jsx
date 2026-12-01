import { t } from '../i18n/index.js';
// Charts for TOPIK graph questions and Q53, drawn from data so they stay exact and readable
// in both themes. Each chart also carries its numbers as a table for screen readers.
const W = 480;
const H = 280;
const PAD = { top: 28, right: 16, bottom: 44, left: 16 };

const fmt = (v, unit = '') => `${Number.isInteger(v) ? v : v.toFixed(1)}${unit}`;

function summary(spec) {
  if (spec.type === 'pie') return spec.labels.map((l, i) => `${l} ${fmt(spec.series[0].values[i], spec.unit)}`).join(', ');
  return spec.series
    .map((s) => `${s.name ? s.name + ': ' : ''}${spec.labels.map((l, i) => `${l} ${fmt(s.values[i], spec.unit)}`).join(', ')}`)
    .join('; ');
}

function Bars({ spec, compact }) {
  const max = Math.max(...spec.series.flatMap((s) => s.values)) * 1.15;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const group = plotW / spec.labels.length;
  const barW = Math.min(44, (group * 0.7) / spec.series.length);
  return (
    <g>
      <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="chart__axis" />
      {spec.labels.map((label, i) => {
        const x0 = PAD.left + group * i + (group - barW * spec.series.length) / 2;
        return (
          <g key={label}>
            {spec.series.map((s, k) => {
              const h = (s.values[i] / max) * plotH;
              const x = x0 + k * barW;
              const y = H - PAD.bottom - h;
              return (
                <g key={k}>
                  <rect x={x + 2} y={y} width={barW - 4} height={h} rx="3" className={`chart__s${k}`} />
                  {!compact && <text x={x + barW / 2} y={y - 6} textAnchor="middle" className="chart__value">{fmt(s.values[i], spec.unit)}</text>}
                </g>
              );
            })}
            <text x={PAD.left + group * i + group / 2} y={H - PAD.bottom + 22} textAnchor="middle" className="chart__label">{label}</text>
          </g>
        );
      })}
    </g>
  );
}

function Lines({ spec, compact }) {
  const all = spec.series.flatMap((s) => s.values);
  const max = Math.max(...all) * 1.15;
  const min = Math.min(0, Math.min(...all));
  const plotW = W - PAD.left - PAD.right - 24;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + 12 + (plotW / Math.max(1, spec.labels.length - 1)) * i;
  const y = (v) => H - PAD.bottom - ((v - min) / (max - min)) * plotH;
  return (
    <g>
      <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="chart__axis" />
      {spec.labels.map((label, i) => (
        <text key={label} x={x(i)} y={H - PAD.bottom + 22} textAnchor="middle" className="chart__label">{label}</text>
      ))}
      {spec.series.map((s, k) => (
        <g key={k}>
          <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} className={`chart__line chart__l${k}`} />
          {s.values.map((v, i) => (
            <g key={i}>
              <circle cx={x(i)} cy={y(v)} r="5" className={`chart__s${k}`} />
              {!compact && <text x={x(i)} y={y(v) - 12} textAnchor="middle" className="chart__value">{fmt(v, spec.unit)}</text>}
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function Pie({ spec, compact }) {
  const values = spec.series[0].values;
  const total = values.reduce((a, b) => a + b, 0);
  const cx = compact ? W / 2 : 150;
  const cy = H / 2;
  const r = 104;
  let angle = -Math.PI / 2;
  const slices = values.map((v, i) => {
    const start = angle;
    angle += (v / total) * Math.PI * 2;
    const end = angle;
    const large = end - start > Math.PI ? 1 : 0;
    const p = (a, rr = r) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    const [x1, y1] = p(start);
    const [x2, y2] = p(end);
    const [lx, ly] = p((start + end) / 2, r * 0.62);
    return { i, d: `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`, lx, ly, v };
  });
  return (
    <g>
      {slices.map((s) => (
        <g key={s.i}>
          <path d={s.d} className={`chart__s${s.i} chart__slice`} />
          {s.v / total >= 0.08 && <text x={s.lx} y={s.ly + 5} textAnchor="middle" className={`chart__in chart__in${s.i}`}>{fmt(s.v, spec.unit)}</text>}
        </g>
      ))}
      {!compact && spec.labels.map((label, i) => (
        <g key={label} transform={`translate(290 ${cy - (spec.labels.length * 28) / 2 + i * 28})`}>
          <rect width="16" height="16" rx="3" className={`chart__s${i}`} />
          <text x="26" y="13" className="chart__label chart__label--left">{label} {fmt(values[i], spec.unit)}</text>
        </g>
      ))}
    </g>
  );
}

const DRAW = { bar: Bars, line: Lines, pie: Pie };

/** A chart from `{ type: 'bar'|'line'|'pie', title, unit, labels, series: [{ name, values }], source }`. */
export function Chart({ spec, compact = false, label }) {
  const Draw = DRAW[spec.type] ?? Bars;
  const legend = spec.type !== 'pie' && spec.series.length > 1 && spec.series.every((s) => s.name);
  return (
    <figure className={`chart${compact ? ' chart--compact' : ''}`}>
      {spec.title && !compact && <figcaption className="chart__title ko-ui" lang="ko">{spec.title}</figcaption>}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label ?? `${spec.title ?? t('Chart')}: ${summary(spec)}`} lang="ko">
        <Draw spec={spec} compact={compact} />
      </svg>
      {legend && (
        <ul className="chart__legend" lang="ko">
          {spec.series.map((s, k) => (
            <li key={k}><span className={`chart__key chart__s${k}`} aria-hidden="true" />{s.name}</li>
          ))}
        </ul>
      )}
      {spec.source && !compact && <p className="chart__source muted" lang="ko">{spec.source}</p>}
    </figure>
  );
}
