import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Database,
  Download,
  Edit3,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  Trash2,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { authFetch, logOut, signInWithEmail, signInWithGoogle } from '../lib/firebase.ts';
import type { FoodCategory } from '../data/menuCatalog.ts';
import type {
  AppSettings,
  ContactMessageRecord,
  MenuItem,
  OrderRecord,
  TiffinScheduleItem,
  UserProfile,
} from '../types/food.ts';
import { formatOrderDate, formatPrice } from '../utils/format.ts';

interface StoragePageProps {
  firebaseUser: User | null;
  onGoToSignIn: () => void;
  onBackToStore?: () => void;
  onDataChanged: () => Promise<void>;
}

interface StorageOverview {
  menuItems: MenuItem[];
  orders: OrderRecord[];
  contactMessages: ContactMessageRecord[];
  users: UserProfile[];
  tiffinSchedule: TiffinScheduleItem[];
  settings: AppSettings;
}

type StorageTab = 'menu' | 'settings' | 'schedule' | 'orders' | 'data';

const IMAGE_KEY_OPTIONS = [
  { value: 'pizza', label: 'Classic Pizza' },
  { value: 'pizza-veg', label: 'Veg / Paneer Pizza' },
  { value: 'pizza-corn', label: 'Golden Corn Pizza' },
  { value: 'pizza-pepperoni', label: 'Spicy / Tandoori Pizza' },
  { value: 'burger', label: 'Cheese Veg Burger' },
  { value: 'tiffin-daily', label: 'Daily ₹75 Tiffin' },
  { value: 'tiffin-thali', label: 'Special Thali / Monthly Plan' },
  { value: 'tiffin-weekly', label: 'Weekly / Dinner Tiffin' },
];

const ORDER_STATUSES = [
  'Confirmed — Kitchen Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

function paiseToRupeesInput(paise?: number | null): string {
  if (paise == null || !Number.isFinite(paise)) return '';
  return String(Math.round(paise / 100));
}

function rupeesInputToPaise(val: string): number | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function StoragePage({
  firebaseUser,
  onGoToSignIn,
  onBackToStore,
  onDataChanged,
}: StoragePageProps) {
  const [activeTab, setActiveTab] = useState<StorageTab>('menu');
  const [overview, setOverview] = useState<StorageOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Inline owner login state
  const [loginEmail, setLoginEmail] = useState('brijranivema9@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Confirm delete state (avoids window.confirm)
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<number | null>(null);
  const [confirmDeleteScheduleId, setConfirmDeleteScheduleId] = useState<number | null>(null);
  const [confirmDeleteContactId, setConfirmDeleteContactId] = useState<number | null>(null);

  // Menu form state
  const [editingMenuId, setEditingMenuId] = useState<number | null>(null);
  const [menuName, setMenuName] = useState('');
  const [menuCategory, setMenuCategory] = useState<FoodCategory>('Pizza');
  const [menuDescription, setMenuDescription] = useState('');
  const [menuPriceRupees, setMenuPriceRupees] = useState('150');
  const [menuSmallRupees, setMenuSmallRupees] = useState('120');
  const [menuMediumRupees, setMenuMediumRupees] = useState('180');
  const [menuLargeRupees, setMenuLargeRupees] = useState('320');
  const [menuDietaryTag, setMenuDietaryTag] = useState('Pure Veg');
  const [menuImageKey, setMenuImageKey] = useState('pizza');
  const [menuPrepMinutes, setMenuPrepMinutes] = useState('20');
  const [menuFeatured, setMenuFeatured] = useState(false);
  const [menuPopular, setMenuPopular] = useState(false);
  const [menuFilter, setMenuFilter] = useState<'All' | FoodCategory>('All');

  // Settings form state
  const [storeName, setStoreName] = useState('');
  const [heroKicker, setHeroKicker] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [deliveryPhone1, setDeliveryPhone1] = useState('');
  const [deliveryPhone2, setDeliveryPhone2] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('8859372767');
  const [upiId, setUpiId] = useState('');
  const [freeThresholdRupees, setFreeThresholdRupees] = useState('499');
  const [deliveryFeeRupees, setDeliveryFeeRupees] = useState('49');
  const [taxRatePercent, setTaxRatePercent] = useState('5');

  // Schedule form state
  const [editingScheduleId, setEditingScheduleId] = useState<number | null>(null);
  const [schedDay, setSchedDay] = useState('');
  const [schedLunch, setSchedLunch] = useState('');
  const [schedDinner, setSchedDinner] = useState('');
  const [schedOrder, setSchedOrder] = useState('7');

  const syncSettingsInputs = (s: AppSettings) => {
    setStoreName(s.storeName);
    setHeroKicker(s.heroKicker);
    setHeroTitle(s.heroTitle);
    setHeroSubtitle(s.heroSubtitle);
    setContactEmail(s.contactEmail);
    setDeliveryPhone1(s.deliveryPhone1);
    setDeliveryPhone2(s.deliveryPhone2);
    setPaymentPhone(s.paymentPhone || '8859372767');
    setUpiId(s.upiId || '');
    setFreeThresholdRupees(String(Math.round(s.freeDeliveryThresholdPaise / 100)));
    setDeliveryFeeRupees(String(Math.round(s.deliveryFeePaise / 100)));
    setTaxRatePercent(String(s.taxRatePercent));
  };

  const loadOverview = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    setError(null);
    setForbiddenMessage(null);

    try {
      const res = await authFetch('/api/storage/overview');
      const data = await res.json();
      if (res.status === 403) {
        setForbiddenMessage(data.error || 'Owner admin permission is required to open Storage.');
        setOverview(null);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Could not load storage overview.');
      }
      setOverview(data);
      if (data.settings) {
        syncSettingsInputs(data.settings);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load storage data.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (firebaseUser) {
      loadOverview();
    } else {
      setOverview(null);
      setForbiddenMessage(null);
      setError(null);
    }
  }, [firebaseUser, loadOverview]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setError(null);
    window.setTimeout(() => {
      setNotice((cur) => (cur === msg ? null : cur));
    }, 3500);
  };

  const resetMenuForm = () => {
    setEditingMenuId(null);
    setMenuName('');
    setMenuCategory('Pizza');
    setMenuDescription('');
    setMenuPriceRupees('150');
    setMenuSmallRupees('120');
    setMenuMediumRupees('180');
    setMenuLargeRupees('320');
    setMenuDietaryTag('Pure Veg');
    setMenuImageKey('pizza');
    setMenuPrepMinutes('20');
    setMenuFeatured(false);
    setMenuPopular(false);
  };

  const startEditMenu = (item: MenuItem) => {
    setEditingMenuId(item.id);
    setMenuName(item.name);
    setMenuCategory(item.category);
    setMenuDescription(item.description);
    setMenuPriceRupees(paiseToRupeesInput(item.priceCents) || '90');
    setMenuSmallRupees(paiseToRupeesInput(item.priceSmallPaise));
    setMenuMediumRupees(paiseToRupeesInput(item.priceMediumPaise));
    setMenuLargeRupees(paiseToRupeesInput(item.priceLargePaise));
    setMenuDietaryTag(item.dietaryTag || 'Pure Veg');
    setMenuImageKey(item.imageKey || 'pizza');
    setMenuPrepMinutes(String(item.prepMinutes || 20));
    setMenuFeatured(Boolean(item.isFeatured));
    setMenuPopular(Boolean(item.isPopular));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveMenu = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    setError(null);

    try {
      const isPizza = menuCategory === 'Pizza';
      const basePaise = rupeesInputToPaise(menuPriceRupees);
      const smallPaise = isPizza ? rupeesInputToPaise(menuSmallRupees) : null;
      const mediumPaise = isPizza ? rupeesInputToPaise(menuMediumRupees) : null;
      const largePaise = isPizza ? rupeesInputToPaise(menuLargeRupees) : null;

      const resolvedPrice = smallPaise ?? basePaise;
      if (!resolvedPrice) {
        throw new Error('Please enter a valid price in ₹.');
      }

      const payload = {
        name: menuName.trim(),
        category: menuCategory,
        description: menuDescription.trim(),
        priceCents: resolvedPrice,
        priceSmallPaise: smallPaise,
        priceMediumPaise: mediumPaise,
        priceLargePaise: largePaise,
        dietaryTag: menuDietaryTag.trim() || 'Pure Veg',
        imageKey: menuImageKey,
        prepMinutes: Math.max(5, Number(menuPrepMinutes) || 20),
        isFeatured: menuFeatured,
        isPopular: menuPopular,
      };

      const url = editingMenuId ? `/api/storage/menu/${editingMenuId}` : '/api/storage/menu';
      const method = editingMenuId ? 'PATCH' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save menu item.');
      }

      resetMenuForm();
      await Promise.all([loadOverview(), onDataChanged()]);
      showNotice(editingMenuId ? 'Menu item updated and synced live.' : 'New dish added to live menu.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save menu item.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteMenu = async (id: number) => {
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch(`/api/storage/menu/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete item.');
      setConfirmDeleteMenuId(null);
      if (editingMenuId === id) resetMenuForm();
      await Promise.all([loadOverview(), onDataChanged()]);
      showNotice('Menu item removed from database.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete item.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch('/api/storage/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          storeName: storeName.trim(),
          heroKicker: heroKicker.trim(),
          heroTitle: heroTitle.trim(),
          heroSubtitle: heroSubtitle.trim(),
          contactEmail: contactEmail.trim(),
          deliveryPhone1: deliveryPhone1.trim(),
          deliveryPhone2: deliveryPhone2.trim(),
          paymentPhone: paymentPhone.trim() || '8859372767',
          upiId: upiId.trim(),
          freeDeliveryThresholdPaise: Math.max(0, Math.round((Number(freeThresholdRupees) || 0) * 100)),
          deliveryFeePaise: Math.max(0, Math.round((Number(deliveryFeeRupees) || 0) * 100)),
          taxRatePercent: Math.min(30, Math.max(0, Math.round(Number(taxRatePercent) || 0))),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save settings.');
      await Promise.all([loadOverview(), onDataChanged()]);
      showNotice('Web app settings saved and published live.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save app settings.');
    } finally {
      setBusyAction(false);
    }
  };

  const resetScheduleForm = () => {
    setEditingScheduleId(null);
    setSchedDay('');
    setSchedLunch('');
    setSchedDinner('');
    setSchedOrder('7');
  };

  const handleSaveSchedule = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch('/api/storage/tiffin-schedule', {
        method: 'POST',
        body: JSON.stringify({
          id: editingScheduleId ?? undefined,
          day: schedDay.trim(),
          lunch: schedLunch.trim(),
          dinner: schedDinner.trim(),
          sortOrder: Math.round(Number(schedOrder) || 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save tiffin schedule row.');
      resetScheduleForm();
      await Promise.all([loadOverview(), onDataChanged()]);
      showNotice('Tiffin schedule updated.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save schedule.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch(`/api/storage/tiffin-schedule/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not remove schedule day.');
      setConfirmDeleteScheduleId(null);
      await Promise.all([loadOverview(), onDataChanged()]);
      showNotice('Tiffin schedule entry deleted.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to remove schedule entry.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch(`/api/storage/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update order status.');
      await loadOverview();
      showNotice(`Order status updated to "${status}".`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteContact = async (id: number) => {
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch(`/api/storage/contacts/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete message.');
      setConfirmDeleteContactId(null);
      await loadOverview();
      showNotice('Contact message deleted.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete message.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUpdateUserRole = async (userId: number, role: 'admin' | 'customer') => {
    setBusyAction(true);
    setError(null);
    try {
      const res = await authFetch(`/api/storage/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update user role.');
      await loadOverview();
      showNotice(`User role updated to ${role}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update user role.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleExportJson = () => {
    if (!overview) return;
    const blob = new Blob([JSON.stringify(overview, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `swad-ghar-ka-storage-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportHtml = () => {
    if (!overview) return;
    const s = overview.settings;
    const menuRows = overview.menuItems
      .map(
        (m) =>
          `<tr><td><strong>${escapeHtml(m.name)}</strong><br><small>${escapeHtml(m.description)}</small></td><td>${escapeHtml(m.category)}</td><td>${escapeHtml(m.dietaryTag)}</td><td>${
            m.priceSmallPaise != null
              ? `S ${escapeHtml(formatPrice(m.priceSmallPaise))} · M ${escapeHtml(formatPrice(m.priceMediumPaise ?? m.priceSmallPaise))} · L ${escapeHtml(formatPrice(m.priceLargePaise ?? m.priceSmallPaise))}`
              : escapeHtml(formatPrice(m.priceCents))
          }</td></tr>`,
      )
      .join('');

    const schedRows = overview.tiffinSchedule
      .map(
        (row) =>
          `<tr><td><strong>${escapeHtml(row.day)}</strong></td><td>${escapeHtml(row.lunch)}</td><td>${escapeHtml(row.dinner)}</td></tr>`,
      )
      .join('');

    const orderRows = overview.orders
      .map(
        (o) =>
          `<tr><td><strong>${escapeHtml(o.orderNumber)}</strong><br><small>${escapeHtml(formatOrderDate(o.createdAt))}</small></td><td>${escapeHtml(o.customerName)} (${escapeHtml(o.customerPhone)})<br><small>${escapeHtml(o.deliveryAddress)}, ${escapeHtml(o.city)} ${escapeHtml(o.postalCode)}</small></td><td>${o.items
            .map((i) => `${escapeHtml(i.quantity)}x ${escapeHtml(i.itemName)}`)
            .join(', ')}</td><td>${escapeHtml(formatPrice(o.totalCents))}</td><td>${escapeHtml(o.status)}</td></tr>`,
      )
      .join('');

    const msgRows = overview.contactMessages
      .map(
        (c) =>
          `<tr><td>${escapeHtml(c.name)}<br><small>${escapeHtml(c.email)} ${escapeHtml(c.phone)}</small></td><td>${escapeHtml(c.subject)}</td><td>${escapeHtml(c.message)}</td></tr>`,
      )
      .join('');

    const userRows = overview.users
      .map(
        (u) =>
          `<tr><td>${escapeHtml(u.fullName || 'Customer')}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.phone)}</td><td>${escapeHtml(u.role)}</td></tr>`,
      )
      .join('');

    const htmlDocument = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(s.storeName)} — Complete HTML Data Storage</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #FCF9F5; color: #2C1810; line-height: 1.5; }
  .wrap { max-width: 1080px; margin: 32px auto; padding: 0 20px 60px; }
  .hero { background: #2C1810; color: #fff; border-radius: 20px; padding: 24px 28px; margin-bottom: 24px; }
  .hero h1 { margin: 0 0 8px; font-size: 1.8rem; }
  .hero p { margin: 4px 0; color: #E5D7C8; font-size: 0.92rem; }
  h2 { margin: 28px 0 10px; font-size: 1.2rem; color: #2C1810; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #EFE6DD; border-radius: 14px; overflow: hidden; font-size: 0.88rem; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #EFE6DD; vertical-align: top; }
  th { background: #FFF7ED; color: #EA580C; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>${escapeHtml(s.storeName)} — All Stored Data (HTML Archive)</h1>
      <p><strong>Hero Title:</strong> ${escapeHtml(s.heroTitle)}</p>
      <p><strong>Contact Email:</strong> ${escapeHtml(s.contactEmail)} · <strong>Delivery Phones:</strong> ${escapeHtml(s.deliveryPhone1)}, ${escapeHtml(s.deliveryPhone2)} · <strong>GPay/PhonePe Payment:</strong> ${escapeHtml(s.paymentPhone || '8859372767')}</p>
      <p><strong>Free Delivery Above:</strong> ${escapeHtml(formatPrice(s.freeDeliveryThresholdPaise))} · <strong>Delivery Fee:</strong> ${escapeHtml(formatPrice(s.deliveryFeePaise))} · <strong>GST:</strong> ${escapeHtml(s.taxRatePercent)}%</p>
    </div>

    <h2>1. Menu &amp; Tiffin Plans (${overview.menuItems.length})</h2>
    <table><thead><tr><th>Dish / Plan</th><th>Category</th><th>Tag</th><th>Price</th></tr></thead><tbody>${menuRows}</tbody></table>

    <h2>2. Weekly Tiffin Schedule (${overview.tiffinSchedule.length})</h2>
    <table><thead><tr><th>Day</th><th>Lunch</th><th>Dinner</th></tr></thead><tbody>${schedRows}</tbody></table>

    <h2>3. Orders (${overview.orders.length})</h2>
    <table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>${orderRows || '<tr><td colspan="5">No orders stored.</td></tr>'}</tbody></table>

    <h2>4. Contact Messages (${overview.contactMessages.length})</h2>
    <table><thead><tr><th>Sender</th><th>Subject</th><th>Message</th></tr></thead><tbody>${msgRows || '<tr><td colspan="3">No messages stored.</td></tr>'}</tbody></table>

    <h2>5. Registered Accounts (${overview.users.length})</h2>
    <table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead><tbody>${userRows || '<tr><td colspan="4">No users stored.</td></tr>'}</tbody></table>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlDocument], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `swad-ghar-ka-all-data-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleOwnerEmailSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      await signInWithEmail(loginEmail.trim(), loginPassword);
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 pt-12">
        <div className="rounded-3xl bg-white border border-[#EFE6DD] p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF7ED] text-[#EA580C] inline-flex items-center justify-center mb-1">
              <Lock className="w-7 h-7" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
              Private Owner Portal
            </p>
            <h1 className="text-2xl font-extrabold text-[#2C1810]">
              Swad Ghar Ka Admin
            </h1>
            <p className="text-sm text-[#5C4033]">
              Restricted exclusively to <strong>brijranivema9@gmail.com</strong>.
            </p>
          </div>

          {loginError && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs text-[#991B1B]">
              {loginError}
            </div>
          )}

          <button
            type="button"
            disabled={loginBusy}
            onClick={() => signInWithGoogle()}
            className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Continue with Google
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EFE6DD]" />
            <span className="text-xs text-[#785A4A]">or email &amp; password</span>
            <div className="h-px flex-1 bg-[#EFE6DD]" />
          </div>

          <form onSubmit={handleOwnerEmailSignIn} className="space-y-3">
            <div>
              <label htmlFor="adm-email" className="block text-xs font-bold text-[#2C1810] mb-1">
                Owner Email
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="block text-xs font-bold text-[#2C1810] mb-1">
                Password
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full h-10 rounded-xl bg-[#2C1810] hover:bg-[#43261A] text-white text-sm font-semibold cursor-pointer"
            >
              {loginBusy ? 'Signing in...' : 'Sign In to Owner Portal'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#EFE6DD] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onBackToStore || onGoToSignIn}
              className="inline-flex items-center gap-1.5 font-semibold text-[#5C4033] hover:text-[#2C1810] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !overview) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 space-y-4">
        <div className="h-24 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse" />
        <div className="h-96 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse" />
      </div>
    );
  }

  if (forbiddenMessage) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-12">
        <div className="rounded-3xl bg-[#FEF2F2] border border-[#FECACA] p-8 sm:p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-white text-[#DC2626] inline-flex items-center justify-center border border-[#FECACA]">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#2C1810]">Owner Access Only</h1>
          <p className="text-sm text-[#7F1D1D] leading-relaxed">{forbiddenMessage}</p>
          <p className="text-xs text-[#5C4033]">
            Signed in as <strong>{firebaseUser.email}</strong>. Only{' '}
            <strong>brijranivema9@gmail.com</strong> can access this page.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => logOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2C1810] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch Account</span>
            </button>
            {onBackToStore && (
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5D7C8] bg-white text-xs font-semibold text-[#2C1810] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Storefront</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const filteredMenuList = (overview?.menuItems ?? []).filter(
    (item) => menuFilter === 'All' || item.category === menuFilter,
  );

  const tabs: Array<{ id: StorageTab; label: string; icon: typeof UtensilsCrossed }> = [
    { id: 'menu', label: 'Menu & Tiffins', icon: UtensilsCrossed },
    { id: 'settings', label: 'App Settings', icon: Settings },
    { id: 'schedule', label: 'Tiffin Schedule', icon: CalendarDays },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'data', label: 'Messages & Users', icon: Users },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      {/* Private Owner Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFE6DD]">
        {onBackToStore ? (
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5C4033] hover:text-[#EA580C] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Customer Storefront</span>
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3 text-xs text-[#5C4033]">
          <span>
            Owner: <strong className="text-[#2C1810]">{firebaseUser.email}</strong>
          </span>
          <button
            type="button"
            onClick={() => logOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5D7C8] bg-white hover:bg-[#FEF2F2] hover:text-[#991B1B] font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Header & Summary Metrics */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
            Private Owner Portal · /admin
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#2C1810]">
            Swad Ghar Ka Storage
          </h1>
          <p className="mt-1 text-sm text-[#5C4033]">
            Private control panel for editing your storefront, pizzas, burgers, tiffins, UPI payment details, and orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading || busyAction}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5D7C8] bg-white hover:bg-[#FCF9F5] text-sm font-semibold text-[#2C1810] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportHtml}
            disabled={!overview}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export HTML Data</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={!overview}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2C1810] hover:bg-[#43261A] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#FBBF24]" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#785A4A]">
              <span>Stored Menu &amp; Tiffins</span>
              <Database className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#2C1810] tabular-nums">
              {overview.menuItems.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#785A4A]">
              <span>Saved Orders</span>
              <Package className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#2C1810] tabular-nums">
              {overview.orders.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#785A4A]">
              <span>Contact Messages</span>
              <MessageSquare className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#2C1810] tabular-nums">
              {overview.contactMessages.length}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#785A4A]">
              <span>Registered Accounts</span>
              <Users className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#2C1810] tabular-nums">
              {overview.users.length}
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-sm font-medium text-[#065F46] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm font-medium text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#EFE6DD] pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'bg-[#FCF9F5] text-[#5C4033] border border-[#EFE6DD] hover:border-[#EA580C] hover:text-[#2C1810]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MENU & TIFFINS */}
      {activeTab === 'menu' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Add / Edit Dish Form */}
          <form
            onSubmit={handleSaveMenu}
            className="lg:col-span-5 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6 space-y-4 lg:sticky lg:top-24"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#2C1810]">
                {editingMenuId ? 'Edit Dish / Plan' : 'Add New Dish / Tiffin Plan'}
              </h2>
              {editingMenuId && (
                <button
                  type="button"
                  onClick={resetMenuForm}
                  className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label htmlFor="m-name" className="block text-xs font-bold text-[#2C1810] mb-1">
                Item Name
              </label>
              <input
                id="m-name"
                type="text"
                required
                value={menuName}
                onChange={(e) => setMenuName(e.target.value)}
                placeholder="Paneer Makhani Pizza"
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-cat" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Category
                </label>
                <select
                  id="m-cat"
                  value={menuCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value as FoodCategory;
                    setMenuCategory(nextCat);
                    if (nextCat === 'Burger') setMenuImageKey('burger');
                    else if (nextCat === 'Tiffin') setMenuImageKey('tiffin-thali');
                    else setMenuImageKey('pizza');
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm text-[#2C1810] cursor-pointer"
                >
                  <option value="Pizza">Pizza</option>
                  <option value="Burger">Burger</option>
                  <option value="Tiffin">Tiffin</option>
                </select>
              </div>

              <div>
                <label htmlFor="m-img" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Visual Style
                </label>
                <select
                  id="m-img"
                  value={menuImageKey}
                  onChange={(e) => setMenuImageKey(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm text-[#2C1810] cursor-pointer"
                >
                  {IMAGE_KEY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="m-desc" className="block text-xs font-bold text-[#2C1810] mb-1">
                Description / Toppings
              </label>
              <textarea
                id="m-desc"
                rows={3}
                required
                value={menuDescription}
                onChange={(e) => setMenuDescription(e.target.value)}
                placeholder="Onion, capsicum, paneer, mozzarella cheese..."
                className="w-full p-3 rounded-xl bg-white border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            {menuCategory === 'Pizza' ? (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="m-s" className="block text-xs font-bold text-[#2C1810] mb-1">
                    Small (₹)
                  </label>
                  <input
                    id="m-s"
                    type="number"
                    min="1"
                    required
                    value={menuSmallRupees}
                    onChange={(e) => setMenuSmallRupees(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#E5D7C8] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="m-m" className="block text-xs font-bold text-[#2C1810] mb-1">
                    Medium (₹)
                  </label>
                  <input
                    id="m-m"
                    type="number"
                    min="1"
                    value={menuMediumRupees}
                    onChange={(e) => setMenuMediumRupees(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#E5D7C8] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="m-l" className="block text-xs font-bold text-[#2C1810] mb-1">
                    Large (₹)
                  </label>
                  <input
                    id="m-l"
                    type="number"
                    min="1"
                    value={menuLargeRupees}
                    onChange={(e) => setMenuLargeRupees(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-white border border-[#E5D7C8] text-sm tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="m-price" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Price (₹)
                </label>
                <input
                  id="m-price"
                  type="number"
                  min="1"
                  required
                  value={menuPriceRupees}
                  onChange={(e) => setMenuPriceRupees(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm tabular-nums"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-tag" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Label / Tag
                </label>
                <input
                  id="m-tag"
                  type="text"
                  value={menuDietaryTag}
                  onChange={(e) => setMenuDietaryTag(e.target.value)}
                  placeholder="Pure Veg"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm"
                />
              </div>
              <div>
                <label htmlFor="m-prep" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Prep Minutes
                </label>
                <input
                  id="m-prep"
                  type="number"
                  min="5"
                  value={menuPrepMinutes}
                  onChange={(e) => setMenuPrepMinutes(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-1 text-xs font-semibold text-[#2C1810]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={menuFeatured}
                  onChange={(e) => setMenuFeatured(e.target.checked)}
                  className="accent-[#EA580C] w-4 h-4"
                />
                <span>Featured on Home</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={menuPopular}
                  onChange={(e) => setMenuPopular(e.target.checked)}
                  className="accent-[#EA580C] w-4 h-4"
                />
                <span>Popular Dish</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busyAction}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingMenuId ? 'Save Changes' : 'Add to Live Menu'}</span>
            </button>
          </form>

          {/* Existing Items List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#2C1810]">
                Stored Catalog ({filteredMenuList.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Pizza', 'Burger', 'Tiffin'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setMenuFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      menuFilter === cat
                        ? 'bg-[#2C1810] text-white'
                        : 'bg-[#FCF9F5] border border-[#EFE6DD] text-[#5C4033] hover:border-[#EA580C]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredMenuList.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#EFE6DD] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#EA580C]">
                      <span>{item.category}</span>
                      <span>·</span>
                      <span className="text-[#785A4A]">{item.dietaryTag}</span>
                      {item.isFeatured && (
                        <>
                          <span>·</span>
                          <span className="text-[#B45309]">Featured</span>
                        </>
                      )}
                    </div>
                    <div className="text-base font-bold text-[#2C1810]">{item.name}</div>
                    <div className="text-xs text-[#5C4033] line-clamp-2">{item.description}</div>
                    <div className="text-xs font-bold text-[#2C1810] tabular-nums pt-0.5">
                      {item.priceSmallPaise != null
                        ? `S ${formatPrice(item.priceSmallPaise)} · M ${formatPrice(item.priceMediumPaise ?? item.priceSmallPaise)} · L ${formatPrice(item.priceLargePaise ?? item.priceSmallPaise)}`
                        : formatPrice(item.priceCents)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditMenu(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5D7C8] hover:border-[#EA580C] text-xs font-semibold text-[#2C1810] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteMenuId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteMenu(item.id)}
                          disabled={busyAction}
                          className="px-3 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMenuId(null)}
                          className="px-2.5 py-2 rounded-xl border border-[#E5D7C8] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMenuId(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APP SETTINGS */}
      {activeTab === 'settings' && overview && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white border border-[#EFE6DD] p-6 sm:p-8 space-y-6 max-w-3xl"
        >
          <div>
            <h2 className="text-xl font-bold text-[#2C1810]">Storefront &amp; Delivery Settings</h2>
            <p className="mt-1 text-sm text-[#5C4033]">
              Changes saved here immediately update the Home hero banner, Navbar, Footer, Contact details, and Checkout calculations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-name" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Store / Brand Name
              </label>
              <input
                id="s-name"
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810]"
              />
            </div>

            <div>
              <label htmlFor="s-email" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Contact Email
              </label>
              <input
                id="s-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="s-kicker" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
              Hero Top Label
            </label>
            <input
              id="s-kicker"
              type="text"
              value={heroKicker}
              onChange={(e) => setHeroKicker(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810]"
            />
          </div>

          <div>
            <label htmlFor="s-title" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
              Home Hero Heading
            </label>
            <input
              id="s-title"
              type="text"
              required
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810]"
            />
          </div>

          <div>
            <label htmlFor="s-sub" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
              Home Hero Subtitle
            </label>
            <textarea
              id="s-sub"
              rows={3}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-p1" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Delivery Number 1
              </label>
              <input
                id="s-p1"
                type="tel"
                required
                value={deliveryPhone1}
                onChange={(e) => setDeliveryPhone1(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="s-p2" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Delivery Number 2
              </label>
              <input
                id="s-p2"
                type="tel"
                value={deliveryPhone2}
                onChange={(e) => setDeliveryPhone2(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-pay-phone" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                GPay / PhonePe Payment Number
              </label>
              <input
                id="s-pay-phone"
                type="tel"
                required
                value={paymentPhone}
                onChange={(e) => setPaymentPhone(e.target.value)}
                placeholder="8859372767"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="s-upi-id" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                UPI ID (Optional, for direct app launch)
              </label>
              <input
                id="s-upi-id"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="8859372767@ybl or name@okaxis"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="s-free" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Free Delivery Above (₹)
              </label>
              <input
                id="s-free"
                type="number"
                min="0"
                value={freeThresholdRupees}
                onChange={(e) => setFreeThresholdRupees(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="s-fee" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Delivery Fee (₹)
              </label>
              <input
                id="s-fee"
                type="number"
                min="0"
                value={deliveryFeeRupees}
                onChange={(e) => setDeliveryFeeRupees(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="s-tax" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                GST (%)
              </label>
              <input
                id="s-tax"
                type="number"
                min="0"
                max="30"
                value={taxRatePercent}
                onChange={(e) => setTaxRatePercent(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busyAction}
            className="px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {busyAction ? 'Saving...' : 'Save App Settings'}
          </button>
        </form>
      )}

      {/* TAB 3: TIFFIN SCHEDULE */}
      {activeTab === 'schedule' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveSchedule}
            className="lg:col-span-5 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#2C1810]">
                {editingScheduleId ? 'Edit Schedule Day' : 'Add / Update Tiffin Day'}
              </h2>
              {editingScheduleId && (
                <button
                  type="button"
                  onClick={resetScheduleForm}
                  className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label htmlFor="t-day" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Day Label
                </label>
                <input
                  id="t-day"
                  type="text"
                  required
                  value={schedDay}
                  onChange={(e) => setSchedDay(e.target.value)}
                  placeholder="Sunday Special"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm"
                />
              </div>
              <div>
                <label htmlFor="t-order" className="block text-xs font-bold text-[#2C1810] mb-1">
                  Order
                </label>
                <input
                  id="t-order"
                  type="number"
                  value={schedOrder}
                  onChange={(e) => setSchedOrder(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5D7C8] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="t-lunch" className="block text-xs font-bold text-[#2C1810] mb-1">
                Lunch Menu
              </label>
              <textarea
                id="t-lunch"
                rows={2}
                required
                value={schedLunch}
                onChange={(e) => setSchedLunch(e.target.value)}
                placeholder="Dal Tadka, Aloo Gobhi, 4 Roti + Rice, Salad"
                className="w-full p-3 rounded-xl bg-white border border-[#E5D7C8] text-sm"
              />
            </div>

            <div>
              <label htmlFor="t-dinner" className="block text-xs font-bold text-[#2C1810] mb-1">
                Dinner Menu
              </label>
              <textarea
                id="t-dinner"
                rows={2}
                required
                value={schedDinner}
                onChange={(e) => setSchedDinner(e.target.value)}
                placeholder="Kadhi Pakoda, Rasgulla, 4 Roti + Mix Veg"
                className="w-full p-3 rounded-xl bg-white border border-[#E5D7C8] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busyAction}
              className="w-full py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {editingScheduleId ? 'Update Schedule Day' : 'Save Schedule Day'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {overview.tiffinSchedule.map((row) => (
              <div
                key={row.id ?? row.day}
                className="rounded-2xl bg-white border border-[#EFE6DD] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <div className="font-bold text-[#2C1810]">
                    {row.day}{' '}
                    <span className="text-xs font-normal text-[#785A4A] tabular-nums">
                      (#{row.sortOrder})
                    </span>
                  </div>
                  <div className="text-[#5C4033]">
                    <strong className="text-[#EA580C]">Lunch:</strong> {row.lunch}
                  </div>
                  <div className="text-[#5C4033]">
                    <strong className="text-[#2C1810]">Dinner:</strong> {row.dinner}
                  </div>
                </div>

                {row.id != null && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingScheduleId(row.id ?? null);
                        setSchedDay(row.day);
                        setSchedLunch(row.lunch);
                        setSchedDinner(row.dinner);
                        setSchedOrder(String(row.sortOrder));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5D7C8] text-xs font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteScheduleId === row.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteSchedule(row.id!)}
                          className="px-2.5 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteScheduleId(null)}
                          className="px-2.5 py-2 rounded-xl border border-[#E5D7C8] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteScheduleId(row.id!)}
                        aria-label={`Delete ${row.day}`}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS */}
      {activeTab === 'orders' && overview && (
        <div className="space-y-4">
          {overview.orders.length === 0 ? (
            <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-10 text-center text-sm text-[#5C4033]">
              No customer orders have been placed yet.
            </div>
          ) : (
            overview.orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-[#EFE6DD] p-5 space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#785A4A]">
                      <span className="font-bold text-[#2C1810] tabular-nums">{order.orderNumber}</span>
                      <span>·</span>
                      <span>{formatOrderDate(order.createdAt)}</span>
                      <span>·</span>
                      <span>{order.paymentMethod}</span>
                      {order.upiTransactionId && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-[#EA580C] tabular-nums">
                            UTR: {order.upiTransactionId}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-1 text-base font-bold text-[#2C1810]">
                      {order.customerName} ·{' '}
                      <span className="tabular-nums text-[#EA580C]">{order.customerPhone}</span>
                    </div>
                    <div className="text-xs text-[#5C4033]">
                      {order.deliveryAddress}, {order.city} {order.postalCode} · {order.customerEmail}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-xl font-extrabold text-[#2C1810] tabular-nums">
                      {formatPrice(order.totalCents)}
                    </div>
                    <select
                      value={order.status}
                      disabled={busyAction}
                      onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                      aria-label={`Order status for ${order.orderNumber}`}
                      className="h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-xs font-semibold text-[#2C1810] cursor-pointer"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#F4ECE4] text-xs text-[#5C4033] flex flex-wrap gap-x-4 gap-y-1">
                  {order.items.map((line) => (
                    <span key={line.id}>
                      <strong className="tabular-nums">{line.quantity}x</strong> {line.itemName} (
                      {formatPrice(line.unitPriceCents * line.quantity)})
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 5: CONTACT MESSAGES & USERS */}
      {activeTab === 'data' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Messages */}
          <section className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold text-[#2C1810]">
              Contact Messages ({overview.contactMessages.length})
            </h2>
            {overview.contactMessages.length === 0 ? (
              <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-8 text-center text-sm text-[#5C4033]">
                No contact inquiries received yet.
              </div>
            ) : (
              overview.contactMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-2xl bg-white border border-[#EFE6DD] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#2C1810]">{msg.subject}</div>
                      <div className="text-xs text-[#785A4A]">
                        {msg.name} · {msg.email} {msg.phone ? `· ${msg.phone}` : ''}
                      </div>
                    </div>

                    {confirmDeleteContactId === msg.id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(msg.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteContactId(null)}
                          className="px-2 py-1.5 rounded-lg border border-[#E5D7C8] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteContactId(msg.id)}
                        aria-label={`Delete message from ${msg.name}`}
                        className="text-[#DC2626] hover:bg-[#FEF2F2] p-1.5 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[#5C4033] leading-relaxed">{msg.message}</p>
                </div>
              ))
            )}
          </section>

          {/* Registered Users */}
          <section className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold text-[#2C1810]">
              Registered Accounts ({overview.users.length})
            </h2>
            {overview.users.length === 0 ? (
              <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-8 text-center text-sm text-[#5C4033]">
                No accounts synced yet.
              </div>
            ) : (
              overview.users.map((u) => (
                <div
                  key={u.id}
                  className="rounded-2xl bg-white border border-[#EFE6DD] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#2C1810] truncate">
                      {u.fullName || 'Swad Ghar Ka Customer'}
                    </div>
                    <div className="text-xs text-[#5C4033] truncate">{u.email}</div>
                    {u.phone && (
                      <div className="text-xs text-[#785A4A] tabular-nums">{u.phone}</div>
                    )}
                  </div>

                  <select
                    value={u.role || 'customer'}
                    disabled={busyAction || u.email.toLowerCase() === 'brijranivema9@gmail.com'}
                    onChange={(e) =>
                      handleUpdateUserRole(u.id, e.target.value === 'admin' ? 'admin' : 'customer')
                    }
                    aria-label={`Role for ${u.email}`}
                    className="h-9 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-xs font-semibold text-[#2C1810] disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    <option value="customer">customer</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
