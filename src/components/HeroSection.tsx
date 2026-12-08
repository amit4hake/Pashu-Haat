import { useState } from 'react';
import { Percent, TrendingUp, Truck } from 'lucide-react';
import type { AnimalCategory, LanguageCode } from '../types/livestock';
import { CATEGORIES, getTranslation } from '../data/translations';
import {
  APP_LOGO_IMAGE,
  CATEGORY_IMAGES,
  HERO_IMAGE,
} from '../data/starterListings';

interface HeroSectionProps {
  selectedCategory: AnimalCategory | 'all';
  onSelectCategory: (cat: AnimalCategory | 'all') => void;
  onScrollToCatalog: () => void;
  onGoToSell: () => void;
  lang: LanguageCode;
  countsByCategory: Record<AnimalCategory | 'all', number>;
}

export function HeroSection({
  selectedCategory,
  onSelectCategory,
  onScrollToCatalog,
  onGoToSell,
  lang,
  countsByCategory,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const t = getTranslation(lang);
  const isHindi = lang !== 'en';

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-4">
      {/* Slim Meesho-Style Promotional Strip */}
      <div className="mb-4 px-4 py-2 rounded-lg bg-[#3C0D33] text-white flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
        <div className="flex items-center gap-2">
          <Percent className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            {isHindi
              ? 'पशु मेला ऑफर: सभी पशुओं पर 20% से 30% सीधी छूट'
              : 'Mandi Special: 20% to 30% Direct Farm Discount on All Livestock'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-emerald-200">
          <Truck className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isHindi
              ? '150 किमी तक मुफ्त डिलीवरी · कैश ऑन डिलीवरी उपलब्ध'
              : 'Free Delivery up to 150 km · Cash on Delivery'}
          </span>
        </div>
      </div>

      {/* Traditional Rural Dairy Banner: Bhais with Bachha & Milking Bucket */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#FFFBF2] border border-amber-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="lg:col-span-6 p-6 sm:p-9 lg:p-10 flex flex-col justify-between">
          <div>
            {/* Hindi Logo Lockup with Small Motivational Text Around It */}
            <div className="flex items-center gap-3.5 mb-5 p-3 rounded-xl bg-white/80 border border-amber-200/70">
              <img
                src={APP_LOGO_IMAGE}
                alt="पशुहाट लोगो"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover border border-amber-300 shadow-xs shrink-0"
              />
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold text-[#9F2089]">
                    {t.brandHindi}
                  </span>
                  <span className="text-[11px] font-semibold text-[#038D63]">
                    {t.heroKicker}
                  </span>
                </div>
                <p className="text-xs text-stone-600 mt-0.5">{t.logoMotivation}</p>
              </div>
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[38px] font-semibold text-stone-900 leading-[1.15] tracking-tight mb-3.5"
              style={{ textWrap: 'balance' }}
            >
              {t.heroHeadline}
            </h1>

            <p className="text-sm sm:text-base text-stone-700 leading-relaxed max-w-xl mb-5">
              {t.heroSubcopy}
            </p>

            {/* Explicit 20-30% Off & Free Delivery Distance Summary */}
            <div className="grid grid-cols-2 gap-3 mb-6 max-w-md">
              <div className="bg-white border border-amber-200/70 rounded-xl px-4 py-3">
                <p className="font-mono text-lg font-bold text-[#9F2089] tabular-nums">20%–30% OFF</p>
                <p className="text-xs text-stone-600 mt-0.5">
                  {isHindi ? 'सीधे पशुपालक से छूट' : 'Direct farm savings'}
                </p>
              </div>
              <div className="bg-white border border-amber-200/70 rounded-xl px-4 py-3">
                <p className="font-mono text-lg font-bold text-[#038D63] tabular-nums">0–150 km</p>
                <p className="text-xs text-stone-600 mt-0.5">
                  {isHindi ? 'मुफ्त डिलीवरी सीमा' : 'Free delivery radius'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onScrollToCatalog}
              className="px-6 py-3 bg-[#9F2089] hover:bg-[#841972] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.heroPrimaryCta}
            </button>
            <button
              type="button"
              onClick={onGoToSell}
              className="px-6 py-3 bg-white hover:bg-stone-50 text-[#9F2089] border border-[#9F2089]/30 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.heroSecondaryCta}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[400px] bg-stone-100 relative overflow-hidden">
          {!imgError ? (
            <img
              src={HERO_IMAGE}
              alt="Traditional Indian black Murrah buffalo with her calf and brass milking bucket at golden sunrise"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#3C0D33] to-stone-900 text-white p-8">
              <div className="text-center">
                <p className="font-display text-2xl font-semibold">{t.brandHindi}</p>
                <p className="text-sm text-stone-200 mt-1">{t.logoMotivation}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Non-Blocking Business Growth Motivation Strip */}
      <div className="mt-4 px-5 py-3.5 rounded-xl bg-white border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#038D63] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-stone-900">{t.growthMotivationTitle}</p>
            <p className="text-xs text-stone-600 mt-0.5">{t.growthMotivationSubtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGoToSell}
          className="px-4 py-2 bg-[#038D63] hover:bg-[#027351] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.heroSecondaryCta}
        </button>
      </div>

      {/* Meesho-Style Horizontal Category Thumbnail Row */}
      <div className="mt-5 grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          const count = countsByCategory[cat.id] ?? 0;
          const thumb = cat.id === 'all' ? APP_LOGO_IMAGE : CATEGORY_IMAGES[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                onSelectCategory(cat.id);
                onScrollToCatalog();
              }}
              className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center gap-2 cursor-pointer ${
                active
                  ? 'bg-[#FDF2FA] text-[#9F2089] border-[#9F2089]'
                  : 'bg-white text-stone-900 border-stone-200 hover:border-[#9F2089]/40'
              }`}
            >
              <img
                src={thumb}
                alt={cat.labelEn}
                referrerPolicy="no-referrer"
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-stone-200"
              />
              <div className="w-full">
                <p className="text-xs sm:text-sm font-semibold truncate">
                  {isHindi ? cat.labelHi : cat.labelEn}
                </p>
                <p className="text-[11px] text-stone-500 truncate tabular-nums">
                  {isHindi ? cat.labelEn : cat.labelHi} · {count}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
