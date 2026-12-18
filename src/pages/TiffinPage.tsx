import { Check, Clock, Minus, Phone, Plus, Sparkles, UtensilsCrossed } from 'lucide-react';
import {
  ATTACHED_MENU_IMAGES,
  DELIVERY_PHONES,
  WEEKLY_TIFFIN_SCHEDULE,
} from '../data/menuCatalog.ts';
import type { AppSettings, MenuItem, TiffinScheduleItem } from '../types/food.ts';
import { formatPrice } from '../utils/format.ts';
import { FoodVisual } from '../components/FoodVisual.tsx';

interface TiffinPageProps {
  tiffinItems: MenuItem[];
  loadingMenu: boolean;
  cartQuantities: Record<string, number>;
  onAddToCart: (item: MenuItem) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  tiffinSchedule?: TiffinScheduleItem[];
  settings?: AppSettings | null;
}

export function TiffinPage({
  tiffinItems,
  loadingMenu,
  cartQuantities,
  onAddToCart,
  onUpdateQty,
  tiffinSchedule,
  settings,
}: TiffinPageProps) {
  const deliveryPhones = [
    settings?.deliveryPhone1 || DELIVERY_PHONES[0],
    settings?.deliveryPhone2 || DELIVERY_PHONES[1],
  ].filter(Boolean);
  const scheduleRows =
    tiffinSchedule && tiffinSchedule.length > 0 ? tiffinSchedule : WEEKLY_TIFFIN_SCHEDULE;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-14">
      {/* 1. Tiffin Hero & Delivery Numbers */}
      <section className="rounded-3xl bg-[#2C1810] text-white p-7 sm:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold tracking-wider uppercase text-[#FBBF24]">
              Swad Ghar Ka · Daily &amp; Monthly Tiffin Services
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight text-balance">
              Fresh, Hygienic Homemade Tiffin Delivered Daily
            </h1>
            <p className="text-sm sm:text-base text-[#E5D7C8] leading-relaxed max-w-2xl">
              Pure homely meals cooked fresh every morning and evening—starting at ₹75 for a one-time tiffin, ₹120 for our Special Thali, and ₹3,300/month for Lunch or Dinner subscriptions.
            </p>

            {/* Delivery Contact Numbers */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                Order &amp; Delivery Numbers:
              </span>
              {deliveryPhones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold tabular-nums transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>{phone}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="rounded-2xl bg-white/10 border border-white/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                <Clock className="w-4 h-4" />
                <span>Order Cut-Off Timings</span>
              </div>
              <p className="text-sm text-white tabular-nums">
                Lunch Order: <strong>8:00 AM – 10:30 AM</strong>
              </p>
              <p className="text-sm text-white tabular-nums">
                Dinner Order: <strong>4:00 PM – 4:30 PM</strong>
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 border border-white/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                <UtensilsCrossed className="w-4 h-4" />
                <span>Delivery Timings</span>
              </div>
              <p className="text-sm text-white tabular-nums">
                Lunch Delivery: <strong>12:00 PM – 2:00 PM</strong>
              </p>
              <p className="text-sm text-white tabular-nums">
                Dinner Delivery: <strong>5:30 PM – 7:30 PM</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Tiffin Plans Grid */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
            Choose Your Plan
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#2C1810]">
            Tiffin Plans &amp; Single Meals
          </h2>
          <p className="mt-1 text-sm text-[#5C4033]">
            Add a single trial tiffin or subscribe to a monthly Lunch / Dinner plan directly into your cart.
          </p>
        </div>

        {loadingMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tiffinItems.map((plan) => {
              const qty = cartQuantities[plan.slug] ?? 0;
              const isBestValue = plan.slug === 'tiffin-monthly-lunch-dinner';
              return (
                <article
                  key={plan.slug}
                  className={`flex flex-col rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                    isBestValue
                      ? 'bg-[#FFFBEB] border-[#F59E0B]'
                      : 'bg-white border-[#EFE6DD]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#FCF9F5]">
                    <FoodVisual imageKey={plan.imageKey} alt={plan.name} />
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#B45309]">
                      <span>{plan.dietaryTag || 'Home Tiffin'}</span>
                      {isBestValue && (
                        <span className="inline-flex items-center gap-1 text-[#EA580C]">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Most Popular</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-lg font-bold text-[#2C1810]">{plan.name}</h3>
                    <p className="mt-1.5 text-sm text-[#5C4033] leading-relaxed flex-1">
                      {plan.description}
                    </p>

                    <div className="mt-4 pt-4 border-t border-[#EFE6DD] flex items-center justify-between gap-3">
                      <div className="text-2xl font-extrabold text-[#2C1810] tabular-nums">
                        {formatPrice(plan.priceCents)}
                      </div>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(plan)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Select Plan</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1 bg-[#2C1810] text-white rounded-xl p-1">
                          <button
                            type="button"
                            aria-label={`Decrease ${plan.name}`}
                            onClick={() => onUpdateQty(plan.slug, -1)}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold tabular-nums">{qty}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${plan.name}`}
                            onClick={() => onUpdateQty(plan.slug, 1)}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#EA580C] hover:bg-[#C2410C] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. What's Included + Weekly Tiffin Menu */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6 space-y-5">
          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
              Every Tiffin Includes
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#2C1810]">
              Standard ₹75 Tiffin &amp; ₹120 Special Thali
            </h2>
          </div>

          <ul className="space-y-2.5 text-sm text-[#2C1810]">
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span>4 Fresh Whole-Wheat Chapatti / Roti</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span>Daily Seasonal Sabji &amp; Homemade Daal</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span>Fresh Raita / Onion-Cucumber Salad</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#EA580C] shrink-0" />
              <span>Steamed Rice &amp; Sweet included in Special Thali (₹120)</span>
            </li>
          </ul>

          <div className="pt-4 border-t border-[#EFE6DD] space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#785A4A]">
              Direct Tiffin Helpline
            </div>
            <div className="flex flex-wrap gap-3">
              {deliveryPhones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone}`}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] hover:text-[#C2410C] tabular-nums"
                >
                  <Phone className="w-4 h-4" />
                  <span>{phone}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#EFE6DD] p-6 space-y-4">
          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
              Weekly Rotating Menu
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#2C1810]">
              Sample Lunch &amp; Dinner Schedule
            </h2>
          </div>

          <div className="divide-y divide-[#F4ECE4]">
            {scheduleRows.map((row) => (
              <div key={row.day} className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 text-sm">
                <div className="sm:col-span-3 font-bold text-[#2C1810]">{row.day}</div>
                <div className="sm:col-span-9 space-y-1 text-[#5C4033]">
                  <div>
                    <strong className="text-[#EA580C]">Lunch:</strong> {row.lunch}
                  </div>
                  <div>
                    <strong className="text-[#2C1810]">Dinner:</strong> {row.dinner}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Attached Swad Ghar Ka Menu Posters Reference */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#2C1810]">Swad Ghar Ka Menu &amp; Tiffin Cards</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { src: ATTACHED_MENU_IMAGES.pizzaPoster, label: 'Swad Ghar Ka Pizza & Burger Menu' },
            { src: ATTACHED_MENU_IMAGES.dailyTiffinPoster, label: 'Daily ₹75 Tiffin Poster' },
            { src: ATTACHED_MENU_IMAGES.weeklyTiffinPoster, label: 'Monthly Tiffin Plans (₹3,300 / ₹6,000)' },
            { src: ATTACHED_MENU_IMAGES.weeklyTiffinAltPoster, label: 'Weekly Thali & Tiffin Specials' },
          ].map((poster) => (
            <figure
              key={poster.label}
              className="rounded-2xl overflow-hidden bg-[#FCF9F5] border border-[#EFE6DD]"
            >
              <img
                src={poster.src}
                alt={poster.label}
                className="w-full h-64 object-cover"
              />
              <figcaption className="p-3 text-xs font-semibold text-[#2C1810]">
                {poster.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
