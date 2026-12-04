import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { formatIDR } from '../../data/initialData';
import { DatabaseState, OCCUPATION_OPTIONS } from '../../types';
import {
  classifyProductPerformance,
  computeCategoryBreakdown,
  computeChannelPerformance,
  downloadCSV,
  enrichCustomer,
  filterOrdersByPeriod,
  generateChannelRecommendations,
  PeriodFilter,
} from '../../utils/crmAnalytics';

interface ReportsInsightsTabProps {
  db: DatabaseState;
  onExportSuccess: (msg: string) => void;
}

type ReportType =
  | 'category'
  | 'sku'
  | 'campaign'
  | 'channel'
  | 'segmentation'
  | 'slow_moving'
  | 'budget';

export const ReportsInsightsTab: React.FC<ReportsInsightsTabProps> = ({
  db,
  onExportSuccess,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [activeReport, setActiveReport] = useState<ReportType>('category');

  const periodOrders = useMemo(
    () => filterOrdersByPeriod(db.orders, period),
    [db.orders, period]
  );

  const categoryRows = useMemo(
    () => computeCategoryBreakdown(db.products, periodOrders, db.categoryTargets),
    [db.products, periodOrders, db.categoryTargets]
  );

  const skuRows = useMemo(
    () => db.products.map((p) => classifyProductPerformance(p, periodOrders)),
    [db.products, periodOrders]
  );

  const slowMovingRows = useMemo(
    () => skuRows.filter((s) => s.status === 'Slow Moving'),
    [skuRows]
  );

  const channelRows = useMemo(() => computeChannelPerformance(db), [db]);
  const channelRecs = useMemo(() => generateChannelRecommendations(channelRows), [channelRows]);

  const enrichedCustomers = useMemo(
    () => db.customers.map((c) => enrichCustomer(c, periodOrders)),
    [db.customers, periodOrders]
  );

  const segmentationRows = useMemo(
    () =>
      OCCUPATION_OPTIONS.map((occ) => {
        const list = enrichedCustomers.filter((e) => e.customer.occupation === occ);
        const spent = list.reduce((s, e) => s + e.totalSpent, 0);
        const tx = list.reduce((s, e) => s + e.totalTransactions, 0);
        return {
          segment: occ,
          customers: list.length,
          transactions: tx,
          revenue: spent,
          avgLtv: list.length > 0 ? Math.round(spent / list.length) : 0,
        };
      }),
    [enrichedCustomers]
  );

  // Executive Business Insights answering the 5 key questions directly from live data
  const executiveInsights = useMemo(() => {
    const sortedCats = [...categoryRows].sort((a, b) => b.revenue - a.revenue);
    const bestCat = sortedCats[0];
    const lowestCat = sortedCats[sortedCats.length - 1];

    const sortedSkus = [...skuRows].sort((a, b) => b.totalSoldAllTime - a.totalSoldAllTime);
    const bestSku = sortedSkus[0];
    const lowestSku = sortedSkus[sortedSkus.length - 1];

    const topSeg = [...segmentationRows].sort((a, b) => b.revenue - a.revenue)[0];
    const bestChannel = [...channelRows].sort((a, b) => b.roas - a.roas)[0];
    const bestCrChannel = [...channelRows].sort((a, b) => b.conversionRate - a.conversionRate)[0];

    const totalTargetRev = db.categoryTargets.reduce((s, t) => s + t.targetRevenue, 0);
    const totalTargetUnits = db.categoryTargets.reduce((s, t) => s + t.targetUnits, 0);
    const totalCumRev = db.products.reduce((s, p) => s + p.soldCount * p.price, 0);
    const totalBudget = db.campaigns.reduce((s, c) => s + c.budget, 0);

    return {
      q1: `Kategori tertinggi pada periode ini adalah ${bestCat?.category || '-'} (${formatIDR(bestCat?.revenue || 0)}, ${bestCat?.sharePct || 0}%), sedangkan terendah adalah ${lowestCat?.category || '-'} (${formatIDR(lowestCat?.revenue || 0)}). SKU terlaris adalah ${bestSku?.product.name} (${bestSku?.totalSoldAllTime} psg) dan paling rendah adalah ${lowestSku?.product.name} (${lowestSku?.totalSoldAllTime} psg).`,
      q2: `Segmen paling potensial saat ini adalah ${topSeg?.segment || '-'} (${topSeg?.customers || 0} pelanggan, total belanja ${formatIDR(topSeg?.revenue || 0)}, rata-rata LTV ${formatIDR(topSeg?.avgLtv || 0)}) yang sesuai dengan kelas harga Monolith Rp 2,6–3,4 juta.`,
      q3: `Running & Lifestyle difokuskan pada campaign akuisisi & lookbook (Instagram/TikTok), Studio diprioritaskan ke instruktur pilates & arsitek via WhatsApp, sedangkan ${slowMovingRows.length} produk Slow Moving (${slowMovingRows.map((s) => s.product.name).join(', ')}) wajib diarahkan ke Slow Moving Clearance Campaign.`,
      q4: `Channel paling efektif dari sisi ROAS adalah ${bestChannel?.channelName || '-'} (${bestChannel?.roas || 0}x ROAS, omzet ${formatIDR(bestChannel?.totalRevenue || 0)}), sementara conversion rate tertinggi dicapai oleh ${bestCrChannel?.channelName || '-'} (${bestCrChannel?.conversionRate || 0}%).`,
      q5: `Total target penjualan adalah ${totalTargetUnits} pasang (${formatIDR(totalTargetRev)}). Pencapaian kumulatif saat ini ${formatIDR(totalCumRev)} dengan total anggaran campaign dialokasikan ${formatIDR(totalBudget)} dan alokasi channel ${formatIDR(channelRows.reduce((s, c) => s + c.budgetAllocation, 0))}.`,
    };
  }, [categoryRows, skuRows, segmentationRows, channelRows, slowMovingRows, db]);

  const handleExportActiveReport = () => {
    const dateTag = new Date().toISOString().slice(0, 10);
    if (activeReport === 'category') {
      downloadCSV(
        `MONOLITH_Laporan_Kategori_${dateTag}.csv`,
        ['Kategori', 'Unit Terjual', 'Omzet (IDR)', 'Transaksi', 'Kontribusi (%)', 'Produk Terlaris', 'Produk Terendah'],
        categoryRows.map((c) => [
          c.category,
          c.unitsSold,
          c.revenue,
          c.transactions,
          c.sharePct,
          c.topProduct?.name || '-',
          c.lowestProduct?.name || '-',
        ])
      );
    } else if (activeReport === 'sku') {
      downloadCSV(
        `MONOLITH_Laporan_SKU_${dateTag}.csv`,
        ['SKU', 'Nama Produk', 'Kategori', 'Harga', 'Stok', 'Terjual Kumulatif', 'Omzet Kumulatif', 'Status'],
        skuRows.map((s) => [
          s.product.sku,
          s.product.name,
          s.product.category,
          s.product.price,
          s.totalStock,
          s.totalSoldAllTime,
          s.totalRevenueAllTime,
          s.status,
        ])
      );
    } else if (activeReport === 'campaign') {
      downloadCSV(
        `MONOLITH_Laporan_Campaign_${dateTag}.csv`,
        ['Campaign', 'Kategori', 'Channel', 'Status', 'Budget', 'Realisasi', 'Transaksi', 'Omzet', 'CR (%)', 'ROAS'],
        db.campaigns.map((c) => [
          c.name,
          c.category,
          c.channel,
          c.status,
          c.budget,
          c.actualSpend,
          c.transactions,
          c.revenue,
          c.conversionRate,
          c.actualSpend > 0 ? (c.revenue / c.actualSpend).toFixed(2) : '0',
        ])
      );
    } else if (activeReport === 'channel') {
      downloadCSV(
        `MONOLITH_Laporan_Channel_${dateTag}.csv`,
        ['Channel', 'Reach', 'Klik', 'Pengunjung', 'Transaksi', 'CR (%)', 'Revenue', 'Biaya', 'CAC', 'ROAS'],
        channelRows.map((ch) => [
          ch.channelName,
          ch.reach,
          ch.clicks,
          ch.visitors,
          ch.totalTransactions,
          ch.conversionRate,
          ch.totalRevenue,
          ch.cost,
          ch.cac,
          ch.roas,
        ])
      );
    } else if (activeReport === 'segmentation') {
      downloadCSV(
        `MONOLITH_Laporan_Segmentasi_${dateTag}.csv`,
        ['Segmen Pekerjaan', 'Jumlah Pelanggan', 'Transaksi', 'Total Pembelian', 'Rata-rata LTV'],
        segmentationRows.map((s) => [s.segment, s.customers, s.transactions, s.revenue, s.avgLtv])
      );
    } else if (activeReport === 'slow_moving') {
      downloadCSV(
        `MONOLITH_Laporan_SlowMoving_${dateTag}.csv`,
        ['SKU', 'Nama Produk', 'Kategori', 'Stok', 'Terjual', 'Sell-Through (%)', 'Rekomendasi'],
        slowMovingRows.map((s) => [
          s.product.sku,
          s.product.name,
          s.product.category,
          s.totalStock,
          s.totalSoldAllTime,
          s.sellThroughPct,
          s.recommendation,
        ])
      );
    } else {
      downloadCSV(
        `MONOLITH_Laporan_AnggaranPromosi_${dateTag}.csv`,
        ['Channel / Campaign', 'Alokasi Budget', 'Realisasi Biaya', 'Sisa Budget', 'Omzet Dihasilkan'],
        [
          ...channelRows.map((ch) => [
            `Channel: ${ch.channelName}`,
            ch.budgetAllocation,
            ch.cost,
            Math.max(0, ch.budgetAllocation - ch.cost),
            ch.totalRevenue,
          ]),
          ...db.campaigns.map((c) => [
            `Campaign: ${c.name}`,
            c.budget,
            c.actualSpend,
            Math.max(0, c.budget - c.actualSpend),
            c.revenue,
          ]),
        ]
      );
    }
    onExportSuccess(`Laporan ${activeReport.toUpperCase()} berhasil diunduh dalam format CSV.`);
  };

  const reportTabs: { id: ReportType; label: string }[] = [
    { id: 'category', label: '1. Penjualan Kategori' },
    { id: 'sku', label: '2. Penjualan SKU' },
    { id: 'campaign', label: '3. Performa Campaign' },
    { id: 'channel', label: '4. Efektivitas Channel' },
    { id: 'segmentation', label: '5. Segmentasi Pelanggan' },
    { id: 'slow_moving', label: '6. Produk Slow Moving' },
    { id: 'budget', label: '7. Anggaran Promosi' },
  ];

  return (
    <div className="space-y-8">
      {/* Executive Business Insights answering 5 key business questions */}
      <div className="bg-white border border-[#111111] p-6 space-y-5">
        <div className="border-b border-[#E2E2E2] pb-4">
          <span className="text-xs text-[#666666] block mb-1">
            Ringkasan Kondisi Bisnis Berbasis Data Aktual &amp; Simulasi
          </span>
          <h3 className="text-lg font-semibold tracking-tight text-[#111111]">
            Business Insights — Jawaban 5 Pertanyaan Strategis
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-[#F7F7F7] border border-[#E2E2E2]">
            <div className="font-semibold text-[#111111] mb-1.5">
              01. Produk &amp; Kategori Paling Laku / Rendah
            </div>
            <p className="text-[#555555] leading-relaxed">{executiveInsights.q1}</p>
          </div>
          <div className="p-4 bg-[#F7F7F7] border border-[#E2E2E2]">
            <div className="font-semibold text-[#111111] mb-1.5">
              02. Target Pelanggan Paling Potensial
            </div>
            <p className="text-[#555555] leading-relaxed">{executiveInsights.q2}</p>
          </div>
          <div className="p-4 bg-[#F7F7F7] border border-[#E2E2E2]">
            <div className="font-semibold text-[#111111] mb-1.5">
              03. Strategi Campaign per Kategori
            </div>
            <p className="text-[#555555] leading-relaxed">{executiveInsights.q3}</p>
          </div>
          <div className="p-4 bg-[#F7F7F7] border border-[#E2E2E2]">
            <div className="font-semibold text-[#111111] mb-1.5">
              04. Channel Paling Efektif (CR &amp; ROAS)
            </div>
            <p className="text-[#555555] leading-relaxed">{executiveInsights.q4}</p>
          </div>
          <div className="p-4 bg-[#F7F7F7] border border-[#E2E2E2] md:col-span-2">
            <div className="font-semibold text-[#111111] mb-1.5">
              05. Target Penjualan &amp; Anggaran Promosi
            </div>
            <p className="text-[#555555] leading-relaxed">{executiveInsights.q5}</p>
          </div>
        </div>

        {channelRecs[0] && (
          <div className="p-3.5 border border-[#E2E2E2] bg-white text-xs text-[#111111]">
            <strong>Rekomendasi Tindakan Channel: </strong>
            {channelRecs[0]}
          </div>
        )}
      </div>

      {/* Period Filter & Report Selector */}
      <div className="bg-white border border-[#E2E2E2] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#666666] mr-1">Filter Periode:</span>
            {(
              [
                { id: 'all', label: 'Semua Periode' },
                { id: '30d', label: '30 Hari' },
                { id: '7d', label: '7 Hari' },
                { id: 'actual_only', label: 'Transaksi Aktual Saja' },
              ] as { id: PeriodFilter; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 text-xs border ${
                  period === p.id
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#666666] border-[#E2E2E2]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportActiveReport}
            className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV Laporan Aktif</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#E2E2E2]">
          {reportTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveReport(tab.id)}
              className={`px-3 py-2 text-xs font-medium border whitespace-nowrap ${
                activeReport === tab.id
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-[#F7F7F7] text-[#111111] border-[#E2E2E2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Report Table Viewport */}
      <div className="bg-white border border-[#E2E2E2] overflow-x-auto">
        {activeReport === 'category' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Kategori</th>
                <th className="py-3.5 px-4 text-right">Unit Terjual</th>
                <th className="py-3.5 px-4 text-right">Omzet (IDR)</th>
                <th className="py-3.5 px-4 text-right">Transaksi</th>
                <th className="py-3.5 px-4 text-right">Kontribusi</th>
                <th className="py-3.5 px-4">Produk Terlaris</th>
                <th className="py-3.5 px-5">Produk Terendah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {categoryRows.map((c) => (
                <tr key={c.category}>
                  <td className="py-3.5 px-5 font-semibold">{c.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{c.unitsSold} psg</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(c.revenue)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{c.transactions}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{c.sharePct}%</td>
                  <td className="py-3.5 px-4">{c.topProduct?.name || '-'}</td>
                  <td className="py-3.5 px-5 text-[#666666]">{c.lowestProduct?.name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeReport === 'sku' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">SKU</th>
                <th className="py-3.5 px-4">Nama Produk</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4 text-right">Harga</th>
                <th className="py-3.5 px-4 text-right">Stok</th>
                <th className="py-3.5 px-4 text-right">Terjual (Periode)</th>
                <th className="py-3.5 px-4 text-right">Terjual (Kumulatif)</th>
                <th className="py-3.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {skuRows.map((s) => (
                <tr key={s.product.id}>
                  <td className="py-3.5 px-5 font-mono">{s.product.sku}</td>
                  <td className="py-3.5 px-4 font-semibold">{s.product.name}</td>
                  <td className="py-3.5 px-4">{s.product.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(s.product.price)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{s.totalStock}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {s.unitsSoldPeriod}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {s.totalSoldAllTime}
                  </td>
                  <td className="py-3.5 px-5">{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeReport === 'campaign' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Nama Campaign</th>
                <th className="py-3.5 px-4">Channel</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Budget</th>
                <th className="py-3.5 px-4 text-right">Realisasi</th>
                <th className="py-3.5 px-4 text-right">Transaksi</th>
                <th className="py-3.5 px-4 text-right">Omzet</th>
                <th className="py-3.5 px-5 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {db.campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="py-3.5 px-5 font-semibold">{c.name}</td>
                  <td className="py-3.5 px-4">{c.channel}</td>
                  <td className="py-3.5 px-4">{c.status}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(c.budget)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(c.actualSpend)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{c.transactions}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(c.revenue)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums font-bold">
                    {c.actualSpend > 0 ? (c.revenue / c.actualSpend).toFixed(2) : '0'}x
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeReport === 'channel' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Channel</th>
                <th className="py-3.5 px-4 text-right">Pengunjung</th>
                <th className="py-3.5 px-4 text-right">Transaksi</th>
                <th className="py-3.5 px-4 text-right">Conv. Rate</th>
                <th className="py-3.5 px-4 text-right">Revenue</th>
                <th className="py-3.5 px-4 text-right">Biaya</th>
                <th className="py-3.5 px-4 text-right">CAC</th>
                <th className="py-3.5 px-5 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {channelRows.map((ch) => (
                <tr key={ch.id}>
                  <td className="py-3.5 px-5 font-semibold">{ch.channelName}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {ch.visitors.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {ch.totalTransactions}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {ch.conversionRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(ch.totalRevenue)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(ch.cost)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(ch.cac)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums font-bold">
                    {ch.roas}x
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeReport === 'segmentation' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Segmen Pekerjaan</th>
                <th className="py-3.5 px-4 text-right">Jumlah Pelanggan</th>
                <th className="py-3.5 px-4 text-right">Total Transaksi</th>
                <th className="py-3.5 px-4 text-right">Total Pembelian</th>
                <th className="py-3.5 px-5 text-right">Rata-rata LTV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {segmentationRows.map((s) => (
                <tr key={s.segment}>
                  <td className="py-3.5 px-5 font-semibold">{s.segment}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{s.customers}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{s.transactions}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(s.revenue)}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                    {formatIDR(s.avgLtv)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeReport === 'slow_moving' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">SKU</th>
                <th className="py-3.5 px-4">Nama Produk</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4 text-right">Stok</th>
                <th className="py-3.5 px-4 text-right">Terjual</th>
                <th className="py-3.5 px-5">Rekomendasi Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {slowMovingRows.map((s) => (
                <tr key={s.product.id}>
                  <td className="py-3.5 px-5 font-mono">{s.product.sku}</td>
                  <td className="py-3.5 px-4 font-semibold">{s.product.name}</td>
                  <td className="py-3.5 px-4">{s.product.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{s.totalStock}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {s.totalSoldAllTime}
                  </td>
                  <td className="py-3.5 px-5 text-[#555555]">{s.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeReport === 'budget' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Pos Anggaran (Channel &amp; Campaign)</th>
                <th className="py-3.5 px-4 text-right">Alokasi Budget</th>
                <th className="py-3.5 px-4 text-right">Realisasi Biaya</th>
                <th className="py-3.5 px-4 text-right">Sisa Anggaran</th>
                <th className="py-3.5 px-5 text-right">Omzet Dihasilkan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {channelRows.map((ch) => (
                <tr key={ch.id}>
                  <td className="py-3.5 px-5 font-semibold">Channel: {ch.channelName}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(ch.budgetAllocation)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(ch.cost)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(Math.max(0, ch.budgetAllocation - ch.cost))}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(ch.totalRevenue)}
                  </td>
                </tr>
              ))}
              {db.campaigns.map((cmp) => (
                <tr key={cmp.id} className="bg-[#FAFAFA]">
                  <td className="py-3.5 px-5 font-semibold">Campaign: {cmp.name}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(cmp.budget)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(cmp.actualSpend)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(Math.max(0, cmp.budget - cmp.actualSpend))}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(cmp.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
