import React, { useMemo, useState } from 'react';
import { Search, ShoppingBag, X } from 'lucide-react';
import {
  formatIDR,
  getTotalStock,
  PAYMENT_OPTIONS,
  SHIPPING_OPTIONS,
  SHOE_IMAGES,
} from '../data/initialData';
import {
  ALL_CATEGORIES,
  CartItem,
  CategoryType,
  DISCOVERY_SOURCES,
  DiscoverySource,
  EU_SIZES,
  EUSize,
  OCCUPATION_OPTIONS,
  OccupationType,
  Order,
  PURCHASING_POWER_OPTIONS,
  Product,
  PurchasingPowerBracket,
} from '../types';
import { ShoeImage } from './ShoeImage';

export interface CheckoutOrderPayload {
  fullName: string;
  email: string;
  phone: string;
  age: number;
  occupation: OccupationType;
  purchasingPower: PurchasingPowerBracket;
  city: string;
  province: string;
  area: string;
  campus: string;
  address: string;
  discoverySource: DiscoverySource;
  shippingId: string;
  shippingMethod: string;
  shippingCost: number;
  shippingEta: string;
  paymentMethod: string;
  subscribeNewsletter: boolean;
}

interface StorefrontProps {
  products: Product[];
  cart: CartItem[];
  onNavigateAdmin: () => void;
  onAddToCart: (productId: string, size: EUSize) => boolean;
  onUpdateCartQty: (index: number, delta: number) => void;
  onRemoveCartItem: (index: number) => void;
  onSubmitOrder: (payload: CheckoutOrderPayload) => Order | null;
  onSubscribeNewsletter: (email: string) => void;
}

type CategoryFilter = 'Semua' | CategoryType;
type SortOption = 'featured' | 'bestseller' | 'price-asc' | 'price-desc';

export const Storefront: React.FC<StorefrontProps> = ({
  products,
  cart,
  onNavigateAdmin,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onSubmitOrder,
  onSubscribeNewsletter,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');
  const [selectedSize, setSelectedSize] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');

  const [cartOpen, setCartOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [selectedModalSize, setSelectedModalSize] = useState<EUSize | null>(null);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutReceipt, setCheckoutReceipt] = useState<Order | null>(null);

  // Checkout controlled fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState<string>('26');
  const [occupation, setOccupation] = useState<OccupationType>('Karyawan');
  const [purchasingPower, setPurchasingPower] =
    useState<PurchasingPowerBracket>('Rp2.000.000–Rp3.000.000');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('DKI Jakarta');
  const [area, setArea] = useState('');
  const [campus, setCampus] = useState('');
  const [address, setAddress] = useState('');
  const [discoverySource, setDiscoverySource] = useState<DiscoverySource | ''>('');
  const [selectedShippingId, setSelectedShippingId] = useState<string>(SHIPPING_OPTIONS[0].id);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_OPTIONS[0].label);
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(true);

  const [newsletterEmail, setNewsletterEmail] = useState('');

  const categories: CategoryFilter[] = ['Semua', ...ALL_CATEGORIES];

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const selectedShipping = useMemo(
    () => SHIPPING_OPTIONS.find((s) => s.id === selectedShippingId) || SHIPPING_OPTIONS[0],
    [selectedShippingId]
  );

  const shippingCost = selectedShipping.cost;

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== 'Semua') {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (selectedSize !== 'Semua') {
      const sz = Number(selectedSize) as EUSize;
      list = list.filter((p) => Number(p.stock[sz] || 0) > 0);
    }
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.colorway.toLowerCase().includes(q) ||
          (p.studioSubType && p.studioSubType.toLowerCase().includes(q))
      );
    }
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'bestseller') {
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    }
    return list;
  }, [products, selectedCategory, selectedSize, searchQuery, sortBy]);

  const activeProduct = useMemo(
    () => products.find((p) => p.id === activeProductId) || null,
    [products, activeProductId]
  );

  const openProductModal = (product: Product) => {
    setActiveProductId(product.id);
    const firstAvailable = EU_SIZES.find((sz) => (product.stock[sz] || 0) > 0) || null;
    setSelectedModalSize(firstAvailable);
  };

  const handleAddFromModal = () => {
    if (!activeProduct || !selectedModalSize) return;
    const ok = onAddToCart(activeProduct.id, selectedModalSize);
    if (ok) {
      setActiveProductId(null);
      setCartOpen(true);
    }
  };

  const handleOpenCheckout = () => {
    if (cart.length === 0) return;
    setCartOpen(false);
    setCheckoutReceipt(null);
    setCheckoutOpen(true);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discoverySource) return;

    const createdOrder = onSubmitOrder({
      fullName,
      email,
      phone,
      age: Math.max(17, Math.min(85, Number(age) || 25)),
      occupation,
      purchasingPower,
      city,
      province,
      area: area || city,
      campus,
      address,
      discoverySource,
      shippingId: selectedShipping.id,
      shippingMethod: selectedShipping.label,
      shippingCost: selectedShipping.cost,
      shippingEta: selectedShipping.eta,
      paymentMethod,
      subscribeNewsletter,
    });

    if (createdOrder) {
      setCheckoutReceipt(createdOrder);
      setFullName('');
      setEmail('');
      setPhone('');
      setCity('');
      setArea('');
      setCampus('');
      setAddress('');
      setDiscoverySource('');
    }
  };

  const handleFooterNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    onSubscribeNewsletter(newsletterEmail);
    setNewsletterEmail('');
  };

  const scrollToCatalog = (cat?: CategoryFilter) => {
    if (cat) setSelectedCategory(cat);
    document.getElementById('katalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      {/* Top Announcement & 3-Zone Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E2E2]">
        <div className="bg-[#111111] text-white text-[11px] tracking-[0.06em] py-1.5 px-4 text-center">
          Gratis pengiriman JNE Reguler &amp; J&amp;T ke seluruh Indonesia · Garansi tukar ukuran 30 hari
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Semua');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#111111] whitespace-nowrap shrink-0"
          >
            <span className="font-bold text-lg tracking-tight text-[#111111]">
              MONOLITH<span className="font-normal text-[#666666]"> FOOTWEAR</span>
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#666666]">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => scrollToCatalog(cat)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b ${
                  selectedCategory === cat
                    ? 'border-[#111111] text-[#111111] font-semibold'
                    : 'border-transparent hover:text-[#111111]'
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="py-1 whitespace-nowrap shrink-0 text-[#111111] border-b border-transparent hover:border-[#111111] transition-colors"
            >
              Admin CRM
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="md:hidden px-3 py-2 border border-[#E2E2E2] text-xs font-medium text-[#111111] whitespace-nowrap shrink-0"
            >
              CRM
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-4 py-2 bg-[#111111] text-white hover:bg-[#2a2a2a] transition-colors inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Tas</span>
              <span className="font-mono tabular-nums">({totalItems})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="border-b border-[#E2E2E2] bg-[#F7F7F7]">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 xl:p-20 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#E2E2E2]">
              <div>
                <p className="text-xs font-medium text-[#666666] mb-6 tracking-wide">
                  Koleksi Musim 04 · Edisi Arsitektural 2026
                </p>
                <h1
                  style={{ textWrap: 'balance' }}
                  className="text-4xl sm:text-5xl xl:text-[56px] font-semibold tracking-tight leading-[1.04] text-[#111111] mb-6 max-w-xl"
                >
                  Engineered for Quiet Velocity.
                </h1>
                <p className="text-sm sm:text-base text-[#555555] max-w-md leading-relaxed mb-10">
                  Eksplorasi presisi biomekanika dan estetika monokrom tanpa logo berlebih. Dirancang ringan untuk transisi mulus antara lintasan lari, studio, lapangan sport, dan ruang urban modern.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToCatalog()}
                  className="px-7 py-3.5 bg-[#111111] text-white text-xs font-medium tracking-wide hover:bg-[#2b2b2b] transition-colors whitespace-nowrap shrink-0"
                >
                  Jelajahi Koleksi &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const veloce = products.find((p) => p.id === 'prod-04') || products[0];
                    if (veloce) openProductModal(veloce);
                  }}
                  className="px-7 py-3.5 bg-white border border-[#D4D4D4] hover:border-[#111111] text-[#111111] text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0"
                >
                  Lihat Veloce Carbon
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[360px] sm:min-h-[480px] bg-[#EFEFEF] overflow-hidden flex items-center justify-center group">
              <ShoeImage
                src={products[0]?.image || SHOE_IMAGES.aeroform}
                alt="Aeroform 01 — Siluet Utama Monolith Footwear"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 sm:left-8 sm:right-8 bg-white/95 backdrop-blur-sm border border-[#E2E2E2] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] text-[#666666] block">Siluet Unggulan</span>
                  <span className="text-sm font-semibold text-[#111111]">
                    Aeroform 01 — Nitrogen Core
                  </span>
                </div>
                <div className="flex items-center gap-5 text-xs">
                  <div>
                    <span className="text-[11px] text-[#666666] block">Bobot</span>
                    <span className="font-mono tabular-nums font-medium">218 g</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#666666] block">Drop</span>
                    <span className="font-mono tabular-nums font-medium">6.0 mm</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (products[0]) openProductModal(products[0]);
                    }}
                    className="px-4 py-2 bg-[#111111] text-white text-xs font-medium hover:bg-[#333333] whitespace-nowrap shrink-0"
                  >
                    Detail
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Catalog Section */}
        <section id="katalog-section" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E2E2E2]">
            <div>
              <p className="text-xs text-[#666666] mb-1.5">
                Katalog Produk · <span className="font-mono tabular-nums">{filteredProducts.length}</span> siluet tersedia
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111]">
                Arsip Alas Kaki Kontemporer
              </h2>
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex items-center border border-[#E2E2E2] bg-[#F7F7F7] focus-within:border-[#111111] transition-colors">
                <Search className="w-3.5 h-3.5 text-[#666666] ml-3 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari model atau SKU..."
                  className="bg-transparent px-2.5 py-2 text-xs text-[#111111] placeholder-[#666666] focus:outline-none w-44 sm:w-56"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="pr-2.5 text-[#666666] hover:text-[#111111]"
                    aria-label="Hapus pencarian"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                aria-label="Urutkan produk"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-[#F7F7F7] border border-[#E2E2E2] px-3.5 py-2 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                <option value="featured">Terbaru / Kurasi</option>
                <option value="bestseller">Terlaris</option>
                <option value="price-asc">Harga: Terendah ke Tertinggi</option>
                <option value="price-desc">Harga: Tertinggi ke Terendah</option>
              </select>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="py-5 border-b border-[#E2E2E2] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#666666] mr-1">Kategori:</span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 text-xs font-medium transition-colors border whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#555555] border-[#E2E2E2] hover:border-[#111111] hover:text-[#111111]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#666666] mr-1">Ukuran EU:</span>
              {(['Semua', ...EU_SIZES.map(String)] as string[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`min-w-[40px] h-9 px-2.5 text-xs font-mono tabular-nums font-medium transition-colors border whitespace-nowrap shrink-0 ${
                    selectedSize === sz
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-[#F7F7F7] text-[#111111] border-[#E2E2E2] hover:border-[#111111]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center border-b border-[#E2E2E2]">
              <p className="text-sm text-[#666666] mb-4">
                Tidak ada sepatu yang sesuai dengan kombinasi filter saat ini.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  setSelectedSize('Semua');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-medium"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-l border-[#E2E2E2]">
              {filteredProducts.map((prod) => {
                const totalStock = getTotalStock(prod);
                return (
                  <article
                    key={prod.id}
                    className="group border-r border-b border-[#E2E2E2] bg-white flex flex-col justify-between transition-colors hover:bg-[#FAFAFA]"
                  >
                    <div>
                      <div
                        onClick={() => openProductModal(prod)}
                        className="relative aspect-[4/3] bg-[#F3F3F3] overflow-hidden cursor-pointer border-b border-[#E2E2E2]"
                      >
                        <ShoeImage
                          src={prod.image}
                          alt={`${prod.name} — ${prod.colorway}`}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />

                        {(totalStock === 0 || (prod.badge && prod.badge !== 'Slow Moving')) && (
                          <div className="absolute top-3.5 left-3.5">
                            <span
                              className={`px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase ${
                                totalStock === 0 || prod.badge === 'Stok Terbatas'
                                  ? 'bg-[#111111] text-white'
                                  : 'bg-white/95 text-[#111111] border border-[#E2E2E2]'
                              }`}
                            >
                              {totalStock === 0 ? 'Habis' : prod.badge}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-6">
                        <div className="text-xs text-[#666666] mb-1.5 flex items-center gap-1.5 flex-wrap">
                          <span>{prod.category}</span>
                          {prod.studioSubType && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[180px]">{prod.studioSubType}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px]">{prod.sku}</span>
                        </div>

                        <div className="flex items-baseline justify-between gap-4 mb-2.5">
                          <h3
                            onClick={() => openProductModal(prod)}
                            className="text-base font-semibold tracking-tight text-[#111111] cursor-pointer group-hover:underline"
                          >
                            {prod.name}
                          </h3>
                          <span className="text-[15px] font-semibold font-mono tabular-nums text-[#111111] whitespace-nowrap">
                            {formatIDR(prod.price)}
                          </span>
                        </div>

                        <p className="text-xs text-[#666666] line-clamp-2 leading-relaxed mb-5">
                          {prod.description}
                        </p>

                        <div>
                          <span className="text-[11px] text-[#666666] block mb-2">
                            Ketersediaan Ukuran (EU):
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {EU_SIZES.map((sz) => {
                              const qty = Number(prod.stock[sz] || 0);
                              return (
                                <span
                                  key={sz}
                                  title={qty > 0 ? `Stok tersedia: ${qty}` : 'Stok habis'}
                                  className={`text-[11px] font-mono tabular-nums px-2 py-0.5 border ${
                                    qty > 0
                                      ? 'border-[#E2E2E2] text-[#111111] bg-white'
                                      : 'border-[#F0F0F0] text-[#BBBBBB] line-through bg-[#F7F7F7]'
                                  }`}
                                >
                                  {sz}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-2">
                      <button
                        type="button"
                        onClick={() => openProductModal(prod)}
                        className="w-full py-3 px-4 border border-[#111111] bg-white text-[#111111] hover:bg-[#111111] hover:text-white transition-colors text-xs font-medium tracking-wide"
                      >
                        Pilih Ukuran &amp; Detail
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Engineering Manifesto Band */}
        <section className="border-t border-b border-[#E2E2E2] bg-[#F7F7F7]">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E2E2]">
            <div className="p-8 sm:p-12">
              <span className="text-xs font-mono text-[#666666] block mb-3">01. Biomekanika</span>
              <h3 className="text-lg font-semibold tracking-tight mb-2">Bantalan Nitrogen Presisi</h3>
              <p className="text-xs text-[#666666] leading-relaxed">
                Setiap midsole dikalibrasi untuk meredam benturan vertikal sekaligus mengembalikan energi secara proporsional tanpa bobot berlebih.
              </p>
            </div>
            <div className="p-8 sm:p-12">
              <span className="text-xs font-mono text-[#666666] block mb-3">02. Materialitas</span>
              <h3 className="text-lg font-semibold tracking-tight mb-2">Desain Arsitektural Bebas Logo</h3>
              <p className="text-xs text-[#666666] leading-relaxed">
                Menghilangkan grafis komersial berlebih untuk menonjolkan kualitas rajutan sirkular, kulit anak sapi matte, dan jahitan konstruksi murni.
              </p>
            </div>
            <div className="p-8 sm:p-12">
              <span className="text-xs font-mono text-[#666666] block mb-3">03. Garansi Uji Coba</span>
              <h3 className="text-lg font-semibold tracking-tight mb-2">30 Hari Penukaran Ukuran</h3>
              <p className="text-xs text-[#666666] leading-relaxed">
                Nikmati kemudahan penukaran ukuran EU secara gratis untuk memastikan kesesuaian anatomis yang sempurna di kaki Anda.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Real-time Email Marketing Subscription Sync */}
      <footer className="bg-[#111111] text-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 border-b border-[#262626]">
          <div className="lg:col-span-6">
            <span className="font-bold text-xl tracking-tight block mb-3">
              MONOLITH<span className="font-normal text-[#888888]"> FOOTWEAR</span>
            </span>
            <p className="text-xs text-[#A3A3A3] max-w-md leading-relaxed mb-8">
              Bergabunglah dengan buletin Email Marketing kami untuk akses awal rilis edisi terbatas, riset material, penawaran khusus member, dan undangan sesi lari komunitas.
            </p>

            <form onSubmit={handleFooterNewsletter} className="max-w-md">
              <label
                htmlFor="footer-newsletter-email"
                className="text-[11px] font-medium text-[#A3A3A3] block mb-2"
              >
                Berlangganan Email Marketing &amp; Newsletter (Tersinkronisasi ke CRM)
              </label>
              <div className="flex border border-[#333333] focus-within:border-white transition-colors">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full bg-transparent px-4 py-3 text-xs text-white placeholder-[#737373] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-6 py-3 bg-white text-[#111111] text-xs font-semibold hover:bg-[#E2E2E2] transition-colors whitespace-nowrap shrink-0"
                >
                  Berlangganan
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
            <div>
              <span className="text-[11px] font-medium text-[#888888] block mb-4">Koleksi</span>
              <ul className="space-y-2.5 text-[#D4D4D4]">
                {ALL_CATEGORIES.map((cat) => (
                  <li key={cat}>
                    <button type="button" onClick={() => scrollToCatalog(cat)} className="hover:text-white">
                      {cat} Series
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="text-[11px] font-medium text-[#888888] block mb-4">Layanan Klien</span>
              <ul className="space-y-2.5 text-[#D4D4D4]">
                <li>Panduan Ukuran EU</li>
                <li>JNE · J&amp;T · SiCepat · Instant</li>
                <li>QRIS · VA · Transfer · E-Wallet</li>
              </ul>
            </div>
            <div>
              <span className="text-[11px] font-medium text-[#888888] block mb-4">Internal</span>
              <ul className="space-y-2.5 text-[#D4D4D4]">
                <li>
                  <button type="button" onClick={onNavigateAdmin} className="underline hover:text-white text-left">
                    Masuk Admin &amp; CRM
                  </button>
                </li>
                <li>Jakarta · Bandung · Surabaya · Bali</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#777777]">
          <span>&copy; 2026 Monolith Footwear Studio. Seluruh hak cipta dilindungi.</span>
          <span>Monochrome Architectural Footwear</span>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProductId(null);
          }}
        >
          <div className="bg-white border border-[#111111] max-w-4xl w-full overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-[#E2E2E2] flex items-center justify-between bg-[#F7F7F7]">
              <span className="text-xs text-[#666666]">
                Spesifikasi Produk · <span className="font-mono">{activeProduct.sku}</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveProductId(null)}
                className="p-1 text-[#111111] hover:opacity-60"
                aria-label="Tutup modal produk"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 bg-[#F3F3F3] border-b md:border-b-0 md:border-r border-[#E2E2E2] aspect-[4/3] md:aspect-auto">
                <ShoeImage
                  src={activeProduct.image}
                  alt={activeProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs text-[#666666]">
                    <span>
                      {activeProduct.category}
                      {activeProduct.studioSubType ? ` (${activeProduct.studioSubType})` : ''} ·{' '}
                      {activeProduct.colorway}
                    </span>
                    {activeProduct.badge && activeProduct.badge !== 'Slow Moving' && (
                      <span className="px-2 py-0.5 bg-[#111111] text-white text-[10px] font-semibold uppercase tracking-wider">
                        {activeProduct.badge}
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111] mb-1.5">
                    {activeProduct.name}
                  </h2>
                  <p className="text-lg font-semibold font-mono tabular-nums text-[#111111] mb-4">
                    {formatIDR(activeProduct.price)}
                  </p>

                  <p className="text-xs text-[#666666] leading-relaxed mb-6">
                    {activeProduct.description}
                  </p>

                  <div className="border-t border-b border-[#E2E2E2] py-3.5 mb-6 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                    <div>
                      <span className="text-[11px] text-[#666666] block">Bobot</span>
                      <span className="font-medium font-mono tabular-nums text-[#111111]">
                        {activeProduct.weight}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#666666] block">Heel-to-Toe Drop</span>
                      <span className="font-medium font-mono tabular-nums text-[#111111]">
                        {activeProduct.drop}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[11px] text-[#666666] block">Material Upper</span>
                      <span className="font-medium text-[#111111]">{activeProduct.upper}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[11px] text-[#666666] block">Midsole</span>
                      <span className="font-medium text-[#111111]">{activeProduct.midsole}</span>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-semibold text-[#111111]">Pilih Ukuran (EU)</span>
                      <span className="text-xs text-[#666666]">
                        {selectedModalSize ? (
                          <>
                            Tersedia:{' '}
                            <strong className="text-[#111111] font-mono tabular-nums">
                              {activeProduct.stock[selectedModalSize] || 0} pasang
                            </strong>
                          </>
                        ) : (
                          'Stok habis'
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-2">
                      {EU_SIZES.map((sz) => {
                        const qty = Number(activeProduct.stock[sz] || 0);
                        const isSelected = selectedModalSize === sz;
                        const isOut = qty <= 0;
                        return (
                          <button
                            key={sz}
                            type="button"
                            disabled={isOut}
                            onClick={() => setSelectedModalSize(sz)}
                            className={`py-3 text-xs font-mono tabular-nums font-medium border transition-colors ${
                              isOut
                                ? 'bg-[#F7F7F7] border-[#E2E2E2] text-[#BBBBBB] line-through cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#111111] text-white border-[#111111]'
                                  : 'bg-white text-[#111111] border-[#E2E2E2] hover:border-[#111111]'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!selectedModalSize}
                  onClick={handleAddFromModal}
                  className="w-full py-4 px-6 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] disabled:bg-[#CCCCCC] disabled:cursor-not-allowed transition-colors"
                >
                  {selectedModalSize
                    ? `Tambah ke Keranjang — ${formatIDR(activeProduct.price)}`
                    : 'Stok Habis'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <div className="bg-white w-full max-w-md h-full border-l border-[#111111] flex flex-col justify-between">
            <div className="px-6 py-5 border-b border-[#E2E2E2] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#666666] block">Ringkasan Belanja</span>
                <h3 className="text-base font-semibold tracking-tight text-[#111111]">
                  Tas Belanja (<span className="font-mono tabular-nums">{totalItems}</span>)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 text-[#111111] hover:opacity-60"
                aria-label="Tutup keranjang"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E2E2]">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                  <p className="text-xs text-[#666666] mb-4">Tas belanja Anda masih kosong.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      scrollToCatalog();
                    }}
                    className="px-5 py-3 bg-[#111111] text-white text-xs font-medium"
                  >
                    Mulai Belanja
                  </button>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div key={`${item.productId}-${item.size}`} className="p-5 flex gap-4">
                    <div className="w-20 h-20 bg-[#F3F3F3] border border-[#E2E2E2] shrink-0 overflow-hidden">
                      <ShoeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[#111111] truncate">{item.name}</h4>
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(idx)}
                            className="text-[11px] text-[#666666] hover:text-[#111111] underline shrink-0"
                          >
                            Hapus
                          </button>
                        </div>
                        <span className="text-[11px] text-[#666666] font-mono block mt-0.5">
                          EU {item.size} · {item.sku}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-[#E2E2E2]">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(idx, -1)}
                            className="w-7 h-7 text-xs hover:bg-[#F7F7F7]"
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-xs font-mono tabular-nums font-medium">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(idx, 1)}
                            className="w-7 h-7 text-xs hover:bg-[#F7F7F7]"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs font-semibold font-mono tabular-nums text-[#111111]">
                          {formatIDR(item.price * item.qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#E2E2E2] bg-[#F7F7F7]">
                <div className="flex items-center justify-between text-xs text-[#666666] mb-2">
                  <span>Pilihan Kurir</span>
                  <span>JNE, J&amp;T, SiCepat, Instant</span>
                </div>
                <div className="flex items-center justify-between text-sm font-semibold text-[#111111] mb-5 pt-2 border-t border-[#E2E2E2]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatIDR(subtotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCheckout}
                  className="w-full py-4 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] transition-colors"
                >
                  Lanjut ke Checkout &rarr;
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Enhanced Checkout & Official Receipt Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white border border-[#111111] max-w-6xl w-full overflow-hidden my-auto max-h-[94vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#E2E2E2] bg-[#F7F7F7] flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold text-[#111111]">
                {checkoutReceipt
                  ? 'Konfirmasi Pesanan · Invoice Resmi (Tersinkronisasi ke CRM)'
                  : 'Checkout · Data Pelanggan, Pengiriman & Pembayaran'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCheckoutOpen(false);
                  setCheckoutReceipt(null);
                }}
                className="p-1 text-[#111111]"
                aria-label="Tutup checkout"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutReceipt ? (
              <div className="p-6 sm:p-10 overflow-y-auto">
                <div className="border border-[#111111] p-6 sm:p-8 bg-[#FAFAFA] mb-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E2E2E2]">
                    <div>
                      <span className="px-2.5 py-1 bg-[#111111] text-white text-[10px] font-semibold uppercase tracking-wider inline-block mb-2">
                        Transaksi Aktual Diterima
                      </span>
                      <h3 className="text-2xl font-semibold font-mono tracking-tight text-[#111111]">
                        {checkoutReceipt.id}
                      </h3>
                      <p className="text-xs text-[#666666] mt-1 font-mono tabular-nums">
                        {checkoutReceipt.date}
                      </p>
                    </div>
                    <div className="text-left sm:text-right text-xs">
                      <span className="text-[11px] text-[#666666] block">Penerima &amp; Sumber</span>
                      <strong className="text-[#111111] block">{checkoutReceipt.customerName}</strong>
                      <span className="text-[#666666] block">{checkoutReceipt.customerEmail}</span>
                      <span className="text-[#666666] block">{checkoutReceipt.customerPhone}</span>
                      <span className="text-[11px] text-[#111111] block mt-1">
                        Sumber: <strong>{checkoutReceipt.discoverySource}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="py-4 border-b border-[#E2E2E2] space-y-2.5">
                    {checkoutReceipt.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-medium text-[#111111]">{it.name}</span>
                          <span className="text-[#666666] font-mono">
                            {' '}
                            (EU {it.size}) &times; {it.qty}
                          </span>
                        </div>
                        <span className="font-medium font-mono tabular-nums">
                          {formatIDR(it.price * it.qty)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-xs text-[#666666] space-y-1">
                      <div>
                        Kurir: <strong className="text-[#111111]">{checkoutReceipt.shippingMethod}</strong>{' '}
                        ({checkoutReceipt.shippingEta})
                      </div>
                      <div>
                        Pembayaran: <strong className="text-[#111111]">{checkoutReceipt.paymentMethod}</strong>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-[#666666] block">Total Pembayaran</span>
                      <span className="text-xl font-bold font-mono tabular-nums text-[#111111]">
                        {formatIDR(checkoutReceipt.total)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setCheckoutReceipt(null);
                      onNavigateAdmin();
                    }}
                    className="px-5 py-3 border border-[#111111] text-xs font-medium hover:bg-[#F7F7F7]"
                  >
                    Lihat Data Masuk di Admin CRM &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setCheckoutReceipt(null);
                    }}
                    className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold"
                  >
                    Selesai &amp; Kembali Belanja
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleCheckoutSubmit}
                className="grid grid-cols-1 lg:grid-cols-12 overflow-y-auto"
              >
                {/* Left Column: Customer Info & Attribution */}
                <div className="lg:col-span-6 p-5 sm:p-6 space-y-3.5 border-b lg:border-b-0 lg:border-r border-[#E2E2E2]">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E2E2E2]">
                    <h3 className="text-sm font-semibold text-[#111111]">1. Informasi Pelanggan &amp; Alamat</h3>
                    <span className="text-[11px] text-[#666666]">Wajib diisi</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Nama Lengkap *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Contoh: Raka Adriansyah"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Alamat Email *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="raka@domain.id"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">No. WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+62 812-0000-0000"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Usia (Tahun) *</label>
                      <input
                        type="number"
                        required
                        min={17}
                        max={85}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs font-mono focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Pekerjaan / Aktivitas *</label>
                      <select
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value as OccupationType)}
                        className="w-full border border-[#E2E2E2] bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#111111]"
                      >
                        {OCCUPATION_OPTIONS.map((occ) => (
                          <option key={occ} value={occ}>
                            {occ}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Kota / Kabupaten *</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Jakarta Selatan / Bandung"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Provinsi *</label>
                      <input
                        type="text"
                        required
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        placeholder="DKI Jakarta / Jawa Barat"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">Area Tempat Tinggal</label>
                      <input
                        type="text"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        placeholder="Contoh: Kemang / Dago"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#666666] mb-1">
                        Kampus / Universitas (Opsional)
                      </label>
                      <input
                        type="text"
                        value={campus}
                        onChange={(e) => setCampus(e.target.value)}
                        placeholder="Contoh: UI / ITB / UGM"
                        className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#666666] mb-1">
                      Alamat Pengiriman Lengkap *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, kecamatan, kode pos..."
                      className="w-full border border-[#E2E2E2] focus:border-[#111111] px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#666666] mb-1">
                      Estimasi Anggaran Belanja Sepatu (Daya Beli)
                    </label>
                    <select
                      value={purchasingPower}
                      onChange={(e) =>
                        setPurchasingPower(e.target.value as PurchasingPowerBracket)
                      }
                      className="w-full border border-[#E2E2E2] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#111111]"
                    >
                      {PURCHASING_POWER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Mandatory Attribution Question */}
                  <div className="pt-2 border-t border-[#E2E2E2]">
                    <label className="block text-xs font-semibold text-[#111111] mb-2">
                      Dari mana Anda mengetahui produk Monolith Footwear? *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {DISCOVERY_SOURCES.map((src) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => setDiscoverySource(src)}
                          className={`px-2.5 py-2 text-[11px] border text-center transition-colors whitespace-nowrap ${
                            discoverySource === src
                              ? 'bg-[#111111] text-white border-[#111111] font-semibold'
                              : 'bg-[#F7F7F7] text-[#111111] border-[#E2E2E2] hover:border-[#111111]'
                          }`}
                        >
                          {src}
                        </button>
                      ))}
                    </div>
                    {!discoverySource && (
                      <span className="text-[11px] text-[#666666] block mt-1">
                        Pilih salah satu sumber untuk melanjutkan pesanan.
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Column: Prominent Shipping, Payment & Order Summary */}
                <div className="lg:col-span-6 p-5 sm:p-6 bg-[#F7F7F7] flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    {/* Shipping Method Picker - Immediately Visible */}
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#E2E2E2]">
                        <h3 className="text-sm font-semibold text-[#111111]">
                          2. Metode Pengiriman (Estimasi Biaya &amp; Waktu)
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SHIPPING_OPTIONS.map((opt) => {
                          const active = selectedShippingId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedShippingId(opt.id)}
                              className={`p-2.5 border text-left transition-colors flex flex-col justify-between ${
                                active
                                  ? 'bg-[#111111] text-white border-[#111111]'
                                  : 'bg-white text-[#111111] border-[#E2E2E2] hover:border-[#111111]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 w-full">
                                <span className="text-xs font-semibold truncate">{opt.label}</span>
                                <span className="text-[11px] font-mono tabular-nums shrink-0">
                                  {opt.badge}
                                </span>
                              </div>
                              <span
                                className={`text-[11px] mt-1 ${
                                  active ? 'text-[#D4D4D4]' : 'text-[#666666]'
                                }`}
                              >
                                Estimasi tiba: {opt.eta}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Payment Method Picker - Immediately Visible */}
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#E2E2E2]">
                        <h3 className="text-sm font-semibold text-[#111111]">3. Metode Pembayaran</h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PAYMENT_OPTIONS.map((pay) => {
                          const active = paymentMethod === pay.label;
                          return (
                            <button
                              key={pay.id}
                              type="button"
                              onClick={() => setPaymentMethod(pay.label)}
                              className={`p-2.5 border text-left transition-colors ${
                                active
                                  ? 'bg-[#111111] text-white border-[#111111]'
                                  : 'bg-white text-[#111111] border-[#E2E2E2] hover:border-[#111111]'
                              }`}
                            >
                              <div className="text-xs font-semibold">{pay.group}</div>
                              <div
                                className={`text-[11px] mt-0.5 truncate ${
                                  active ? 'text-[#D4D4D4]' : 'text-[#666666]'
                                }`}
                              >
                                {pay.detail}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Compact Order Summary */}
                    <div className="bg-white border border-[#E2E2E2] p-4">
                      <h4 className="text-xs font-semibold text-[#111111] mb-2.5 pb-2 border-b border-[#E2E2E2]">
                        4. Ringkasan Pesanan ({totalItems} Pasang)
                      </h4>
                      <div className="space-y-2 max-h-32 overflow-y-auto pb-2.5 mb-2.5 border-b border-[#E2E2E2]">
                        {cart.map((item) => (
                          <div key={`${item.productId}-${item.size}`} className="flex justify-between gap-2 text-xs">
                            <span className="text-[#111111]">
                              {item.name}{' '}
                              <span className="text-[#666666] font-mono">
                                (EU {item.size}) &times; {item.qty}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums font-medium">
                              {formatIDR(item.price * item.qty)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-[#666666]">
                          <span>Subtotal Produk</span>
                          <span className="font-mono tabular-nums">{formatIDR(subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-[#666666]">
                          <span>Ongkir ({selectedShipping.label})</span>
                          <span className="font-mono tabular-nums">
                            {shippingCost > 0 ? formatIDR(shippingCost) : 'Gratis'}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm font-bold text-[#111111] pt-2 border-t border-[#E2E2E2]">
                          <span>Total Pembayaran</span>
                          <span className="font-mono tabular-nums">{formatIDR(subtotal + shippingCost)}</span>
                        </div>
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={subscribeNewsletter}
                        onChange={(e) => setSubscribeNewsletter(e.target.checked)}
                        className="accent-[#111111] w-4 h-4"
                      />
                      <span className="text-xs text-[#555555]">
                        Daftarkan email saya ke buletin Email Marketing &amp; akses rilis awal
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={!discoverySource}
                    className="w-full py-4 bg-[#111111] text-white text-xs font-semibold hover:bg-[#2a2a2a] disabled:bg-[#CCCCCC] disabled:cursor-not-allowed transition-colors"
                  >
                    {discoverySource
                      ? `Konfirmasi & Buat Pesanan — ${formatIDR(subtotal + shippingCost)}`
                      : 'Pilih Sumber Mengetahui Produk Terlebih Dahulu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
