import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SHOE_IMAGES } from '../data/initialData';
import {
  ALL_CATEGORIES,
  Campaign,
  CategoryTarget,
  CategoryType,
  DatabaseState,
  EU_SIZES,
  EUSize,
  OrderStatus,
  Product,
} from '../types';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
import { CampaignsTab } from './admin/CampaignsTab';
import { ChannelsTab } from './admin/ChannelsTab';
import { CrmDatabaseTab } from './admin/CrmDatabaseTab';
import { KpiTargetsTab } from './admin/KpiTargetsTab';
import { OrdersTab } from './admin/OrdersTab';
import { ProductAnalyticsTab } from './admin/ProductAnalyticsTab';
import { ReportsInsightsTab } from './admin/ReportsInsightsTab';
import { SegmentationTab } from './admin/SegmentationTab';

interface AdminDashboardProps {
  db: DatabaseState;
  isAuthenticated: boolean;
  onLogin: (email: string, password: string) => boolean;
  onLogout: () => void;
  onNavigateStorefront: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onSaveProduct: (mode: 'create' | 'edit', product: Product) => void;
  onSaveCampaign: (mode: 'create' | 'edit', campaign: Campaign) => void;
  onUpdateCategoryTargets: (targets: CategoryTarget[]) => void;
  onUpdateChannelBudget: (channelId: string, budgetAllocation: number) => void;
  onResetDemo: () => void;
  onExportSuccess: (message: string) => void;
}

export type AdminTab =
  | 'overview'
  | 'analytics'
  | 'kpi'
  | 'campaigns'
  | 'channels'
  | 'segmentation'
  | 'crm'
  | 'orders'
  | 'reports';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  db,
  isAuthenticated,
  onLogin,
  onLogout,
  onNavigateStorefront,
  onUpdateOrderStatus,
  onSaveProduct,
  onSaveCampaign,
  onUpdateCategoryTargets,
  onUpdateChannelBudget,
  onResetDemo,
  onExportSuccess,
}) => {
  const [adminEmail, setAdminEmail] = useState('admin@monolith.id');
  const [adminPassword, setAdminPassword] = useState('admin123');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [campaignPrefill, setCampaignPrefill] = useState<{
    name?: string;
    targetAudience?: string;
    productIds?: string[];
    isSlowMovingFocus?: boolean;
  } | null>(null);

  const [editorState, setEditorState] = useState<{
    mode: 'create' | 'edit';
    product: Product;
  } | null>(null);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const openEditor = (mode: 'create' | 'edit', product?: Product) => {
    if (mode === 'create') {
      setEditorState({
        mode: 'create',
        product: {
          id: 'prod-' + Date.now(),
          sku: 'MNL-NEW-' + Math.floor(100 + Math.random() * 899),
          name: '',
          category: 'Running',
          studioSubType: '',
          price: 2790000,
          badge: 'New',
          weight: '225g (EU 42)',
          drop: '6 mm',
          upper: 'Engineered Technical Mesh',
          midsole: 'Nitrogen-Infused EVA',
          colorway: 'Pure White / Slate',
          description:
            'Siluet sepatu performa minimalis dengan bantalan responsif dan struktur ringan untuk mobilitas harian.',
          image: SHOE_IMAGES.aeroform,
          stock: { 39: 5, 40: 5, 41: 5, 42: 5, 43: 5, 44: 5 },
          soldCount: 0,
          demandGrowthPct: 0,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      });
    } else if (product) {
      setEditorState({
        mode: 'edit',
        product: JSON.parse(JSON.stringify(product)),
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col justify-between p-4 sm:p-8">
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onNavigateStorefront}
            className="text-xs font-medium text-[#111111] hover:underline"
          >
            &larr; Kembali ke Storefront
          </button>
          <span className="text-xs text-[#666666]">Monolith Enterprise CRM</span>
        </div>

        <div className="max-w-md w-full mx-auto bg-white border border-[#111111] p-8 sm:p-10 my-auto">
          <span className="text-xs text-[#666666] block mb-2">Otentikasi Administrator</span>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111] mb-2">
            Monolith Admin &amp; CRM
          </h1>
          <p className="text-xs text-[#666666] leading-relaxed mb-6">
            Masuk untuk mengakses analitik penjualan kategori &amp; Studio, perencanaan produksi, manajemen campaign, efektivitas channel, segmentasi pelanggan, serta laporan bisnis.
          </p>

          <div className="bg-[#F7F7F7] border border-[#E2E2E2] p-3.5 mb-6 flex items-center justify-between gap-3">
            <div className="text-xs text-[#666666] font-mono">
              <div>
                Email: <strong className="text-[#111111]">admin@monolith.id</strong>
              </div>
              <div>
                Pass: <strong className="text-[#111111]">admin123</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAdminEmail('admin@monolith.id');
                setAdminPassword('admin123');
              }}
              className="px-3 py-1.5 bg-white border border-[#111111] text-[11px] font-semibold hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Isi Otomatis
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onLogin(adminEmail, adminPassword);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs text-[#666666] mb-1.5">Email Administrator</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3.5 py-3 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#666666] mb-1.5">Kata Sandi</label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3.5 py-3 text-xs focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] transition-colors mt-2"
            >
              Masuk ke CRM Suite &rarr;
            </button>
          </form>
        </div>

        <div className="text-center text-xs text-[#666666]">
          Monolith Footwear Enterprise B2C &amp; CRM
        </div>
      </div>
    );
  }

  const menuItems: { id: AdminTab; label: string; code: string }[] = [
    { id: 'overview', label: 'Executive Overview', code: '01' },
    { id: 'analytics', label: 'Produk, Studio & Produksi', code: '02' },
    { id: 'kpi', label: 'KPI, Target & Budget', code: '03' },
    { id: 'campaigns', label: 'Marketing Campaign', code: '04' },
    { id: 'channels', label: 'Marketing Channel', code: '05' },
    { id: 'segmentation', label: 'Segmentasi Pelanggan', code: '06' },
    { id: 'crm', label: 'Database CRM & Email', code: '07' },
    { id: 'orders', label: 'Manajemen Order', code: '08' },
    { id: 'reports', label: 'Laporan & Insights', code: '09' },
  ];

  const activeMenu = menuItems.find((m) => m.id === activeTab);

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-[#E2E2E2] flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-[#E2E2E2]">
            <span className="text-[11px] text-[#666666] block mb-1">B2C E-Commerce &amp; CRM</span>
            <div className="font-bold text-lg tracking-tight text-[#111111]">
              MONOLITH<span className="font-normal text-[#666666]"> CRM</span>
            </div>
          </div>

          <nav className="p-3 lg:p-4 flex lg:flex-col gap-1 overflow-x-auto">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-left text-xs transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-[#111111] text-white font-medium'
                    : 'text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]'
                }`}
              >
                <span className="font-mono text-[11px] opacity-70">{item.code}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E2E2E2] space-y-2">
          <button
            type="button"
            onClick={onNavigateStorefront}
            className="w-full py-2.5 px-4 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white transition-colors text-xs font-medium text-center block"
          >
            &larr; Lihat Storefront
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="flex-1 py-2 px-3 border border-[#E2E2E2] hover:border-[#111111] text-[11px] text-[#666666]"
            >
              Reset Demo
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 py-2 px-3 border border-[#E2E2E2] hover:border-[#111111] text-[11px] text-[#666666]"
            >
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-[1440px] min-w-0">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E2E2E2]">
          <div>
            <span className="text-xs text-[#666666] block mb-1">
              Tersinkronisasi Real-Time · Storefront &rarr; CRM
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111]">
              {activeMenu?.label}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="bg-white border border-[#E2E2E2] px-3 py-2 text-[#666666]">
              Simulasi + Aktual · <strong className="text-[#111111]">admin@monolith.id</strong>
            </div>
          </div>
        </div>

        {activeTab === 'overview' && (
          <AdminOverviewTab db={db} onNavigateTab={setActiveTab} />
        )}

        {activeTab === 'analytics' && (
          <ProductAnalyticsTab
            db={db}
            onEditProduct={openEditor}
            onCreateSlowMovingCampaign={(productIds) => {
              setCampaignPrefill({
                name: 'Slow Moving Product Clearance Campaign',
                productIds,
                isSlowMovingFocus: true,
                targetAudience: 'Returning & Inactive Customers + Komunitas Gym/Outdoor',
              });
              setActiveTab('campaigns');
            }}
          />
        )}

        {activeTab === 'kpi' && (
          <KpiTargetsTab
            db={db}
            onUpdateCategoryTargets={onUpdateCategoryTargets}
            onUpdateChannelBudget={onUpdateChannelBudget}
          />
        )}

        {activeTab === 'campaigns' && (
          <CampaignsTab
            db={db}
            prefillDraft={campaignPrefill}
            onClearPrefill={() => setCampaignPrefill(null)}
            onSaveCampaign={onSaveCampaign}
          />
        )}

        {activeTab === 'channels' && <ChannelsTab db={db} />}

        {activeTab === 'segmentation' && (
          <SegmentationTab
            db={db}
            onTargetSegmentInCampaign={(targetAudience, segmentName) => {
              setCampaignPrefill({
                name: segmentName,
                targetAudience,
                isSlowMovingFocus: false,
              });
              setActiveTab('campaigns');
            }}
          />
        )}

        {activeTab === 'crm' && (
          <CrmDatabaseTab db={db} onExportSuccess={onExportSuccess} />
        )}

        {activeTab === 'orders' && (
          <OrdersTab db={db} onUpdateOrderStatus={onUpdateOrderStatus} />
        )}

        {activeTab === 'reports' && (
          <ReportsInsightsTab db={db} onExportSuccess={onExportSuccess} />
        )}
      </main>

      {/* Product Create / Edit Modal */}
      {editorState && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white border border-[#111111] max-w-2xl w-full overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-[#E2E2E2] bg-[#F7F7F7] flex items-center justify-between">
              <span className="text-xs font-semibold">
                {editorState.mode === 'create'
                  ? 'Tambah Produk Baru ke Katalog'
                  : `Edit Produk & Stok · ${editorState.product.sku}`}
              </span>
              <button
                type="button"
                onClick={() => setEditorState(null)}
                className="p-1"
                aria-label="Tutup editor produk"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveProduct(editorState.mode, editorState.product);
                setEditorState(null);
              }}
              className="p-6 space-y-4 max-h-[82vh] overflow-y-auto text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Nama Model Sepatu *</label>
                  <input
                    type="text"
                    required
                    value={editorState.product.name}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, name: e.target.value },
                      })
                    }
                    placeholder="Misal: Stratos 02 Runner"
                    className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Kode SKU *</label>
                  <input
                    type="text"
                    required
                    value={editorState.product.sku}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, sku: e.target.value.toUpperCase() },
                      })
                    }
                    className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2.5 font-mono uppercase focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Kategori</label>
                  <select
                    value={editorState.product.category}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: {
                          ...editorState.product,
                          category: e.target.value as CategoryType,
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] bg-white px-3 py-2.5 focus:outline-none"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Harga (IDR) *</label>
                  <input
                    type="number"
                    required
                    min={100000}
                    step={10000}
                    value={editorState.product.price}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: {
                          ...editorState.product,
                          price: Math.max(0, Number(e.target.value)),
                        },
                      })
                    }
                    className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2.5 font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Badge Status</label>
                  <select
                    value={editorState.product.badge}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, badge: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] bg-white px-3 py-2.5 focus:outline-none"
                  >
                    <option value="">Tanpa Badge</option>
                    <option value="New">New</option>
                    <option value="Bestseller">Bestseller</option>
                    <option value="Trending">Trending</option>
                    <option value="Stok Terbatas">Stok Terbatas</option>
                    <option value="Slow Moving">Slow Moving</option>
                  </select>
                </div>
              </div>

              {editorState.product.category === 'Studio' && (
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">
                    Jenis Sepatu Studio Spesifik (Breakdown Kategori Studio)
                  </label>
                  <input
                    type="text"
                    value={editorState.product.studioSubType || ''}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, studioSubType: e.target.value },
                      })
                    }
                    placeholder="Contoh: Studio Movement & Pilates Trainer"
                    className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2.5 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Bobot</label>
                  <input
                    type="text"
                    value={editorState.product.weight}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, weight: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-3 py-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Heel-to-Toe Drop</label>
                  <input
                    type="text"
                    value={editorState.product.drop}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, drop: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-3 py-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Colorway</label>
                  <input
                    type="text"
                    value={editorState.product.colorway}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, colorway: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-3 py-2.5 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Material Upper</label>
                  <input
                    type="text"
                    value={editorState.product.upper}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, upper: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] px-3 py-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#666666] mb-1">Model Visual Studio</label>
                  <select
                    value={editorState.product.image}
                    onChange={(e) =>
                      setEditorState({
                        ...editorState,
                        product: { ...editorState.product, image: e.target.value },
                      })
                    }
                    className="w-full border border-[#E2E2E2] bg-white px-3 py-2.5 focus:outline-none"
                  >
                    <option value={SHOE_IMAGES.aeroform}>Aeroform — Chalk White Mesh</option>
                    <option value={SHOE_IMAGES.cloudstride}>Cloudstride — Circular Knit</option>
                    <option value={SHOE_IMAGES.court}>Monolith Court — Triple White Leather</option>
                    <option value={SHOE_IMAGES.veloce}>Veloce Carbon — Translucent Black</option>
                    <option value={SHOE_IMAGES.atelier}>Atelier — Ash Nubuck &amp; Cork</option>
                    <option value={SHOE_IMAGES.terra}>Terra Grip — Obsidian Ripstop</option>
                    <option value={SHOE_IMAGES.kinetik}>Kinetik Pro — Court Sport Chalk</option>
                    <option value={SHOE_IMAGES.movement}>Flow Studio — Charcoal Knit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#666666] mb-1">Deskripsi Editorial</label>
                <textarea
                  rows={2}
                  value={editorState.product.description}
                  onChange={(e) =>
                    setEditorState({
                      ...editorState,
                      product: { ...editorState.product, description: e.target.value },
                    })
                  }
                  className="w-full border border-[#E2E2E2] px-3 py-2 focus:outline-none"
                />
              </div>

              <div className="p-4 bg-[#F7F7F7] border border-[#E2E2E2]">
                <label className="block text-xs font-semibold text-[#111111] mb-3">
                  Manajemen Stok per Ukuran EU (Tersinkronisasi ke Storefront)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {EU_SIZES.map((sz: EUSize) => (
                    <div key={sz} className="bg-white border border-[#E2E2E2] p-2 text-center">
                      <span className="text-[11px] text-[#666666] font-mono block mb-1">EU {sz}</span>
                      <input
                        type="number"
                        min={0}
                        value={editorState.product.stock[sz] ?? 0}
                        onChange={(e) =>
                          setEditorState({
                            ...editorState,
                            product: {
                              ...editorState.product,
                              stock: {
                                ...editorState.product.stock,
                                [sz]: Math.max(0, Number(e.target.value || 0)),
                              },
                            },
                          })
                        }
                        className="w-full text-center font-mono tabular-nums font-semibold border border-[#E2E2E2] focus:border-[#111111] py-1 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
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
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Demo Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#111111] max-w-md w-full p-6">
            <span className="text-xs text-[#666666] block mb-1">Konfirmasi Sistem</span>
            <h3 className="text-lg font-semibold tracking-tight mb-2">Reset Data Demo ke Awal?</h3>
            <p className="text-xs text-[#666666] leading-relaxed mb-6">
              Tindakan ini akan mengembalikan seluruh produk, target KPI, campaign, channel, pesanan, dan database CRM ke kondisi awal.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2.5 border border-[#E2E2E2] text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmResetOpen(false);
                }}
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold"
              >
                Ya, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
