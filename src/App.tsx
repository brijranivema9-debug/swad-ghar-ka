/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ShoppingBag } from 'lucide-react';
import { auth, authFetch } from './lib/firebase.ts';
import type {
  AppPage,
  AppSettings,
  CartEntry,
  MenuItem,
  PizzaSize,
  TiffinScheduleItem,
  UserProfile,
} from './types/food.ts';
import { Navbar } from './components/Navbar.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { MenuPage, type SortOption } from './pages/MenuPage.tsx';
import { TiffinPage } from './pages/TiffinPage.tsx';
import { OrderPage } from './pages/OrderPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { StoragePage } from './pages/StoragePage.tsx';

const CART_STORAGE_KEY = 'foodhub_cart_v1';

type StoredCartMap = Record<string, number>;

function readStoredCart(): StoredCartMap {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: StoredCartMap = {};
    for (const [key, qty] of Object.entries(parsed)) {
      if (typeof qty === 'number' && Number.isInteger(qty) && qty > 0) {
        clean[key] = qty;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function resolveUnitPrice(item: MenuItem, sizeLabel?: PizzaSize): number {
  if (sizeLabel === 'Small' && item.priceSmallPaise != null) return item.priceSmallPaise;
  if (sizeLabel === 'Medium' && item.priceMediumPaise != null) return item.priceMediumPaise;
  if (sizeLabel === 'Large' && item.priceLargePaise != null) return item.priceLargePaise;
  return item.priceCents;
}

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return /^\/(admin|owner|storage)\/?$/i.test(window.location.pathname);
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>(() => (isAdminPath() ? 'storage' : 'home'));
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [tiffinSchedule, setTiffinSchedule] = useState<TiffinScheduleItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  // Menu filters
  const [selectedCategory, setSelectedCategory] = useState<'Pizza' | 'Burger' | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Cart state (persistent via localStorage + PostgreSQL when authenticated)
  const [cartQuantities, setCartQuantities] = useState<StoredCartMap>(() => readStoredCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Auth & user profile state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) setAppSettings(data.settings);
      if (Array.isArray(data.tiffinSchedule)) setTiffinSchedule(data.tiffinSchedule);
    } catch {
      // Fallback to static defaults when settings are unavailable
    }
  }, []);

  const loadMenu = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const response = await fetch('/api/menu');
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to load menu.');
      }
      setMenuItems(Array.isArray(data.items) ? data.items : []);
    } catch (err: unknown) {
      setMenuError(err instanceof Error ? err.message : 'Unable to load menu.');
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  const refreshStorefrontData = useCallback(async () => {
    await Promise.all([loadMenu(), loadSettings()]);
  }, [loadMenu, loadSettings]);

  useEffect(() => {
    refreshStorefrontData();
  }, [refreshStorefrontData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(isAdminPath() ? 'storage' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartQuantities));
    } catch {
      // Ignore storage quota issues
    }
  }, [cartQuantities]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        return;
      }

      try {
        const syncRes = await authFetch('/api/auth/sync', {
          method: 'POST',
          body: JSON.stringify({ fullName: user.displayName || '' }),
        });
        if (syncRes.ok) {
          const data = await syncRes.json();
          setUserProfile(data.user ?? null);
        }

        const cartRes = await authFetch('/api/cart');
        if (cartRes.ok) {
          const cartData = await cartRes.json();
          const serverItems: Array<{ slug: string; quantity: number }> = Array.isArray(
            cartData.items,
          )
            ? cartData.items
            : [];

          setCartQuantities((localMap) => {
            const merged: StoredCartMap = { ...localMap };
            for (const row of serverItems) {
              if (!merged[row.slug]) {
                merged[row.slug] = row.quantity;
              }
            }
            return merged;
          });
        }
      } catch (err) {
        console.error('Auth sync error:', err);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;

    const timer = window.setTimeout(async () => {
      try {
        const items = Object.entries(cartQuantities).map(([slug, quantity]) => ({
          slug,
          quantity,
        }));
        await authFetch('/api/cart', {
          method: 'PUT',
          body: JSON.stringify({ items }),
        });
      } catch {
        // Silent background sync failure; localStorage keeps cart safe
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [cartQuantities, firebaseUser]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const handleNavigate = (page: AppPage) => {
    setCurrentPage(page);
    if (page === 'storage') {
      if (!isAdminPath()) {
        window.history.pushState({}, '', '/admin');
      }
    } else if (isAdminPath()) {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (item: MenuItem, size?: PizzaSize) => {
    const cartKey = size ? `${item.slug}::${size}` : item.slug;
    setCartQuantities((prev) => ({
      ...prev,
      [cartKey]: (prev[cartKey] ?? 0) + 1,
    }));
    showToast(`Added ${item.name}${size ? ` (${size})` : ''} to your cart`);
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCartQuantities((prev) => {
      const nextQty = (prev[cartKey] ?? 0) + delta;
      const copy = { ...prev };
      if (nextQty <= 0) {
        delete copy[cartKey];
      } else {
        copy[cartKey] = nextQty;
      }
      return copy;
    });
  };

  const handleRemoveItem = (cartKey: string) => {
    setCartQuantities((prev) => {
      const copy = { ...prev };
      delete copy[cartKey];
      return copy;
    });
  };

  const handleClearCart = () => {
    setCartQuantities({});
  };

  const cartEntries: CartEntry[] = useMemo(() => {
    const bySlug = new Map(menuItems.map((m) => [m.slug, m]));
    const list: CartEntry[] = [];
    for (const [cartKey, quantity] of Object.entries(cartQuantities)) {
      if (quantity <= 0) continue;
      const [baseSlug, rawSize] = cartKey.split('::');
      const item = bySlug.get(baseSlug);
      if (!item) continue;
      const sizeLabel =
        rawSize === 'Small' || rawSize === 'Medium' || rawSize === 'Large'
          ? rawSize
          : undefined;
      list.push({
        cartKey,
        item,
        sizeLabel,
        unitPricePaise: resolveUnitPrice(item, sizeLabel),
        quantity,
      });
    }
    return list;
  }, [cartQuantities, menuItems]);

  const tiffinItems = useMemo(
    () => menuItems.filter((item) => item.category === 'Tiffin'),
    [menuItems],
  );

  const totalCartCount = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries],
  );

  if (currentPage === 'storage') {
    return (
      <div className="min-h-screen bg-[#FCF9F5] text-[#2C1810] pb-16">
        <StoragePage
          firebaseUser={firebaseUser}
          onGoToSignIn={() => handleNavigate('auth')}
          onBackToStore={() => handleNavigate('home')}
          onDataChanged={refreshStorefrontData}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#2C1810]">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        userLabel={firebaseUser ? userProfile?.fullName || firebaseUser.email || 'Account' : null}
        storeName={appSettings?.storeName}
      />

      <main className="flex-1">
        <div
          key={currentPage}
          className="animate-[fadeIn_180ms_cubic-bezier(0.16,1,0.3,1)]"
        >
          {currentPage === 'home' && (
            <HomePage
              menuItems={menuItems}
              loadingMenu={loadingMenu}
              cartQuantities={cartQuantities}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onExploreMenu={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                handleNavigate('menu');
              }}
              onOpenTiffinServices={() => handleNavigate('tiffin')}
              onSelectCategory={(category) => {
                setSelectedCategory(category);
                setSearchQuery('');
                handleNavigate('menu');
              }}
              onSearchSubmit={(query) => {
                setSelectedCategory('All');
                setSearchQuery(query);
                handleNavigate('menu');
              }}
              settings={appSettings}
            />
          )}

          {currentPage === 'menu' && (
            <MenuPage
              menuItems={menuItems}
              loadingMenu={loadingMenu}
              errorMessage={menuError}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              cartQuantities={cartQuantities}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onOpenTiffinServices={() => handleNavigate('tiffin')}
              onRetry={loadMenu}
            />
          )}

          {currentPage === 'tiffin' && (
            <TiffinPage
              tiffinItems={tiffinItems}
              loadingMenu={loadingMenu}
              cartQuantities={cartQuantities}
              onAddToCart={(item) => handleAddToCart(item)}
              onUpdateQty={handleUpdateQty}
              tiffinSchedule={tiffinSchedule}
              settings={appSettings}
            />
          )}

          {currentPage === 'order' && (
            <OrderPage
              entries={cartEntries}
              firebaseUser={firebaseUser}
              profile={userProfile}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onClearCart={handleClearCart}
              onBrowseMenu={() => handleNavigate('menu')}
              onGoToAccount={() => handleNavigate('auth')}
              settings={appSettings}
            />
          )}

          {currentPage === 'about' && (
            <AboutPage
              onExploreMenu={() => handleNavigate('menu')}
              onContactUs={() => handleNavigate('contact')}
            />
          )}

          {currentPage === 'contact' && <ContactPage settings={appSettings} />}

          {currentPage === 'auth' && (
            <AuthPage
              firebaseUser={firebaseUser}
              profile={userProfile}
              onProfileUpdated={(updated) => setUserProfile(updated)}
              onBrowseMenu={() => handleNavigate('menu')}
            />
          )}
        </div>
      </main>

      <Footer onNavigate={handleNavigate} settings={appSettings} />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        entries={cartEntries}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setIsCartOpen(false);
          handleNavigate('order');
        }}
        onBrowseMenu={() => handleNavigate('menu')}
        settings={appSettings}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#2C1810] text-white shadow-xl border border-white/10"
        >
          <ShoppingBag className="w-4 h-4 text-[#FBBF24] shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setIsCartOpen(true);
            }}
            className="text-xs font-bold text-[#FBBF24] hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            View Cart
          </button>
        </div>
      )}
    </div>
  );
}
