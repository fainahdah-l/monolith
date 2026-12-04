import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { CheckoutOrderPayload, Storefront } from './components/Storefront';
import { INITIAL_DATA, SHOE_IMAGES, STORAGE_KEY } from './data/initialData';
import {
  Campaign,
  CartItem,
  CategoryTarget,
  DatabaseState,
  EUSize,
  Order,
  OrderStatus,
  Product,
  ToastMessage,
} from './types';

function loadInitialDatabase(): DatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      if (
        parsed &&
        Array.isArray(parsed.products) &&
        Array.isArray(parsed.orders) &&
        Array.isArray(parsed.campaigns) &&
        Array.isArray(parsed.categoryTargets) &&
        Array.isArray(parsed.channelMetrics)
      ) {
        const fallbackMap: Record<string, string> = {
          'prod-01': SHOE_IMAGES.aeroform,
          'prod-02': SHOE_IMAGES.cloudstride,
          'prod-03': SHOE_IMAGES.court,
          'prod-04': SHOE_IMAGES.veloce,
          'prod-05': SHOE_IMAGES.atelier,
          'prod-06': SHOE_IMAGES.terra,
          'prod-07': SHOE_IMAGES.atelier,
          'prod-08': SHOE_IMAGES.kinetik,
          'prod-09': SHOE_IMAGES.veloce,
          'prod-10': SHOE_IMAGES.movement,
        };
        parsed.products = parsed.products.map((p) => {
          if (!p.image || p.image.includes('unsplash.com')) {
            return { ...p, image: fallbackMap[p.id] || SHOE_IMAGES.aeroform };
          }
          return p;
        });
        return parsed as DatabaseState;
      }
    }
  } catch {
    // Fallback to clean initial data
  }
  const fresh = JSON.parse(JSON.stringify(INITIAL_DATA)) as DatabaseState;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage quota issues
  }
  return fresh;
}

export default function App() {
  const [db, setDb] = useState<DatabaseState>(() => loadInitialDatabase());
  const [route, setRoute] = useState<'storefront' | 'admin'>(() =>
    window.location.hash === '#/admin' ? 'admin' : 'storefront'
  );
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(
    () => sessionStorage.getItem('monolith_admin_auth') === 'true'
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: 'info' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const persistDb = useCallback((nextDb: DatabaseState) => {
    setDb(nextDb);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDb));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(window.location.hash === '#/admin' ? 'admin' : 'storefront');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (target: 'storefront' | 'admin') => {
    setRoute(target);
    window.location.hash = target === 'admin' ? '#/admin' : '#/';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (productId: string, size: EUSize): boolean => {
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) return false;

    const availableStock = Number(prod.stock[size] || 0);
    if (availableStock <= 0) {
      showToast(`Maaf, ukuran EU ${size} sedang habis.`, 'error');
      return false;
    }

    const existing = cart.find((item) => item.productId === productId && item.size === size);
    if (existing) {
      if (existing.qty + 1 > availableStock) {
        showToast(
          `Maksimal stok tersedia untuk EU ${size} adalah ${availableStock} pasang.`,
          'error'
        );
        return false;
      }
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, qty: item.qty + 1 }
            : item
        )
      );
    } else {
      setCart((prev) => [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          sku: prod.sku,
          category: prod.category,
          price: prod.price,
          image: prod.image,
          size,
          qty: 1,
        },
      ]);
    }

    showToast(`${prod.name} (EU ${size}) ditambahkan ke keranjang.`);
    return true;
  };

  const handleUpdateCartQty = (index: number, delta: number) => {
    const target = cart[index];
    if (!target) return;
    const prod = db.products.find((p) => p.id === target.productId);
    const maxStock = prod ? Number(prod.stock[target.size] || 0) : 99;
    const nextQty = target.qty + delta;

    if (nextQty <= 0) {
      setCart((prev) => prev.filter((_, idx) => idx !== index));
      return;
    }
    if (nextQty > maxStock) {
      showToast(`Stok tersisa hanya ${maxStock} pasang untuk ukuran ini.`, 'error');
      return;
    }
    setCart((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, qty: nextQty } : item))
    );
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitOrder = (payload: CheckoutOrderPayload): Order | null => {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!payload.fullName.trim() || !cleanEmail || !payload.phone.trim() || !payload.address.trim()) {
      showToast('Mohon lengkapi seluruh kolom pengiriman.', 'error');
      return null;
    }

    for (const item of cart) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (!prod || (prod.stock[item.size] || 0) < item.qty) {
        showToast(`Stok ${item.name} (EU ${item.size}) tidak mencukupi.`, 'error');
        return null;
      }
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    const grandTotal = subtotal + payload.shippingCost;

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);
    const invoiceId = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}-${Math.floor(100 + Math.random() * 899)}`;

    const newOrder: Order = {
      id: invoiceId,
      date: dateStr,
      customerEmail: cleanEmail,
      customerName: payload.fullName.trim(),
      customerPhone: payload.phone.trim(),
      address: `${payload.address.trim()}, ${payload.city.trim()}, ${payload.province.trim()}`,
      city: payload.city.trim(),
      province: payload.province.trim(),
      shippingMethod: payload.shippingMethod,
      shippingCost: payload.shippingCost,
      shippingEta: payload.shippingEta,
      paymentMethod: payload.paymentMethod,
      discoverySource: payload.discoverySource,
      status: 'Diproses',
      items: cart.map((c) => ({
        productId: c.productId,
        name: c.name,
        sku: c.sku,
        category: c.category,
        size: c.size,
        qty: c.qty,
        price: c.price,
      })),
      total: grandTotal,
      dataOrigin: 'actual',
    };

    const nextProducts = db.products.map((prod) => {
      const bought = cart.filter((c) => c.productId === prod.id);
      if (bought.length === 0) return prod;
      const nextStock = { ...prod.stock };
      let addedSold = 0;
      bought.forEach((b) => {
        nextStock[b.size] = Math.max(0, Number(nextStock[b.size] || 0) - b.qty);
        addedSold += b.qty;
      });
      return {
        ...prod,
        stock: nextStock,
        soldCount: Number(prod.soldCount || 0) + addedSold,
      };
    });

    const existingCustIdx = db.customers.findIndex(
      (c) => c.email.toLowerCase() === cleanEmail
    );
    const nextCustomers = [...db.customers];
    if (existingCustIdx > -1) {
      nextCustomers[existingCustIdx] = {
        ...nextCustomers[existingCustIdx],
        name: payload.fullName.trim(),
        phone: payload.phone.trim(),
        city: payload.city.trim() || nextCustomers[existingCustIdx].city,
        province: payload.province.trim() || nextCustomers[existingCustIdx].province,
        area: payload.area.trim() || nextCustomers[existingCustIdx].area,
        campus: payload.campus.trim() || nextCustomers[existingCustIdx].campus,
        age: payload.age,
        occupation: payload.occupation,
        purchasingPower: payload.purchasingPower,
        discoverySource: payload.discoverySource,
        newsletter: payload.subscribeNewsletter || nextCustomers[existingCustIdx].newsletter,
      };
    } else {
      nextCustomers.unshift({
        id: 'CUST-' + String(db.customers.length + 1).padStart(3, '0'),
        name: payload.fullName.trim(),
        email: cleanEmail,
        phone: payload.phone.trim(),
        city: payload.city.trim() || 'Jakarta',
        province: payload.province.trim() || 'DKI Jakarta',
        area: payload.area.trim() || payload.city.trim() || 'Pusat Kota',
        campus: payload.campus.trim() || undefined,
        age: payload.age,
        occupation: payload.occupation,
        purchasingPower: payload.purchasingPower,
        discoverySource: payload.discoverySource,
        newsletter: payload.subscribeNewsletter,
        joinedAt: now.toISOString().slice(0, 10),
        dataOrigin: 'actual',
      });
    }

    const nextSubscribers = [...db.newsletterSubscribers];
    if (
      payload.subscribeNewsletter &&
      !nextSubscribers.some((s) => s.email.toLowerCase() === cleanEmail)
    ) {
      nextSubscribers.unshift({
        email: cleanEmail,
        subscribedAt: now.toISOString().slice(0, 10),
        source: 'Checkout',
      });
    }

    // Update active matching campaigns so campaign metrics reflect live orders
    const boughtCategories = new Set(cart.map((c) => c.category));
    const boughtIds = new Set(cart.map((c) => c.productId));
    const nextCampaigns = db.campaigns.map((cmp) => {
      if (cmp.status !== 'Active') return cmp;
      const matchesProduct = cmp.productIds.some((id) => boughtIds.has(id));
      const matchesCategory =
        cmp.category === 'Semua Kategori' || boughtCategories.has(cmp.category);
      const matchesChannel = cmp.channel === payload.discoverySource;
      if (matchesChannel || matchesProduct || matchesCategory) {
        return {
          ...cmp,
          transactions: cmp.transactions + (matchesChannel || matchesProduct ? 1 : 0),
          revenue: cmp.revenue + (matchesChannel || matchesProduct ? grandTotal : 0),
        };
      }
      return cmp;
    });

    const nextWeekly = db.salesSeries.weekly.map((point, idx) =>
      idx === db.salesSeries.weekly.length - 1
        ? {
            ...point,
            revenue: point.revenue + grandTotal,
            units: point.units + totalItems,
          }
        : point
    );

    const nextMonthly = db.salesSeries.monthly.map((point, idx) =>
      idx === db.salesSeries.monthly.length - 1
        ? {
            ...point,
            revenue: point.revenue + grandTotal,
            units: point.units + totalItems,
          }
        : point
    );

    persistDb({
      ...db,
      products: nextProducts,
      orders: [newOrder, ...db.orders],
      customers: nextCustomers,
      newsletterSubscribers: nextSubscribers,
      campaigns: nextCampaigns,
      salesSeries: {
        weekly: nextWeekly,
        monthly: nextMonthly,
      },
    });

    setCart([]);
    showToast(`Pesanan ${invoiceId} berhasil dibuat & tersinkronisasi ke CRM.`);
    return newOrder;
  };

  const handleSubscribeNewsletter = (rawEmail: string) => {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      showToast('Masukkan alamat email yang valid.', 'error');
      return;
    }

    if (db.newsletterSubscribers.some((s) => s.email.toLowerCase() === email)) {
      showToast('Email Anda sudah terdaftar dalam buletin Email Marketing kami.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const nextCustomers = db.customers.map((c) =>
      c.email.toLowerCase() === email ? { ...c, newsletter: true } : c
    );

    persistDb({
      ...db,
      customers: nextCustomers,
      newsletterSubscribers: [
        { email, subscribedAt: today, source: 'Footer' },
        ...db.newsletterSubscribers,
      ],
    });
    showToast('Terima kasih. Email Anda telah ditambahkan ke daftar Email Marketing CRM.');
  };

  const handleAdminLogin = (email: string, password: string): boolean => {
    if (email.trim() === 'admin@monolith.id' && password.trim() === 'admin123') {
      setIsAdminAuthenticated(true);
      sessionStorage.setItem('monolith_admin_auth', 'true');
      showToast('Selamat datang kembali, Administrator.');
      return true;
    }
    showToast('Kredensial tidak valid. Gunakan akun demo yang tersedia.', 'error');
    return false;
  };

  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false);
    sessionStorage.removeItem('monolith_admin_auth');
    showToast('Anda telah keluar dari Admin CRM.');
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    const nextOrders = db.orders.map((o) =>
      o.id === orderId ? { ...o, status: newStatus } : o
    );
    persistDb({ ...db, orders: nextOrders });
    showToast(`Status pesanan ${orderId} diperbarui menjadi "${newStatus}".`);
  };

  const handleSaveProduct = (mode: 'create' | 'edit', product: Product) => {
    if (mode === 'create') {
      persistDb({ ...db, products: [product, ...db.products] });
      showToast(`Produk baru "${product.name}" berhasil ditambahkan ke katalog.`);
    } else {
      const nextProducts = db.products.map((p) => (p.id === product.id ? product : p));
      persistDb({ ...db, products: nextProducts });
      showToast(`Perubahan stok & detail "${product.name}" disimpan.`);
    }
  };

  const handleSaveCampaign = (mode: 'create' | 'edit', campaign: Campaign) => {
    if (mode === 'create') {
      persistDb({ ...db, campaigns: [campaign, ...db.campaigns] });
      showToast(`Campaign "${campaign.name}" berhasil dibuat.`);
    } else {
      const nextCampaigns = db.campaigns.map((c) => (c.id === campaign.id ? campaign : c));
      persistDb({ ...db, campaigns: nextCampaigns });
      showToast(`Campaign "${campaign.name}" berhasil diperbarui.`);
    }
  };

  const handleUpdateCategoryTargets = (targets: CategoryTarget[]) => {
    persistDb({ ...db, categoryTargets: targets });
    showToast('Target penjualan per kategori berhasil diperbarui.');
  };

  const handleUpdateChannelBudget = (channelId: string, budgetAllocation: number) => {
    const nextChannels = db.channelMetrics.map((ch) =>
      ch.id === channelId ? { ...ch, budgetAllocation } : ch
    );
    persistDb({ ...db, channelMetrics: nextChannels });
  };

  const handleResetDemo = () => {
    const fresh = JSON.parse(JSON.stringify(INITIAL_DATA)) as DatabaseState;
    persistDb(fresh);
    setCart([]);
    showToast('Seluruh data demo & CRM berhasil dikembalikan ke pengaturan awal.');
  };

  return (
    <>
      {route === 'admin' ? (
        <AdminDashboard
          db={db}
          isAuthenticated={isAdminAuthenticated}
          onLogin={handleAdminLogin}
          onLogout={handleAdminLogout}
          onNavigateStorefront={() => navigateTo('storefront')}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onSaveProduct={handleSaveProduct}
          onSaveCampaign={handleSaveCampaign}
          onUpdateCategoryTargets={handleUpdateCategoryTargets}
          onUpdateChannelBudget={handleUpdateChannelBudget}
          onResetDemo={handleResetDemo}
          onExportSuccess={(msg) => showToast(msg)}
        />
      ) : (
        <Storefront
          products={db.products}
          cart={cart}
          onNavigateAdmin={() => navigateTo('admin')}
          onAddToCart={handleAddToCart}
          onUpdateCartQty={handleUpdateCartQty}
          onRemoveCartItem={handleRemoveCartItem}
          onSubmitOrder={handleSubmitOrder}
          onSubscribeNewsletter={handleSubscribeNewsletter}
        />
      )}

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3.5 shadow-xl flex items-center justify-between gap-3 text-xs pointer-events-auto border ${
              toast.type === 'error'
                ? 'bg-[#111111] text-white border-red-500/70'
                : 'bg-[#111111] text-white border-[#333333]'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-[#999999] hover:text-white shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
