import React, { useEffect, useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { formatIDR } from '../../data/initialData';
import {
  ALL_CATEGORIES,
  Campaign,
  CampaignStatus,
  CategoryType,
  DatabaseState,
} from '../../types';
import { classifyProductPerformance } from '../../utils/crmAnalytics';

interface CampaignsTabProps {
  db: DatabaseState;
  prefillDraft?: {
    name?: string;
    targetAudience?: string;
    productIds?: string[];
    isSlowMovingFocus?: boolean;
  } | null;
  onClearPrefill?: () => void;
  onSaveCampaign: (mode: 'create' | 'edit', campaign: Campaign) => void;
}

export const CampaignsTab: React.FC<CampaignsTabProps> = ({
  db,
  prefillDraft,
  onClearPrefill,
  onSaveCampaign,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Semua' | CampaignStatus>('Semua');
  const [editorState, setEditorState] = useState<{
    mode: 'create' | 'edit';
    campaign: Campaign;
  } | null>(null);

  useEffect(() => {
    if (prefillDraft) {
      setEditorState({
        mode: 'create',
        campaign: {
          id: 'cmp-' + Date.now(),
          name:
            prefillDraft.name ||
            (prefillDraft.isSlowMovingFocus
              ? 'Slow Moving Clearance Campaign'
              : 'Campaign Segmen Pelanggan Baru'),
          category: prefillDraft.isSlowMovingFocus ? 'Semua Kategori' : 'Lifestyle',
          productIds: prefillDraft.productIds || [],
          targetAudience:
            prefillDraft.targetAudience || 'Pelanggan Usia 21–35 (Daya Beli > Rp2 Juta)',
          channel: prefillDraft.isSlowMovingFocus ? 'WhatsApp' : 'Instagram',
          startDate: '2026-12-03',
          endDate: '2027-01-03',
          targetRevenue: 60000000,
          targetUnits: 20,
          budget: 12000000,
          actualSpend: 0,
          transactions: 0,
          revenue: 0,
          conversionRate: 0,
          status: 'Draft',
          isSlowMovingFocus: Boolean(prefillDraft.isSlowMovingFocus),
          notes: prefillDraft.isSlowMovingFocus
            ? 'Fokus percepatan stok Slow Moving melalui bundling & voucher eksklusif.'
            : '',
          dataOrigin: 'actual',
        },
      });
      onClearPrefill?.();
    }
  }, [prefillDraft, onClearPrefill]);

  const slowMovingSkus = useMemo(
    () =>
      db.products
        .map((p) => classifyProductPerformance(p, db.orders))
        .filter((item) => item.status === 'Slow Moving'),
    [db.products, db.orders]
  );

  const filteredCampaigns = useMemo(
    () =>
      statusFilter === 'Semua'
        ? db.campaigns
        : db.campaigns.filter((c) => c.status === statusFilter),
    [db.campaigns, statusFilter]
  );

  const summary = useMemo(() => {
    const totalBudget = db.campaigns.reduce((s, c) => s + Number(c.budget || 0), 0);
    const totalSpend = db.campaigns.reduce((s, c) => s + Number(c.actualSpend || 0), 0);
    const totalRev = db.campaigns.reduce((s, c) => s + Number(c.revenue || 0), 0);
    const totalTx = db.campaigns.reduce((s, c) => s + Number(c.transactions || 0), 0);
    const avgRoas = totalSpend > 0 ? Number((totalRev / totalSpend).toFixed(2)) : 0;
    return { totalBudget, totalSpend, totalRev, totalTx, avgRoas };
  }, [db.campaigns]);

  const openCreateModal = (slowFocus = false) => {
    setEditorState({
      mode: 'create',
      campaign: {
        id: 'cmp-' + Date.now(),
        name: slowFocus ? 'Slow Moving Recovery Campaign' : '',
        category: slowFocus ? 'Semua Kategori' : 'Running',
        productIds: slowFocus ? slowMovingSkus.map((s) => s.product.id) : [],
        targetAudience: slowFocus
          ? 'Returning & Inactive Customers + Komunitas Olahraga'
          : 'Profesional Muda & Komunitas Lari (Usia 21–35)',
        channel: slowFocus ? 'WhatsApp' : 'Instagram',
        startDate: '2026-12-03',
        endDate: '2026-12-31',
        targetRevenue: 75000000,
        targetUnits: 25,
        budget: 15000000,
        actualSpend: 0,
        transactions: 0,
        revenue: 0,
        conversionRate: 0,
        status: 'Draft',
        isSlowMovingFocus: slowFocus,
        notes: slowFocus
          ? 'Diskon terukur 10-15% atau paket bundling kaus kaki teknis untuk menghabiskan stok lambat.'
          : '',
        dataOrigin: 'actual',
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E2E2E2]">
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Total Campaign</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {db.campaigns.length} Campaign
          </div>
          <span className="text-[11px] text-[#666666]">
            {db.campaigns.filter((c) => c.status === 'Active').length} Active ·{' '}
            {db.campaigns.filter((c) => c.status === 'Draft').length} Draft
          </span>
        </div>
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Total Anggaran &amp; Realisasi</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {formatIDR(summary.totalSpend)}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            Budget: {formatIDR(summary.totalBudget)}
          </span>
        </div>
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Omzet Dihasilkan Campaign</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {formatIDR(summary.totalRev)}
          </div>
          <span className="text-[11px] text-[#666666] font-mono">
            {summary.totalTx} transaksi tercatat
          </span>
        </div>
        <div className="p-5 bg-white border-r border-b border-[#E2E2E2]">
          <span className="text-[11px] text-[#666666] block mb-1.5">Rata-Rata ROAS Campaign</span>
          <div className="text-xl font-bold font-mono tabular-nums text-[#111111]">
            {summary.avgRoas}x
          </div>
          <span className="text-[11px] text-[#666666]">Omzet / Realisasi Biaya</span>
        </div>
      </div>

      {/* Slow Moving Campaign Strategy Callout */}
      <div className="bg-white border border-[#111111] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#111111] block mb-1">
            Strategi Percepatan Stok &amp; Evaluasi Produksi
          </span>
          <h3 className="text-base font-semibold text-[#111111] mb-1">
            Fokus Khusus Produk Slow Moving ({slowMovingSkus.length} SKU terdeteksi)
          </h3>
          <p className="text-xs text-[#666666] leading-relaxed">
            Produk lambat ({slowMovingSkus.map((s) => s.product.name).join(', ') || 'Tidak ada'}) memerlukan campaign khusus berbasis retargeting &amp; bundling agar modal kerja tidak tertahan dan menjadi dasar keputusan pengurangan produksi batch berikutnya.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(true)}
          className="px-5 py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] whitespace-nowrap shrink-0"
        >
          + Buat Campaign Slow Moving
        </button>
      </div>

      {/* Toolbar & Filter */}
      <div className="bg-white border border-[#E2E2E2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['Semua', 'Active', 'Draft', 'Completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666666] border-[#E2E2E2] hover:border-[#111111]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openCreateModal(false)}
          className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Buat Campaign Baru</span>
        </button>
      </div>

      {/* Campaign Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredCampaigns.map((cmp) => {
          const roas =
            cmp.actualSpend > 0 ? Number((cmp.revenue / cmp.actualSpend).toFixed(2)) : 0;
          const revProgress =
            cmp.targetRevenue > 0
              ? Math.min(100, Math.round((cmp.revenue / cmp.targetRevenue) * 100))
              : 0;
          const promoProducts = db.products.filter((p) => cmp.productIds.includes(p.id));

          return (
            <div
              key={cmp.id}
              className="bg-white border border-[#E2E2E2] p-6 flex flex-col justify-between space-y-5"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-[#E2E2E2]">
                  <div>
                    <div className="text-[11px] text-[#666666] mb-1">
                      {cmp.channel} · {cmp.category} ·{' '}
                      <span>{cmp.dataOrigin === 'actual' ? 'Dibuat Admin' : 'Simulasi'}</span>
                      {cmp.isSlowMovingFocus && ' · Prioritas Slow Moving'}
                    </div>
                    <h4 className="text-lg font-semibold text-[#111111]">{cmp.name}</h4>
                  </div>

                  <select
                    aria-label={`Ubah status campaign ${cmp.name}`}
                    value={cmp.status}
                    onChange={(e) =>
                      onSaveCampaign('edit', {
                        ...cmp,
                        status: e.target.value as CampaignStatus,
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-medium border focus:outline-none cursor-pointer ${
                      cmp.status === 'Active'
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-[#F7F7F7] text-[#111111] border-[#E2E2E2]'
                    }`}
                  >
                    <option value="Draft" className="bg-white text-[#111111]">
                      Draft
                    </option>
                    <option value="Active" className="bg-white text-[#111111]">
                      Active
                    </option>
                    <option value="Completed" className="bg-white text-[#111111]">
                      Completed
                    </option>
                  </select>
                </div>

                <div className="py-4 space-y-2 text-xs">
                  <div>
                    <span className="text-[#666666]">Target Audiens: </span>
                    <span className="text-[#111111] font-medium">{cmp.targetAudience}</span>
                  </div>
                  <div>
                    <span className="text-[#666666]">Produk Dipromosikan: </span>
                    <span className="text-[#111111]">
                      {promoProducts.length > 0
                        ? promoProducts.map((p) => `${p.name} (${p.sku})`).join(', ')
                        : 'Semua produk kategori ' + cmp.category}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#666666]">
                    Periode: {cmp.startDate} s/d {cmp.endDate}
                  </div>
                  {cmp.notes && (
                    <p className="text-[11px] text-[#555555] bg-[#F7F7F7] p-2.5 border border-[#E2E2E2]">
                      {cmp.notes}
                    </p>
                  )}
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E2E2E2] text-xs">
                  <div>
                    <span className="text-[11px] text-[#666666] block">Omzet / Target</span>
                    <strong className="font-mono tabular-nums text-[#111111]">
                      {formatIDR(cmp.revenue)}
                    </strong>
                    <span className="text-[10px] font-mono text-[#666666] block">
                      Target: {formatIDR(cmp.targetRevenue)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#666666] block">Realisasi / Budget</span>
                    <strong className="font-mono tabular-nums text-[#111111]">
                      {formatIDR(cmp.actualSpend)}
                    </strong>
                    <span className="text-[10px] font-mono text-[#666666] block">
                      Budget: {formatIDR(cmp.budget)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#666666] block">Transaksi &amp; CR</span>
                    <strong className="font-mono tabular-nums text-[#111111]">
                      {cmp.transactions} tx ({cmp.conversionRate}%)
                    </strong>
                    <span className="text-[10px] font-mono text-[#666666] block">
                      Target Unit: {cmp.targetUnits} psg
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#666666] block">ROAS</span>
                    <strong className="font-mono tabular-nums text-base text-[#111111]">
                      {roas}x
                    </strong>
                    <span className="text-[10px] font-mono text-[#666666] block">
                      Capai: {revProgress}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E2E2] flex items-center justify-between gap-4">
                <div className="flex-1 h-2 bg-[#E5E5E5]">
                  <div className="h-full bg-[#111111]" style={{ width: `${revProgress}%` }} />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditorState({ mode: 'edit', campaign: JSON.parse(JSON.stringify(cmp)) })
                  }
                  className="px-4 py-2 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap"
                >
                  Edit Campaign
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Campaign Modal */}
      {editorState && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white border border-[#111111] max-w-3xl w-full overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-[#E2E2E2] bg-[#F7F7F7] flex items-center justify-between">
              <span className="text-xs font-semibold">
                {editorState.mode === 'create'
                  ? 'Buat Marketing Campaign Baru'
                  : `Edit Campaign · ${editorState.campaign.name}`}
              </span>
              <button
                type="button"
                onClick={() => setEditorState(null)}
                className="p-1"
                aria-label="Tutup modal campaign"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveCampaign(editorState.mode, editorState.campaign);
                setEditorState(null);
              }}
              className="p-6 space-y-4 max-h-[82vh] overflow-y-auto text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Nama Campaign *</label>
                  <input
                    type="text"
                    required
                    value={editorState.campaign.name}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: { ...editorState.campaign, name: e.target.value },
                      })
                    }
                    placeholder="Contoh: Running Performance Campaign"
                    className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Target Audiens *</label>
                  <input
                    type="text"
                    required
                    value={editorState.campaign.targetAudience}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: { ...editorState.campaign, targetAudience: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Kategori Produk</label>
                  <select
                    value={editorState.campaign.category}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          category: e.target.value as CategoryType | 'Semua Kategori',
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] bg-white px-3 py-2"
                  >
                    <option value="Semua Kategori">Semua Kategori</option>
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Channel Pemasaran</label>
                  <select
                    value={editorState.campaign.channel}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          channel: e.target.value as Campaign['channel'],
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] bg-white px-3 py-2"
                  >
                    {(['Instagram', 'TikTok', 'WhatsApp', 'Google', 'Email', 'Event'] as const).map(
                      (ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Status Campaign</label>
                  <select
                    value={editorState.campaign.status}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          status: e.target.value as CampaignStatus,
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] bg-white px-3 py-2"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#666666] mb-1.5">
                  Produk yang Dipromosikan (Centang satu atau lebih)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-3 bg-[#F7F7F7] border border-[#E2E2E2]">
                  {db.products.map((prod) => {
                    const checked = editorState.campaign.productIds.includes(prod.id);
                    return (
                      <label key={prod.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const nextIds = e.target.checked
                              ? [...editorState.campaign.productIds, prod.id]
                              : editorState.campaign.productIds.filter((id) => id !== prod.id);
                            setEditorState({
                              ...editorState,
                              campaign: { ...editorState.campaign, productIds: nextIds },
                            });
                          }}
                          className="accent-[#111111]"
                        />
                        <span>
                          {prod.name} <span className="font-mono text-[10px]">({prod.sku})</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    value={editorState.campaign.startDate}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: { ...editorState.campaign, startDate: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Tanggal Berakhir</label>
                  <input
                    type="date"
                    value={editorState.campaign.endDate}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: { ...editorState.campaign, endDate: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Target Omzet (IDR)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000000}
                    value={editorState.campaign.targetRevenue}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          targetRevenue: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Target Unit (Psg)</label>
                  <input
                    type="number"
                    min={0}
                    value={editorState.campaign.targetUnits}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          targetUnits: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Anggaran (IDR)</label>
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={editorState.campaign.budget}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          budget: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Realisasi Biaya</label>
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={editorState.campaign.actualSpend}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          actualSpend: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Transaksi</label>
                  <input
                    type="number"
                    min={0}
                    value={editorState.campaign.transactions}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          transactions: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Omzet Dihasilkan</label>
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={editorState.campaign.revenue}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          revenue: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Conv. Rate (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={editorState.campaign.conversionRate}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        campaign: {
                          ...editorState.campaign,
                          conversionRate: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-2.5 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#666666] mb-1">Catatan Strategi</label>
                <textarea
                  rows={2}
                  value={editorState.campaign.notes || ''}
                  onChange={(e) =>
                    setEditorState({
                      ...editorState,
                      campaign: { ...editorState.campaign, notes: e.target.value },
                    })
                  }
                  className="w-full border border-[#E2E2E2] px-3 py-2 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E2E2E2]">
                <button
                  type="button"
                  onClick={() => setEditorState(null)}
                  className="px-5 py-2.5 border border-[#E2E2E2] text-xs font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#111111] text-white text-xs font-semibold"
                >
                  Simpan Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
