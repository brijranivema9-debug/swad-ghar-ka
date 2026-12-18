import { useState } from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import type { MenuItem, PizzaSize } from '../types/food.ts';
import { formatPrice } from '../utils/format.ts';
import { FoodVisual } from './FoodVisual.tsx';

interface FoodCardProps {
  item: MenuItem;
  cartQuantities: Record<string, number>;
  onAdd: (item: MenuItem, size?: PizzaSize) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
}

export function FoodCard({ item, cartQuantities, onAdd, onUpdateQty }: FoodCardProps) {
  const hasSizes =
    item.priceSmallPaise != null &&
    item.priceMediumPaise != null &&
    item.priceLargePaise != null;

  const [selectedSize, setSelectedSize] = useState<PizzaSize>('Small');

  const activePrice = hasSizes
    ? selectedSize === 'Small'
      ? item.priceSmallPaise!
      : selectedSize === 'Medium'
        ? item.priceMediumPaise!
        : item.priceLargePaise!
    : item.priceCents;

  const cartKey = hasSizes ? `${item.slug}::${selectedSize}` : item.slug;
  const quantityInCart = cartQuantities[cartKey] ?? 0;

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-[#EFE6DD] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#2C1810]/8">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FCF9F5]">
        <FoodVisual
          imageKey={item.imageKey}
          alt={item.name}
          className="transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-col flex-1 p-5">
        {/* Zero-pill unboxed metadata */}
        <div className="flex items-center gap-2 text-xs font-medium text-[#785A4A]">
          <span>{item.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{item.prepMinutes} min</span>
          {item.dietaryTag && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#B45309]">{item.dietaryTag}</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 text-lg font-bold text-[#2C1810] leading-snug">
          {item.name}
        </h3>

        <p className="mt-1.5 text-sm text-[#5C4033] leading-relaxed line-clamp-2 flex-1">
          {item.description}
        </p>

        {/* Small / Medium / Large selector for Pizzas */}
        {hasSizes && (
          <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FCF9F5] border border-[#EFE6DD]">
            {(['Small', 'Medium', 'Large'] as PizzaSize[]).map((size) => {
              const sizePrice =
                size === 'Small'
                  ? item.priceSmallPaise!
                  : size === 'Medium'
                    ? item.priceMediumPaise!
                    : item.priceLargePaise!;
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`py-1.5 px-2 rounded-lg text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#2C1810] text-white shadow-xs'
                      : 'text-[#5C4033] hover:text-[#2C1810] hover:bg-white'
                  }`}
                >
                  <div className="text-[11px] font-semibold leading-tight">{size}</div>
                  <div className="text-xs font-bold tabular-nums leading-tight mt-0.5">
                    {formatPrice(sizePrice)}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-[#F4ECE4] flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-bold text-[#2C1810] tabular-nums">
              {formatPrice(activePrice)}
            </div>
            <div className="flex items-center gap-1 text-xs text-[#5C4033] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              <span className="font-semibold text-[#2C1810]">{item.rating}</span>
              <span className="text-[#785A4A]">({item.reviewCount})</span>
            </div>
          </div>

          {quantityInCart === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(item, hasSizes ? selectedSize : undefined)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C1810]"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1 bg-[#2C1810] text-white rounded-xl p-1 shrink-0">
              <button
                type="button"
                aria-label={`Decrease quantity of ${item.name}`}
                onClick={() => onUpdateQty(cartKey, -1)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-bold tabular-nums">
                {quantityInCart}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${item.name}`}
                onClick={() => onUpdateQty(cartKey, 1)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#EA580C] hover:bg-[#C2410C] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
