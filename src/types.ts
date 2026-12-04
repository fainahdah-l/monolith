export type CategoryType = 'Lifestyle' | 'Sport' | 'Running' | 'Studio';

export const ALL_CATEGORIES: CategoryType[] = ['Lifestyle', 'Sport', 'Running', 'Studio'];

export type OrderStatus =
  | 'Menunggu Pembayaran'
  | 'Diproses'
  | 'Dikirim'
  | 'Selesai';

export type EUSize = 39 | 40 | 41 | 42 | 43 | 44;

export const EU_SIZES: EUSize[] = [39, 40, 41, 42, 43, 44];

export type DiscoverySource =
  | 'Instagram'
  | 'TikTok'
  | 'Google'
  | 'Email'
  | 'WhatsApp'
  | 'Event'
  | 'Teman/Keluarga'
  | 'Lainnya';

export const DISCOVERY_SOURCES: DiscoverySource[] = [
  'Instagram',
  'TikTok',
  'Google',
  'Email',
  'WhatsApp',
  'Event',
  'Teman/Keluarga',
  'Lainnya',
];

export type OccupationType =
  | 'Mahasiswa'
  | 'Karyawan'
  | 'Entrepreneur'
  | 'Atlet'
  | 'Komunitas Olahraga'
  | 'Profesional';

export const OCCUPATION_OPTIONS: OccupationType[] = [
  'Mahasiswa',
  'Karyawan',
  'Entrepreneur',
  'Atlet',
  'Komunitas Olahraga',
  'Profesional',
];

export type PurchasingPowerBracket =
  | 'Di bawah Rp1.000.000'
  | 'Rp1.000.000–Rp2.000.000'
  | 'Rp2.000.000–Rp3.000.000'
  | 'Di atas Rp3.000.000';

export const PURCHASING_POWER_OPTIONS: PurchasingPowerBracket[] = [
  'Di bawah Rp1.000.000',
  'Rp1.000.000–Rp2.000.000',
  'Rp2.000.000–Rp3.000.000',
  'Di atas Rp3.000.000',
];

export type AgeGroup =
  | '17–20 tahun'
  | '21–25 tahun'
  | '26–30 tahun'
  | '31–40 tahun'
  | 'Di atas 40 tahun';

export type PerformanceStatus = 'Best Seller' | 'Trending' | 'Normal' | 'Slow Moving';

export type CustomerClassification =
  | 'New Customer'
  | 'Returning Customer'
  | 'Loyal Customer'
  | 'Inactive Customer';

export type CampaignStatus = 'Draft' | 'Active' | 'Completed';

export type DataOrigin = 'simulated' | 'actual';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: CategoryType;
  studioSubType?: string;
  price: number;
  badge: string;
  weight: string;
  drop: string;
  upper: string;
  midsole: string;
  colorway: string;
  description: string;
  image: string;
  stock: Record<EUSize, number>;
  soldCount: number;
  demandGrowthPct?: number;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  province: string;
  area: string;
  campus?: string;
  age: number;
  occupation: OccupationType;
  purchasingPower: PurchasingPowerBracket;
  discoverySource: DiscoverySource;
  newsletter: boolean;
  joinedAt: string;
  dataOrigin: DataOrigin;
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
  source: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  category: CategoryType;
  size: EUSize;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  date: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  province: string;
  shippingMethod: string;
  shippingCost: number;
  shippingEta: string;
  paymentMethod: string;
  discoverySource: DiscoverySource;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  dataOrigin: DataOrigin;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  category: CategoryType;
  price: number;
  image: string;
  size: EUSize;
  qty: number;
}

export interface SalesPoint {
  label: string;
  revenue: number;
  units: number;
}

export interface Campaign {
  id: string;
  name: string;
  category: CategoryType | 'Semua Kategori';
  productIds: string[];
  targetAudience: string;
  channel: 'Instagram' | 'TikTok' | 'Google' | 'Email' | 'WhatsApp' | 'Event';
  startDate: string;
  endDate: string;
  targetRevenue: number;
  targetUnits: number;
  budget: number;
  actualSpend: number;
  transactions: number;
  revenue: number;
  conversionRate: number;
  status: CampaignStatus;
  isSlowMovingFocus?: boolean;
  notes?: string;
  dataOrigin: DataOrigin;
}

export interface CategoryTarget {
  category: CategoryType;
  targetUnits: number;
  targetRevenue: number;
}

export interface MarketingChannelMetric {
  id: string;
  channelName:
    | 'Email Marketing'
    | 'Instagram'
    | 'TikTok'
    | 'WhatsApp'
    | 'Google'
    | 'Event / Offline';
  sourceKey: DiscoverySource;
  reach: number;
  clicks: number;
  visitors: number;
  simulatedTransactions: number;
  simulatedRevenue: number;
  cost: number;
  budgetAllocation: number;
}

export interface DatabaseState {
  products: Product[];
  customers: Customer[];
  newsletterSubscribers: NewsletterSubscriber[];
  orders: Order[];
  campaigns: Campaign[];
  categoryTargets: CategoryTarget[];
  channelMetrics: MarketingChannelMetric[];
  salesSeries: {
    weekly: SalesPoint[];
    monthly: SalesPoint[];
  };
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'error';
}
