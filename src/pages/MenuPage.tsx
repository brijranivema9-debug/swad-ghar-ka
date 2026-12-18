import { Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react';
import { BROWSE_CATEGORIES } from '../data/menuCatalog.ts';
import type { MenuItem, PizzaSize } from '../types/food.ts';
import { FoodCard } from '../components/FoodCard.tsx';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

interface MenuPageProps {
  menuItems: MenuItem[];
  loadingMenu: boolean;
  errorMessage: string | null;
  selectedCategory: 'Pizza' | 'Burger' | 'All';
  onSelectCategory: (cat: 'Pizza' | 'Burger' | 'All') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartQuantities: Record<string, number>;
  onAddToCart: (item: MenuItem, size?: PizzaSize) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onOpenTiffinServices: () => void;
  onRetry: () => void;
}

export function MenuPage({
  menuItems,
  loadingMenu,
  errorMessage,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  cartQuantities,
  onAddToCart,
  onUpdateQty,
  onOpenTiffinServices,
  onRetry,
}: MenuPageProps) {
  const categories: Array<'All' | 'Pizza' | 'Burger'> = ['All', ...BROWSE_CATEGORIES];

  // Menu displays Pizza & Burger items; Tiffin has its dedicated Tiffin Services page
  const pizzaAndBurgerItems = menuItems.filter(
    (item) => item.category === 'Pizza' || item.category === 'Burger',
  );

  const filteredItems = pizzaAndBurgerItems
    .filter((item) => {
      const catMatch =
        selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceCents - b.priceCents;
      if (sortBy === 'price-desc') return b.priceCents - a.priceCents;
      if (sortBy === 'rating') return Number(b.rating) - Number(a.rating);
      return Number(b.isFeatured) - Number(a.isFeatured);
    });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
            Swad Ghar Ka · Pizza &amp; Burger Menu
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#2C1810]">
            Fresh Pizzas &amp; Burger
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#5C4033] max-w-xl">
            All 15 handcrafted veg pizzas with Small, Medium, and Large sizing plus our Cheese Veg Burger at ₹70.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTiffinServices}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#2C1810] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <UtensilsCrossed className="w-4 h-4" />
          <span>Go to Tiffin Services</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FCF9F5] border border-[#EFE6DD] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#785A4A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Margherita, Paneer, Jalapeno, Burger..."
              aria-label="Filter menu by search"
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-[#E5D7C8] text-sm text-[#2C1810] placeholder-[#8C6D5D] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#785A4A] hover:text-[#2C1810] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[#785A4A]" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Sort menu items"
              className="h-11 px-3.5 rounded-xl bg-white border border-[#E5D7C8] text-sm font-medium text-[#2C1810] focus:outline-none focus:border-[#EA580C] cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Interactive Category Tabs — Only All, Pizza, Burger */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#EA580C] text-white shadow-sm'
                      : 'bg-white text-[#5C4033] border border-[#EFE6DD] hover:border-[#EA580C] hover:text-[#2C1810]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="text-sm text-[#5C4033] tabular-nums">
            Showing <strong className="text-[#2C1810]">{filteredItems.length}</strong> of{' '}
            <strong className="text-[#2C1810]">{pizzaAndBurgerItems.length}</strong> items
          </div>
        </div>
      </div>

      {/* Results Area */}
      {errorMessage ? (
        <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-8 text-center">
          <p className="text-base font-semibold text-[#991B1B]">{errorMessage}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#2C1810] text-white text-sm font-semibold hover:bg-[#43261A] transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : loadingMenu ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-12 text-center">
          <h2 className="text-xl font-bold text-[#2C1810]">No dishes match your filters</h2>
          <p className="mt-2 text-sm text-[#5C4033]">
            Try clearing your search term or switching back to All.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
            }}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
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
    </div>
  );
}
