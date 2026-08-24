import React from 'react';

interface ChartDataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: ChartDataPoint[];
  height?: number;
  strokeColor?: string;
}

export const LineChart: React.FC<LineChartProps> = ({ 
  data, 
  height = 200, 
  strokeColor = '#6366f1' 
}) => {
  if (data.length === 0) return null;

  const width = 500;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const values = data.map((d) => d.value);
  const maxValue = Math.max(...values, 100) * 1.1; // Add 10% headroom
  const minValue = 0;

  // Generate points
  const points = data.map((d, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - ((d.value - minValue) / (maxValue - minValue)) * chartHeight;
    return { x, y, val: d.value, lbl: d.label };
  });

  // SVG path definitions
  let dPath = '';
  if (points.length > 0) {
    dPath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      // Standard linear path
      dPath += ` L ${points[i].x} ${points[i].y}`;
    }
  }

  // Shadow path to fill area under line
  let fillPath = '';
  if (points.length > 0) {
    fillPath = `${dPath} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;
  }

  // Grid lines
  const gridLinesCount = 4;
  const gridLines = Array.from({ length: gridLinesCount }, (_, i) => {
    const yVal = minValue + (i / (gridLinesCount - 1)) * (maxValue - minValue);
    const y = paddingTop + chartHeight - (i / (gridLinesCount - 1)) * chartHeight;
    return { y, value: Math.round(yVal) };
  });

  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={0.25} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
          </linearGradient>
          <filter id="glowEffect" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor={strokeColor} floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Horizontal grid lines */}
        {gridLines.map((line, i) => (
          <g key={i}>
            <line 
              x1={paddingLeft} 
              y1={line.y} 
              x2={width - paddingRight} 
              y2={line.y} 
              stroke="rgba(255,255,255,0.05)" 
              strokeWidth="1" 
              strokeDasharray="4 4"
            />
            <text 
              x={paddingLeft - 8} 
              y={line.y + 4} 
              fill="#64748b" 
              fontSize="10" 
              textAnchor="end"
              fontFamily="var(--font-primary)"
            >
              {line.value}
            </text>
          </g>
        ))}

        {/* Area fill under curve */}
        {fillPath && (
          <path d={fillPath} fill="url(#chartGlow)" />
        )}

        {/* Main Line path */}
        {dPath && (
          <path 
            d={dPath} 
            fill="none" 
            stroke={strokeColor} 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            filter="url(#glowEffect)"
          />
        )}

        {/* Data points */}
        {points.map((pt, i) => (
          <g key={i} className="chart-dot-group" style={{ cursor: 'pointer' }}>
            <circle 
              cx={pt.x} 
              cy={pt.y} 
              r="4" 
              fill="#0a0d16" 
              stroke={strokeColor} 
              strokeWidth="2.5" 
            />
            <circle 
              cx={pt.x} 
              cy={pt.y} 
              r="8" 
              fill={strokeColor} 
              opacity="0" 
              style={{ transition: 'opacity 0.2s' }}
              onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.2'; }}
              onMouseLeave={(e) => { e.currentTarget.style.opacity = '0'; }}
            />
            {/* Value Tooltip text (shown inline above point) */}
            <text
              x={pt.x}
              y={pt.y - 10}
              fill="#cbd5e1"
              fontSize="9"
              fontWeight="600"
              textAnchor="middle"
              fontFamily="var(--font-heading)"
            >
              {pt.val}
            </text>
          </g>
        ))}

        {/* X Axis Labels */}
        {points.map((pt, i) => (
          <text
            key={i}
            x={pt.x}
            y={height - 8}
            fill="#64748b"
            fontSize="10"
            textAnchor="middle"
            fontFamily="var(--font-heading)"
          >
            {pt.lbl}
          </text>
        ))}
      </svg>
    </div>
  );
};

interface BarChartProps {
  data: ChartDataPoint[];
  height?: number;
  barColor?: string;
}

export const BarChart: React.FC<BarChartProps> = ({ 
  data, 
  height = 200, 
  barColor = '#10b981' 
}) => {
  if (data.length === 0) return null;

  const width = 500;
  const paddingLeft = 50;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const values = data.map((d) => d.value);
  const maxValue = Math.max(...values, 10) * 1.1;

  const barWidth = Math.min(30, (chartWidth / data.length) * 0.5);
  const barSpacing = (chartWidth - barWidth * data.length) / (data.length - 1 || 1);

  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
        <defs>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={barColor} />
            <stop offset="100%" stopColor="#0d9488" stopOpacity={0.4} />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = paddingTop + chartHeight - ratio * chartHeight;
          const label = Math.round(ratio * maxValue);
          return (
            <g key={i}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={width - paddingRight} 
                y2={y} 
                stroke="rgba(255,255,255,0.05)" 
                strokeWidth="1"
              />
              <text 
                x={paddingLeft - 8} 
                y={y + 4} 
                fill="#64748b" 
                fontSize="10" 
                textAnchor="end"
                fontFamily="var(--font-primary)"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((d, index) => {
          const x = paddingLeft + index * (barWidth + barSpacing) + barSpacing / 2;
          const barHeight = (d.value / maxValue) * chartHeight;
          const y = paddingTop + chartHeight - barHeight;

          return (
            <g key={index}>
              {/* Bar Rect */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill="url(#barGrad)"
                rx="4"
                style={{ transition: 'all 0.3s' }}
              />
              {/* Tooltip Value */}
              <text
                x={x + barWidth / 2}
                y={y - 8}
                fill="#cbd5e1"
                fontSize="10"
                fontWeight="600"
                textAnchor="middle"
                fontFamily="var(--font-heading)"
              >
                {d.value}
              </text>
              {/* X Axis Label */}
              <text
                x={x + barWidth / 2}
                y={height - 8}
                fill="#64748b"
                fontSize="9"
                textAnchor="middle"
                fontFamily="var(--font-heading)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
