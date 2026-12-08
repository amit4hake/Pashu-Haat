import { useState } from 'react';
import { MapPin, MessageCircle, ShieldCheck, Truck, X } from 'lucide-react';
import type { LanguageCode, LivestockListing } from '../types/livestock';
import { CATEGORY_IMAGES } from '../data/starterListings';
import { formatInr } from '../lib/firestoreService';
import { buildWhatsAppInquiryUrl } from '../lib/whatsapp';
import { getTranslation } from '../data/translations';

interface ListingDetailModalProps {
  listing: LivestockListing | null;
  onClose: () => void;
  onAddToCart: (listing: LivestockListing) => void;
  onBuyNow: (listing: LivestockListing) => void;
  lang: LanguageCode;
}

export function ListingDetailModal({
  listing,
  onClose,
  onAddToCart,
  onBuyNow,
  lang,
}: ListingDetailModalProps) {
  const [imgError, setImgError] = useState(false);

  if (!listing) return null;

  const t = getTranslation(lang);
  const isHindi = lang !== 'en';
  const fallbackImg = CATEGORY_IMAGES[listing.imageKey] || CATEGORY_IMAGES.other;
  const imageSrc = listing.photoDataUrl && listing.photoDataUrl.length > 20 ? listing.photoDataUrl : fallbackImg;
  const isSold = listing.status === 'sold';
  const savings = Math.max(0, listing.mrpInr - listing.priceInr);
  const whatsappUrl = buildWhatsAppInquiryUrl(listing, lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="w-full max-w-4xl bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
          <p className="text-xs font-medium text-stone-500">
            {listing.subType} · {listing.breed} · PIN {listing.pincode}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close animal details"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-7 p-6 bg-[#F8F7FA] border-b md:border-b-0 md:border-r border-stone-200">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-stone-200">
              {!imgError ? (
                <img
                  src={imageSrc}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-stone-500">
                  {listing.breed}
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-stone-200 rounded-lg p-3">
                <p className="text-[11px] text-stone-500">{isHindi ? 'उम्र' : 'Age'}</p>
                <p className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                  {listing.ageMonths} {isHindi ? 'माह' : 'months'}
                </p>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-3">
                <p className="text-[11px] text-stone-500">{isHindi ? 'वजन' : 'Weight'}</p>
                <p className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                  {listing.weightKg} kg
                </p>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-3">
                <p className="text-[11px] text-stone-500">{isHindi ? 'दूध क्षमता' : 'Milk Yield'}</p>
                <p className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                  {listing.milkYieldLiters > 0 ? `${listing.milkYieldLiters} L/day` : 'Non-dairy'}
                </p>
              </div>
              <div className="bg-white border border-stone-200 rounded-lg p-3">
                <p className="text-[11px] text-stone-500">{isHindi ? 'लिंग' : 'Gender'}</p>
                <p className="text-sm font-semibold text-stone-900 mt-0.5">{listing.gender}</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 id="pdp-title" className="font-display text-2xl font-semibold text-stone-900 leading-snug">
                {listing.title}
              </h2>

              <div className="mt-2.5 flex items-center gap-2 text-xs text-stone-600">
                <MapPin className="w-4 h-4 text-[#9F2089] shrink-0" />
                <span>
                  {listing.sellerName} · {listing.locationCity}, {listing.locationState} ({listing.pincode})
                </span>
              </div>

              <div className="mt-4 pt-4 border-t border-stone-200">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-bold text-stone-900 tabular-nums">
                    {formatInr(listing.priceInr)}
                  </span>
                  {listing.discountPercent > 0 && listing.mrpInr > listing.priceInr && (
                    <>
                      <span className="font-mono text-sm text-stone-400 line-through tabular-nums">
                        {formatInr(listing.mrpInr)}
                      </span>
                      <span className="text-sm font-bold text-[#038D63] tabular-nums">
                        {listing.discountPercent}% OFF
                      </span>
                    </>
                  )}
                </div>
                {savings > 0 && (
                  <p className="text-xs font-medium text-[#038D63] mt-1 tabular-nums">
                    {isHindi
                      ? `आपकी सीधी बचत: ${formatInr(savings)}`
                      : `You save ${formatInr(savings)} on this farm offer`}
                  </p>
                )}

                <div className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-stone-800 space-y-1">
                  <p className="font-semibold text-[#038D63] flex items-center gap-1.5">
                    <Truck className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums">
                      {isHindi
                        ? `${listing.freeDeliveryKm} किमी दूरी तक मुफ्त डिलीवरी`
                        : `Free Delivery up to ${listing.freeDeliveryKm} km radius`}
                    </span>
                  </p>
                  <p className="text-[11px] text-stone-600 tabular-nums">
                    {isHindi
                      ? `${listing.freeDeliveryKm} किमी से अधिक दूरी पर परिवहन शुल्क: ${formatInr(listing.deliveryFeeInr)}`
                      : `Beyond ${listing.freeDeliveryKm} km distance limit: ${formatInr(listing.deliveryFeeInr)} transport fee`}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm text-stone-700 leading-relaxed">{listing.description}</p>

              <div className="mt-4 flex items-center gap-2 text-xs text-stone-600">
                <ShieldCheck className="w-4 h-4 text-[#038D63] shrink-0" />
                <span>
                  {listing.vaccinated
                    ? isHindi
                      ? 'टीकाकरण व स्वास्थ्य जांच प्रमाणित'
                      : 'Vaccinated & veterinary health verified'
                    : isHindi
                      ? 'डिलीवरी से पहले स्वास्थ्य जांच उपलब्ध'
                      : 'Pre-dispatch veterinary check available'}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200 space-y-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-[#038D63] hover:bg-[#027351] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>
                  {isHindi
                    ? 'पशु के बारे में WhatsApp (9241287617) पर पूछें'
                    : 'Ask About Animal on WhatsApp (9241287617)'}
                </span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSold}
                  onClick={() => {
                    onAddToCart(listing);
                    onClose();
                  }}
                  className="py-2.5 px-4 bg-white hover:bg-stone-50 disabled:opacity-50 text-[#9F2089] border border-[#9F2089]/40 text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {t.addToBag}
                </button>
                <button
                  type="button"
                  disabled={isSold}
                  onClick={() => onBuyNow(listing)}
                  className="py-2.5 px-4 bg-[#9F2089] hover:bg-[#841972] disabled:bg-stone-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isSold ? (isHindi ? 'बिका हुआ' : 'Sold Out') : t.buyNow}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
