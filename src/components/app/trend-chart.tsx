/** Small dependency-free line chart for score and mention-rate history. */
export function TrendChart({ points, max, suffix = "" }: { points: { label: string; value: number }[]; max: number; suffix?: string }) {
  if (points.length === 0) return null;
  const w = 640;
  const h = 160;
  const pad = 28;
  const x = (i: number) => pad + (points.length === 1 ? (w - 2 * pad) / 2 : (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - (Math.max(0, Math.min(max, v)) / max) * (h - 2 * pad);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const step = Math.max(1, Math.ceil(points.length / 8));
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-44 w-full" role="img" aria-label={`Trend: ${points.map((p) => `${p.label} ${p.value}${suffix}`).join(", ")}`}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={pad} x2={w - pad} y1={y(max * t)} y2={y(max * t)} stroke="var(--border)" strokeDasharray={t ? "4 4" : undefined} />
            <text x={4} y={y(max * t) + 4} fontSize="10" fill="var(--muted-foreground)">{Math.round(max * t)}{suffix}</text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.value)} r="3.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
            {i % step === 0 && <text x={x(i)} y={h - 8} fontSize="10" textAnchor="middle" fill="var(--muted-foreground)">{p.label}</text>}
          </g>
        ))}
      </svg>
    </figure>
  );
}
