import React, { useMemo } from 'react';
import { formatIDR } from '../../data/initialData';
import {
  AgeGroup,
  DatabaseState,
  OCCUPATION_OPTIONS,
  PURCHASING_POWER_OPTIONS,
} from '../../types';
import { enrichCustomer } from '../../utils/crmAnalytics';

interface SegmentationTabProps {
  db: DatabaseState;
  onTargetSegmentInCampaign: (targetAudience: string, segmentName: string) => void;
}

const AGE_GROUPS: AgeGroup[] = [
  '17–20 tahun',
  '21–25 tahun',
  '26–30 tahun',
  '31–40 tahun',
  'Di atas 40 tahun',
];

export const SegmentationTab: React.FC<SegmentationTabProps> = ({
  db,
  onTargetSegmentInCampaign,
}) => {
  const enriched = useMemo(
    () => db.customers.map((c) => enrichCustomer(c, db.orders)),
    [db.customers, db.orders]
  );

  const totalCustomers = Math.max(enriched.length, 1);

  const ageDist = useMemo(
    () =>
      AGE_GROUPS.map((group) => {
        const members = enriched.filter((e) => e.ageGroup === group);
        const revenue = members.reduce((s, m) => s + m.totalSpent, 0);
        return {
          label: group,
          count: members.length,
          pct: Math.round((members.length / totalCustomers) * 100),
          revenue,
        };
      }),
    [enriched, totalCustomers]
  );

  const occDist = useMemo(
    () =>
      OCCUPATION_OPTIONS.map((occ) => {
        const members = enriched.filter((e) => e.customer.occupation === occ);
        const revenue = members.reduce((s, m) => s + m.totalSpent, 0);
        return {
          label: occ,
          count: members.length,
          pct: Math.round((members.length / totalCustomers) * 100),
          revenue,
        };
      }).sort((a, b) => b.revenue - a.revenue),
    [enriched, totalCustomers]
  );

  const powerDist = useMemo(
    () =>
      PURCHASING_POWER_OPTIONS.map((bracket) => {
        const members = enriched.filter((e) => e.customer.purchasingPower === bracket);
        const revenue = members.reduce((s, m) => s + m.totalSpent, 0);
        return {
          label: bracket,
          count: members.length,
          pct: Math.round((members.length / totalCustomers) * 100),
          revenue,
        };
      }),
    [enriched, totalCustomers]
  );

  const locationBreakdown = useMemo(() => {
    const cityMap = new Map<string, { city: string; province: string; count: number; revenue: number }>();
    const campusMap = new Map<string, { campus: string; count: number; revenue: number }>();

    enriched.forEach((e) => {
      const cityKey = `${e.customer.city}|${e.customer.province}`;
      const prevCity = cityMap.get(cityKey) || {
        city: e.customer.city,
        province: e.customer.province,
        count: 0,
        revenue: 0,
      };
      prevCity.count += 1;
      prevCity.revenue += e.totalSpent;
      cityMap.set(cityKey, prevCity);

      if (e.customer.campus && e.customer.campus.trim()) {
        const cmp = e.customer.campus.trim();
        const prevCmp = campusMap.get(cmp) || { campus: cmp, count: 0, revenue: 0 };
        prevCmp.count += 1;
        prevCmp.revenue += e.totalSpent;
        campusMap.set(cmp, prevCmp);
      }
    });

    return {
      cities: Array.from(cityMap.values()).sort((a, b) => b.revenue - a.revenue),
      campuses: Array.from(campusMap.values()).sort((a, b) => b.count - a.count),
    };
  }, [enriched]);

  const topAge = [...ageDist].sort((a, b) => b.revenue - a.revenue)[0];
  const topOcc = occDist[0];
  const highPower = powerDist.filter(
    (p) => p.label === 'Rp2.000.000–Rp3.000.000' || p.label === 'Di atas Rp3.000.000'
  );
  const highPowerShare = highPower.reduce((s, p) => s + p.pct, 0);

  return (
    <div className="space-y-8">
      {/* Segment Insight Header */}
      <div className="bg-white border border-[#111111] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] block mb-1">
            Analisis Segmen Pelanggan Potensial
          </span>
          <h3 className="text-base font-semibold text-[#111111] mb-1">
            Segmen Utama: {topOcc?.label || 'Profesional'} · Usia {topAge?.label || '26–30 tahun'} ({highPowerShare}% Daya Beli ≥ Rp 2 Jt)
          </h3>
          <p className="text-xs text-[#666666] leading-relaxed">
            Produk Monolith Footwear berada pada segmen premium Rp 2,65 Jt – Rp 3,49 Jt. Data pelanggan menunjukkan kesesuaian kuat pada segmen daya beli Rp 2 Jt ke atas di klaster Jakarta, Bandung, Surabaya, dan Bali.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onTargetSegmentInCampaign(
              `${topOcc?.label || 'Profesional & Entrepreneur'} Usia ${topAge?.label || '26–30 tahun'} (${locationBreakdown.cities[0]?.city || 'Jakarta'})`,
              `Campaign Segmen ${topOcc?.label || 'Utama'}`
            )
          }
          className="px-5 py-3 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] whitespace-nowrap shrink-0"
        >
          Gunakan Segmen Ini untuk Campaign &rarr;
        </button>
      </div>

      {/* A. Age & B. Occupation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E2E2] p-6">
          <div className="pb-4 border-b border-[#E2E2E2] mb-5">
            <span className="text-xs text-[#666666] block">A. Segmentasi Demografi</span>
            <h3 className="text-base font-semibold tracking-tight">Distribusi Berdasarkan Usia</h3>
          </div>
          <div className="space-y-4">
            {ageDist.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#111111]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[#111111]">
                    {row.count} org ({row.pct}%) · {formatIDR(row.revenue)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EFEFEF]">
                  <div className="h-full bg-[#111111]" style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E2E2E2] p-6">
          <div className="pb-4 border-b border-[#E2E2E2] mb-5">
            <span className="text-xs text-[#666666] block">B. Aktivitas &amp; Profesi</span>
            <h3 className="text-base font-semibold tracking-tight">
              Distribusi Berdasarkan Pekerjaan &amp; Aktivitas
            </h3>
          </div>
          <div className="space-y-4">
            {occDist.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#111111]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[#111111]">
                    {row.count} org ({row.pct}%) · {formatIDR(row.revenue)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EFEFEF]">
                  <div className="h-full bg-[#111111]" style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* C. Purchasing Power & D. Location */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E2E2E2] p-6">
          <div className="pb-4 border-b border-[#E2E2E2] mb-5">
            <span className="text-xs text-[#666666] block">C. Daya Beli (Pricing Tier ~Rp 3 Jt)</span>
            <h3 className="text-base font-semibold tracking-tight">Distribusi Daya Beli Pelanggan</h3>
          </div>
          <div className="space-y-4">
            {powerDist.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#111111]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[#111111]">
                    {row.count} org ({row.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EFEFEF]">
                  <div className="h-full bg-[#111111]" style={{ width: `${row.pct}%` }} />
                </div>
                <div className="text-[11px] font-mono text-[#666666]">
                  Total Pembelian Segmen: {formatIDR(row.revenue)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E2E2] p-6">
          <div className="pb-4 border-b border-[#E2E2E2] mb-5">
            <span className="text-xs text-[#666666] block">D. Geografis &amp; Komunitas</span>
            <h3 className="text-base font-semibold tracking-tight">
              Distribusi Lokasi (Kota, Provinsi, Area &amp; Kampus)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h4 className="text-xs font-semibold text-[#111111] mb-3">
                Berdasarkan Kota &amp; Provinsi
              </h4>
              <div className="divide-y divide-[#E2E2E2] border border-[#E2E2E2]">
                {locationBreakdown.cities.map((c) => (
                  <div key={`${c.city}-${c.province}`} className="p-3 flex justify-between text-xs">
                    <div>
                      <div className="font-semibold text-[#111111]">{c.city}</div>
                      <div className="text-[11px] text-[#666666]">{c.province}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="font-semibold">{c.count} pel.</div>
                      <div className="text-[11px] text-[#666666]">{formatIDR(c.revenue)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#111111] mb-3">
                Berdasarkan Kampus / Universitas
              </h4>
              <div className="divide-y divide-[#E2E2E2] border border-[#E2E2E2]">
                {locationBreakdown.campuses.map((cmp) => (
                  <div key={cmp.campus} className="p-3 flex justify-between text-xs">
                    <span className="font-medium text-[#111111]">{cmp.campus}</span>
                    <span className="font-mono tabular-nums text-[#666666]">
                      {cmp.count} · {formatIDR(cmp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actionable Segment Recommendations Table */}
      <div className="bg-white border border-[#E2E2E2] overflow-x-auto">
        <div className="px-6 py-4 border-b border-[#E2E2E2]">
          <h3 className="text-base font-semibold tracking-tight">
            Rekomendasi Target Campaign Berdasarkan Segmen
          </h3>
        </div>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
              <th className="py-3 px-6">Segmen Prioritas</th>
              <th className="py-3 px-4">Karakteristik</th>
              <th className="py-3 px-4">Kategori Sepatu Cocok</th>
              <th className="py-3 px-4">Channel Utama</th>
              <th className="py-3 px-6 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E2E2]">
            <tr>
              <td className="py-3.5 px-6 font-semibold">Profesional &amp; Entrepreneur (26–40 th)</td>
              <td className="py-3.5 px-4 text-[#666666]">Daya beli &gt; Rp3 Jt, Jakarta / Surabaya / BSD</td>
              <td className="py-3.5 px-4">Studio &amp; Lifestyle</td>
              <td className="py-3.5 px-4">Instagram · WhatsApp</td>
              <td className="py-3.5 px-6 text-right">
                <button
                  type="button"
                  onClick={() =>
                    onTargetSegmentInCampaign(
                      'Profesional & Entrepreneur Usia 26–40 (Daya Beli > Rp3 Jt)',
                      'Studio & Lifestyle Executive Campaign'
                    )
                  }
                  className="px-3 py-1.5 border border-[#111111] hover:bg-[#111111] hover:text-white text-[11px] font-medium"
                >
                  Buat Campaign
                </button>
              </td>
            </tr>
            <tr>
              <td className="py-3.5 px-6 font-semibold">Atlet &amp; Komunitas Olahraga (21–30 th)</td>
              <td className="py-3.5 px-4 text-[#666666]">Repeat buyer tinggi, fokus performa lari &amp; sport</td>
              <td className="py-3.5 px-4">Running &amp; Sport</td>
              <td className="py-3.5 px-4">Event · WhatsApp · Instagram</td>
              <td className="py-3.5 px-6 text-right">
                <button
                  type="button"
                  onClick={() =>
                    onTargetSegmentInCampaign(
                      'Atlet & Komunitas Olahraga Usia 21–30 (Jabodetabek & Bandung)',
                      'Running & Sport Community Campaign'
                    )
                  }
                  className="px-3 py-1.5 border border-[#111111] hover:bg-[#111111] hover:text-white text-[11px] font-medium"
                >
                  Buat Campaign
                </button>
              </td>
            </tr>
            <tr>
              <td className="py-3.5 px-6 font-semibold">Mahasiswa Kreatif (17–25 th)</td>
              <td className="py-3.5 px-4 text-[#666666]">ITB, UI, UGM · sensitif tren visual &amp; cicilan/QRIS</td>
              <td className="py-3.5 px-4">Lifestyle &amp; Running Entry</td>
              <td className="py-3.5 px-4">TikTok · Instagram</td>
              <td className="py-3.5 px-6 text-right">
                <button
                  type="button"
                  onClick={() =>
                    onTargetSegmentInCampaign(
                      'Mahasiswa Kreatif Usia 17–25 (UI, ITB, UGM)',
                      'Campus Creative Monochrome Campaign'
                    )
                  }
                  className="px-3 py-1.5 border border-[#111111] hover:bg-[#111111] hover:text-white text-[11px] font-medium"
                >
                  Buat Campaign
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
