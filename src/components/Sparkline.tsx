interface SparklineProps {
  values: number[];
  max?: number;
  min?: number;
  height?: number;
  className?: string;
  showLabels?: boolean;
}

export function Sparkline({
  values,
  max = 60,
  min = 0,
  height = 80,
  className = 'w-full',
  showLabels = true,
}: SparklineProps) {
  const width = 320;
  const padY = 8;
  const fixedMax = Math.max(60, max);
  const range = Math.max(1, fixedMax - min);
  const midLabel = Math.round(fixedMax / 2);

  const safeValues = values.length > 1 ? values : [];

  const points = safeValues.map((v, idx) => {
    const x = (idx / Math.max(1, safeValues.length - 1)) * width;
    const clamped = Math.max(min, Math.min(fixedMax, v));
    const y = height - padY - ((clamped - min) / range) * (height - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = points.length > 1 ? `M ${points.join(' L ')}` : '';
  const areaPath = linePath ? `${linePath} L ${width},${height - padY} L 0,${height - padY} Z` : '';

  const yMid = height - padY - ((midLabel - min) / range) * (height - padY * 2);
  const yTop = padY;
  const yBot = height - padY;

  return (
    <div className={`relative ${className}`}>
      {showLabels && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 flex flex-col justify-between py-0.5 font-mono text-[10px] leading-none tabular-nums text-[#6E7785]"
        >
          <span>{fixedMax}</span>
          <span>{midLabel}</span>
          <span>{min}</span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className={`w-full ${showLabels ? 'pl-7' : ''}`}
        style={{ height }}
        role="img"
        aria-label="Gráfica estabilizada de FPS"
      >
        <line x1="0" y1={yTop} x2={width} y2={yTop} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
        <line x1="0" y1={yMid} x2={width} y2={yMid} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
        <line x1="0" y1={yBot} x2={width} y2={yBot} stroke="rgba(255,255,255,0.08)" />
        {linePath ? (
          <>
            <path d={areaPath} fill="#C6F432" fillOpacity="0.11" />
            <path
              d={linePath}
              fill="none"
              stroke="#C6F432"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <text
            x={width / 2}
            y={height / 2 + 4}
            textAnchor="middle"
            fill="#6E7785"
            fontSize="12"
            fontFamily="var(--font-sans)"
          >
            Estabilizando lectura...
          </text>
        )}
      </svg>
    </div>
  );
}
