import React, { useMemo, useState } from 'react';
import { formatIDR } from '../data/initialData';
import { SalesPoint } from '../types';

interface RevenueUnitsChartProps {
  data: SalesPoint[];
  chartRange: 'weekly' | 'monthly';
  onChangeRange: (range: 'weekly' | 'monthly') => void;
}

function getNiceScaleMax(maxVal: number, stepCount = 3): number {
  if (maxVal <= 0) return 6000000;
  const rawStep = maxVal / stepCount;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  let niceNormalized = 1;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 1.5) niceNormalized = 1.5;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 3) niceNormalized = 3;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  return niceNormalized * magnitude * stepCount;
}

function formatCompactMillions(value: number): string {
  if (value === 0) return 'Rp 0';
  const millions = value / 1_000_000;
  const formatted = millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1).replace('.', ',');
  return `Rp ${formatted} Jt`;
}

export const RevenueUnitsChart: React.FC<RevenueUnitsChartProps> = ({
  data,
  chartRange,
  onChangeRange,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const rawMaxRev = Math.max(...data.map((d) => d.revenue), 1_000_000);
    const yMaxRev = getNiceScaleMax(rawMaxRev * 1.12, 3);
    const revTicks = [yMaxRev, (yMaxRev * 2) / 3, yMaxRev / 3, 0];

    const rawMaxUnits = Math.max(...data.map((d) => d.units), 1);
    const yMaxUnits = Math.max(3, Math.ceil((rawMaxUnits * 1.25) / 3) * 3);
    const unitTicks = [yMaxUnits, Math.round((yMaxUnits * 2) / 3), Math.round(yMaxUnits / 3), 0];

    const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
    const totalUnits = data.reduce((sum, d) => sum + d.units, 0);
    const peakPoint = data.reduce(
      (best, cur) => (cur.revenue > best.revenue ? cur : best),
      data[0] || { label: '-', revenue: 0, units: 0 }
    );

    return {
      yMaxRev,
      revTicks,
      yMaxUnits,
      unitTicks,
      totalRevenue,
      totalUnits,
      peakPoint,
    };
  }, [data]);

  const count = Math.max(data.length, 1);

  // Compute SVG polyline coordinates in percentage space (0..1000 x, 0..240 y)
  const unitLinePoints = useMemo(() => {
    if (data.length === 0) return '';
    return data
      .map((item, idx) => {
        const x = ((idx + 0.5) / count) * 1000;
        const unitRatio = Math.min(1, Math.max(0, item.units / metrics.yMaxUnits));
        const y = 240 - unitRatio * 240;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [data, count, metrics.yMaxUnits]);

  return (
    <div className="bg-white border border-[#E2E2E2] p-6 flex flex-col justify-between">
      {/* Header & Range Switcher */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E2E2]">
        <div>
          <span className="text-[11px] font-medium text-[#666666] uppercase tracking-[0.12em] block mb-1">
            Analitik Pendapatan
          </span>
          <h3 className="text-lg font-semibold tracking-tight text-[#111111]">
            Grafik Penjualan &amp; Unit Terjual
          </h3>
        </div>

        <div className="flex items-center gap-4">
          {/* Legend */}
          <div className="hidden sm:flex items-center gap-4 text-[11px] text-[#555555]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 bg-[#111111] inline-block" />
              Pendapatan
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#111111] bg-white inline-block" />
              Unit Terjual
            </span>
          </div>

          {/* Period Toggle */}
          <div className="inline-flex border border-[#E2E2E2] bg-[#F7F7F7] p-0.5">
            <button
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                onChangeRange('weekly');
              }}
              className={`px-3.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                chartRange === 'weekly'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#666666] hover:text-[#111111]'
              }`}
            >
              7 Hari
            </button>
            <button
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                onChangeRange('monthly');
              }}
              className={`px-3.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                chartRange === 'monthly'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#666666] hover:text-[#111111]'
              }`}
            >
              Bulanan
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Legend */}
      <div className="flex sm:hidden items-center gap-4 text-[11px] text-[#555555] pt-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#111111] inline-block" />
          Pendapatan (IDR)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-[#111111] bg-white inline-block" />
          Unit Terjual (psg)
        </span>
      </div>

      {/* Chart Body */}
      <div className="pt-8 pb-4">
        <div className="flex items-stretch gap-3">
          {/* Left Y-Axis (Revenue) */}
          <div className="w-16 shrink-0 h-[240px] flex flex-col justify-between text-right pr-2 select-none">
            {metrics.revTicks.map((tick, i) => (
              <span
                key={i}
                className="text-[11px] font-mono tabular-nums text-[#666666] leading-none -translate-y-1/2 first:translate-y-0 last:translate-y-1"
              >
                {formatCompactMillions(tick)}
              </span>
            ))}
          </div>

          {/* Plot Canvas */}
          <div className="flex-1 min-w-0">
            <div className="relative h-[240px] border-b border-l border-[#D4D4D4]">
              {/* Horizontal Gridlines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                {metrics.revTicks.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-full ${
                      idx === metrics.revTicks.length - 1
                        ? 'border-b border-transparent'
                        : 'border-t border-dashed border-[#E5E5E5]'
                    }`}
                  />
                ))}
              </div>

              {/* SVG Overlay Line for Unit Terjual */}
              <svg
                viewBox="0 0 1000 240"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
              >
                <polyline
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={unitLinePoints}
                />
                <polyline
                  fill="none"
                  stroke="#525252"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={unitLinePoints}
                />
              </svg>

              {/* Bars + Unit Nodes + Edge-Safe Floating Tooltip */}
              <div
                className="relative z-20 h-full grid"
                style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
              >
                {data.map((item, idx) => {
                  const barHeightPct = Math.min(
                    100,
                    Math.max(item.revenue > 0 ? 6 : 0, (item.revenue / metrics.yMaxRev) * 100)
                  );
                  const unitBottomPct = Math.min(
                    98,
                    Math.max(2, (item.units / metrics.yMaxUnits) * 100)
                  );
                  const isHovered = hoveredIdx === idx;
                  const sharePct =
                    metrics.totalRevenue > 0
                      ? ((item.revenue / metrics.totalRevenue) * 100).toFixed(1)
                      : '0.0';

                  // Prevent floating tooltip clipping on first or last column
                  const tooltipAlignClass =
                    idx === 0
                      ? 'left-0'
                      : idx === count - 1
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2';

                  return (
                    <div
                      key={item.label}
                      tabIndex={0}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(idx)}
                      onBlur={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(isHovered ? null : idx)}
                      className="relative h-full flex items-end justify-center px-1.5 sm:px-3 cursor-pointer focus:outline-none group"
                      aria-label={`${item.label}: ${formatIDR(item.revenue)}, ${item.units} unit terjual`}
                    >
                      {/* Subtle hover column highlight */}
                      <div
                        className={`absolute inset-y-0 inset-x-1 transition-colors pointer-events-none ${
                          isHovered ? 'bg-[#111111]/[0.03]' : 'bg-transparent'
                        }`}
                      />

                      {/* Revenue Bar (Flush at bottom, exact percentage height) */}
                      <div
                        style={{ height: `${barHeightPct}%` }}
                        className={`relative w-full max-w-[44px] transition-colors duration-200 ${
                          isHovered
                            ? 'bg-[#111111]'
                            : hoveredIdx !== null
                              ? 'bg-[#404040]/85'
                              : 'bg-[#181818]'
                        }`}
                      >
                        {/* Compact value caption directly above bar */}
                        <span
                          className={`absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-mono tabular-nums whitespace-nowrap transition-opacity ${
                            isHovered ? 'opacity-0' : 'text-[#525252] opacity-100'
                          }`}
                        >
                          {(item.revenue / 1_000_000).toFixed(1).replace('.', ',')}Jt
                        </span>
                      </div>

                      {/* Unit Terjual Node on Overlay Line */}
                      <div
                        style={{ bottom: `${unitBottomPct}%` }}
                        className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 z-30 pointer-events-none flex flex-col items-center"
                      >
                        <div
                          className={`w-3 h-3 rounded-full border-2 transition-transform duration-150 ${
                            isHovered
                              ? 'bg-[#111111] border-white scale-125 shadow-sm'
                              : 'bg-white border-[#111111]'
                          }`}
                        />
                      </div>

                      {/* Edge-Clamped Floating Tooltip */}
                      {isHovered && (
                        <div
                          className={`absolute -top-16 ${tooltipAlignClass} z-40 bg-[#111111] text-white px-3 py-2 shadow-lg pointer-events-none min-w-[156px]`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] text-[#A3A3A3] border-b border-[#2E2E2E] pb-1 mb-1">
                            <span className="font-medium text-white">{item.label}</span>
                            <span className="font-mono tabular-nums">{sharePct}%</span>
                          </div>
                          <div className="text-xs font-semibold font-mono tabular-nums text-white">
                            {formatIDR(item.revenue)}
                          </div>
                          <div className="text-[11px] text-[#D4D4D4] font-mono tabular-nums mt-0.5">
                            {item.units} pasang terjual
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* X-Axis Labels */}
            <div
              className="grid pt-3"
              style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
            >
              {data.map((item, idx) => (
                <div key={item.label} className="text-center px-0.5">
                  <span
                    className={`text-[11px] font-medium block truncate ${
                      hoveredIdx === idx ? 'text-[#111111] font-semibold' : 'text-[#222222]'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#666666] block">
                    {item.units} unit
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Y-Axis (Units) */}
          <div className="hidden sm:flex w-10 shrink-0 h-[240px] flex-col justify-between text-left pl-2 select-none">
            {metrics.unitTicks.map((tick, i) => (
              <span
                key={i}
                className="text-[11px] font-mono tabular-nums text-[#666666] leading-none -translate-y-1/2 first:translate-y-0 last:translate-y-1"
              >
                {tick}p
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Period Summary Strip */}
      <div className="mt-2 pt-4 border-t border-[#E2E2E2] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="flex items-center justify-between sm:block">
          <span className="text-[11px] text-[#666666] block">
            {chartRange === 'weekly' ? 'Total 7 Hari' : 'Total Bulanan'}
          </span>
          <span className="font-semibold font-mono tabular-nums text-[#111111]">
            {formatIDR(metrics.totalRevenue)}
          </span>
        </div>
        <div className="flex items-center justify-between sm:block">
          <span className="text-[11px] text-[#666666] block">Volume Terjual</span>
          <span className="font-semibold font-mono tabular-nums text-[#111111]">
            {metrics.totalUnits} Pasang
          </span>
        </div>
        <div className="flex items-center justify-between sm:block">
          <span className="text-[11px] text-[#666666] block">Puncak Performa</span>
          <span className="font-semibold font-mono tabular-nums text-[#111111]">
            {metrics.peakPoint.label} · {formatCompactMillions(metrics.peakPoint.revenue)}
          </span>
        </div>
      </div>
    </div>
  );
};
