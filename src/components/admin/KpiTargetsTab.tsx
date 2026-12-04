import React, { useMemo, useState } from 'react';
import { formatIDR } from '../../data/initialData';
import { CategoryTarget, CategoryType, DatabaseState } from '../../types';
import { computeCategoryBreakdown, computeChannelPerformance } from '../../utils/crmAnalytics';

interface KpiTargetsTabProps {
  db: DatabaseState;
  onUpdateCategoryTargets: (targets: CategoryTarget[]) => void;
  onUpdateChannelBudget: (channelId: string, budgetAllocation: number) => void;
}

export const KpiTargetsTab: React.FC<KpiTargetsTabProps> = ({
  db,
  onUpdateCategoryTargets,
  onUpdateChannelBudget,
}) => {
  const [editingTargets, setEditingTargets] = useState<CategoryTarget[]>(db.categoryTargets);
  const [editingMode, setEditingMode] = useState(false);

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(db.products, db.orders, db.categoryTargets),
    [db.products, db.orders, db.categoryTargets]
  );

  const channels = useMemo(() => computeChannelPerformance(db), [db]);

  const kpiSummary = useMemo(() => {
    const targetRevenue = db.categoryTargets.reduce((s, t) => s + Number(t.targetRevenue || 0), 0);
    const targetUnits = db.categoryTargets.reduce((s, t) => s + Number(t.targetUnits || 0), 0);

    // Combine cumulative product revenue + live actual orders for comprehensive business KPI
    const skuCumulativeRevenue = db.products.reduce(
      (s, p) => s + Number(p.soldCount || 0) * p.price,
      0
    );
    const skuCumulativeUnits = db.products.reduce((s, p) => s + Number(p.soldCount || 0), 0);

    const actualStorefrontRevenue = db.orders
      .filter((o) => o.dataOrigin === 'actual')
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const simulatedOrderRevenue = db.orders
      .filter((o) => o.dataOrigin === 'simulated')
      .reduce((s, o) => s + Number(o.total || 0), 0);

    const totalOrdersCount = db.orders.length;
    const totalOrderRevenue = simulatedOrderRevenue + actualStorefrontRevenue;
    const aov = totalOrdersCount > 0 ? Math.round(totalOrderRevenue / totalOrdersCount) : 0;

    const totalVisitors = channels.reduce((s, c) => s + c.visitors, 0);
    const totalChannelTx = channels.reduce((s, c) => s + c.totalTransactions, 0);
    const totalChannelRevenue = channels.reduce((s, c) => s + c.totalRevenue, 0);
    const totalMarketingSpend = db.campaigns.reduce((s, c) => s + Number(c.actualSpend || 0), 0);
    const totalMarketingBudget = db.campaigns.reduce((s, c) => s + Number(c.budget || 0), 0);
    const totalChannelCost = channels.reduce((s, c) => s + Number(c.cost || 0), 0);

    const conversionRate =
      totalVisitors > 0 ? Number(((totalChannelTx / totalVisitors) * 100).toFixed(2)) : 0;
    const cac = totalChannelTx > 0 ? Math.round(totalChannelCost / totalChannelTx) : 0;
    const roas =
      totalChannelCost > 0 ? Number((totalChannelRevenue / totalChannelCost).toFixed(2)) : 0;

    const achievementPct =
      targetRevenue > 0 ? Number(((skuCumulativeRevenue / targetRevenue) * 100).toFixed(1)) : 0;
    const unitAchievementPct =
      targetUnits > 0 ? Number(((skuCumulativeUnits / targetUnits) * 100).toFixed(1)) : 0;

    return {
      targetRevenue,
      targetUnits,
      skuCumulativeRevenue,
      skuCumulativeUnits,
      actualStorefrontRevenue,
      simulatedOrderRevenue,
      achievementPct,
      unitAchievementPct,
      aov,
      conversionRate,
      cac,
      roas,
      totalMarketingBudget,
      totalMarketingSpend,
    };
  }, [db, channels]);

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCategoryTargets(editingTargets);
    setEditingMode(false);
  };

  const handleTargetChange = (
    cat: CategoryType,
    field: 'targetUnits' | 'targetRevenue',
    value: number
  ) => {
    setEditingTargets((prev) =>
      prev.map((t) => (t.category === cat ? { ...t, [field]: Math.max(0, value) } : t))
    );
  };

  const totalChannelBudgetAlloc = channels.reduce((s, c) => s + c.budgetAllocation, 0);
  const totalChannelSpend = channels.reduce((s, c) => s + c.cost, 0);

  return (
    <div className="space-y-8">
      {/* Executive KPI Scorecard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-t border-l border-[#E2E2E2]">
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Revenue Target</span>
          <div className="text-lg font-bold font-mono tabular-nums text-[#111111]">
            {formatIDR(kpiSummary.targetRevenue)}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            Target: {kpiSummary.targetUnits} pasang
          </span>
        </div>

        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Actual Revenue (Kumulatif)</span>
          <div className="text-lg font-bold font-mono tabular-nums text-[#111111]">
            {formatIDR(kpiSummary.skuCumulativeRevenue)}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            Checkout Aktual: {formatIDR(kpiSummary.actualStorefrontRevenue)}
          </span>
        </div>

        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Sales Achievement</span>
          <div className="text-lg font-bold font-mono tabular-nums text-[#111111]">
            {kpiSummary.achievementPct}%
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            Units Sold: {kpiSummary.skuCumulativeUnits} psg ({kpiSummary.unitAchievementPct}%)
          </span>
        </div>

        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">AOV &amp; Conversion Rate</span>
          <div className="text-lg font-bold font-mono tabular-nums text-[#111111]">
            {formatIDR(kpiSummary.aov)}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            Conversion Rate: {kpiSummary.conversionRate}%
          </span>
        </div>

        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">CAC · ROAS · Marketing Spend</span>
          <div className="text-lg font-bold font-mono tabular-nums text-[#111111]">
            ROAS {kpiSummary.roas}x
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            CAC {formatIDR(kpiSummary.cac)} · Spend {formatIDR(kpiSummary.totalMarketingSpend)}
          </span>
        </div>
      </div>

      {/* Category Targets vs Actual Achievement */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="px-6 py-4 border-b border-[#E2E2E2] flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs text-[#666666] block">
              Target Bisnis B2C (Simulasi dapat diubah Admin)
            </span>
            <h3 className="text-base font-semibold tracking-tight">
              Target Penjualan per Kategori vs Pencapaian Aktual
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingTargets(db.categoryTargets);
              setEditingMode(!editingMode);
            }}
            className="px-4 py-2 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors"
          >
            {editingMode ? 'Batal Ubah Target' : 'Ubah Target Penjualan'}
          </button>
        </div>

        {editingMode && (
          <form onSubmit={handleSaveTargets} className="p-6 bg-[#F7F7F7] border-b border-[#E2E2E2]">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {editingTargets.map((t) => (
                <div key={t.category} className="bg-white border border-[#E2E2E2] p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#111111]">{t.category}</div>
                  <div>
                    <label className="block text-[11px] text-[#666666] mb-1">
                      Target Unit (Pasang)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={t.targetUnits}
                      onChange={(e) =>
                        handleTargetChange(t.category, 'targetUnits', Number(e.target.value))
                      }
                      className="w-full border border-[#E2E2E2] px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#666666] mb-1">
                      Target Omzet (IDR)
                    </label>
                    <input
                      type="number"
                      min={1000000}
                      step={5000000}
                      value={t.targetRevenue}
                      onChange={(e) =>
                        handleTargetChange(t.category, 'targetRevenue', Number(e.target.value))
                      }
                      className="w-full border border-[#E2E2E2] px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#666666]">
                Total Target Baru:{' '}
                <strong className="text-[#111111]">
                  {editingTargets.reduce((s, t) => s + t.targetUnits, 0)} pasang ·{' '}
                  {formatIDR(editingTargets.reduce((s, t) => s + t.targetRevenue, 0))}
                </strong>
              </span>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold"
              >
                Simpan Target Baru
              </button>
            </div>
          </form>
        )}

        <div className="p-6 space-y-6">
          {/* Cumulative SKU performance vs Category Targets */}
          {categoryBreakdown.map((row) => {
            // Compute cumulative SKU units & revenue in this category so progress bars reflect full SKU sales + new checkout
            const catProducts = db.products.filter((p) => p.category === row.category);
            const cumUnits = catProducts.reduce((s, p) => s + Number(p.soldCount || 0), 0);
            const cumRev = catProducts.reduce((s, p) => s + Number(p.soldCount || 0) * p.price, 0);
            const revPct =
              row.targetRevenue > 0
                ? Number(((cumRev / row.targetRevenue) * 100).toFixed(1))
                : 0;
            const unitPct =
              row.targetUnits > 0 ? Number(((cumUnits / row.targetUnits) * 100).toFixed(1)) : 0;

            return (
              <div key={row.category} className="border border-[#E2E2E2] p-5 bg-[#FAFAFA]">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                  <div>
                    <span className="text-sm font-bold text-[#111111]">{row.category}</span>
                    <span className="text-xs text-[#666666] ml-3 font-mono tabular-nums">
                      Periode Order: {row.unitsSold} psg ({formatIDR(row.revenue)})
                    </span>
                  </div>
                  <div className="text-right text-xs font-mono tabular-nums">
                    <strong className="text-[#111111]">{revPct}%</strong> dari target{' '}
                    {formatIDR(row.targetRevenue)}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#666666] mb-1">
                      <span>Pencapaian Omzet ({formatIDR(cumRev)})</span>
                      <span className="font-mono tabular-nums">
                        Target {formatIDR(row.targetRevenue)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#E2E2E2]">
                      <div
                        className="h-full bg-[#111111] transition-all duration-300"
                        style={{ width: `${Math.min(100, revPct)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#666666] mb-1">
                      <span>Pencapaian Unit ({cumUnits} pasang)</span>
                      <span className="font-mono tabular-nums">
                        Target {row.targetUnits} pasang ({unitPct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#E2E2E2]">
                      <div
                        className="h-full bg-[#404040] transition-all duration-300"
                        style={{ width: `${Math.min(100, unitPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Promotion Budget Planning */}
      <div className="bg-white border border-[#E2E2E2]">
        <div className="px-6 py-4 border-b border-[#E2E2E2] flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs text-[#666666] block">Perencanaan Anggaran Promosi</span>
            <h3 className="text-base font-semibold tracking-tight">
              Promotion Budget Planning (Berdasarkan Channel &amp; Campaign)
            </h3>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#666666]">
            Alokasi Channel: <strong className="text-[#111111]">{formatIDR(totalChannelBudgetAlloc)}</strong> ·
            Realisasi: <strong className="text-[#111111]">{formatIDR(totalChannelSpend)}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E2E2]">
          {/* Channel Budget Allocation */}
          <div className="lg:col-span-7 p-6">
            <h4 className="text-xs font-semibold text-[#111111] mb-4">
              Alokasi Anggaran per Channel Pemasaran (Dapat Diubah)
            </h4>
            <div className="space-y-3">
              {channels.map((ch) => {
                const usedPct =
                  ch.budgetAllocation > 0
                    ? Math.round((ch.cost / ch.budgetAllocation) * 100)
                    : 0;
                return (
                  <div key={ch.id} className="p-3.5 border border-[#E2E2E2] bg-[#FAFAFA] text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div>
                        <span className="font-semibold text-[#111111]">{ch.channelName}</span>
                        <span className="text-[11px] text-[#666666] ml-2 font-mono">
                          ROAS {ch.roas}x · CR {ch.conversionRate}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#666666]">Alokasi Budget:</span>
                        <input
                          type="number"
                          step={1000000}
                          min={0}
                          aria-label={`Anggaran ${ch.channelName}`}
                          value={ch.budgetAllocation}
                          onChange={(e) =>
                            onUpdateChannelBudget(ch.id, Math.max(0, Number(e.target.value)))
                          }
                          className="w-32 border border-[#E2E2E2] bg-white px-2 py-1 text-right font-mono text-xs focus:border-[#111111] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#E2E2E2] mb-1.5">
                      <div
                        className="h-full bg-[#111111]"
                        style={{ width: `${Math.min(100, usedPct)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-[#666666] font-mono tabular-nums">
                      <span>Realisasi Biaya: {formatIDR(ch.cost)} ({usedPct}%)</span>
                      <span>Sisa Budget: {formatIDR(Math.max(0, ch.budgetAllocation - ch.cost))}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Campaign Budget Allocation Summary */}
          <div className="lg:col-span-5 p-6">
            <h4 className="text-xs font-semibold text-[#111111] mb-4">
              Ringkasan Anggaran per Campaign
            </h4>
            <div className="space-y-3">
              {db.campaigns.map((cmp) => {
                const spendPct = cmp.budget > 0 ? Math.round((cmp.actualSpend / cmp.budget) * 100) : 0;
                return (
                  <div key={cmp.id} className="p-3.5 border border-[#E2E2E2] bg-white text-xs">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <span className="font-semibold text-[#111111]">{cmp.name}</span>
                      <span className="px-2 py-0.5 border border-[#E2E2E2] text-[10px]">
                        {cmp.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#666666] mb-2">
                      Channel: {cmp.channel} · Kategori: {cmp.category}
                    </div>
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span>Budget: {formatIDR(cmp.budget)}</span>
                      <span>Realisasi: {formatIDR(cmp.actualSpend)} ({spendPct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
