import type { LanguageCode, LivestockListing } from '../types/livestock';

export const ADMIN_MOBILE_DIGITS = '9241287617';
export const WHATSAPP_NUMBER_E164 = '919241287617';

export function buildWhatsAppInquiryUrl(listing: LivestockListing, lang: LanguageCode = 'en'): string {
  const priceText = new Intl.NumberFormat('en-IN').format(Math.round(listing.priceInr));
  const msg =
    lang === 'hi'
      ? `नमस्ते PashuHaat! मुझे इस पशु के बारे में जानकारी चाहिए:\n• पशु: ${listing.title}\n• नस्ल: ${listing.breed}\n• कीमत: ₹${priceText} (${listing.discountPercent}% छूट)\n• मुफ्त डिलीवरी सीमा: ${listing.freeDeliveryKm} km\n• स्थान: ${listing.locationCity}, ${listing.locationState} (PIN ${listing.pincode})\nकृपया स्वास्थ्य और डिलीवरी की पूरी जानकारी दें।`
      : `Hello PashuHaat! I want to ask about this livestock listing:\n• Animal: ${listing.title}\n• Breed: ${listing.breed}\n• Offer Price: ₹${priceText} (${listing.discountPercent}% OFF)\n• Free Delivery Limit: ${listing.freeDeliveryKm} km\n• Location: ${listing.locationCity}, ${listing.locationState} (PIN ${listing.pincode})\nPlease share more details.`;

  return `https://wa.me/${WHATSAPP_NUMBER_E164}?text=${encodeURIComponent(msg)}`;
}
