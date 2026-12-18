import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  DELIVERY_FEE_PAISE,
  FREE_DELIVERY_THRESHOLD_PAISE,
  TAX_RATE,
} from '../data/menuCatalog.ts';
import type { AppSettings, CartEntry } from '../types/food.ts';
import { formatPrice } from '../utils/format.ts';
import { FoodVisual } from './FoodVisual.tsx';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  entries: CartEntry[];
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onCheckout: () => void;
  onBrowseMenu: () => void;
  settings?: AppSettings | null;
}

export function CartDrawer({
  isOpen,
  onClose,
  entries,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onBrowseMenu,
  settings,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const subtotalCents = entries.reduce(
    (sum, entry) => sum + entry.unitPricePaise * entry.quantity,
    0,
  );
  const freeDeliveryThreshold = settings?.freeDeliveryThresholdPaise ?? FREE_DELIVERY_THRESHOLD_PAISE;
  const deliveryFeeBase = settings?.deliveryFeePaise ?? DELIVERY_FEE_PAISE;
  const taxRatePercent = settings?.taxRatePercent ?? Math.round(TAX_RATE * 100);
  const deliveryFeeCents =
    entries.length === 0 ? 0 : subtotalCents >= freeDeliveryThreshold ? 0 : deliveryFeeBase;
  const taxCents = Math.round(subtotalCents * (taxRatePercent / 100));
  const totalCents = subtotalCents + deliveryFeeCents + taxCents;
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotalCents);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div
        className="fixed inset-0 bg-[#2C1810]/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#EFE6DD] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#EA580C]" />
            <h2 className="text-xl font-bold text-[#2C1810]">Your Order Bag</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-[#5C4033] hover:bg-[#FFF7ED] hover:text-[#2C1810] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {entries.length > 0 && (
          <div className="px-6 py-3 bg-[#FFFBEB] border-b border-[#FDE68A] text-xs font-medium text-[#78350F]">
            {remainingForFree === 0 ? (
              <span>You unlocked free doorstep delivery on this order.</span>
            ) : (
              <span>
                Add <strong className="tabular-nums">{formatPrice(remainingForFree)}</strong> more for free delivery.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {entries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-[#FFF7ED] flex items-center justify-center text-[#EA580C] mb-4">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-[#2C1810]">Your cart is empty</h3>
              <p className="mt-1.5 text-sm text-[#5C4033] max-w-xs">
                Explore fresh stone-baked pizzas, cheese burgers, or subscribe to Swad Ghar Ka Tiffin Plans.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseMenu();
                }}
                className="mt-6 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Food Menu
              </button>
            </div>
          ) : (
            entries.map(({ cartKey, item, sizeLabel, unitPricePaise, quantity }) => (
              <div
                key={cartKey}
                className="flex gap-4 pb-4 border-b border-[#F4ECE4] last:border-b-0"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#FCF9F5] border border-[#EFE6DD]">
                  <FoodVisual imageKey={item.imageKey} alt={item.name} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#2C1810] truncate">
                      {item.name}
                      {sizeLabel ? ` (${sizeLabel})` : ''}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(cartKey)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="text-[#785A4A] hover:text-[#DC2626] p-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#785A4A] mt-0.5 tabular-nums">
                    {formatPrice(unitPricePaise)} each
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 rounded-lg border border-[#EFE6DD] bg-[#FCF9F5] p-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => onUpdateQty(cartKey, -1)}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#2C1810] hover:bg-white transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-[#2C1810] tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => onUpdateQty(cartKey, 1)}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#2C1810] hover:bg-white transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-[#2C1810] tabular-nums">
                      {formatPrice(unitPricePaise * quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {entries.length > 0 && (
          <div className="p-6 bg-[#FCF9F5] border-t border-[#EFE6DD] space-y-4">
            <div className="space-y-2 text-sm">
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
              <div className="pt-2 border-t border-[#EFE6DD] flex justify-between text-base font-bold text-[#2C1810]">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(totalCents)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold transition-colors cursor-pointer shadow-sm"
            >
              <span>Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
