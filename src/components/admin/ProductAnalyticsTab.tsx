import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { formatIDR } from '../../data/initialData';
import {
  ALL_CATEGORIES,
  CategoryType,
  DatabaseState,
  EU_SIZES,
  PerformanceStatus,
  Product,
} from '../../types';
import {
  classifyProductPerformance,
  computeCategoryBreakdown,
  computeStudioBreakdown,
  filterOrdersByPeriod,
  PeriodFilter,
} from '../../utils/crmAnalytics';
import { ShoeImage } from '../ShoeImage';

interface ProductAnalyticsTabProps {
  db: DatabaseState;
  onEditProduct: (mode: 'create' | 'edit', product?: Product) => void;
  onCreateSlowMovingCampaign: (productIds: string[]) => void;
}

export const ProductAnalyticsTab: React.FC<ProductAnalyticsTabProps> = ({
  db,
  onEditProduct,
  onCreateSlowMovingCampaign,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | CategoryType>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | PerformanceStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const periodOrders = useMemo(
    () => filterOrdersByPeriod(db.orders, period),
    [db.orders, period]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(db.products, periodOrders, db.categoryTargets),
    [db.products, periodOrders, db.categoryTargets]
  );

  const studioBreakdown = useMemo(
    () => computeStudioBreakdown(db.products, periodOrders),
    [db.products, periodOrders]
  );

  const productAnalyses = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return db.products
      .map((prod) => classifyProductPerformance(prod, periodOrders))
      .filter((item) => {
        const matchCat = categoryFilter === 'Semua' || item.product.category === categoryFilter;
        const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
        const matchSearch =
          !q ||
          item.product.name.toLowerCase().includes(q) ||
          item.product.sku.toLowerCase().includes(q) ||
          (item.product.studioSubType && item.product.studioSubType.toLowerCase().includes(q));
        return matchCat && matchStatus && matchSearch;
      });
  }, [db.products, periodOrders, categoryFilter, statusFilter, searchQuery]);

  const statusGroups = useMemo(() => {
    const all = db.products.map((p) => classifyProductPerformance(p, periodOrders));
    return {
      'Best Seller': all.filter((x) => x.status === 'Best Seller'),
      Trending: all.filter((x) => x.status === 'Trending'),
      Normal: all.filter((x) => x.status === 'Normal'),
      'Slow Moving': all.filter((x) => x.status === 'Slow Moving'),
    };
  }, [db.products, periodOrders]);

  const maxCategoryRevenue = Math.max(...categoryBreakdown.map((c) => c.revenue), 1);
  const maxSkuSold = Math.max(...productAnalyses.map((p) => p.totalSoldAllTime), 1);

  return (
    <div className="space-y-8">
      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-[#E2E2E2] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#666666] mr-1">Periode:</span>
          {(
            [
              { id: 'all', label: 'Semua Waktu' },
              { id: '30d', label: '30 Hari Terakhir' },
              { id: '7d', label: '7 Hari Terakhir' },
              { id: 'actual_only', label: 'Transaksi Aktual Saja' },
            ] as { id: PeriodFilter; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap ${
                period === opt.id
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666666] border-[#E2E2E2] hover:border-[#111111]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onEditProduct('create')}
          className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Produk / SKU</span>
        </button>
      </div>

      {/* Category Breakdown Grid + Bar Visualization */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="px-6 py-4 border-b border-[#E2E2E2] flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs text-[#666666] block">Analitik Penjualan per Kategori</span>
            <h3 className="text-base font-semibold tracking-tight">
              Breakdown Kategori: Lifestyle · Sport · Running · Studio
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#666666]">
            {periodOrders.length} transaksi pada periode terpilih
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 border-b border-[#E2E2E2] divide-y md:divide-y-0 md:divide-x divide-[#E2E2E2]">
          {categoryBreakdown.map((cat) => (
            <div key={cat.category} className="p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[#111111]">{cat.category}</span>
                  <span className="text-xs font-mono tabular-nums text-[#666666]">
                    Kontribusi {cat.sharePct}%
                  </span>
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
                  {formatIDR(cat.revenue)}
                </div>
                <div className="text-xs text-[#666666] font-mono tabular-nums mt-1">
                  {cat.unitsSold} pasang · {cat.transactions} transaksi · Tren{' '}
                  <strong className={cat.trendPct >= 0 ? 'text-[#111111]' : 'text-[#666666]'}>
                    {cat.trendPct >= 0 ? `+${cat.trendPct}%` : `${cat.trendPct}%`}
                  </strong>
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-[#E2E2E2] text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-[#666666]">Paling Laku:</span>
                  <span className="font-medium text-[#111111] text-right truncate">
                    {cat.topProduct?.name || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#666666]">Paling Rendah:</span>
                  <span className="font-medium text-[#666666] text-right truncate">
                    {cat.lowestProduct?.name || '-'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Visual Comparison Chart: Category Revenue & SKU Unit Comparison */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 bg-[#FAFAFA]">
          <div>
            <h4 className="text-xs font-semibold text-[#111111] mb-4">
              Visualisasi Omzet Kategori (Periode Terpilih)
            </h4>
            <div className="space-y-3.5">
              {categoryBreakdown.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#111111]">{cat.category}</span>
                    <span className="font-mono tabular-nums text-[#111111]">
                      {formatIDR(cat.revenue)} ({cat.unitsSold} psg)
                    </span>
                  </div>
                  <div className="w-full h-3 bg-[#E5E5E5]">
                    <div
                      className="h-full bg-[#111111] transition-all duration-300"
                      style={{
                        width: `${Math.max(cat.revenue > 0 ? 4 : 0, (cat.revenue / maxCategoryRevenue) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#111111] mb-4">
              Perbandingan Unit Terjual per SKU (Kumulatif)
            </h4>
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {productAnalyses.map((item) => (
                <div key={item.product.id} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#111111] truncate pr-2">
                      {item.product.name}{' '}
                      <span className="text-[#666666] font-mono">({item.product.sku})</span>
                    </span>
                    <span className="font-mono tabular-nums shrink-0 font-semibold">
                      {item.totalSoldAllTime} psg
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#E5E5E5]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.status === 'Slow Moving' ? 'bg-[#888888]' : 'bg-[#111111]'
                      }`}
                      style={{
                        width: `${Math.max(item.totalSoldAllTime > 0 ? 4 : 0, (item.totalSoldAllTime / maxSkuSold) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Studio Breakdown Section */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="px-6 py-4 border-b border-[#E2E2E2] flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs text-[#666666] block">Spesifikasi Sub-Kategori</span>
            <h3 className="text-base font-semibold tracking-tight">
              Breakdown Khusus Kategori Studio (Berdasarkan Jenis Sepatu)
            </h3>
          </div>
          <span className="text-xs text-[#666666]">
            {studioBreakdown.length} jenis sepatu Studio aktif
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3 px-6">Jenis Sepatu Studio</th>
                <th className="py-3 px-4">Model &amp; SKU</th>
                <th className="py-3 px-4 text-right">Harga</th>
                <th className="py-3 px-4 text-right">Stok</th>
                <th className="py-3 px-4 text-right">Terjual (Periode)</th>
                <th className="py-3 px-4 text-right">Omzet (Periode)</th>
                <th className="py-3 px-4 text-right">Porsi Studio</th>
                <th className="py-3 px-6">Performa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {studioBreakdown.map((row) => (
                <tr key={row.productId} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-6 font-semibold text-[#111111]">{row.studioSubType}</td>
                  <td className="py-3.5 px-4">
                    <div className="text-[#111111]">{row.name}</div>
                    <div className="text-[11px] font-mono text-[#666666]">{row.sku}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatIDR(row.price)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{row.stock} psg</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {row.unitsSoldPeriod} psg
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatIDR(row.revenuePeriod)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {row.shareWithinStudioPct}%
                  </td>
                  <td className="py-3.5 px-6">
                    <span
                      className={`px-2 py-0.5 text-[10px] border ${
                        row.status === 'Slow Moving'
                          ? 'bg-[#F7F7F7] text-[#111111] border-[#111111]'
                          : 'bg-[#111111] text-white border-[#111111]'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Performance & Production Planning */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="px-6 py-4 border-b border-[#E2E2E2] flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs text-[#666666] block">Keputusan Produksi &amp; Inventaris</span>
            <h3 className="text-base font-semibold tracking-tight">
              Klasifikasi Performa Produk &amp; Rekomendasi Produksi
            </h3>
          </div>
          {statusGroups['Slow Moving'].length > 0 && (
            <button
              type="button"
              onClick={() =>
                onCreateSlowMovingCampaign(statusGroups['Slow Moving'].map((s) => s.product.id))
              }
              className="px-4 py-2 bg-[#111111] text-white text-xs font-medium hover:bg-[#2a2a2a] whitespace-nowrap"
            >
              Buat Campaign Slow Moving ({statusGroups['Slow Moving'].length} SKU) &rarr;
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E2E2E2]">
          {(['Best Seller', 'Trending', 'Normal', 'Slow Moving'] as PerformanceStatus[]).map(
            (groupStatus) => {
              const items = statusGroups[groupStatus];
              const guideText =
                groupStatus === 'Best Seller'
                  ? 'Pertimbangkan penambahan produksi dan safety stock.'
                  : groupStatus === 'Trending'
                    ? 'Pantau permintaan mingguan dan siapkan stok tambahan.'
                    : groupStatus === 'Normal'
                      ? 'Pertahankan jumlah produksi sesuai permintaan stabil.'
                      : 'Evaluasi produk, jalankan campaign promosi, diskon terukur, atau kurangi produksi.';
              return (
                <div key={groupStatus} className="p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
                        {groupStatus}
                      </span>
                      <span className="font-mono tabular-nums text-xs text-[#666666]">
                        {items.length} SKU
                      </span>
                    </div>
                    <p className="text-[11px] text-[#666666] leading-relaxed mb-4 pb-3 border-b border-[#E2E2E2]">
                      {guideText}
                    </p>
                    <div className="space-y-2.5">
                      {items.length === 0 ? (
                        <span className="text-[11px] text-[#888888]">Tidak ada SKU pada grup ini.</span>
                      ) : (
                        items.map((it) => (
                          <div key={it.product.id} className="p-2.5 bg-[#F7F7F7] border border-[#E2E2E2] text-xs">
                            <div className="font-semibold text-[#111111]">{it.product.name}</div>
                            <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#666666] mt-1">
                              <span>Terjual: {it.totalSoldAllTime}</span>
                              <span>Stok: {it.totalStock}</span>
                              <span>STR: {it.sellThroughPct}%</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Full SKU & Stock Management Table */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="p-6 border-b border-[#E2E2E2] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['Semua', ...ALL_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#666666] border-[#E2E2E2]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter status performa"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Semua' | PerformanceStatus)}
              className="border border-[#E2E2E2] bg-white px-3 py-2 text-xs focus:outline-none"
            >
              <option value="Semua">Semua Performa</option>
              <option value="Best Seller">Best Seller</option>
              <option value="Trending">Trending</option>
              <option value="Normal">Normal</option>
              <option value="Slow Moving">Slow Moving</option>
            </select>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk atau SKU..."
              className="border border-[#E2E2E2] focus:border-[#111111] px-3.5 py-2 text-xs w-48 sm:w-56 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Produk &amp; SKU</th>
                <th className="py-3.5 px-4 text-right">Harga</th>
                <th className="py-3.5 px-4 text-right">Terjual (Kumulatif)</th>
                <th className="py-3.5 px-4 text-right">Omzet SKU</th>
                <th className="py-3.5 px-4">Status &amp; Rekomendasi</th>
                <th className="py-3.5 px-4">Stok EU (39–44)</th>
                <th className="py-3.5 px-5 text-right">Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {productAnalyses.map((item) => {
                const { product: prod } = item;
                return (
                  <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-4 px-5 align-top">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 border border-[#E2E2E2] bg-[#F3F3F3] shrink-0 overflow-hidden">
                          <ShoeImage src={prod.image} alt={prod.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <div className="font-semibold text-[#111111]">{prod.name}</div>
                          <div className="text-[11px] font-mono text-[#666666]">
                            {prod.sku} · {prod.category}
                          </div>
                          {prod.studioSubType && (
                            <div className="text-[11px] text-[#666666]">{prod.studioSubType}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top font-mono tabular-nums text-right whitespace-nowrap">
                      {formatIDR(prod.price)}
                    </td>
                    <td className="py-4 px-4 align-top font-mono tabular-nums font-semibold text-right whitespace-nowrap">
                      <div>{item.totalSoldAllTime} psg</div>
                      <div className="text-[11px] font-normal text-[#666666]">
                        Periode: {item.unitsSoldPeriod} psg
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top font-mono tabular-nums font-semibold text-right whitespace-nowrap">
                      <div>{formatIDR(item.totalRevenueAllTime)}</div>
                      <div className="text-[11px] font-normal text-[#666666]">
                        STR {item.sellThroughPct}%
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top max-w-xs">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-semibold mb-1.5 border ${
                          item.status === 'Slow Moving'
                            ? 'bg-white text-[#111111] border-[#111111]'
                            : item.status === 'Best Seller'
                              ? 'bg-[#111111] text-white border-[#111111]'
                              : 'bg-[#F7F7F7] text-[#111111] border-[#E2E2E2]'
                        }`}
                      >
                        {item.status}
                      </span>
                      <p className="text-[11px] text-[#666666] leading-relaxed">{item.recommendation}</p>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="flex flex-wrap gap-1 max-w-[220px]">
                        {EU_SIZES.map((sz) => {
                          const qty = Number(prod.stock[sz] || 0);
                          return (
                            <span
                              key={sz}
                              className={`px-1.5 py-0.5 border text-[10px] font-mono tabular-nums ${
                                qty === 0
                                  ? 'bg-[#F7F7F7] border-[#E2E2E2] text-[#BBBBBB]'
                                  : qty <= 2
                                    ? 'bg-[#111111] text-white border-[#111111]'
                                    : 'bg-white border-[#E2E2E2] text-[#111111]'
                              }`}
                            >
                              {sz}:{qty}
                            </span>
                          );
                        })}
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-[#666666] mt-1 block">
                        Total Stok: {item.totalStock} psg
                      </span>
                    </td>
                    <td className="py-4 px-5 align-top text-right">
                      <button
                        type="button"
                        onClick={() => onEditProduct('edit', prod)}
                        className="px-3.5 py-2 border border-[#111111] text-[11px] font-medium hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap"
                      >
                        Edit / Stok
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
