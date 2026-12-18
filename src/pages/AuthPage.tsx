import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, LogOut, Package, Save, UserCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  authFetch,
  logOut,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase.ts';
import type { OrderRecord, UserProfile } from '../types/food.ts';
import { formatOrderDate, formatPrice } from '../utils/format.ts';

interface AuthPageProps {
  firebaseUser: User | null;
  profile: UserProfile | null;
  onProfileUpdated: (profile: UserProfile) => void;
  onBrowseMenu: () => void;
}

export function AuthPage({
  firebaseUser,
  profile,
  onProfileUpdated,
  onBrowseMenu,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Account profile form state
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pAddress, setPAddress] = useState('');
  const [pCity, setPCity] = useState('');
  const [pPostal, setPPostal] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Order history state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (profile) {
      setPName(profile.fullName || firebaseUser?.displayName || '');
      setPPhone(profile.phone || '');
      setPAddress(profile.address || '');
      setPCity(profile.city || '');
      setPPostal(profile.postalCode || '');
    }
  }, [profile, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      setOrders([]);
      return;
    }

    let cancelled = false;
    const fetchOrders = async () => {
      setLoadingOrders(true);
      try {
        const res = await authFetch('/api/orders');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setOrders(Array.isArray(data.orders) ? data.orders : []);
          }
        }
      } catch (err) {
        console.error('Could not load order history:', err);
      } finally {
        if (!cancelled) setLoadingOrders(false);
      }
    };
    fetchOrders();
    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (mode === 'signup') {
        await signUpWithEmail(email, password, fullName);
        if (fullName.trim()) {
          const syncRes = await authFetch('/api/auth/sync', {
            method: 'POST',
            body: JSON.stringify({ fullName: fullName.trim() }),
          });
          if (syncRes.ok) {
            const syncData = await syncRes.json();
            if (syncData.user) {
              onProfileUpdated(syncData.user);
            }
          }
        }
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-in is disabled in Firebase Authentication for project fluent-set-mm2sj. Enable Email/Password in Firebase Console (Authentication → Sign-in method → Email/Password) or click "Continue with Google" above.',
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setAuthError('Incorrect email or password. Please try again.');
      } else if (code === 'auth/email-already-in-use') {
        setAuthError('An account with this email already exists. Try signing in instead.');
      } else if (code === 'auth/weak-password') {
        setAuthError('Password must be at least 6 characters.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileSaved(false);

    try {
      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: pName,
          phone: pPhone,
          address: pAddress,
          city: pCity,
          postalCode: pPostal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not update profile.');
      }
      onProfileUpdated(data.user);
      setProfileSaved(true);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  if (firebaseUser) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EFE6DD]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EA580C] text-white inline-flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1810]">
                Welcome, {pName || firebaseUser.displayName || 'Food Lover'}
              </h1>
              <p className="text-sm text-[#5C4033]">{firebaseUser.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => logOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#EFE6DD] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#991B1B] text-sm font-semibold text-[#2C1810] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Saved Delivery Profile */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#EFE6DD] p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#2C1810]">Saved Delivery Details</h2>
            <p className="mt-1 text-xs text-[#785A4A]">
              Auto-fills your checkout form for faster ordering.
            </p>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              {profileError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs text-[#991B1B]">
                  {profileError}
                </div>
              )}
              {profileSaved && (
                <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs font-medium text-[#78350F] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#EA580C]" />
                  <span>Delivery profile saved.</span>
                </div>
              )}

              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold text-[#2C1810] mb-1">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#2C1810] mb-1">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={pPhone}
                  onChange={(e) => setPPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label htmlFor="prof-addr" className="block text-xs font-semibold text-[#2C1810] mb-1">
                  Street Address
                </label>
                <input
                  id="prof-addr"
                  type="text"
                  value={pAddress}
                  onChange={(e) => setPAddress(e.target.value)}
                  placeholder="123 Oakwood Ave, Apt 4B"
                  className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prof-city" className="block text-xs font-semibold text-[#2C1810] mb-1">
                    City
                  </label>
                  <input
                    id="prof-city"
                    type="text"
                    value={pCity}
                    onChange={(e) => setPCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
                <div>
                  <label htmlFor="prof-zip" className="block text-xs font-semibold text-[#2C1810] mb-1">
                    Postal Code
                  </label>
                  <input
                    id="prof-zip"
                    type="text"
                    value={pPostal}
                    onChange={(e) => setPPostal(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2C1810] hover:bg-[#43261A] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Saving...' : 'Save Delivery Profile'}</span>
              </button>
            </form>
          </div>

          {/* Order History */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#2C1810]">Your Past Orders</h2>
              <button
                type="button"
                onClick={onBrowseMenu}
                className="text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
              >
                Order Again
              </button>
            </div>

            {loadingOrders ? (
              <div className="space-y-3">
                <div className="h-32 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse" />
                <div className="h-32 rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] animate-pulse" />
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-10 text-center">
                <Package className="w-10 h-10 text-[#EA580C] mx-auto mb-3" />
                <h3 className="text-base font-bold text-[#2C1810]">No orders placed yet</h3>
                <p className="mt-1 text-sm text-[#5C4033]">
                  Your completed orders and itemized receipts will appear here.
                </p>
                <button
                  type="button"
                  onClick={onBrowseMenu}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Explore Menu
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-[#EFE6DD] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F4ECE4]">
                      <div>
                        <span className="text-sm font-extrabold text-[#2C1810] tabular-nums">
                          Order {order.orderNumber}
                        </span>
                        <span className="mx-2 text-[#D6C3B8]">·</span>
                        <span className="text-xs text-[#785A4A]">
                          {formatOrderDate(order.createdAt)}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#B45309]">
                        {order.status}
                      </span>
                    </div>

                    <ul className="space-y-1.5 text-sm text-[#5C4033]">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-4">
                          <span>
                            <strong className="text-[#2C1810] tabular-nums">{item.quantity}x</strong>{' '}
                            {item.itemName}
                          </span>
                          <span className="tabular-nums font-medium text-[#2C1810]">
                            {formatPrice(item.unitPriceCents * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-2 border-t border-[#F4ECE4] flex flex-wrap items-center justify-between gap-2 text-xs text-[#785A4A]">
                      <span>
                        {order.deliveryAddress}, {order.city} · {order.paymentMethod}
                        {order.upiTransactionId ? ` (UTR: ${order.upiTransactionId})` : ''}
                      </span>
                      <span className="text-sm font-extrabold text-[#2C1810] tabular-nums">
                        Total {formatPrice(order.totalCents)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Brand Narrative Side */}
        <div className="lg:col-span-5 rounded-3xl bg-[#2C1810] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-4">
            <p className="text-xs font-bold tracking-wider uppercase text-[#FBBF24]">
              Swad Ghar Ka Member Access
            </p>
            <h1 className="text-3xl font-extrabold leading-tight text-balance">
              Save your delivery address &amp; reorder in two taps.
            </h1>
            <p className="text-sm text-[#E5D7C8] leading-relaxed">
              Sign in or create an account to sync your cart across devices, save your doorstep details, and track every order receipt.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/15 space-y-2 text-xs text-[#D6C3B8]">
            <p className="font-semibold text-white">Member Perks</p>
            <p>Instant cart persistence · One-click address autofill · Complete order history</p>
          </div>
        </div>

        {/* Form Side */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-[#EFE6DD] p-6 sm:p-10 shadow-sm">
          {/* Segmented Mode Switch */}
          <div className="inline-flex p-1 rounded-xl bg-[#FCF9F5] border border-[#EFE6DD] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
              }}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#2C1810] text-white shadow-sm'
                  : 'text-[#5C4033] hover:text-[#2C1810]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setAuthError(null);
              }}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#2C1810] text-white shadow-sm'
                  : 'text-[#5C4033] hover:text-[#2C1810]'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="text-2xl font-bold text-[#2C1810]">
            {mode === 'login' ? 'Welcome back to Swad Ghar Ka' : 'Join Swad Ghar Ka'}
          </h2>
          <p className="mt-1 text-sm text-[#5C4033]">
            {mode === 'login'
              ? 'Sign in with Google or your email credentials.'
              : 'Create your member profile in seconds.'}
          </p>

          {authError && (
            <div className="mt-5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#991B1B]">
              {authError}
            </div>
          )}

          {/* Google Auth CTA */}
          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleAuth}
            className="mt-6 w-full h-12 rounded-xl border border-[#E5D7C8] bg-white hover:bg-[#FCF9F5] text-[#2C1810] text-sm font-semibold inline-flex items-center justify-center gap-3 transition-colors cursor-pointer shadow-xs"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5c1.617 0 3.077.557 4.223 1.65l3.167-3.167C17.472 1.692 14.925.5 12 .5 7.367.5 3.36 3.158 1.408 7.033l3.694 2.866C5.973 7.108 8.742 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.275c0-.85-.075-1.667-.217-2.458H12v4.65h6.442c-.277 1.495-1.12 2.762-2.387 3.612l3.86 2.996c2.256-2.08 3.575-5.142 3.575-8.8z"
              />
              <path
                fill="#FBBC05"
                d="M5.102 14.101A7.19 7.19 0 0 1 4.725 12c0-.73.133-1.438.377-2.101L1.408 7.033A11.49 11.49 0 0 0 .5 12c0 1.858.445 3.615 1.233 5.167l3.369-3.066z"
              />
              <path
                fill="#34A853"
                d="M12 23.5c3.24 0 5.957-1.073 7.942-2.905l-3.86-2.996c-1.073.72-2.445 1.15-4.082 1.15-3.258 0-6.027-2.108-6.898-4.9l-3.694 2.867C3.36 20.842 7.367 23.5 12 23.5z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EFE6DD]" />
            <span className="text-xs font-medium text-[#785A4A]">or with email</span>
            <div className="h-px flex-1 bg-[#EFE6DD]" />
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-12 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-semibold transition-colors cursor-pointer"
            >
              {authLoading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
