import React, { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { formatIDR } from '../../data/initialData';
import {
  CustomerClassification,
  DISCOVERY_SOURCES,
  DatabaseState,
  DiscoverySource,
  OCCUPATION_OPTIONS,
  OccupationType,
} from '../../types';
import { downloadCSV, enrichCustomer, EnrichedCustomer } from '../../utils/crmAnalytics';

interface CrmDatabaseTabProps {
  db: DatabaseState;
  onExportSuccess: (message: string) => void;
}

export const CrmDatabaseTab: React.FC<CrmDatabaseTabProps> = ({ db, onExportSuccess }) => {
  const [viewMode, setViewMode] = useState<'customers' | 'newsletter'>('customers');
  const [classFilter, setClassFilter] = useState<'Semua' | CustomerClassification>('Semua');
  const [sourceFilter, setSourceFilter] = useState<'Semua' | DiscoverySource>('Semua');
  const [occFilter, setOccFilter] = useState<'Semua' | OccupationType>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<EnrichedCustomer | null>(null);

  const enrichedList = useMemo(
    () => db.customers.map((c) => enrichCustomer(c, db.orders)),
    [db.customers, db.orders]
  );

  const classCounts = useMemo(() => {
    const counts: Record<CustomerClassification, number> = {
      'New Customer': 0,
      'Returning Customer': 0,
      'Loyal Customer': 0,
      'Inactive Customer': 0,
    };
    enrichedList.forEach((e) => {
      counts[e.classification] += 1;
    });
    return counts;
  }, [enrichedList]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return enrichedList.filter((item) => {
      const c = item.customer;
      const matchClass = classFilter === 'Semua' || item.classification === classFilter;
      const matchSource = sourceFilter === 'Semua' || c.discoverySource === sourceFilter;
      const matchOcc = occFilter === 'Semua' || c.occupation === occFilter;
      const matchSearch =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (c.campus && c.campus.toLowerCase().includes(q));
      return matchClass && matchSource && matchOcc && matchSearch;
    });
  }, [enrichedList, classFilter, sourceFilter, occFilter, searchQuery]);

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return db.newsletterSubscribers.filter((sub) => !q || sub.email.toLowerCase().includes(q));
  }, [db.newsletterSubscribers, searchQuery]);

  const handleExportCustomersCSV = () => {
    const headers = [
      'Customer ID',
      'Nama Pelanggan',
      'Email',
      'WhatsApp',
      'Usia',
      'Pekerjaan',
      'Daya Beli',
      'Kota',
      'Provinsi',
      'Area',
      'Kampus',
      'Klasifikasi',
      'Total Transaksi',
      'Total Pembelian (IDR)',
      'Kategori Favorit',
      'Produk Terakhir',
      'Sumber Mengetahui Produk',
      'Tanggal Transaksi Terakhir',
      'Asal Data',
    ];

    const rows = filteredCustomers.map((e) => [
      e.customer.id,
      e.customer.name,
      e.customer.email,
      e.customer.phone,
      e.customer.age,
      e.customer.occupation,
      e.customer.purchasingPower,
      e.customer.city,
      e.customer.province,
      e.customer.area,
      e.customer.campus || '-',
      e.classification,
      e.totalTransactions,
      e.totalSpent,
      e.favoriteCategory,
      e.lastProductBought,
      e.customer.discoverySource,
      e.lastTransactionDate,
      e.customer.dataOrigin === 'actual' ? 'Aktual Checkout' : 'Simulasi',
    ]);

    downloadCSV(`MONOLITH_Customer_CRM_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    onExportSuccess('Database Pelanggan CRM berhasil diekspor ke CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Classification Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E2E2E2]">
        {(
          ['New Customer', 'Returning Customer', 'Loyal Customer', 'Inactive Customer'] as CustomerClassification[]
        ).map((cls) => (
          <button
            key={cls}
            type="button"
            onClick={() => setClassFilter(classFilter === cls ? 'Semua' : cls)}
            className={`p-5 text-left border-r border-b border-[#E2E2E2] transition-colors ${
              classFilter === cls ? 'bg-[#111111] text-white' : 'bg-white hover:bg-[#FAFAFA]'
            }`}
          >
            <span
              className={`text-[11px] block mb-1 ${
                classFilter === cls ? 'text-[#D4D4D4]' : 'text-[#666666]'
              }`}
            >
              Klasifikasi CRM
            </span>
            <div className="text-sm font-semibold">{cls}</div>
            <div className="text-xl font-bold font-mono tabular-nums mt-1">
              {classCounts[cls]} Pelanggan
            </div>
          </button>
        ))}
      </div>

      {/* Controls & Filters */}
      <div className="bg-white border border-[#E2E2E2] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('customers')}
              className={`px-4 py-2 text-xs font-medium border ${
                viewMode === 'customers'
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666666] border-[#E2E2E2]'
              }`}
            >
              Database Pelanggan ({db.customers.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('newsletter')}
              className={`px-4 py-2 text-xs font-medium border ${
                viewMode === 'newsletter'
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666666] border-[#E2E2E2]'
              }`}
            >
              Email Marketing Subscribers ({db.newsletterSubscribers.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCustomersCSV}
            className="px-4 py-2 bg-[#111111] text-white text-xs font-medium hover:bg-[#2a2a2a] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CRM CSV</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#E2E2E2]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID, nama, email, WhatsApp, kota, kampus..."
            className="border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
          />
          <select
            aria-label="Filter klasifikasi pelanggan"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'Semua' | CustomerClassification)}
            className="border border-[#E2E2E2] bg-white px-3 py-2 text-xs"
          >
            <option value="Semua">Semua Klasifikasi</option>
            <option value="New Customer">New Customer</option>
            <option value="Returning Customer">Returning Customer</option>
            <option value="Loyal Customer">Loyal Customer</option>
            <option value="Inactive Customer">Inactive Customer</option>
          </select>
          <select
            aria-label="Filter sumber mengetahui produk"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'Semua' | DiscoverySource)}
            className="border border-[#E2E2E2] bg-white px-3 py-2 text-xs"
          >
            <option value="Semua">Semua Sumber Akuisisi</option>
            {DISCOVERY_SOURCES.map((src) => (
              <option key={src} value={src}>
                Sumber: {src}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter pekerjaan"
            value={occFilter}
            onChange={(e) => setOccFilter(e.target.value as 'Semua' | OccupationType)}
            className="border border-[#E2E2E2] bg-white px-3 py-2 text-xs"
          >
            <option value="Semua">Semua Pekerjaan</option>
            {OCCUPATION_OPTIONS.map((occ) => (
              <option key={occ} value={occ}>
                {occ}
              </option>
            ))}
          </select>
        </div>
      </div>

      {viewMode === 'customers' ? (
        <div className="bg-white border border-[#E2E2E2] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F7F7F7] text-[11px] font-medium text-[#666666]">
                <th className="py-3.5 px-5">Customer ID &amp; Nama</th>
                <th className="py-3.5 px-4">Kontak (Email &amp; WA)</th>
                <th className="py-3.5 px-4">Usia &amp; Pekerjaan</th>
                <th className="py-3.5 px-4">Lokasi &amp; Kampus</th>
                <th className="py-3.5 px-4 text-right">Transaksi &amp; Total Beli</th>
                <th className="py-3.5 px-4">Favorit &amp; Produk Terakhir</th>
                <th className="py-3.5 px-4">Sumber &amp; Klasifikasi</th>
                <th className="py-3.5 px-5 text-right">Riwayat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2E2]">
              {filteredCustomers.map((item) => {
                const c = item.customer;
                return (
                  <tr key={c.id} className="hover:bg-[#FAFAFA]">
                    <td className="py-4 px-5 align-top">
                      <div className="text-[11px] font-mono text-[#666666]">{c.id}</div>
                      <div className="font-semibold text-[#111111]">{c.name}</div>
                      <span
                        className={`inline-block mt-1 px-1.5 py-0.5 text-[10px] border ${
                          c.dataOrigin === 'actual'
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-[#F7F7F7] text-[#666666] border-[#E2E2E2]'
                        }`}
                      >
                        {c.dataOrigin === 'actual' ? 'Aktual' : 'Simulasi'}
                      </span>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="text-[#111111]">{c.email}</div>
                      <div className="text-[11px] font-mono text-[#666666] mt-0.5">{c.phone}</div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="font-medium text-[#111111]">
                        {c.age} th · {c.occupation}
                      </div>
                      <div className="text-[11px] text-[#666666]">{c.purchasingPower}</div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="text-[#111111]">
                        {c.city}, {c.province}
                      </div>
                      <div className="text-[11px] text-[#666666]">
                        {c.area}
                        {c.campus ? ` · ${c.campus}` : ''}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#111111]">
                        {formatIDR(item.totalSpent)}
                      </div>
                      <div className="text-[11px] text-[#666666]">
                        {item.totalTransactions}x · {item.lastTransactionDate}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="font-medium text-[#111111]">{item.favoriteCategory}</div>
                      <div className="text-[11px] text-[#666666] max-w-[160px] truncate">
                        {item.lastProductBought}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top">
                      <div className="text-[11px] font-medium text-[#111111]">
                        Via {c.discoverySource}
                      </div>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 text-[10px] border ${
                          item.classification === 'Loyal Customer'
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-[#F7F7F7] text-[#111111] border-[#E2E2E2]'
                        }`}
                      >
                        {item.classification}
                      </span>
                    </td>
                    <td className="py-4 px-5 align-top text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedProfile(item)}
                        className="px-3 py-1.5 border border-[#111111] text-[11px] font-medium hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap"
                      >
                        Detail ({item.totalTransactions})
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E2E2] p-6">
          <h3 className="text-base font-semibold tracking-tight mb-4">
            Daftar Subscriber Email Marketing ({filteredSubscribers.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredSubscribers.map((sub) => (
              <div
                key={sub.email}
                className="p-3.5 border border-[#E2E2E2] bg-[#F7F7F7] flex flex-col justify-between"
              >
                <span className="text-xs font-medium text-[#111111] truncate" title={sub.email}>
                  {sub.email}
                </span>
                <div className="flex items-center justify-between text-[11px] text-[#666666] mt-2 pt-2 border-t border-[#E2E2E2]">
                  <span>Sumber: {sub.source}</span>
                  <span className="font-mono tabular-nums">{sub.subscribedAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer Purchase History & Retention Modal */}
      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProfile(null);
          }}
        >
          <div className="bg-white border border-[#111111] max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E2E2] bg-[#F7F7F7] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#666666] block font-mono">
                  {selectedProfile.customer.id} · {selectedProfile.classification}
                </span>
                <h3 className="text-base font-semibold">
                  {selectedProfile.customer.name} — {selectedProfile.customer.email}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="p-1"
                aria-label="Tutup profil pelanggan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#F7F7F7] border border-[#E2E2E2] text-xs">
                <div>
                  <span className="text-[11px] text-[#666666] block">WhatsApp</span>
                  <strong className="font-mono">{selectedProfile.customer.phone}</strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">Usia &amp; Pekerjaan</span>
                  <strong>
                    {selectedProfile.customer.age} th · {selectedProfile.customer.occupation}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">Sumber Akuisisi</span>
                  <strong>{selectedProfile.customer.discoverySource}</strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">Lokasi &amp; Kampus</span>
                  <strong>
                    {selectedProfile.customer.city}
                    {selectedProfile.customer.campus ? ` (${selectedProfile.customer.campus})` : ''}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">Kategori Favorit</span>
                  <strong>{selectedProfile.favoriteCategory}</strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#666666] block">Lifetime Value</span>
                  <strong className="font-mono tabular-nums">
                    {formatIDR(selectedProfile.totalSpent)}
                  </strong>
                </div>
              </div>

              <div className="p-3.5 border border-[#E2E2E2] text-xs bg-white">
                <span className="font-semibold text-[#111111] block mb-1">
                  Saran Strategi Retensi:
                </span>
                <p className="text-[#666666] leading-relaxed">
                  {selectedProfile.classification === 'Loyal Customer'
                    ? `Berikan akses VIP pre-order koleksi ${selectedProfile.favoriteCategory} berikutnya via WhatsApp.`
                    : selectedProfile.classification === 'Inactive Customer'
                      ? `Kirim penawaran win-back personal ke ${selectedProfile.customer.phone} / Email untuk mengaktifkan kembali pembelian.`
                      : selectedProfile.classification === 'Returning Customer'
                        ? `Tawarkan cross-sell kategori pelengkap (misalnya Studio atau Sport) untuk meningkatkan ke status Loyal.`
                        : `Lakukan follow-up kepuasan ukuran EU setelah 7 hari pengiriman dan ajak bergabung ke komunitas.`}
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#111111]">
                  Riwayat Pembelian ({selectedProfile.orders.length} Transaksi)
                </h4>
                {selectedProfile.orders.map((ord) => (
                  <div key={ord.id} className="border border-[#E2E2E2] p-4 text-xs">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E2E2]">
                      <span className="font-mono font-semibold">
                        {ord.id} · {ord.date}
                      </span>
                      <span className="px-2 py-0.5 bg-[#111111] text-white text-[10px]">
                        {ord.status}
                      </span>
                    </div>
                    <div className="space-y-1 text-[#666666]">
                      {ord.items.map((it, i) => (
                        <div key={i} className="flex justify-between">
                          <span>
                            {it.name} (EU {it.size}) &times; {it.qty}
                          </span>
                          <span className="text-[#111111] font-mono tabular-nums font-medium">
                            {formatIDR(it.price * it.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-[#E2E2E2] flex justify-between font-semibold text-[#111111]">
                      <span>Total ({ord.shippingMethod})</span>
                      <span className="font-mono tabular-nums">{formatIDR(ord.total)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
