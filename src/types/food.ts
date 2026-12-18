import type { FoodCategory } from '../data/menuCatalog.ts';

export type AppPage = 'home' | 'menu' | 'tiffin' | 'storage' | 'order' | 'about' | 'contact' | 'auth';

export type PizzaSize = 'Small' | 'Medium' | 'Large';

export interface MenuItem {
  id: number;
  slug: string;
  name: string;
  category: FoodCategory;
  description: string;
  priceCents: number;
  priceSmallPaise?: number | null;
  priceMediumPaise?: number | null;
  priceLargePaise?: number | null;
  rating: string;
  reviewCount: number;
  prepMinutes: number;
  isFeatured: boolean;
  isPopular: boolean;
  dietaryTag: string;
  imageKey: string;
}

export interface AppSettings {
  id?: number;
  key: string;
  storeName: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  contactEmail: string;
  deliveryPhone1: string;
  deliveryPhone2: string;
  paymentPhone: string;
  upiId: string;
  freeDeliveryThresholdPaise: number;
  deliveryFeePaise: number;
  taxRatePercent: number;
}

export interface TiffinScheduleItem {
  id?: number;
  day: string;
  lunch: string;
  dinner: string;
  sortOrder: number;
}

export interface ContactMessageRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface CartEntry {
  cartKey: string;
  item: MenuItem;
  sizeLabel?: PizzaSize;
  unitPricePaise: number;
  quantity: number;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  role: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  createdAt?: string;
}

export interface OrderLineItem {
  id: number;
  orderId: number;
  menuItemSlug: string;
  itemName: string;
  unitPriceCents: number;
  quantity: number;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
  deliveryNotes: string;
  paymentMethod: string;
  upiTransactionId?: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  taxCents: number;
  totalCents: number;
  status: string;
  createdAt: string;
  items: OrderLineItem[];
}
