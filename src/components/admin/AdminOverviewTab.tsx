import React, { useMemo, useState } from 'react';
import { formatIDR, getTotalStock } from '../../data/initialData';
import { DatabaseState, Product } from '../../types';
import {
  classifyProductPerformance,
  computeCategoryBreakdown,
  computeChannelPerformance,
} from '../../utils/crmAnalytics';
import { RevenueUnitsChart } from '../RevenueUnitsChart';

interface AdminOverviewTabProps {
  db: DatabaseState;
  onNavigateTab: (
    tab:
      | 'overview'
      | 'analytics'
      | 'kpi'
      | 'campaigns'
      | 'channels'
      | 'segmentation'
      | 'crm'
      | 'orders'
      | 'reports'
  ) => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({ db, onNavigateTab }) => {
  const [chartRange, setChartRange] = useState<'weekly' | 'monthly'>('weekly');

  const stats = useMemo(() => {
    const simulatedOrders = db.orders.filter((o) => o.dataOrigin === 'simulated');
    const actualOrders = db.orders.filter((o) => o.dataOrigin === 'actual');

    const totalRevenue = db.orders.reduce((s, o) => s + Number(o.total || 0), 0);
    const actualRevenue = actualOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const simulatedRevenue = simulatedOrders.reduce((s, o) => s + Number(o.total || 0), 0);

    const totalUnitsSold = db.orders.reduce(
      (s, o) => s + o.items.reduce((acc, it) => acc + Number(it.qty || 0), 0),
      0
    );
    const aov = db.orders.length > 0 ? Math.round(totalRevenue / db.orders.length) : 0;

    const totalTargetRevenue = db.categoryTargets.reduce((s, t) => s + t.targetRevenue, 0);
    const totalTargetUnits = db.categoryTargets.reduce((s, t) => s + t.targetUnits, 0);

    const channels = computeChannelPerformance(db);
    const totalChannelVisitors = channels.reduce((s, c) => s + c.visitors, 0);
    const totalChannelTx = channels.reduce((s, c) => s + c.totalTransactions, 0);
    const totalChannelRev = channels.reduce((s, c) => s + c.totalRevenue, 0);
    const totalChannelCost = channels.reduce((s, c) => s + c.cost, 0);
    const totalBudget = db.campaigns.reduce((s, c) => s + c.budget, 0);
    const totalSpend = db.campaigns.reduce((s, c) => s + c.actualSpend, 0);

    const conversionRate =
      totalChannelVisitors > 0
        ? Number(((totalChannelTx / totalChannelVisitors) * 100).toFixed(2))
        : 0;
    const cac = totalChannelTx > 0 ? Math.round(totalChannelCost / totalChannelTx) : 0;
    const roas = totalChannelCost > 0 ? Number((totalChannelRev / totalChannelCost).toFixed(2)) : 0;

    // Achievement includes baseline cumulative channel revenue + live orders vs target
    const achievementPct =
      totalTargetRevenue > 0 ? Number(((totalRevenue / totalTargetRevenue) * 100).toFixed(1)) : 0;

    return {
      totalRevenue,
      actualRevenue,
      simulatedRevenue,
      actualCount: actualOrders.length,
      simulatedCount: simulatedOrders.length,
      totalUnitsSold,
      aov,
      totalTargetRevenue,
      totalTargetUnits,
      achievementPct,
      conversionRate,
      cac,
      roas,
      totalBudget,
      totalSpend,
      activeOrdersCount: db.orders.filter((o) => o.status !== 'Selesai').length,
    };
  }, [db]);

  const categoryRows = useMemo(
    () => computeCategoryBreakdown(db.products, db.orders, db.categoryTargets),
    [db.products, db.orders, db.categoryTargets]
  );

  const productPerfList = useMemo(
    () =>
      db.products
        .map((p: Product) => classifyProductPerformance(p, db.orders))
        .sort((a, b) => b.totalSoldAllTime - a.totalSoldAllTime),
    [db.products, db.orders]
  );

  const slowMovingList = useMemo(
    () => productPerfList.filter((p) => p.status === 'Slow Moving'),
    [productPerfList]
  );

  return (
    <div className="space-y-8">
      {/* Data Origin Banner */}
      <div className="bg-white border border-[#E2E2E2] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-[#111111]">Sumber Data CRM:</span>
          <span className="text-[#555555]">
            <strong className="font-mono text-[#111111]">{stats.simulatedCount}</strong> Transaksi Simulasi ({formatIDR(stats.simulatedRevenue)})
          </span>
          <span aria-hidden="true" className="text-[#CCCCCC]">|</span>
          <span className="text-[#555555]">
            <strong className="font-mono text-[#111111]">{stats.actualCount}</strong> Transaksi Aktual Storefront ({formatIDR(stats.actualRevenue)})
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('reports')}
          className="text-xs font-medium underline text-[#111111] hover:opacity-70 whitespace-nowrap"
        >
          Buka Business Insights &amp; Laporan &rarr;
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border-t border-l border-[#E2E2E2]">
        <div className="p-6 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-xs text-[#666666] block mb-2">Total Omzet Pesanan (Tercatat)</span>
          <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-[#111111]">
            {formatIDR(stats.totalRevenue)}
          </div>
          <span className="text-[11px] text-[#666666] mt-2 block font-mono tabular-nums">
            Target: {formatIDR(stats.totalTargetRevenue)} ({stats.achievementPct}%)
          </span>
        </div>

        <div className="p-6 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-xs text-[#666666] block mb-2">Sepatu Terjual &amp; AOV</span>
          <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-[#111111]">
            {stats.totalUnitsSold} Pasang
          </div>
          <span className="text-[11px] text-[#666666] mt-2 block font-mono tabular-nums">
            AOV: {formatIDR(stats.aov)} · {db.orders.length} transaksi
          </span>
        </div>

        <div className="p-6 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-xs text-[#666666] block mb-2">Efisiensi Channel (CR · CAC · ROAS)</span>
          <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-[#111111]">
            ROAS {stats.roas}x
          </div>
          <span className="text-[11px] text-[#666666] mt-2 block font-mono tabular-nums">
            CR: {stats.conversionRate}% · CAC: {formatIDR(stats.cac)}
          </span>
        </div>

        <div className="p-6 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-xs text-[#666666] block mb-2">Realisasi Anggaran Campaign</span>
          <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-[#111111]">
            {formatIDR(stats.totalSpend)}
          </div>
          <span className="text-[11px] text-[#666666] mt-2 block font-mono tabular-nums">
            Dari alokasi {formatIDR(stats.totalBudget)} · {stats.activeOrdersCount} order aktif
          </span>
        </div>
      </div>

      {/* Chart + Category Contribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <RevenueUnitsChart
            data={db.salesSeries[chartRange] || []}
            chartRange={chartRange}
            onChangeRange={setChartRange}
          />
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E2E2E2] p-6 flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-medium text-[#666666] uppercase tracking-[0.12em] block mb-1">
              Kontribusi Kategori
            </span>
            <h3 className="text-lg font-semibold tracking-tight text-[#111111] pb-4 border-b border-[#E2E2E2]">
              Omzet per Kategori
            </h3>
            <div className="divide-y divide-[#E2E2E2]">
              {categoryRows.map((row) => (
                <div key={row.category} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111111]">{row.category}</span>
                    <span className="font-mono tabular-nums font-medium text-[#111111]">
                      {formatIDR(row.revenue)} ({row.sharePct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#EFEFEF] overflow-hidden">
                    <div
                      className="h-full bg-[#111111]"
                      style={{ width: `${Math.min(100, row.sharePct)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#666666] font-mono tabular-nums">
                    <span>{row.unitsSold} psg · {row.transactions} transaksi</span>
                    <span>Terlaris: {row.topProduct?.name || '-'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="w-full mt-4 py-2.5 border border-[#111111] hover:bg-[#111111] hover:text-white transition-colors text-xs font-medium"
          >
            Lihat Breakdown Produk &amp; Studio &rarr;
          </button>
        </div>
      </div>

      {/* Top SKUs vs Slow Moving Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E2E2E2] p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E2E2E2] mb-4">
            <div>
              <span className="text-xs text-[#666666] block">Klasifikasi Performa SKU</span>
              <h3 className="text-base font-semibold tracking-tight">Produk Paling Laku &amp; Tren</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-xs underline text-[#111111]"
            >
              Perencanaan Produksi &rarr;
            </button>
          </div>
          <div className="divide-y divide-[#E2E2E2]">
            {productPerfList.slice(0, 5).map((item, idx) => (
              <div key={item.product.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono tabular-nums text-[#666666]">0{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="font-semibold text-[#111111] truncate">{item.product.name}</div>
                    <div className="text-[11px] text-[#666666] font-mono">
                      {item.product.sku} · {item.product.category}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="px-2 py-0.5 border border-[#E2E2E2] bg-[#F7F7F7] text-[10px] font-medium">
                    {item.status}
                  </span>
                  <div className="text-right font-mono tabular-nums">
                    <div className="font-semibold">{item.totalSoldAllTime} psg</div>
                    <div className="text-[11px] text-[#666666]">Stok: {getTotalStock(item.product)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E2E2] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E2E2] mb-4">
              <div>
                <span className="text-xs text-[#666666] block">Perhatian Khusus</span>
                <h3 className="text-base font-semibold tracking-tight">
                  Produk Slow Moving ({slowMovingList.length} SKU)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('campaigns')}
                className="text-xs underline text-[#111111]"
              >
                Kelola Campaign
              </button>
            </div>
            <div className="space-y-3">
              {slowMovingList.map((item) => (
                <div key={item.product.id} className="p-3.5 bg-[#F7F7F7] border border-[#E2E2E2] text-xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-[#111111]">{item.product.name}</span>
                    <span className="font-mono tabular-nums text-[11px] text-[#666666]">
                      Terjual {item.totalSoldAllTime} · Stok {item.totalStock}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#555555] leading-relaxed">{item.recommendation}</p>
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('campaigns')}
            className="w-full mt-4 py-2.5 bg-[#111111] text-white text-xs font-medium hover:bg-[#2a2a2a]"
          >
            Jalankan Campaign Slow Moving &rarr;
          </button>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="px-6 py-4 border-b border-[#E2E2E2] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#666666] block">Aktivitas Pesanan Terbaru</span>
            <h3 className="text-base font-semibold tracking-tight text-[#111111]">
              Transaksi Terkini (Simulasi &amp; Aktual)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs underline text-[#111111]"
          >
            Lihat Semua Order
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3 px-6">Invoice</th>
                <th className="py-3 px-6">Pelanggan &amp; Sumber</th>
                <th className="py-3 px-6">Produk</th>
                <th className="py-3 px-6">Tipe Data</th>
                <th className="py-3 px-6 text-right">Total</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {db.orders.slice(0, 6).map((ord) => (
                <tr key={ord.id} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-6 font-mono font-medium whitespace-nowrap">{ord.id}</td>
                  <td className="py-3.5 px-6">
                    <div className="font-medium text-[#111111]">{ord.customerName}</div>
                    <div className="text-[11px] text-[#666666]">Sumber: {ord.discoverySource}</div>
                  </td>
                  <td className="py-3.5 px-6 text-[#666666]">
                    {ord.items.map((i) => `${i.name} (EU ${i.size})`).join(', ')}
                  </td>
                  <td className="py-3.5 px-6 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 text-[10px] border ${
                        ord.dataOrigin === 'actual'
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-[#F7F7F7] text-[#666666] border-[#E2E2E2]'
                      }`}
                    >
                      {ord.dataOrigin === 'actual' ? 'Aktual' : 'Simulasi'}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 font-semibold font-mono tabular-nums text-right whitespace-nowrap">
                    {formatIDR(ord.total)}
                  </td>
                  <td className="py-3.5 px-6 whitespace-nowrap">
                    <span className="px-2.5 py-1 text-[11px] border bg-[#F7F7F7] text-[#111111] border-[#E2E2E2]">
                      {ord.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
