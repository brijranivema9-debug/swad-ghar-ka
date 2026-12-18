import { Mail, Phone } from 'lucide-react';
import { CONTACT_EMAIL, DELIVERY_PHONES, SWAD_LOGO_PATH } from '../data/menuCatalog.ts';
import type { AppPage, AppSettings } from '../types/food.ts';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
  settings?: AppSettings | null;
}

export function Footer({ onNavigate, settings }: FooterProps) {
  const storeName = settings?.storeName || 'Swad Ghar Ka';
  const contactEmail = settings?.contactEmail || CONTACT_EMAIL;
  const deliveryPhones = [
    settings?.deliveryPhone1 || DELIVERY_PHONES[0],
    settings?.deliveryPhone2 || DELIVERY_PHONES[1],
  ].filter(Boolean);

  return (
    <footer className="bg-[#2C1810] text-[#FAF5F0] mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-white">
              <img
                src={SWAD_LOGO_PATH}
                alt={`${storeName} Logo`}
                className="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0"
              />
              <span>{storeName}</span>
            </div>
            <p className="text-sm text-[#D6C3B8] max-w-md leading-relaxed">
              Pure Veg Foods — Ghar Jaisa Swad, Pyar Ke Saath. Freshly baked pizzas, cheese burgers, and hygienic homemade daily &amp; monthly tiffin meals delivered warm to your doorstep.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="#instagram"
                aria-label="Swad Ghar Ka on Instagram"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('contact');
                }}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#EA580C] text-white inline-flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="#facebook"
                aria-label="Swad Ghar Ka on Facebook"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('contact');
                }}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#EA580C] text-white inline-flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47 14 5.5 16 5.5H17.5V2.14C17.174 2.097 15.943 2 14.643 2C11.928 2 10 3.657 10 6.7V9.5H7V13.5H10V22H14V13.5Z" />
                </svg>
              </a>
              <a
                href="#x"
                aria-label="Swad Ghar Ka on X"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('contact');
                }}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#EA580C] text-white inline-flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M18.244 2.25H21.552L14.325 10.51L22.827 21.75H16.17L10.956 14.933L4.99 21.75H1.68L9.41 12.915L1.254 2.25H8.08L12.793 8.481L18.244 2.25ZM17.083 19.77H18.916L7.084 4.126H5.117L17.083 19.77Z" />
                </svg>
              </a>
              <a
                href="#youtube"
                aria-label="Swad Ghar Ka on YouTube"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('contact');
                }}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#EA580C] text-white inline-flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M23.498 6.186A3.016 3.016 0 0 0 21.377 4.05C19.505 3.545 12 3.545 12 3.545S4.495 3.545 2.623 4.05A3.016 3.016 0 0 0 .502 6.186C0 8.07 0 12 0 12S0 15.93.502 17.814A3.016 3.016 0 0 0 2.623 19.95C4.495 20.455 12 20.455 12 20.455S19.505 20.455 21.377 19.95A3.016 3.016 0 0 0 23.498 17.814C24 15.93 24 12 24 12S24 8.07 23.498 6.186ZM9.545 15.568V8.432L15.818 12L9.545 15.568Z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#FBBF24]">Explore</h3>
            <ul className="space-y-2 text-sm text-[#D6C3B8]">
              <li>
                <button type="button" onClick={() => onNavigate('home')} className="hover:text-white transition-colors cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('menu')} className="hover:text-white transition-colors cursor-pointer">
                  Pizza &amp; Burger Menu
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('tiffin')} className="hover:text-white transition-colors cursor-pointer">
                  Tiffin Services &amp; Plans
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('order')} className="hover:text-white transition-colors cursor-pointer">
                  Checkout &amp; Orders
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors cursor-pointer">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#FBBF24]">Delivery &amp; Contact</h3>
            <ul className="space-y-2.5 text-sm text-[#D6C3B8]">
              {deliveryPhones.map((phone) => (
                <li key={phone} className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#F97316] shrink-0" />
                  <a href={`tel:${phone}`} className="tabular-nums font-semibold text-white hover:text-[#FBBF24] transition-colors">
                    {phone}
                  </a>
                </li>
              ))}
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#F97316] shrink-0" />
                <a href={`mailto:${contactEmail}`} className="hover:text-[#FBBF24] transition-colors">
                  {contactEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B8A194]">
          <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
          <p>Pure Veg Foods · Ghar Jaisa Swad, Pyar Ke Saath</p>
        </div>
      </div>
    </footer>
  );
}
