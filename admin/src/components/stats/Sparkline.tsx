interface Props {
  values: number[];
  label: string;
  className?: string;
}

export const Sparkline = ({ values, label, className }: Props) => {
  if (values.length < 2) return null;
  const width = 120;
  const height = 32;
  const max = Math.max(1, ...values);
  const step = width / (values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`);
  const area = `M0,${height} L${points.join(' L')} L${width},${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label} className={className}>
      <path d={area} fill="var(--color-primary)" opacity={0.12} />
      <polyline points={points.join(' ')} fill="none" stroke="var(--color-primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};
