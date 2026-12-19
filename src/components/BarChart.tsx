interface BarChartProps {
  title: string;
  data: { label: string; value: number }[];
  formatValue: (value: number) => string;
  color?: string;
}

/** Gráfico de barras horizontais em SVG puro, acessível via tabela equivalente. */
export function BarChart({ title, data, formatValue, color = 'var(--accent)' }: BarChartProps) {
  const rowHeight = 40;
  const labelWidth = 150;
  const valueWidth = 110;
  const width = 640;
  const chartWidth = width - labelWidth - valueWidth;
  const height = Math.max(1, data.length) * rowHeight + 8;
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title} preserveAspectRatio="xMinYMin meet">
        {data.map((d, i) => {
          const y = i * rowHeight + 6;
          const barWidth = (d.value / max) * chartWidth;
          return (
            <g key={d.label}>
              <text x={labelWidth - 10} y={y + 19} textAnchor="end" className="chart__label">
                {d.label}
              </text>
              <rect x={labelWidth} y={y} width={chartWidth} height={26} rx={6} className="chart__track" />
              <rect x={labelWidth} y={y} width={Math.max(d.value > 0 ? 3 : 0, barWidth)} height={26} rx={6} fill={color} />
              <text x={labelWidth + chartWidth + 8} y={y + 19} className="chart__value">
                {formatValue(d.value)}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{formatValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
