import { getTotalStock } from '../data/initialData';
import {
  ALL_CATEGORIES,
  AgeGroup,
  CategoryTarget,
  CategoryType,
  Customer,
  CustomerClassification,
  DatabaseState,
  Order,
  PerformanceStatus,
  Product,
} from '../types';

export type PeriodFilter = 'all' | '7d' | '30d' | 'actual_only';

const REFERENCE_DATE = new Date('2026-12-03T23:59:59');

export function getAgeGroup(age: number): AgeGroup {
  if (age <= 20) return '17–20 tahun';
  if (age <= 25) return '21–25 tahun';
  if (age <= 30) return '26–30 tahun';
  if (age <= 40) return '31–40 tahun';
  return 'Di atas 40 tahun';
}

export function filterOrdersByPeriod(orders: Order[], period: PeriodFilter): Order[] {
  if (period === 'all') return orders;
  if (period === 'actual_only') return orders.filter((o) => o.dataOrigin === 'actual');
  const days = period === '7d' ? 7 : 30;
  const cutoff = new Date(REFERENCE_DATE);
  cutoff.setDate(cutoff.getDate() - days);
  return orders.filter((o) => {
    const d = new Date(o.date.replace(' ', 'T'));
    return !Number.isNaN(d.getTime()) && d >= cutoff;
  });
}

export interface ProductPerformanceAnalysis {
  product: Product;
  totalStock: number;
  unitsSoldPeriod: number;
  revenuePeriod: number;
  totalSoldAllTime: number;
  totalRevenueAllTime: number;
  sellThroughPct: number;
  status: PerformanceStatus;
  recommendation: string;
  actionPriority: 'Tambah Stok' | 'Siapkan Stok' | 'Pertahankan' | 'Evaluasi & Promo';
}

export function classifyProductPerformance(
  product: Product,
  orders: Order[]
): ProductPerformanceAnalysis {
  const totalStock = getTotalStock(product);
  let unitsSoldPeriod = 0;
  let revenuePeriod = 0;

  orders.forEach((ord) => {
    ord.items.forEach((it) => {
      if (it.productId === product.id) {
        unitsSoldPeriod += Number(it.qty || 0);
        revenuePeriod += Number(it.price || 0) * Number(it.qty || 0);
      }
    });
  });

  const totalSoldAllTime = Number(product.soldCount || 0);
  const totalRevenueAllTime = totalSoldAllTime * product.price;
  const denom = totalSoldAllTime + totalStock;
  const sellThroughPct = denom > 0 ? Math.round((totalSoldAllTime / denom) * 100) : 0;
  const growth = Number(product.demandGrowthPct ?? 0);

  let status: PerformanceStatus = 'Normal';
  if (totalSoldAllTime >= 38) {
    status = 'Best Seller';
  } else if (totalSoldAllTime <= 12 || sellThroughPct < 20 || growth < 0) {
    status = 'Slow Moving';
  } else if (growth >= 22 || totalSoldAllTime >= 25) {
    status = 'Trending';
  }

  let recommendation = 'Pertahankan jumlah produksi sesuai permintaan.';
  let actionPriority: ProductPerformanceAnalysis['actionPriority'] = 'Pertahankan';

  if (status === 'Best Seller') {
    recommendation =
      'Pertimbangkan penambahan produksi batch berikutnya dan amankan safety stock ukuran populer (EU 40–43).';
    actionPriority = 'Tambah Stok';
  } else if (status === 'Trending') {
    recommendation =
      'Pantau lonjakan permintaan mingguan dan siapkan buffer stok agar tidak kehilangan momentum penjualan.';
    actionPriority = 'Siapkan Stok';
  } else if (status === 'Slow Moving') {
    recommendation =
      'Evaluasi produk, jalankan campaign promosi khusus Slow Moving, terapkan bundling/diskon terukur, atau kurangi produksi batch berikutnya.';
    actionPriority = 'Evaluasi & Promo';
  }

  return {
    product,
    totalStock,
    unitsSoldPeriod,
    revenuePeriod,
    totalSoldAllTime,
    totalRevenueAllTime,
    sellThroughPct,
    status,
    recommendation,
    actionPriority,
  };
}

export interface CategoryBreakdownItem {
  category: CategoryType;
  unitsSold: number;
  revenue: number;
  transactions: number;
  sharePct: number;
  topProduct: { name: string; sku: string; units: number } | null;
  lowestProduct: { name: string; sku: string; units: number } | null;
  trendPct: number;
  targetUnits: number;
  targetRevenue: number;
  achievementPct: number;
}

export function computeCategoryBreakdown(
  products: Product[],
  orders: Order[],
  targets: CategoryTarget[]
): CategoryBreakdownItem[] {
  const statsMap = new Map<
    CategoryType,
    { units: number; revenue: number; txIds: Set<string>; prodUnits: Map<string, number> }
  >();

  ALL_CATEGORIES.forEach((cat) => {
    statsMap.set(cat, { units: 0, revenue: 0, txIds: new Set(), prodUnits: new Map() });
  });

  // Map order transactions in period + baseline historical soldCount if full history
  const orderUnitsByProduct = new Map<string, number>();
  orders.forEach((ord) => {
    ord.items.forEach((it) => {
      const cat = it.category || products.find((p) => p.id === it.productId)?.category;
      if (!cat) return;
      const bucket = statsMap.get(cat);
      if (!bucket) return;
      bucket.units += Number(it.qty || 0);
      bucket.revenue += Number(it.price || 0) * Number(it.qty || 0);
      bucket.txIds.add(ord.id);
      bucket.prodUnits.set(
        it.productId,
        (bucket.prodUnits.get(it.productId) || 0) + Number(it.qty || 0)
      );
      orderUnitsByProduct.set(
        it.productId,
        (orderUnitsByProduct.get(it.productId) || 0) + Number(it.qty || 0)
      );
    });
  });

  const totalRevenueAll = Array.from(statsMap.values()).reduce((s, b) => s + b.revenue, 0);

  return ALL_CATEGORIES.map((category) => {
    const bucket = statsMap.get(category)!;
    const catProducts = products.filter((p) => p.category === category);

    const ranked = [...catProducts].sort((a, b) => {
      const aPeriod = bucket.prodUnits.get(a.id) || 0;
      const bPeriod = bucket.prodUnits.get(b.id) || 0;
      if (bPeriod !== aPeriod) return bPeriod - aPeriod;
      return (b.soldCount || 0) - (a.soldCount || 0);
    });

    const top = ranked[0] || null;
    const low = ranked[ranked.length - 1] || null;
    const avgGrowth =
      catProducts.length > 0
        ? Math.round(
            catProducts.reduce((s, p) => s + Number(p.demandGrowthPct ?? 8), 0) / catProducts.length
          )
        : 0;

    const target = targets.find((t) => t.category === category) || {
      category,
      targetUnits: 50,
      targetRevenue: 150000000,
    };

    return {
      category,
      unitsSold: bucket.units,
      revenue: bucket.revenue,
      transactions: bucket.txIds.size,
      sharePct: totalRevenueAll > 0 ? Number(((bucket.revenue / totalRevenueAll) * 100).toFixed(1)) : 0,
      topProduct: top
        ? { name: top.name, sku: top.sku, units: bucket.prodUnits.get(top.id) || 0 }
        : null,
      lowestProduct: low
        ? { name: low.name, sku: low.sku, units: bucket.prodUnits.get(low.id) || 0 }
        : null,
      trendPct: avgGrowth,
      targetUnits: target.targetUnits,
      targetRevenue: target.targetRevenue,
      achievementPct:
        target.targetRevenue > 0
          ? Number(((bucket.revenue / target.targetRevenue) * 100).toFixed(1))
          : 0,
    };
  });
}

export interface StudioSubTypeBreakdown {
  productId: string;
  sku: string;
  name: string;
  studioSubType: string;
  price: number;
  stock: number;
  unitsSoldPeriod: number;
  revenuePeriod: number;
  totalSoldAllTime: number;
  shareWithinStudioPct: number;
  status: PerformanceStatus;
}

export function computeStudioBreakdown(
  products: Product[],
  orders: Order[]
): StudioSubTypeBreakdown[] {
  const studioProducts = products.filter((p) => p.category === 'Studio');
  const rows = studioProducts.map((p) => {
    const perf = classifyProductPerformance(p, orders);
    return {
      productId: p.id,
      sku: p.sku,
      name: p.name,
      studioSubType: p.studioSubType || p.name,
      price: p.price,
      stock: perf.totalStock,
      unitsSoldPeriod: perf.unitsSoldPeriod,
      revenuePeriod: perf.revenuePeriod,
      totalSoldAllTime: perf.totalSoldAllTime,
      shareWithinStudioPct: 0,
      status: perf.status,
    };
  });

  const totalStudioRev = rows.reduce((s, r) => s + r.revenuePeriod, 0);
  return rows.map((r) => ({
    ...r,
    shareWithinStudioPct:
      totalStudioRev > 0 ? Number(((r.revenuePeriod / totalStudioRev) * 100).toFixed(1)) : 0,
  }));
}

export interface EnrichedCustomer {
  customer: Customer;
  orders: Order[];
  totalTransactions: number;
  totalSpent: number;
  favoriteCategory: CategoryType | '-';
  lastProductBought: string;
  lastTransactionDate: string;
  classification: CustomerClassification;
  ageGroup: AgeGroup;
}

export function enrichCustomer(customer: Customer, allOrders: Order[]): EnrichedCustomer {
  const custOrders = allOrders
    .filter((o) => o.customerEmail.toLowerCase() === customer.email.toLowerCase())
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalTransactions = custOrders.length;
  const totalSpent = custOrders.reduce((s, o) => s + Number(o.total || 0), 0);

  const catCounts = new Map<CategoryType, number>();
  custOrders.forEach((o) => {
    o.items.forEach((it) => {
      catCounts.set(it.category, (catCounts.get(it.category) || 0) + it.qty);
    });
  });

  let favoriteCategory: CategoryType | '-' = '-';
  let maxCatCount = 0;
  catCounts.forEach((cnt, cat) => {
    if (cnt > maxCatCount) {
      maxCatCount = cnt;
      favoriteCategory = cat;
    }
  });

  const latestOrder = custOrders[0];
  const lastProductBought = latestOrder?.items?.[0]?.name || 'Belum ada transaksi';
  const lastTransactionDate = latestOrder ? latestOrder.date.slice(0, 10) : customer.joinedAt;

  // Classification logic
  let classification: CustomerClassification = 'New Customer';
  if (latestOrder) {
    const lastDate = new Date(latestOrder.date.replace(' ', 'T'));
    const diffDays = Math.floor(
      (REFERENCE_DATE.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays > 45) {
      classification = 'Inactive Customer';
    } else if (totalTransactions >= 3 || totalSpent >= 7500000) {
      classification = 'Loyal Customer';
    } else if (totalTransactions === 2) {
      classification = 'Returning Customer';
    } else {
      classification = 'New Customer';
    }
  } else {
    classification = 'Inactive Customer';
  }

  return {
    customer,
    orders: custOrders,
    totalTransactions,
    totalSpent,
    favoriteCategory,
    lastProductBought,
    lastTransactionDate,
    classification,
    ageGroup: getAgeGroup(customer.age || 25),
  };
}

export interface ComputedChannelRow {
  id: string;
  channelName: string;
  sourceKey: string;
  reach: number;
  clicks: number;
  visitors: number;
  simulatedTransactions: number;
  actualTransactions: number;
  totalTransactions: number;
  simulatedRevenue: number;
  actualRevenue: number;
  totalRevenue: number;
  conversionRate: number;
  cost: number;
  budgetAllocation: number;
  cac: number;
  roas: number;
}

export function computeChannelPerformance(db: DatabaseState): ComputedChannelRow[] {
  const actualOrders = db.orders.filter((o) => o.dataOrigin === 'actual');

  return db.channelMetrics.map((ch) => {
    const matchedActual = actualOrders.filter((o) => o.discoverySource === ch.sourceKey);
    const actualTransactions = matchedActual.length;
    const actualRevenue = matchedActual.reduce((s, o) => s + Number(o.total || 0), 0);

    const totalTransactions = ch.simulatedTransactions + actualTransactions;
    const totalRevenue = ch.simulatedRevenue + actualRevenue;
    const visitors = ch.visitors + actualTransactions;
    const conversionRate = visitors > 0 ? Number(((totalTransactions / visitors) * 100).toFixed(2)) : 0;
    const cac = totalTransactions > 0 ? Math.round(ch.cost / totalTransactions) : 0;
    const roas = ch.cost > 0 ? Number((totalRevenue / ch.cost).toFixed(2)) : 0;

    return {
      id: ch.id,
      channelName: ch.channelName,
      sourceKey: ch.sourceKey,
      reach: ch.reach,
      clicks: ch.clicks + actualTransactions,
      visitors,
      simulatedTransactions: ch.simulatedTransactions,
      actualTransactions,
      totalTransactions,
      simulatedRevenue: ch.simulatedRevenue,
      actualRevenue,
      totalRevenue,
      conversionRate,
      cost: ch.cost,
      budgetAllocation: ch.budgetAllocation,
      cac,
      roas,
    };
  });
}

export function generateChannelRecommendations(channels: ComputedChannelRow[]): string[] {
  if (channels.length === 0) return [];

  const byCrAsc = [...channels].sort((a, b) => a.conversionRate - b.conversionRate);
  const byCrDesc = [...channels].sort((a, b) => b.conversionRate - a.conversionRate);
  const byRoasDesc = [...channels].sort((a, b) => b.roas - a.roas);
  const byCacAsc = [...channels].filter((c) => c.cac > 0).sort((a, b) => a.cac - b.cac);

  const lowestCr = byCrAsc[0];
  const highestCr = byCrDesc[0];
  const highestRoas = byRoasDesc[0];
  const lowestCac = byCacAsc[0];

  const recs: string[] = [];

  if (lowestCr && highestCr && lowestCr.id !== highestCr.id) {
    recs.push(
      `${lowestCr.channelName} mencatat conversion rate terendah (${lowestCr.conversionRate}% dengan ${lowestCr.totalTransactions} transaksi dari ${lowestCr.visitors.toLocaleString('id-ID')} pengunjung). Evaluasi materi konten/penawaran atau alihkan sebagian anggaran Rp ${(lowestCr.budgetAllocation * 0.25).toLocaleString('id-ID')} ke ${highestCr.channelName} yang memiliki conversion rate tertinggi (${highestCr.conversionRate}%).`
    );
  }

  if (highestRoas) {
    recs.push(
      `${highestRoas.channelName} menghasilkan ROAS tertinggi sebesar ${highestRoas.roas}x (${highestRoas.totalTransactions} transaksi, omzet Rp ${highestRoas.totalRevenue.toLocaleString('id-ID')}). Layak diprioritaskan untuk penambahan porsi anggaran promosi pada kuartal berikutnya.`
    );
  }

  if (lowestCac) {
    recs.push(
      `Biaya akuisisi pelanggan (CAC) paling efisien berada di ${lowestCac.channelName} yaitu Rp ${lowestCac.cac.toLocaleString('id-ID')}/transaksi — optimal untuk kampanye retensi dan peluncuran koleksi Studio atau Slow Moving.`
    );
  }

  return recs;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escaped = rows.map((row) =>
    row
      .map((cell) => {
        const str = String(cell ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      })
      .join(',')
  );
  const csvContent = '\uFEFF' + [headers.join(','), ...escaped].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
