import React, { useMemo, useState } from 'react';
import { formatIDR } from '../../data/initialData';
import { DatabaseState } from '../../types';
import {
  computeChannelPerformance,
  generateChannelRecommendations,
} from '../../utils/crmAnalytics';

interface ChannelsTabProps {
  db: DatabaseState;
}

export const ChannelsTab: React.FC<ChannelsTabProps> = ({ db }) => {
  const [metricChartMode, setMetricChartMode] = useState<'roas' | 'cr' | 'revenue'>('roas');

  const channels = useMemo(() => computeChannelPerformance(db), [db]);
  const recommendations = useMemo(() => generateChannelRecommendations(channels), [channels]);

  const maxChartValue = useMemo(() => {
    if (metricChartMode === 'roas') return Math.max(...channels.map((c) => c.roas), 1);
    if (metricChartMode === 'cr') return Math.max(...channels.map((c) => c.conversionRate), 1);
    return Math.max(...channels.map((c) => c.totalRevenue), 1);
  }, [channels, metricChartMode]);

  const totals = useMemo(() => {
    const reach = channels.reduce((s, c) => s + c.reach, 0);
    const visitors = channels.reduce((s, c) => s + c.visitors, 0);
    const tx = channels.reduce((s, c) => s + c.totalTransactions, 0);
    const actualTx = channels.reduce((s, c) => s + c.actualTransactions, 0);
    const revenue = channels.reduce((s, c) => s + c.totalRevenue, 0);
    const cost = channels.reduce((s, c) => s + c.cost, 0);
    return {
      reach,
      visitors,
      tx,
      actualTx,
      revenue,
      cost,
      avgCr: visitors > 0 ? Number(((tx / visitors) * 100).toFixed(2)) : 0,
      avgCac: tx > 0 ? Math.round(cost / tx) : 0,
      avgRoas: cost > 0 ? Number((revenue / cost).toFixed(2)) : 0,
    };
  }, [channels]);

  return (
    <div className="space-y-8">
      {/* Channel Summary KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E2E2E2]">
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Total Jangkauan &amp; Pengunjung</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {totals.reach.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            {totals.visitors.toLocaleString('id-ID')} pengunjung website
          </span>
        </div>
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Total Transaksi Channel</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {totals.tx} Transaksi
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            CR Rata-rata: {totals.avgCr}% · {totals.actualTx} aktual checkout
          </span>
        </div>
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Total Revenue Atribusi</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {formatIDR(totals.revenue)}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            Biaya: {formatIDR(totals.cost)}
          </span>
        </div>
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Rata-rata CAC &amp; ROAS</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            ROAS {totals.avgRoas}x
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            CAC Gabungan: {formatIDR(totals.avgCac)}
          </span>
        </div>
      </div>

      {/* Comparative Chart + Data-Driven Auto Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E2E2E2] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E2E2] mb-5">
            <div>
              <span className="text-xs text-[#666666] block">Perbandingan Performa Channel</span>
              <h3 className="text-base font-semibold tracking-tight">
                Grafik Efektivitas 6 Channel Pemasaran
              </h3>
            </div>
            <div className="inline-flex border border-[#E2E2E2] bg-[#F7F7F7] p-0.5">
              {(
                [
                  { id: 'roas', label: 'ROAS (x)' },
                  { id: 'cr', label: 'Conversion (%)' },
                  { id: 'revenue', label: 'Revenue (Rp)' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMetricChartMode(mode.id)}
                  className={`px-3 py-1.5 text-[11px] font-medium whitespace-nowrap ${
                    metricChartMode === mode.id
                      ? 'bg-[#111111] text-white'
                      : 'text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {channels.map((ch) => {
              const rawVal =
                metricChartMode === 'roas'
                  ? ch.roas
                  : metricChartMode === 'cr'
                    ? ch.conversionRate
                    : ch.totalRevenue;
              const widthPct = Math.max(rawVal > 0 ? 4 : 0, (rawVal / maxChartValue) * 100);
              const labelVal =
                metricChartMode === 'roas'
                  ? `${ch.roas}x`
                  : metricChartMode === 'cr'
                    ? `${ch.conversionRate}%`
                    : formatIDR(ch.totalRevenue);

              return (
                <div key={ch.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111111]">{ch.channelName}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#111111]">
                      {labelVal}
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-[#EFEFEF]">
                    <div
                      className="h-full bg-[#111111] transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#666666] font-mono tabular-nums">
                    <span>
                      {ch.totalTransactions} transaksi (Aktual: +{ch.actualTransactions}) · CR {ch.conversionRate}%
                    </span>
                    <span>CAC {formatIDR(ch.cac)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Automated Data-Driven Recommendations */}
        <div className="lg:col-span-5 bg-white border border-[#E2E2E2] p-6 flex flex-col justify-between">
          <div>
            <span className="text-xs text-[#666666] block mb-1">Analisis Berbasis Data Aktual</span>
            <h3 className="text-base font-semibold tracking-tight pb-4 border-b border-[#E2E2E2] mb-4">
              Rekomendasi Otomatis Optimasi Channel
            </h3>
            <div className="space-y-3">
              {recommendations.map((rec, i) => (
                <div key={i} className="p-4 bg-[#F7F7F7] border border-[#E2E2E2] text-xs leading-relaxed text-[#111111]">
                  <span className="font-mono text-[11px] text-[#666666] block mb-1">
                    Insight 0{i + 1}
                  </span>
                  {rec}
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-[#666666] mt-4 pt-3 border-t border-[#E2E2E2]">
            Setiap pesanan baru di Storefront dengan jawaban sumber channel otomatis memperbarui angka transaksi, revenue, CR, CAC, dan rekomendasi di atas.
          </p>
        </div>
      </div>

      {/* Full Channel Funnel Table */}
      <div className="bg-white border border-[#E2E2E2] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
              <th className="py-3.5 px-5">Channel</th>
              <th className="py-3.5 px-4 text-right">Audiens Dijangkau</th>
              <th className="py-3.5 px-4 text-right">Klik / Interaksi</th>
              <th className="py-3.5 px-4 text-right">Pengunjung Web</th>
              <th className="py-3.5 px-4 text-right">Transaksi</th>
              <th className="py-3.5 px-4 text-right">Conv. Rate</th>
              <th className="py-3.5 px-4 text-right">Revenue</th>
              <th className="py-3.5 px-4 text-right">Biaya Marketing</th>
              <th className="py-3.5 px-4 text-right">CAC</th>
              <th className="py-3.5 px-5 text-right">ROAS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E2E2]">
            {channels.map((ch) => (
              <tr key={ch.id} className="hover:bg-[#FAFAFA]">
                <td className="py-4 px-5 font-semibold text-[#111111] whitespace-nowrap">
                  {ch.channelName}
                  {ch.actualTransactions > 0 && (
                    <span className="block text-[10px] font-normal text-[#666666]">
                      +{ch.actualTransactions} checkout aktual
                    </span>
                  )}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums">
                  {ch.reach.toLocaleString('id-ID')}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums">
                  {ch.clicks.toLocaleString('id-ID')}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums">
                  {ch.visitors.toLocaleString('id-ID')}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums font-semibold">
                  {ch.totalTransactions}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums font-semibold">
                  {ch.conversionRate}%
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                  {formatIDR(ch.totalRevenue)}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatIDR(ch.cost)}
                </td>
                <td className="py-4 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatIDR(ch.cac)}
                </td>
                <td className="py-4 px-5 text-right font-mono tabular-nums font-bold">
                  {ch.roas}x
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
