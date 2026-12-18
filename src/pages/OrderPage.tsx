import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DELIVERY_FEE_PAISE,
  DELIVERY_PHONES,
  FREE_DELIVERY_THRESHOLD_PAISE,
  TAX_RATE,
} from '../data/menuCatalog.ts';
import { optionalAuthFetch } from '../lib/firebase.ts';
import type { AppSettings, CartEntry, OrderRecord, UserProfile } from '../types/food.ts';
import { formatOrderDate, formatPrice } from '../utils/format.ts';

interface OrderPageProps {
  entries: CartEntry[];
  firebaseUser: User | null;
  profile: UserProfile | null;
  onUpdateQty: (slug: string, delta: number) => void;
  onRemoveItem: (slug: string) => void;
  onClearCart: () => void;
  onBrowseMenu: () => void;
  onGoToAccount: () => void;
  settings?: AppSettings | null;
}

type PaymentMethod = 'GPay' | 'PhonePe' | 'Cash on Delivery';

export function OrderPage({
  entries,
  firebaseUser,
  profile,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onBrowseMenu,
  onGoToAccount,
  settings,
}: OrderPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GPay');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [copiedKey, setCopiedKey] = useState<'phone' | 'upi' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.fullName || firebaseUser?.displayName || '');
      setCustomerEmail((prev) => prev || profile.email || firebaseUser?.email || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
      setDeliveryAddress((prev) => prev || profile.address || '');
      setCity((prev) => prev || profile.city || '');
      setPostalCode((prev) => prev || profile.postalCode || '');
    } else if (firebaseUser) {
      setCustomerName((prev) => prev || firebaseUser.displayName || '');
      setCustomerEmail((prev) => prev || firebaseUser.email || '');
    }
  }, [profile, firebaseUser]);

  const subtotalCents = entries.reduce(
    (sum, entry) => sum + entry.unitPricePaise * entry.quantity,
    0,
  );
  const freeThreshold = settings?.freeDeliveryThresholdPaise ?? FREE_DELIVERY_THRESHOLD_PAISE;
  const deliveryFeeBase = settings?.deliveryFeePaise ?? DELIVERY_FEE_PAISE;
  const taxRatePercent = settings?.taxRatePercent ?? Math.round(TAX_RATE * 100);
  const deliveryPhones = [
    settings?.deliveryPhone1 || DELIVERY_PHONES[0],
    settings?.deliveryPhone2 || DELIVERY_PHONES[1],
  ].filter(Boolean);
  const paymentPhone = settings?.paymentPhone || '8859372767';
  const configuredUpiId = settings?.upiId?.trim() || '';
  const deliveryFeeCents =
    entries.length === 0 ? 0 : subtotalCents >= freeThreshold ? 0 : deliveryFeeBase;
  const taxCents = Math.round(subtotalCents * (taxRatePercent / 100));
  const totalCents = subtotalCents + deliveryFeeCents + taxCents;

  const buildUpiDeepLink = (amountCents: number, note: string) => {
    if (!configuredUpiId) return null;
    const params = new URLSearchParams({
      pa: configuredUpiId,
      pn: settings?.storeName || 'Swad Ghar Ka',
      am: (amountCents / 100).toFixed(2),
      cu: 'INR',
      tn: note,
    });
    return `upi://pay?${params.toString()}`;
  };

  const handleCopyText = async (value: string, key: 'phone' | 'upi') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 2200);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (entries.length === 0) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await optionalAuthFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          city,
          postalCode,
          deliveryNotes,
          paymentMethod,
          upiTransactionId:
            paymentMethod === 'GPay' || paymentMethod === 'PhonePe'
              ? upiTransactionId.trim()
              : '',
          items: entries.map((entry) => ({
            slug: entry.cartKey,
            quantity: entry.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not submit your order.');
      }

      setConfirmedOrder(data.order);
      setUpiTransactionId('');
      onClearCart();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14">
        <div className="rounded-3xl bg-white border border-[#EFE6DD] p-8 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#EA580C] inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                Order Confirmation
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#2C1810]">
                Order {confirmedOrder.orderNumber} Confirmed — Kitchen Preparing
              </h1>
              <p className="mt-1 text-sm text-[#5C4033]">
                Placed on {formatOrderDate(confirmedOrder.createdAt)} · Estimated arrival in 25–35 minutes
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-5 text-sm">
            <div>
              <div className="text-xs font-semibold text-[#785A4A]">Delivering To</div>
              <div className="mt-1 font-bold text-[#2C1810]">{confirmedOrder.customerName}</div>
              <div className="text-[#5C4033]">{confirmedOrder.deliveryAddress}</div>
              <div className="text-[#5C4033]">
                {confirmedOrder.city}, {confirmedOrder.postalCode}
              </div>
              <div className="text-[#5C4033] tabular-nums">{confirmedOrder.customerPhone}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#785A4A]">Payment &amp; Status</div>
              <div className="mt-1 font-bold text-[#2C1810]">{confirmedOrder.paymentMethod}</div>
              <div className="text-[#5C4033]">{confirmedOrder.customerEmail}</div>
              {confirmedOrder.upiTransactionId && (
                <div className="text-xs text-[#2C1810] font-semibold mt-0.5 tabular-nums">
                  UPI Ref: {confirmedOrder.upiTransactionId}
                </div>
              )}
              <div className="mt-1 text-xs font-semibold text-[#B45309]">
                {confirmedOrder.status}
              </div>
            </div>
          </div>

          {(confirmedOrder.paymentMethod === 'GPay' ||
            confirmedOrder.paymentMethod === 'PhonePe') && (
            <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                  {confirmedOrder.paymentMethod} Payment Number
                </div>
                <div className="text-sm text-[#2C1810]">
                  Send <strong className="tabular-nums">{formatPrice(confirmedOrder.totalCents)}</strong> on{' '}
                  <strong>{confirmedOrder.paymentMethod}</strong> to{' '}
                  <strong className="tabular-nums text-base">{paymentPhone}</strong>
                </div>
                {configuredUpiId && (
                  <div className="text-xs text-[#5C4033]">
                    UPI ID: <strong>{configuredUpiId}</strong>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyText(paymentPhone, 'phone')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#F59E0B] text-xs font-bold text-[#2C1810] cursor-pointer"
                >
                  {copiedKey === 'phone' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#065F46]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Copy {paymentPhone}</span>
                    </>
                  )}
                </button>

                {configuredUpiId && (
                  <a
                    href={buildUpiDeepLink(confirmedOrder.totalCents, `Order ${confirmedOrder.orderNumber}`) || '#'}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open UPI App</span>
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#2C1810]">Receipt Summary</h2>
            <div className="divide-y divide-[#F4ECE4] border-y border-[#EFE6DD]">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="py-3 flex justify-between text-sm">
                  <span className="text-[#2C1810]">
                    <strong className="tabular-nums">{item.quantity}x</strong> {item.itemName}
                  </span>
                  <span className="tabular-nums font-semibold text-[#2C1810]">
                    {formatPrice(item.unitPriceCents * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-sm pt-2">
              <div className="flex justify-between text-[#5C4033]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(confirmedOrder.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-[#5C4033]">
                <span>Delivery Fee</span>
                <span className="tabular-nums">
                  {confirmedOrder.deliveryFeeCents === 0
                    ? 'Free'
                    : formatPrice(confirmedOrder.deliveryFeeCents)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C4033]">
                <span>GST (5%)</span>
                <span className="tabular-nums">{formatPrice(confirmedOrder.taxCents)}</span>
              </div>
              <div className="pt-2 border-t border-[#EFE6DD] flex justify-between text-lg font-extrabold text-[#2C1810]">
                <span>Total Paid</span>
                <span className="tabular-nums">{formatPrice(confirmedOrder.totalCents)}</span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onBrowseMenu();
              }}
              className="px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Order More Food
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onGoToAccount();
                }}
                className="px-6 py-3 rounded-xl border border-[#2C1810] text-[#2C1810] hover:bg-[#2C1810] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                View Order History
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-14 text-center">
        <div className="rounded-3xl bg-[#FCF9F5] border border-[#EFE6DD] p-12 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF7ED] text-[#EA580C] inline-flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#2C1810]">Your order bag is empty</h1>
          <p className="text-sm text-[#5C4033]">
            Add a few freshly prepared dishes from our menu before checking out.
          </p>
          <button
            type="button"
            onClick={onBrowseMenu}
            className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Menu</span>
          </button>
        </div>
      </div>
    );
  }

  const paymentOptions: Array<{
    id: PaymentMethod;
    label: string;
    detail: string;
    icon: typeof Smartphone;
  }> = [
    {
      id: 'GPay',
      label: 'GPay (Google Pay)',
      detail: `Pay to ${paymentPhone}`,
      icon: Smartphone,
    },
    {
      id: 'PhonePe',
      label: 'PhonePe',
      detail: `Pay to ${paymentPhone}`,
      icon: Smartphone,
    },
    {
      id: 'Cash on Delivery',
      label: 'Cash on Delivery',
      detail: 'Pay at your door',
      icon: Banknote,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
            Checkout
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#2C1810]">
            Complete Your Order
          </h1>
        </div>
        {!firebaseUser && (
          <button
            type="button"
            onClick={onGoToAccount}
            className="text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] cursor-pointer self-start sm:self-auto"
          >
            Sign in to save order to your account
          </button>
        )}
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Customer, Delivery & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {/* Customer Details */}
          <section className="rounded-2xl bg-white border border-[#EFE6DD] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#2C1810]">1. Customer Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ord-name" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                  Full Name
                </label>
                <input
                  id="ord-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label htmlFor="ord-phone" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                  Phone Number
                </label>
                <input
                  id="ord-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ord-email" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Email for Receipt
              </label>
              <input
                id="ord-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </section>

          {/* Delivery Address */}
          <section className="rounded-2xl bg-white border border-[#EFE6DD] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#2C1810]">2. Delivery Address</h2>

            <div>
              <label htmlFor="ord-addr" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Street Address &amp; Apt
              </label>
              <input
                id="ord-addr"
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="742 Evergreen Terrace, Suite 2A"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ord-city" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                  City
                </label>
                <input
                  id="ord-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="San Francisco"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label htmlFor="ord-zip" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                  Postal Code
                </label>
                <input
                  id="ord-zip"
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="94107"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ord-notes" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Delivery Instructions (Optional)
              </label>
              <input
                id="ord-notes"
                type="text"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Ring bell on arrival or leave at reception"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </section>

          {/* Payment Options */}
          <section className="rounded-2xl bg-white border border-[#EFE6DD] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#2C1810]">3. Payment Option</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {paymentOptions.map((option) => {
                const Icon = option.icon;
                const selected = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPaymentMethod(option.id)}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#EA580C] bg-[#FFF7ED] ring-2 ring-[#EA580C]/20'
                        : 'border-[#EFE6DD] bg-[#FCF9F5] hover:border-[#D6C3B8]'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 mb-2 ${
                        selected ? 'text-[#EA580C]' : 'text-[#5C4033]'
                      }`}
                    />
                    <div className="text-sm font-bold text-[#2C1810]">{option.label}</div>
                    <div className="text-xs text-[#785A4A] mt-0.5 tabular-nums">{option.detail}</div>
                  </button>
                );
              })}
            </div>

            {(paymentMethod === 'GPay' || paymentMethod === 'PhonePe') && (
              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                      Pay with {paymentMethod}
                    </div>
                    <div className="mt-1 text-sm text-[#2C1810]">
                      Send <strong className="tabular-nums">{formatPrice(totalCents)}</strong> to mobile number{' '}
                      <strong className="text-lg tabular-nums text-[#2C1810]">{paymentPhone}</strong>
                    </div>
                    {configuredUpiId && (
                      <div className="mt-0.5 text-xs text-[#5C4033]">
                        UPI ID: <strong>{configuredUpiId}</strong>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyText(paymentPhone, 'phone')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#F59E0B] text-xs font-bold text-[#2C1810] cursor-pointer"
                    >
                      {copiedKey === 'phone' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#065F46]" />
                          <span>Number Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>Copy {paymentPhone}</span>
                        </>
                      )}
                    </button>

                    {configuredUpiId && (
                      <a
                        href={buildUpiDeepLink(totalCents, 'Swad Ghar Ka Order') || '#'}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open {paymentMethod}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="ord-utr" className="block text-xs font-bold text-[#2C1810] mb-1">
                    {paymentMethod} Transaction ID / UTR Number (Optional)
                  </label>
                  <input
                    id="ord-utr"
                    type="text"
                    value={upiTransactionId}
                    onChange={(e) => setUpiTransactionId(e.target.value)}
                    placeholder={`Enter 12-digit ${paymentMethod} UPI reference if already paid`}
                    className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] tabular-nums"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Order Summary */}
        <aside className="lg:col-span-5 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-[#2C1810]">Order Summary</h2>

          <div className="divide-y divide-[#EFE6DD]">
            {entries.map(({ cartKey, item, sizeLabel, unitPricePaise, quantity }) => (
              <div key={cartKey} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[#2C1810] truncate">
                    {item.name}
                    {sizeLabel ? ` (${sizeLabel})` : ''}
                  </div>
                  <div className="text-xs text-[#785A4A] tabular-nums">
                    {formatPrice(unitPricePaise)} each
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex items-center rounded-lg border border-[#E5D7C8] bg-white p-0.5">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      onClick={() => onUpdateQty(cartKey, -1)}
                      className="w-6 h-6 inline-flex items-center justify-center rounded hover:bg-[#FCF9F5] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      onClick={() => onUpdateQty(cartKey, 1)}
                      className="w-6 h-6 inline-flex items-center justify-center rounded hover:bg-[#FCF9F5] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <span className="w-16 text-right text-sm font-bold text-[#2C1810] tabular-nums">
                    {formatPrice(unitPricePaise * quantity)}
                  </span>

                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onRemoveItem(cartKey)}
                    className="text-[#785A4A] hover:text-[#DC2626] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#EFE6DD] space-y-2 text-sm">
            <div className="flex justify-between text-[#5C4033]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium">{formatPrice(subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-[#5C4033]">
              <span>Delivery Fee</span>
              <span className="tabular-nums font-medium">
                {deliveryFeeCents === 0 ? 'Free' : formatPrice(deliveryFeeCents)}
              </span>
            </div>
            <div className="flex justify-between text-[#5C4033]">
              <span>GST ({taxRatePercent}%)</span>
              <span className="tabular-nums font-medium">{formatPrice(taxCents)}</span>
            </div>
            <div className="pt-3 border-t border-[#EFE6DD] flex justify-between text-lg font-extrabold text-[#2C1810]">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(totalCents)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-semibold transition-colors shadow-sm cursor-pointer"
          >
            {submitting
              ? 'Placing Order...'
              : `Place Order · ${formatPrice(totalCents)}`}
          </button>

          <p className="text-xs text-center text-[#785A4A] tabular-nums">
            Delivery Helpline: {deliveryPhones.join(' · ')}
          </p>
        </aside>
      </form>
    </div>
  );
}
