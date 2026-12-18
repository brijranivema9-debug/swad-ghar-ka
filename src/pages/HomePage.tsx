import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Clock,
  Flame,
  Phone,
  Pizza,
  Search,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import {
  BROWSE_CATEGORIES,
  DELIVERY_PHONES,
  FREE_DELIVERY_THRESHOLD_PAISE,
  HERO_IMAGE_PATH,
} from '../data/menuCatalog.ts';
import type { AppSettings, MenuItem, PizzaSize } from '../types/food.ts';
import { formatPrice } from '../utils/format.ts';
import { FoodCard } from '../components/FoodCard.tsx';

interface HomePageProps {
  menuItems: MenuItem[];
  loadingMenu: boolean;
  cartQuantities: Record<string, number>;
  onAddToCart: (item: MenuItem, size?: PizzaSize) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onExploreMenu: () => void;
  onOpenTiffinServices: () => void;
  onSelectCategory: (category: 'Pizza' | 'Burger') => void;
  onSearchSubmit: (query: string) => void;
  settings?: AppSettings | null;
}

export function HomePage({
  menuItems,
  loadingMenu,
  cartQuantities,
  onAddToCart,
  onUpdateQty,
  onExploreMenu,
  onOpenTiffinServices,
  onSelectCategory,
  onSearchSubmit,
  settings,
}: HomePageProps) {
  const [heroSearch, setHeroSearch] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const heroKicker = settings?.heroKicker || 'Swad Ghar Ka · Pure Veg Foods';
  const heroTitle = settings?.heroTitle || 'Delicious Food, Delivered Fresh!';
  const heroSubtitle =
    settings?.heroSubtitle ||
    'Order fresh Pizzas starting at ₹90, Cheese Veg Burgers at ₹70, or subscribe to hygienic homemade Tiffin Plans starting at ₹75.';
  const deliveryPhones = [
    settings?.deliveryPhone1 || DELIVERY_PHONES[0],
    settings?.deliveryPhone2 || DELIVERY_PHONES[1],
  ].filter(Boolean);
  const freeThreshold = settings?.freeDeliveryThresholdPaise ?? FREE_DELIVERY_THRESHOLD_PAISE;

  const featuredDishes = menuItems
    .filter((item) => item.category !== 'Tiffin' && (item.isFeatured || item.isPopular))
    .slice(0, 6);

  const tiffinPlans = menuItems.filter((item) => item.category === 'Tiffin').slice(0, 3);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(heroSearch);
  };

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. Storefront Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2 sm:py-4">
            <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
              {heroKicker}
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-[#2C1810] leading-[1.08] tracking-tight text-balance">
              {heroTitle}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#5C4033] leading-relaxed max-w-xl">
              {heroSubtitle}
            </p>

            {/* Search food bar */}
            <form
              onSubmit={handleSearch}
              className="mt-7 flex flex-col sm:flex-row gap-3 max-w-xl"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-[#785A4A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search Margherita, Farm House, Burger..."
                  aria-label="Search food"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-[#2C1810] placeholder-[#8C6D5D] text-sm focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20 transition-all"
                />
              </div>
              <button
                type="submit"
                className="h-12 px-6 rounded-xl bg-[#2C1810] hover:bg-[#43261A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search Menu
              </button>
            </form>

            {/* Primary CTAs: Explore Food + Tiffin Services Button */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Food</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenTiffinServices}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#2C1810] font-bold transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Tiffin Services</span>
              </button>
            </div>

            {/* Delivery Phone Numbers */}
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#5C4033]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#2C1810]">
                <Phone className="w-4 h-4 text-[#EA580C]" />
                <span>Delivery Numbers:</span>
              </span>
              {deliveryPhones.map((phone, idx) => (
                <span key={phone} className="inline-flex items-center gap-2">
                  <a
                    href={`tel:${phone}`}
                    className="font-bold text-[#EA580C] hover:text-[#C2410C] tabular-nums"
                  >
                    {phone}
                  </a>
                  {idx === 0 && deliveryPhones.length > 1 && <span aria-hidden="true">·</span>}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="w-full h-full min-h-[280px] sm:min-h-[360px] rounded-3xl overflow-hidden bg-[#2C1810] shadow-xl">
              {heroImgFailed ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-gradient-to-br from-[#2C1810] via-[#4A2A1C] to-[#EA580C] text-white">
                  <Pizza className="w-16 h-16 text-[#FBBF24] mb-4" />
                  <p className="text-2xl font-bold">Fresh From Our Kitchen</p>
                  <p className="text-sm text-[#FDE68A] mt-1">Pizzas, Burgers &amp; Home Tiffins</p>
                </div>
              ) : (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Freshly baked pizza, cheeseburger, and homemade feast"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Browse by Category — ONLY Pizza & Burger + Tiffin Services Button */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2C1810]">
              Browse by Category
            </h2>
            <p className="mt-1 text-sm text-[#5C4033]">
              Pick fresh Pizzas &amp; Burgers or explore our Daily &amp; Monthly Tiffin Services.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTiffinServices}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2C1810] hover:bg-[#43261A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <UtensilsCrossed className="w-4 h-4 text-[#FBBF24]" />
            <span>Tiffin Services</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BROWSE_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className="group flex items-center justify-between gap-4 p-6 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] hover:border-[#EA580C] hover:bg-[#FFF7ED] transition-all duration-150 cursor-pointer text-left"
            >
              <div className="flex items-center gap-4">
                <span className="w-14 h-14 rounded-2xl bg-white border border-[#EFE6DD] group-hover:bg-[#EA580C] group-hover:border-[#EA580C] text-[#2C1810] group-hover:text-white inline-flex items-center justify-center transition-colors shrink-0">
                  {category === 'Pizza' ? (
                    <Pizza className="w-7 h-7" />
                  ) : (
                    <Flame className="w-7 h-7" />
                  )}
                </span>
                <div>
                  <div className="text-xl font-bold text-[#2C1810]">{category}</div>
                  <div className="text-sm text-[#5C4033]">
                    {category === 'Pizza'
                      ? '15 varieties · Small, Medium & Large starting at ₹90'
                      : 'Onion, Capsicum, Tomato & Cheese Burger at ₹70'}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-[#EA580C] shrink-0 transition-transform group-hover:translate-x-1" />
            </button>
          ))}
        </div>
      </section>

      {/* 3. Featured Pizzas & Burger */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2C1810]">
              Popular Pizzas &amp; Burger
            </h2>
            <p className="mt-1 text-sm text-[#5C4033]">
              Select Small, Medium, or Large size right on the card and add directly to your cart.
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreMenu}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2C1810] text-[#2C1810] hover:bg-[#2C1810] hover:text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View Full Pizza &amp; Burger List</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-96 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredDishes.map((item) => (
              <FoodCard
                key={item.slug}
                item={item}
                cartQuantities={cartQuantities}
                onAdd={onAddToCart}
                onUpdateQty={onUpdateQty}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Swad Ghar Ka Tiffin Plans Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-[#2C1810] text-white p-8 sm:p-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider uppercase text-[#FBBF24]">
                Swad Ghar Ka · Homemade Tiffin Plans
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white">
                Daily &amp; Monthly Tiffin Services
              </h2>
              <p className="mt-1 text-sm text-[#E5D7C8] max-w-2xl">
                Healthy, hygienic home-style lunch and dinner delivered on time. Call{' '}
                {deliveryPhones.map((phone, idx) => (
                  <span key={phone}>
                    {idx > 0 && ' or '}
                    <a href={`tel:${phone}`} className="font-bold text-[#FBBF24] underline tabular-nums">
                      {phone}
                    </a>
                  </span>
                ))}{' '}
                for instant booking.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenTiffinServices}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              <span>Explore Tiffin Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {tiffinPlans.map((plan) => (
              <div
                key={plan.slug}
                className="rounded-2xl bg-white/10 border border-white/15 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[#FBBF24]">{plan.dietaryTag}</div>
                  <h3 className="mt-1 text-lg font-bold text-white">{plan.name}</h3>
                  <p className="mt-1.5 text-xs text-[#E5D7C8] leading-relaxed">{plan.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/15">
                  <span className="text-xl font-extrabold text-[#FBBF24] tabular-nums">
                    {formatPrice(plan.priceCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToCart(plan)}
                    className="px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Add Plan
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#E5D7C8]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <span>Lunch 12:00 PM – 2:00 PM · Dinner 5:30 PM – 7:30 PM</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <span>Free delivery on orders of {formatPrice(freeThreshold)} or more</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <span className="tabular-nums">Delivery: {deliveryPhones.join(' · ')}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
