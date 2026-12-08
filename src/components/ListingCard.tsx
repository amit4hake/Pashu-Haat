import { useState } from 'react';
import { MessageCircle, Truck } from 'lucide-react';
import type { LanguageCode, LivestockListing } from '../types/livestock';
import { CATEGORY_IMAGES } from '../data/starterListings';
import { formatInr } from '../lib/firestoreService';
import { buildWhatsAppInquiryUrl } from '../lib/whatsapp';
import { getTranslation } from '../data/translations';

interface ListingCardProps {
  listing: LivestockListing;
  onSelect: (listing: LivestockListing) => void;
  onAddToCart: (listing: LivestockListing) => void;
  lang: LanguageCode;
}

const CATEGORY_LABELS: Record<string, { en: string; hi: string }> = {
  cow: { en: 'Cow', hi: 'गाय' },
  buffalo: { en: 'Buffalo', hi: 'भैंस' },
  goat: { en: 'Goat', hi: 'बकरी' },
  horse: { en: 'Horse', hi: 'घोड़ा' },
  other: { en: 'Other', hi: 'अन्य पशु' },
};

export function ListingCard({ listing, onSelect, onAddToCart, lang }: ListingCardProps) {
  const [imgError, setImgError] = useState(false);
  const t = getTranslation(lang);
  const isHindi = lang !== 'en';
  const fallbackImg = CATEGORY_IMAGES[listing.imageKey] || CATEGORY_IMAGES.other;
  const imageSrc = listing.photoDataUrl && listing.photoDataUrl.length > 20 ? listing.photoDataUrl : fallbackImg;
  const catLabel = CATEGORY_LABELS[listing.category]?.[isHindi ? 'hi' : 'en'] || listing.subType;
  const isSold = listing.status === 'sold';
  const whatsappUrl = buildWhatsAppInquiryUrl(listing, lang);

  return (
    <article className="group bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onSelect(listing)}
        className="block w-full aspect-[4/3] bg-stone-100 overflow-hidden relative text-left cursor-pointer"
      >
        {!imgError ? (
          <img
            src={imageSrc}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-stone-100 to-stone-200 flex items-center justify-center p-4 text-center">
            <span className="text-sm font-medium text-stone-600">{listing.breed}</span>
          </div>
        )}
      </button>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1 truncate">
            <span className="font-medium text-[#9F2089]">
              {listing.category === 'other' ? listing.subType : catLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{listing.breed}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {listing.locationCity}, {listing.locationState}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(listing)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-sm sm:text-base font-semibold text-stone-900 leading-snug line-clamp-2 group-hover:text-[#9F2089] transition-colors">
              {listing.title}
            </h3>
          </button>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-lg font-bold text-stone-900 tabular-nums">
              {formatInr(listing.priceInr)}
            </span>
            {listing.discountPercent > 0 && listing.mrpInr > listing.priceInr && (
              <>
                <span className="font-mono text-xs text-stone-400 line-through tabular-nums">
                  {formatInr(listing.mrpInr)}
                </span>
                <span className="text-xs font-bold text-[#038D63] tabular-nums">
                  {listing.discountPercent}% {isHindi ? 'छूट' : 'off'}
                </span>
              </>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#038D63]">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">
              {listing.freeDeliveryKm > 0
                ? isHindi
                  ? `${listing.freeDeliveryKm} किमी तक मुफ्त डिलीवरी`
                  : `Free Delivery up to ${listing.freeDeliveryKm} km`
                : isHindi
                  ? `डिलीवरी शुल्क ${formatInr(listing.deliveryFeeInr)}`
                  : `Delivery ${formatInr(listing.deliveryFeeInr)}`}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-stone-500 tabular-nums">
            {listing.milkYieldLiters > 0 ? `${listing.milkYieldLiters} L/day · ` : ''}
            {listing.ageMonths} mo · {listing.weightKg} kg · PIN {listing.pincode}
          </p>
        </div>

        <div className="pt-3 border-t border-stone-100 grid grid-cols-2 gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#038D63] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.askWhatsapp}</span>
          </a>

          <button
            type="button"
            disabled={isSold}
            onClick={() => onAddToCart(listing)}
            className="px-3 py-2 text-xs font-semibold text-white bg-[#9F2089] hover:bg-[#841972] disabled:bg-stone-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSold ? (isHindi ? 'बिका हुआ' : 'Sold Out') : t.addToBag}
          </button>
        </div>
      </div>
    </article>
  );
}
