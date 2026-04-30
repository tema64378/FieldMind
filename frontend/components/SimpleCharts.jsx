import React from 'react';

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatValue(value) {
  const parsed = Number(value ?? 0);
  if (!Number.isFinite(parsed)) return '0';
  return parsed.toLocaleString('ru-RU');
}

function compactLabel(value, max = 16) {
  const text = String(value ?? '').trim();
  if (!text) return [''];

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    const firstLine = words[0].length > max ? `${words[0].slice(0, max - 1)}…` : words[0];
    const secondRaw = words.slice(1).join(' ');
    const secondLine = secondRaw.length > max ? `${secondRaw.slice(0, max - 1)}…` : secondRaw;
    return secondLine ? [firstLine, secondLine] : [firstLine];
  }

  return text.length > max ? [`${text.slice(0, max - 1)}…`] : [text];
}

function buildLinePath(points) {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
}

function buildAreaPath(points, height, baseline) {
  if (!points.length) return '';
  const line = buildLinePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${line} L ${last.x} ${height - baseline} L ${first.x} ${height - baseline} Z`;
}

function getRange(series) {
  const values = series.flatMap((item) => item.values).map((value) => Number(value ?? 0));
  const max = Math.max(...values, 1);
  return { max };
}

function ChartSvg({ height = 240, children }) {
  return (
    <div className="simple-chart">
      <svg viewBox={`0 0 1000 ${height}`} className="simple-chart-svg" role="img" aria-hidden="true">
        {children}
      </svg>
    </div>
  );
}

export function SimpleLineChart({
  data,
  series,
  height = 260,
  xKey = 'month',
  showLegend = true,
  showArea = false,
}) {
  const chartHeight = height;
  const top = 20;
  const bottom = 28;
  const left = 24;
  const right = 20;
  const innerWidth = 1000 - left - right;
  const innerHeight = chartHeight - top - bottom;
  const range = getRange(series.map((entry) => ({
    key: entry.key,
    values: data.map((item) => item[entry.key]),
  })));
  const step = data.length > 1 ? innerWidth / (data.length - 1) : innerWidth;

  return (
    <>
      {showLegend && (
        <div className="simple-chart-legend">
          {series.map((entry) => (
            <span key={entry.key} className="simple-chart-legend-item">
              <span className="simple-chart-legend-swatch" style={{ backgroundColor: entry.color }} />
              <span>{entry.label}</span>
            </span>
          ))}
        </div>
      )}
      <ChartSvg height={chartHeight}>
        {Array.from({ length: 4 }).map((_, index) => {
          const y = top + (innerHeight / 3) * index;
          return <line key={index} x1={left} y1={y} x2={left + innerWidth} y2={y} className="simple-chart-grid-line" />;
        })}

        {series.map((entry) => {
          const points = data.map((item, index) => {
            const raw = Number(item[entry.key] ?? 0);
            const normalized = raw / range.max;
            return {
              x: left + step * index,
              y: top + innerHeight - normalized * innerHeight,
              value: raw,
            };
          });

          return (
            <g key={entry.key}>
              {showArea ? (
                <path
                  d={buildAreaPath(points, chartHeight, bottom)}
                  fill={entry.fill || `${entry.color}22`}
                  className="simple-chart-area"
                />
              ) : null}
              <path d={buildLinePath(points)} fill="none" stroke={entry.color} strokeWidth="10" className="simple-chart-line" />
              {points.map((point, index) => (
                <circle key={index} cx={point.x} cy={point.y} r="8" fill={entry.color} className="simple-chart-dot" />
              ))}
            </g>
          );
        })}

        {data.map((item, index) => {
          const x = left + step * index;
          return (
            <text key={`${item[xKey]}-${index}`} x={x} y={chartHeight - 4} textAnchor="middle" className="simple-chart-axis-text">
              {item[xKey]}
            </text>
          );
        })}
      </ChartSvg>
    </>
  );
}

export function SimpleBarChart({
  data,
  series,
  height = 260,
  xKey = 'month',
  stacked = false,
  labelMaxLength = 14,
}) {
  const chartHeight = height;
  const top = 20;
  const bottom = xKey === 'name' ? 50 : 32;
  const left = 20;
  const right = 20;
  const innerWidth = 1000 - left - right;
  const innerHeight = chartHeight - top - bottom;
  const groupWidth = innerWidth / Math.max(data.length, 1);
  const barGap = stacked ? 0 : 10;
  const totalBarGap = barGap * Math.max(series.length - 1, 0);
  const singleBarWidth = clamp((groupWidth - 28 - totalBarGap) / Math.max(series.length, 1), 18, 120);

  const max = Math.max(
    ...data.map((item) => {
      if (stacked) {
        return series.reduce((sum, entry) => sum + Number(item[entry.key] ?? 0), 0);
      }
      return Math.max(...series.map((entry) => Number(item[entry.key] ?? 0)));
    }),
    1,
  );

  return (
    <>
      <div className="simple-chart-legend">
        {series.map((entry) => (
          <span key={entry.key} className="simple-chart-legend-item">
            <span className="simple-chart-legend-swatch" style={{ backgroundColor: entry.color }} />
            <span>{entry.label}</span>
          </span>
        ))}
      </div>
      <ChartSvg height={chartHeight}>
        {Array.from({ length: 4 }).map((_, index) => {
          const y = top + (innerHeight / 3) * index;
          return <line key={index} x1={left} y1={y} x2={left + innerWidth} y2={y} className="simple-chart-grid-line" />;
        })}

        {data.map((item, groupIndex) => {
          const groupX = left + groupWidth * groupIndex + 14;
          let stackOffset = 0;

          return (
            <g key={`${item[xKey]}-${groupIndex}`}>
              {series.map((entry, seriesIndex) => {
                const raw = Number(item[entry.key] ?? 0);
                const barHeight = (raw / max) * innerHeight;
                const width = stacked ? groupWidth - 28 : singleBarWidth;
                const x = stacked ? groupX : groupX + seriesIndex * (singleBarWidth + barGap);
                const y = top + innerHeight - barHeight - stackOffset;
                if (stacked) stackOffset += barHeight;

                return (
                  <rect
                    key={entry.key}
                    x={x}
                    y={y}
                    width={width}
                    height={barHeight}
                    rx="14"
                    fill={entry.color}
                    className="simple-chart-bar"
                  />
                );
              })}
              <text
                x={groupX + (groupWidth - 28) / 2}
                y={chartHeight - (compactLabel(item[xKey], labelMaxLength).length > 1 ? 24 : 10)}
                textAnchor="middle"
                className="simple-chart-axis-text"
              >
                <title>{item[xKey]}</title>
                {compactLabel(item[xKey], labelMaxLength).map((line, lineIndex) => (
                  <tspan key={lineIndex} x={groupX + (groupWidth - 28) / 2} dy={lineIndex === 0 ? 0 : 16}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </ChartSvg>
    </>
  );
}

export function SimpleDonutChart({ data, totalLabel = 'Всего' }) {
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(data.reduce((sum, item) => sum + Number(item.value ?? 0), 0), 1);
  let offset = 0;

  return (
    <div className="simple-donut">
      <svg viewBox="0 0 320 320" className="simple-chart-svg" role="img" aria-hidden="true">
        <g transform="translate(160 160) rotate(-90)">
          <circle r={radius} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="34" />
          {data.map((item) => {
            const value = Number(item.value ?? 0);
            const segment = (value / total) * circumference;
            const strokeDasharray = `${segment} ${circumference - segment}`;
            const circle = (
              <circle
                key={item.name}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="34"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={-offset}
                className="simple-chart-donut-segment"
              />
            );
            offset += segment;
            return circle;
          })}
        </g>
        <text x="160" y="148" textAnchor="middle" className="simple-chart-total-label">
          {totalLabel}
        </text>
        <text x="160" y="182" textAnchor="middle" className="simple-chart-total-value">
          {formatValue(total)}
        </text>
      </svg>
      <div className="simple-chart-legend">
        {data.map((item) => (
          <span key={item.name} className="simple-chart-legend-item">
            <span className="simple-chart-legend-swatch" style={{ backgroundColor: item.color }} />
            <span>{item.name}: {formatValue(item.value)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
