/**
 * A speed trend drawn by hand: a polyline is a handful of bytes and needs no
 * chart library (Section 12's budget). Shared by the progress page's history
 * and run-detail charts and by the results panel's own run chart.
 */
interface Props {
  points: readonly number[];
  label: string;
  note: string;
}

export default function SpeedChart({ points, label, note }: Props) {
  const width = 320;
  const height = 96;
  const pad = 8;
  const max = Math.max(...points, 1);
  const step = points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;

  const coordinates = points.map((value, index) => ({
    x: pad + index * step,
    y: height - pad - (value / max) * (height - pad * 2),
  }));

  return (
    <figure class="mt-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${label}. ${note}`}
        class="h-24 w-full"
      >
        <polyline
          points={coordinates
            .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
            .join(" ")}
          fill="none"
          stroke="var(--accent)"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        {coordinates.map((point) => (
          <circle key={point.x} cx={point.x} cy={point.y} r="2.5" fill="var(--accent)" />
        ))}
      </svg>
      <figcaption class="mt-1 text-xs text-muted">{note}</figcaption>
    </figure>
  );
}
