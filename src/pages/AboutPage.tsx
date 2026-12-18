import { ArrowRight, Award, Clock, Flame, HeartHandshake, Leaf, ShieldCheck } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/menuCatalog.ts';

interface AboutPageProps {
  onExploreMenu: () => void;
  onContactUs: () => void;
}

export function AboutPage({ onExploreMenu, onContactUs }: AboutPageProps) {
  const pillars = [
    {
      icon: Flame,
      title: 'Zero-Shortcut Culinary Craft',
      body: 'Our dough ferments for 48 hours, our smash patties are dry-aged and seared to order, and our wok sauces are roasted fresh every morning.',
    },
    {
      icon: Clock,
      title: 'Predictable 30-Minute Dispatch',
      body: 'Every kitchen hub is positioned to minimize transit time so crispy crusts stay crisp and warm bowls arrive piping hot.',
    },
    {
      icon: Leaf,
      title: 'Traceable Market Produce',
      body: 'San Marzano tomatoes, local greenhouse basil, pasture-raised dairy, and cold-pressed citrus oils anchor every dish we serve.',
    },
    {
      icon: ShieldCheck,
      title: 'Tamper-Evident Thermal Packaging',
      body: 'Breathable eco-kraft boxes and insulated liners preserve texture without trapping steam or leaking.',
    },
    {
      icon: Award,
      title: 'Pizzas, Burgers & Homemade Tiffins',
      body: 'Whether you are craving fresh stone-baked veg pizzas, crispy ₹70 cheese burgers, or hygienic ghar-ka-swad daily tiffin meals, everything comes from one dedicated kitchen.',
    },
    {
      icon: HeartHandshake,
      title: 'Hospitality-First Support',
      body: 'Direct local kitchen support responds within minutes—never automated loops—if anything about your meal falls short.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-16">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
            About Swad Ghar Ka
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#2C1810] leading-tight text-balance">
            Built for people who care how delivered food actually tastes.
          </h1>
          <p className="text-base text-[#5C4033] leading-relaxed">
            Swad Ghar Ka began with a straightforward conviction: food delivery should never feel like a compromise. Instead of routing meals across crowded aggregator marketplaces, we run dedicated culinary kitchens engineered from the oven outward for flavor, temperature retention, and speed.
          </p>
          <p className="text-base text-[#5C4033] leading-relaxed">
            From 15 varieties of fresh stone-baked pizzas and ₹70 cheese veg burgers to daily ₹75 tiffins and monthly Lunch + Dinner subscriptions, every meal is prepared hygienically with homemade care.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onExploreMenu}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold transition-colors cursor-pointer"
            >
              <span>Explore Our Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onContactUs}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#2C1810] text-[#2C1810] hover:bg-[#2C1810] hover:text-white font-semibold transition-colors cursor-pointer"
            >
              <span>Talk to Our Team</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="w-full h-full min-h-[300px] rounded-3xl overflow-hidden bg-[#2C1810] shadow-lg">
            <img
              src={HERO_IMAGE_PATH}
              alt="Swad Ghar Ka kitchen table spread"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6">
          <div className="text-3xl font-extrabold text-[#EA580C] tabular-nums">28 min</div>
          <div className="mt-1 text-sm font-semibold text-[#2C1810]">Average Delivery Window</div>
          <div className="mt-0.5 text-xs text-[#785A4A]">Measured door-to-door</div>
        </div>
        <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6">
          <div className="text-3xl font-extrabold text-[#EA580C] tabular-nums">15+</div>
          <div className="mt-1 text-sm font-semibold text-[#2C1810]">Pizzas, Burgers &amp; Tiffins</div>
          <div className="mt-0.5 text-xs text-[#785A4A]">Starting at ₹70</div>
        </div>
        <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6">
          <div className="text-3xl font-extrabold text-[#EA580C] tabular-nums">4.9 / 5</div>
          <div className="mt-1 text-sm font-semibold text-[#2C1810]">Customer Rating</div>
          <div className="mt-0.5 text-xs text-[#785A4A]">Across 4,200+ reviews</div>
        </div>
        <div className="rounded-2xl bg-[#FCF9F5] border border-[#EFE6DD] p-6">
          <div className="text-3xl font-extrabold text-[#EA580C] tabular-nums">100%</div>
          <div className="mt-1 text-sm font-semibold text-[#2C1810]">Cooked to Order</div>
          <div className="mt-0.5 text-xs text-[#785A4A]">Zero heat-lamp holding</div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
            Why Choose Us
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#2C1810]">
            Craftsmanship in every box we seal
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#5C4033]">
            Six kitchen standards that keep Swad Ghar Ka consistently warm, crisp, and dependable.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-white border border-[#EFE6DD] p-6 space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[#FFF7ED] text-[#EA580C] inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#2C1810]">{pillar.title}</h3>
                <p className="text-sm text-[#5C4033] leading-relaxed">{pillar.body}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
