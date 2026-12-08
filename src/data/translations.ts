import type { AnimalCategory, LanguageCode } from '../types/livestock';

export interface CategoryMeta {
  id: AnimalCategory | 'all';
  labelEn: string;
  labelHi: string;
  subtitleEn: string;
  subtitleHi: string;
}

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; shortLabel: string }[] = [
  { code: 'hi', label: 'हिन्दी (Hindi)', shortLabel: 'हिन्दी' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'bho', label: 'भोजपुरी (Bhojpuri)', shortLabel: 'भोजपुरी' },
  { code: 'mr', label: 'मराठी (Marathi)', shortLabel: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)', shortLabel: 'ગુજરાતી' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)', shortLabel: 'ਪੰਜਾਬੀ' },
  { code: 'ta', label: 'தமிழ் (Tamil)', shortLabel: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు (Telugu)', shortLabel: 'తెలుగు' },
  { code: 'bn', label: 'বাংলা (Bengali)', shortLabel: 'বাংলা' },
];

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'all',
    labelEn: 'All Animals',
    labelHi: 'सभी पशु',
    subtitleEn: 'Full Mandi',
    subtitleHi: 'पूरा पशु बाजार',
  },
  {
    id: 'cow',
    labelEn: 'Cow',
    labelHi: 'गाय',
    subtitleEn: 'Gir & Sahiwal',
    subtitleHi: 'गिर व साहीवाल',
  },
  {
    id: 'buffalo',
    labelEn: 'Buffalo',
    labelHi: 'भैंस',
    subtitleEn: 'Murrah & Calf',
    subtitleHi: 'मुर्रा व कटिया',
  },
  {
    id: 'goat',
    labelEn: 'Goat',
    labelHi: 'बकरी',
    subtitleEn: 'Jamunapari',
    subtitleHi: 'जमुनापारी व सिरोही',
  },
  {
    id: 'horse',
    labelEn: 'Horse',
    labelHi: 'घोड़ा',
    subtitleEn: 'Marwari Breed',
    subtitleHi: 'मारवाड़ी घोड़ा',
  },
  {
    id: 'other',
    labelEn: 'Other Animals',
    labelHi: 'अन्य पशु',
    subtitleEn: 'Camel, Sheep, Bull',
    subtitleHi: 'ऊँट, भेड़, बैल',
  },
];

export interface TranslationPack {
  brandHindi: string;
  logoMotivation: string;
  growthMotivationTitle: string;
  growthMotivationSubtitle: string;
  navBrowse: string;
  navSell: string;
  navOrders: string;
  navAddresses: string;
  navPayments: string;
  navBag: string;
  navAdmin: string;
  navSettings: string;
  signIn: string;
  signOut: string;
  heroKicker: string;
  heroHeadline: string;
  heroSubcopy: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  searchPlaceholder: string;
  sellTitle: string;
  sellSubtitle: string;
  checkoutTitle: string;
  pinLabel: string;
  pinHelp: string;
  pinFetching: string;
  pinSynced: string;
  addToBag: string;
  buyNow: string;
  placeOrder: string;
  askWhatsapp: string;
}

const HI_BASE: TranslationPack = {
  brandHindi: 'पशुहाट',
  logoMotivation: 'स्वस्थ पशु, समृद्ध किसान · भारत की अपनी पशु मंडी',
  growthMotivationTitle: 'पशुहाट से जुड़ें — ज्यादा कमाएं और अपना व्यापार बढ़ाएं!',
  growthMotivationSubtitle:
    'बिना किसी बिचौलिए के सीधे खरीदारों तक पहुंचें, 20%–30% छूट ऑफर चलाएं और अपने डेयरी व पशु व्यापार को पूरे भारत में बढ़ाएं।',
  navBrowse: 'पशु देखें',
  navSell: 'पशु बेचें',
  navOrders: 'ऑर्डर',
  navAddresses: 'पता बुक',
  navPayments: 'भुगतान / बैंक',
  navBag: 'बैग',
  navAdmin: 'एडमिन',
  navSettings: 'सेटिंग्स',
  signIn: 'लॉगिन करें',
  signOut: 'लॉगआउट',
  heroKicker: 'पारंपरिक पशु मंडी · 20%–30% सीधी छूट ऑफर',
  heroHeadline: 'भैंस बछड़े सहित, गाय, बकरी, घोड़ा व सभी पशु 20%–30% छूट पर खरीदें।',
  heroSubcopy:
    'सीधे पशुपालकों से कम दाम में स्वस्थ पशु खरीदें। 150 किमी तक मुफ्त डिलीवरी, 6-अंक पिन कोड ऑटो-सिंक पता और व्हाट्सएप पूछताछ सुविधा।',
  heroPrimaryCta: '20–30% छूट वाले पशु देखें',
  heroSecondaryCta: 'अपना पशु बेचें',
  searchPlaceholder: 'गाय, मुर्रा भैंस, बकरी, घोड़ा या पिन कोड खोजें...',
  sellTitle: 'बिक्री के लिए पशु जोड़ें',
  sellSubtitle: 'पशु की फोटो अपलोड करें, 20%–30% छूट सेट करें और मुफ्त डिलीवरी दूरी सीमा चुनें।',
  checkoutTitle: 'डिलीवरी पता और ऑर्डर',
  pinLabel: '6 अंकों का पिन कोड (पता ऑटो-सिंक)',
  pinHelp: 'पोस्ट ऑफिस, जिला और राज्य स्वतः भरने के लिए 6 अंकों का पिन कोड दर्ज करें',
  pinFetching: 'इंडिया पोस्ट से पता खोजा जा रहा है...',
  pinSynced: 'इंडिया पोस्ट से सिंक हो गया',
  addToBag: 'बैग में जोड़ें',
  buyNow: 'अभी खरीदें',
  placeOrder: 'ऑर्डर कन्फर्म करें',
  askWhatsapp: 'व्हाट्सएप पर पूछें',
};

const EN_BASE: TranslationPack = {
  brandHindi: 'पशुहाट',
  logoMotivation: 'Healthy Livestock, Prosperous Farmers · India’s Trusted Mandi',
  growthMotivationTitle: 'Join PashuHaat — Earn More & Grow Your Livestock Business!',
  growthMotivationSubtitle:
    'Sell directly to verified buyers without middlemen, run 20%–30% farm offers, and scale your dairy and livestock trade nationwide.',
  navBrowse: 'Browse',
  navSell: 'Sell Animal',
  navOrders: 'Orders',
  navAddresses: 'Addresses',
  navPayments: 'Payments',
  navBag: 'Bag',
  navAdmin: 'Admin',
  navSettings: 'Settings',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  heroKicker: 'Traditional Pashu Mandi · 20%–30% Direct Farm Discount',
  heroHeadline: 'Lowest prices on healthy cows, buffaloes with calf, goats, horses & all livestock.',
  heroSubcopy:
    'Shop directly from verified farms with 20% to 30% direct discount, Free Delivery up to 150 km, PIN-synced doorstep address, and instant WhatsApp support.',
  heroPrimaryCta: 'Shop 20–30% Off Deals',
  heroSecondaryCta: 'Sell Your Animal',
  searchPlaceholder: 'Try Gir Cow, Murrah Bhais, Bakri, Horse, or PIN 302001...',
  sellTitle: 'List an Animal for Sale',
  sellSubtitle: 'Upload animal photo, set 20%–30% offer discount, and define your free delivery distance limit.',
  checkoutTitle: 'Delivery & Checkout',
  pinLabel: '6-Digit PIN Code (Auto-Syncs Address)',
  pinHelp: 'Enter 6 digits to automatically fetch Post Office, District & State',
  pinFetching: 'Fetching India Post details...',
  pinSynced: 'Synced via India Post',
  addToBag: 'Add to Bag',
  buyNow: 'Buy Now',
  placeOrder: 'Confirm & Place Order',
  askWhatsapp: 'Ask on WhatsApp',
};

export const COPY: Record<LanguageCode, TranslationPack> = {
  hi: HI_BASE,
  en: EN_BASE,
  bho: {
    ...HI_BASE,
    logoMotivation: 'स्वस्थ पशु, खुशहाल किसान · हमार आपन पशुहाट',
    growthMotivationTitle: 'पशुहाट से जुड़ीं — ज्यादा कमाई करीं आ आपन व्यापार बढ़ाईं!',
    heroHeadline: 'भैंस बछड़ा सहित, गाय, बकरी, घोड़ा आ सब पशु 20%–30% छूट पर खरीदीं।',
    heroPrimaryCta: 'पशु देखीं',
    heroSecondaryCta: 'पशु बेचीं',
    navBrowse: 'पशु देखीं',
    navSell: 'पशु बेचीं',
    signIn: 'लॉगिन करीं',
  },
  mr: {
    ...HI_BASE,
    logoMotivation: 'निरोगी पशुधन, समृद्ध शेतकरी · भारताची पशु मंडी',
    growthMotivationTitle: 'पशुहाट सोबत जोडा — जास्त कमवा आणि व्यवसाय वाढवा!',
    navBrowse: 'पशू पहा',
    navSell: 'पशू विका',
    navOrders: 'ऑर्डर्स',
    navAddresses: 'पत्ता',
    navPayments: 'पेमेंट / बँक',
    heroHeadline: 'म्हैस वासरासह, गाय, शेळी, घोडा व सर्व पशू 20%–30% सवलतीत खरेदी करा.',
    signIn: 'लॉगिन करा',
  },
  gu: {
    ...HI_BASE,
    logoMotivation: 'તંદુરસ્ત પશુ, સમૃદ્ધ ખેડૂત · ભારતની પશુ મંડી',
    growthMotivationTitle: 'પશુહાટ સાથે જોડાઓ — વધુ કમાઓ અને વેપાર વધારો!',
    navBrowse: 'પશુ જુઓ',
    navSell: 'પશુ વેચો',
    navOrders: 'ઓર્ડર',
    navAddresses: 'સરનામું',
    navPayments: 'ચુકવણી / બેંક',
    heroHeadline: 'ભેંસ બચ્ચા સાથે, ગાય, બકરી, ઘોડો અને તમામ પશુઓ 20%–30% ડિસ્કાઉન્ટમાં ખરીદો.',
    signIn: 'લોગિન કરો',
  },
  pa: {
    ...HI_BASE,
    logoMotivation: 'ਤੰਦਰੁਸਤ ਪਸ਼ੂ, ਖੁਸ਼ਹਾਲ ਕਿਸਾਨ · ਭਾਰਤ ਦੀ ਪਸ਼ੂ ਮੰਡੀ',
    growthMotivationTitle: 'ਪਸ਼ੂਹਾਟ ਨਾਲ ਜੁੜੋ — ਵੱਧ ਕਮਾਓ ਅਤੇ ਕਾਰੋਬਾਰ ਵਧਾਓ!',
    navBrowse: 'ਪਸ਼ੂ ਵੇਖੋ',
    navSell: 'ਪਸ਼ੂ ਵੇਚੋ',
    navOrders: 'ਆਰਡਰ',
    navAddresses: 'ਪਤਾ',
    navPayments: 'ਭੁਗਤਾਨ / ਬੈਂਕ',
    heroHeadline: 'ਮੱਝ ਕੱਟੇ ਸਮੇਤ, ਗਾਂ, ਬੱਕਰੀ, ਘੋੜਾ ਅਤੇ ਸਾਰੇ ਪਸ਼ੂ 20%–30% ਛੋਟ ਤੇ ਖਰੀਦੋ।',
    signIn: 'ਲੌਗਇਨ ਕਰੋ',
  },
  ta: {
    ...EN_BASE,
    logoMotivation: 'ஆரோக்கியமான கால்நடைகள், வளமான விவசாயிகள்',
    growthMotivationTitle: 'PashuHaat உடன் இணையுங்கள் — அதிகம் சம்பாதித்து வணிகத்தை வளர்க்கவும்!',
    navBrowse: 'விலங்குகள்',
    navSell: 'விற்க',
    navOrders: 'ஆர்டர்கள்',
    navAddresses: 'முகவரி',
    navPayments: 'வங்கி / UPI',
    signIn: 'உள்நுழைக',
  },
  te: {
    ...EN_BASE,
    logoMotivation: 'ఆరోగ్యకరమైన పశువులు, సంపన్న రైతులు',
    growthMotivationTitle: 'PashuHaat తో చేరండి — ఎక్కువ సంపాదించి వ్యాపారాన్ని పెంచుకోండి!',
    navBrowse: 'పశువులు',
    navSell: 'అమ్మండి',
    navOrders: 'ఆర్డర్లు',
    navAddresses: 'చిరునామా',
    navPayments: 'బ్యాంక్ / UPI',
    signIn: 'లాగిన్',
  },
  bn: {
    ...EN_BASE,
    logoMotivation: 'সুস্থ গবাদি পশু, সমৃদ্ধ কৃষক · ভারতের পশু হাট',
    growthMotivationTitle: 'পশুহাটে যোগ দিন — বেশি আয় করুন ও ব্যবসা বাড়ান!',
    navBrowse: 'পশু দেখুন',
    navSell: 'পশু বিক্রি',
    navOrders: 'অর্ডার',
    navAddresses: 'ঠিকানা',
    navPayments: 'পেমেন্ট / ব্যাংক',
    signIn: 'লগইন করুন',
  },
};

export function getTranslation(lang: LanguageCode): TranslationPack {
  return COPY[lang] || HI_BASE;
}
