import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Building2,
  Globe,
  Home,
  Mail,
  MapPin,
  Menu,
  Mic,
  MicOff,
  Package,
  Phone,
  PlusCircle,
  Search,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { auth } from './lib/firebase';
import {
  ensureUserProfile,
  extractTenDigitPhone,
  fetchPaymentMethods,
  fetchUserAddresses,
  fetchUserOrders,
  subscribeListings,
  updateUserPreferredLanguage,
} from './lib/firestoreService';
import {
  clearMobileSession,
  getLocalAddresses,
  getLocalListings,
  getLocalOrders,
  getLocalPaymentMethods,
  getSavedMobileSession,
} from './lib/localStoreFallback';
import { useVoiceSearch } from './lib/useVoiceSearch';
import { ADMIN_MOBILE_DIGITS } from './lib/whatsapp';
import { APP_LOGO_IMAGE, STARTER_LISTINGS } from './data/starterListings';
import { CATEGORIES, getTranslation, LANGUAGE_OPTIONS } from './data/translations';
import type {
  AnimalCategory,
  AppUser,
  CartItem,
  DeliveryAddress,
  LanguageCode,
  LivestockListing,
  LivestockOrder,
  PaymentMethodRecord,
} from './types/livestock';
import { Header, type AppView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ListingCard } from './components/ListingCard';
import { ListingDetailModal } from './components/ListingDetailModal';
import { SellAnimalView } from './components/SellAnimalView';
import { AddressBookView } from './components/AddressBookView';
import { PaymentsView } from './components/PaymentsView';
import { OrdersView } from './components/OrdersView';
import { AdminPanelView } from './components/AdminPanelView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { MenuSettingsDrawer } from './components/MenuSettingsDrawer';
import { AuthModal } from './components/AuthModal';

const VOICE_ALIASES: Record<string, string[]> = {
  गाय: ['cow', 'gir', 'sahiwal', 'tharparkar', 'गाय'],
  भैंस: ['buffalo', 'murrah', 'jaffarabadi', 'भैंस', 'bhais'],
  भैस: ['buffalo', 'murrah', 'भैंस', 'bhais'],
  बकरी: ['goat', 'jamunapari', 'sirohi', 'बकरी', 'bakri'],
  बकरा: ['goat', 'बकरी', 'bakra'],
  घोड़ा: ['horse', 'marwari', 'kathiawari', 'घोड़ा', 'ghoda'],
  घोड़ी: ['horse', 'ghoda', 'घोड़ा'],
  ऊंट: ['camel', 'other', 'ऊँट'],
  ऊँट: ['camel', 'other', 'ऊँट'],
  भेड़: ['sheep', 'other', 'भेड़'],
  बैल: ['bull', 'ox', 'other', 'बैल'],
  गिर: ['gir', 'cow'],
  मुर्रा: ['murrah', 'buffalo'],
  साहीवाल: ['sahiwal', 'cow'],
  जमुनापारी: ['jamunapari', 'goat'],
  मारवाड़ी: ['marwari', 'horse'],
  जयपुर: ['jaipur'],
  रोहतक: ['rohtak'],
  लखनऊ: ['lucknow'],
  पटना: ['patna'],
  दरभंगा: ['darbhanga'],
};

function expandSearchTerms(rawQuery: string): string[] {
  const lower = rawQuery.trim().toLowerCase();
  if (!lower) return [];
  const words = lower.split(/\s+/).filter(Boolean);
  const terms = new Set<string>([lower]);
  for (const w of words) {
    terms.add(w);
    const mapped = VOICE_ALIASES[w];
    if (mapped) {
      mapped.forEach((alias) => terms.add(alias));
    }
  }
  return Array.from(terms);
}

function toAppUserFromFirebase(fbUser: User): AppUser {
  const phone10 = extractTenDigitPhone(fbUser.phoneNumber);
  return {
    uid: fbUser.uid,
    displayName:
      fbUser.displayName ||
      (phone10 ? `किसान ${phone10.slice(-4)}` : fbUser.email?.split('@')[0] || 'किसान'),
    email: fbUser.email || '',
    phone: phone10,
    authMode: 'firebase',
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('browse');
  const [lang, setLang] = useState<LanguageCode>('hi');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [mobileOtpUser, setMobileOtpUser] = useState<AppUser | null>(() => getSavedMobileSession());
  const [authReady, setAuthReady] = useState(false);

  const [firestoreListings, setFirestoreListings] = useState<LivestockListing[]>([]);
  const [localListings, setLocalListings] = useState<LivestockListing[]>(() => getLocalListings());
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>([]);
  const [purchases, setPurchases] = useState<LivestockOrder[]>([]);
  const [sales, setSales] = useState<LivestockOrder[]>([]);

  const [selectedCategory, setSelectedCategory] = useState<AnimalCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [freeDeliveryOnly, setFreeDeliveryOnly] = useState(false);

  const [selectedListing, setSelectedListing] = useState<LivestockListing | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const catalogRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = getTranslation(lang);
  const isHindi = lang !== 'en';

  const scrollToSearchResults = useCallback(() => {
    setActiveView('browse');
    setTimeout(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }, []);

  const handleVoiceTranscript = useCallback(
    (spokenText: string, isFinal: boolean) => {
      setSearchQuery(spokenText);
      setSelectedCategory('all');
      if (activeView !== 'browse') {
        setActiveView('browse');
      }
      if (isFinal) {
        scrollToSearchResults();
      }
    },
    [activeView, scrollToSearchResults],
  );

  const {
    isListening,
    liveTranscript,
    voiceError,
    clearVoiceError,
    toggleListening,
  } = useVoiceSearch(lang, handleVoiceTranscript);

  const handleMicTap = useCallback(() => {
    if (!isListening) {
      scrollToSearchResults();
      searchInputRef.current?.focus({ preventScroll: true });
    }
    toggleListening();
  }, [isListening, scrollToSearchResults, toggleListening]);

  const appUser: AppUser | null = useMemo(() => {
    if (firebaseUser) return toAppUserFromFirebase(firebaseUser);
    return mobileOtpUser;
  }, [firebaseUser, mobileOtpUser]);

  const isAdmin = useMemo(() => {
    if (!appUser) return false;
    return extractTenDigitPhone(appUser.phone) === ADMIN_MOBILE_DIGITS;
  }, [appUser]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const refreshLocalListings = useCallback(() => {
    setLocalListings(getLocalListings());
  }, []);

  const refreshAddresses = useCallback(async () => {
    if (!appUser) {
      setAddresses([]);
      return;
    }
    if (appUser.authMode === 'firebase') {
      const list = await fetchUserAddresses(appUser.uid);
      setAddresses(list);
    } else {
      setAddresses(getLocalAddresses(appUser.uid));
    }
  }, [appUser]);

  const refreshPayments = useCallback(async () => {
    if (!appUser) {
      setPaymentMethods([]);
      return;
    }
    if (appUser.authMode === 'firebase') {
      const list = await fetchPaymentMethods(appUser.uid);
      setPaymentMethods(list);
    } else {
      setPaymentMethods(getLocalPaymentMethods(appUser.uid));
    }
  }, [appUser]);

  const refreshOrders = useCallback(async () => {
    if (!appUser) {
      setPurchases([]);
      setSales([]);
      return;
    }
    if (appUser.authMode === 'firebase') {
      const { purchases: p, sales: s } = await fetchUserOrders(appUser.uid);
      setPurchases(p);
      setSales(s);
    } else {
      const all = getLocalOrders();
      setPurchases(all.filter((o) => o.buyerId === appUser.uid));
      setSales(all.filter((o) => o.sellerId === appUser.uid));
    }
  }, [appUser]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        void ensureUserProfile(fbUser, lang).then((profile) => {
          if (profile.preferredLanguage && LANGUAGE_OPTIONS.some((o) => o.code === profile.preferredLanguage)) {
            setLang(profile.preferredLanguage);
          }
        });
      }
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (appUser) {
      void refreshAddresses();
      void refreshPayments();
      void refreshOrders();
    } else {
      setAddresses([]);
      setPaymentMethods([]);
      setPurchases([]);
      setSales([]);
    }
  }, [appUser, refreshAddresses, refreshPayments, refreshOrders]);

  useEffect(() => {
    const unsubListings = subscribeListings((items) => {
      setFirestoreListings(items);
    });
    return unsubListings;
  }, []);

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setLang(nextLang);
    if (firebaseUser) {
      void updateUserPreferredLanguage(firebaseUser.uid, nextLang);
    }
  };

  const handleSignOut = async () => {
    clearMobileSession();
    setMobileOtpUser(null);
    if (firebaseUser) {
      await signOut(auth);
    }
    showToast(isHindi ? 'सफलतापूर्वक लॉगआउट हो गया' : 'Signed out successfully');
  };

  const allListings = useMemo(() => {
    return [...localListings, ...firestoreListings, ...STARTER_LISTINGS];
  }, [localListings, firestoreListings]);

  const myListings = useMemo(() => {
    if (!appUser) return [];
    return [...localListings, ...firestoreListings].filter((l) => l.sellerId === appUser.uid);
  }, [localListings, firestoreListings, appUser]);

  const countsByCategory = useMemo(() => {
    const counts: Record<AnimalCategory | 'all', number> = {
      all: allListings.length,
      cow: 0,
      buffalo: 0,
      goat: 0,
      horse: 0,
      other: 0,
    };
    for (const item of allListings) {
      if (item.category in counts) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [allListings]);

  const filteredListings = useMemo(() => {
    const terms = expandSearchTerms(searchQuery);
    const list = allListings.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (freeDeliveryOnly && item.freeDeliveryKm <= 0) return false;
      if (terms.length === 0) return true;
      const haystack = [
        item.title,
        item.breed,
        item.subType,
        item.category,
        item.locationCity,
        item.locationState,
        item.pincode,
        item.sellerName,
        item.description,
      ]
        .join(' ')
        .toLowerCase();
      return terms.some((term) => haystack.includes(term));
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.priceInr - b.priceInr);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.priceInr - a.priceInr);
    }
    return list;
  }, [allListings, selectedCategory, freeDeliveryOnly, searchQuery, sortBy]);

  const handleAddToCart = (listing: LivestockListing) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.listing.id === listing.id);
      if (existing) {
        return prev.map((c) =>
          c.listing.id === listing.id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { listing, quantity: 1 }];
    });
    showToast(isHindi ? `${listing.breed} बैग में जोड़ा गया` : `${listing.breed} added to bag`);
  };

  const handleBuyNow = (listing: LivestockListing) => {
    setCart((prev) => {
      const exists = prev.some((c) => c.listing.id === listing.id);
      if (exists) return prev;
      return [...prev, { listing, quantity: 1 }];
    });
    setSelectedListing(null);
    setCartOpen(true);
  };

  const handleUpdateQty = (listingId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.listing.id === listingId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  };

  const handleRemoveItem = (listingId: string) => {
    setCart((prev) => prev.filter((c) => c.listing.id !== listingId));
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-[#F8F7FA] text-stone-900 pb-14">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenMenuDrawer={() => setMenuDrawerOpen(true)}
        user={authReady ? appUser : null}
        isAdmin={isAdmin}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={() => void handleSignOut()}
        lang={lang}
        onChangeLang={handleLanguageChange}
        isListening={isListening}
        onToggleVoice={handleMicTap}
      />

      <main className="flex-1 w-full max-w-full overflow-x-hidden">
        {activeView === 'browse' && (
          <>
            <HeroSection
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onScrollToCatalog={scrollToSearchResults}
              onGoToSell={() => setActiveView('sell')}
              lang={lang}
              countsByCategory={countsByCategory}
            />

            <section
              ref={catalogRef}
              id="catalog-section"
              className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-200 mb-6">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                    {CATEGORIES.find((c) => c.id === selectedCategory)?.[
                      isHindi ? 'labelHi' : 'labelEn'
                    ] || 'Livestock'}
                  </h2>
                  <p className="text-xs text-stone-500 mt-1 tabular-nums">
                    {filteredListings.length}{' '}
                    {isHindi ? 'पशु · 20%–30% छूट ऑफर' : 'animals · 20%–30% farm discount active'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  {/* Search Box Directly Linked to 1-Tap Live Voice Mic */}
                  <div className="relative flex-1 min-w-[220px] sm:w-80 flex items-center">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full pl-9 pr-11 py-2.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                    />
                    <button
                      type="button"
                      onClick={handleMicTap}
                      aria-label={isListening ? 'Stop voice listening' : 'Speak to search'}
                      title={isHindi ? 'माइक पर टैप कर बोलें' : 'Tap once & speak to search'}
                      className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-colors cursor-pointer ${
                        isListening
                          ? 'bg-red-600 text-white'
                          : 'bg-[#FDF2FA] text-[#9F2089] hover:bg-[#FAE6F6]'
                      }`}
                    >
                      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                  </div>

                  <select
                    aria-label="Sort listings"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')
                    }
                    className="px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs font-medium text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                  >
                    <option value="featured">
                      {isHindi ? 'क्रम: प्रमुख' : 'Sort: Featured'}
                    </option>
                    <option value="price_asc">
                      {isHindi ? 'कीमत: कम से ज्यादा' : 'Price: Low to High'}
                    </option>
                    <option value="price_desc">
                      {isHindi ? 'कीमत: ज्यादा से कम' : 'Price: High to Low'}
                    </option>
                  </select>

                  <select
                    aria-label="Choose language"
                    value={lang}
                    onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                    className="px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs font-semibold text-[#9F2089] focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Voice Listening Status Banner */}
              {(isListening || voiceError) && (
                <div
                  className={`mb-5 px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                    isListening
                      ? 'bg-[#FDF2FA] border-[#F3CBEB] text-[#9F2089]'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mic className="w-4 h-4 shrink-0" />
                    <span className="font-semibold truncate">
                      {isListening
                        ? liveTranscript
                          ? `${isHindi ? 'सुन रहा है:' : 'Heard:'} "${liveTranscript}"`
                          : isHindi
                            ? 'सुन रहा है... बोलिए (जैसे: गिर गाय, मुर्रा भैंस, बकरी, घोड़ा, दरभंगा)'
                            : 'Listening... Speak now to search'
                        : voiceError}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isListening) handleMicTap();
                      clearVoiceError();
                    }}
                    aria-label="Close voice status"
                    className="p-1 rounded hover:bg-black/5 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {filteredListings.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                  <p className="text-sm text-stone-600 mb-4">
                    {isHindi
                      ? 'इस श्रेणी या खोज में कोई पशु नहीं मिला।'
                      : 'No livestock matched your current search or category filter.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setFreeDeliveryOnly(false);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#9F2089] rounded-lg cursor-pointer"
                  >
                    {isHindi ? 'सभी पशु दिखाएं' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {filteredListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      onSelect={setSelectedListing}
                      onAddToCart={handleAddToCart}
                      lang={lang}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Middle Contact & Business Query Section (bich contact) */}
            <section
              id="contact-section"
              className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4"
            >
              <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#9F2089]">
                      <Globe className="w-4 h-4 shrink-0" />
                      <span>pashutaalmel.Com</span>
                      <span aria-hidden="true">·</span>
                      <span>{isHindi ? 'संपर्क एवं व्यापार पूछताछ' : 'Contact & Business Query'}</span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-stone-900">
                      A K Yadav — PashuHaat / pashutaalmel.Com
                    </h2>
                    <p className="text-sm text-stone-700 flex items-start gap-2 leading-relaxed">
                      <MapPin className="w-4 h-4 text-[#038D63] shrink-0 mt-0.5" />
                      <span>
                        Village-Ghongheya, Laxmanpur, Block-Benipur, Darbhanga, Bihar, Pin - 847201
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                    <a
                      href="mailto:amitjiydv4sindia@gmail.com"
                      className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#FDF2FA] border border-[#F3CBEB] hover:bg-[#FAE6F6] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#9F2089] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-stone-500">
                          For Any Business Query
                        </p>
                        <p className="text-xs font-semibold text-[#9F2089] break-all">
                          amitjiydv4sindia@gmail.com
                        </p>
                      </div>
                    </a>

                    <a
                      href="tel:+919241287617"
                      className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#038D63] shrink-0" />
                      <div>
                        <p className="text-[11px] font-medium text-stone-500">
                          {isHindi ? 'मोबाइल / हेल्पलाइन' : 'Mobile Number'}
                        </p>
                        <p className="font-mono text-sm font-bold text-[#038D63] tabular-nums">
                          9241287617
                        </p>
                      </div>
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* PIN-Synced Delivery, Payments & Growth Invitation Section */}
            <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6">
              <div className="bg-[#3C0D33] text-white rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <p className="text-xs font-medium text-amber-300">
                    {isHindi
                      ? 'पिन कोड ऑटो-सिंक + मुफ्त डिलीवरी + सुरक्षित पेमेंट'
                      : 'PIN-Code Auto-Sync + Free Delivery Radius + All Payments'}
                  </p>
                  <h2
                    className="font-display text-2xl sm:text-3xl font-semibold leading-snug"
                    style={{ textWrap: 'balance' }}
                  >
                    {t.growthMotivationTitle}
                  </h2>
                  <p className="text-sm text-stone-200 leading-relaxed max-w-xl">
                    {t.growthMotivationSubtitle}
                  </p>
                </div>

                <div className="lg:col-span-5 flex flex-col gap-3 lg:items-end">
                  <div className="flex items-center gap-2.5 text-xs text-stone-200">
                    <Truck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>
                      {isHindi
                        ? '60–150 किमी तक मुफ्त पशु डिलीवरी सुविधा'
                        : 'Free delivery up to 60–150 km radius'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-stone-200 mb-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>
                      {isHindi
                        ? 'बैंक खाता, UPI, KCC और कैश ऑन डिलीवरी उपलब्ध'
                        : 'Bank Account, UPI, KCC & Cash on Delivery'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveView('payments')}
                      className="px-5 py-2.5 bg-white text-[#9F2089] hover:bg-stone-100 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      {isHindi ? 'बैंक / UPI जोड़ें' : 'Add Bank / UPI'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('sell')}
                      className="px-5 py-2.5 bg-[#9F2089] border border-white/20 text-white hover:bg-[#841972] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      {isHindi ? 'फोटो के साथ पशु बेचें' : 'Upload & Sell Animal'}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'sell' && (
          <SellAnimalView
            user={appUser}
            myListings={myListings}
            onRequireAuth={() => setAuthModalOpen(true)}
            onListingCreated={() => {
              refreshLocalListings();
              showToast(isHindi ? 'पशु सूचीबद्ध हो गया!' : 'Listing published');
            }}
            lang={lang}
          />
        )}

        {activeView === 'addresses' && (
          <AddressBookView
            user={appUser}
            addresses={addresses}
            onRefreshAddresses={refreshAddresses}
            onRequireAuth={() => setAuthModalOpen(true)}
            lang={lang}
          />
        )}

        {activeView === 'payments' && (
          <PaymentsView
            user={appUser}
            paymentMethods={paymentMethods}
            onRefreshPayments={refreshPayments}
            onRequireAuth={() => setAuthModalOpen(true)}
            lang={lang}
          />
        )}

        {activeView === 'orders' && (
          <OrdersView
            user={appUser}
            purchases={purchases}
            sales={sales}
            onRefreshOrders={refreshOrders}
            onRequireAuth={() => setAuthModalOpen(true)}
            lang={lang}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            user={appUser}
            isAdmin={isAdmin}
            listings={allListings}
            onListingsChanged={refreshLocalListings}
            lang={lang}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 bg-white mt-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-start gap-3">
            <img
              src={APP_LOGO_IMAGE}
              alt="पशुहाट"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-stone-200 shrink-0"
            />
            <div className="space-y-0.5">
              <div>
                <span className="font-display text-base font-bold text-[#9F2089] mr-2">
                  {t.brandHindi}
                </span>
                <span className="font-semibold text-stone-700">pashutaalmel.Com</span>
              </div>
              <p>
                A K Yadav · Village-Ghongheya, Laxmanpur, Block-Benipur, Darbhanga, Bihar Pin-847201
              </p>
              <p>
                Business Query: amitjiydv4sindia@gmail.com · Mobile: 9241287617
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setActiveView('browse')} className="hover:text-[#9F2089] cursor-pointer">
              {t.navBrowse}
            </button>
            <button type="button" onClick={() => setActiveView('sell')} className="hover:text-[#9F2089] cursor-pointer">
              {t.navSell}
            </button>
            <button type="button" onClick={() => setActiveView('payments')} className="hover:text-[#9F2089] cursor-pointer">
              {t.navPayments}
            </button>
            <button type="button" onClick={() => setActiveView('addresses')} className="hover:text-[#9F2089] cursor-pointer">
              {t.navAddresses}
            </button>
            <button type="button" onClick={() => setActiveView('orders')} className="hover:text-[#9F2089] cursor-pointer">
              {t.navOrders}
            </button>
          </div>
        </div>
      </footer>

      {/* Always-Live Floating 1-Tap Voice Search Mic Button (Linked to Search Box) */}
      <button
        type="button"
        onClick={handleMicTap}
        aria-label={isListening ? 'Stop voice search' : 'Tap once and speak to search'}
        className={`fixed bottom-16 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full shadow-lg border text-xs font-semibold transition-colors cursor-pointer ${
          isListening
            ? 'bg-red-600 text-white border-red-700'
            : 'bg-[#9F2089] hover:bg-[#841972] text-white border-[#841972]'
        }`}
      >
        {isListening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
        <span>{isListening ? (isHindi ? 'सुन रहा है...' : 'Listening...') : isHindi ? 'बोलकर खोजें' : 'Speak'}</span>
      </button>

      {/* Always-Visible Essential Bottom Navigation Bar */}
      <nav
        aria-label="Essential quick navigation"
        className="fixed bottom-0 inset-x-0 z-40 w-full bg-white/95 backdrop-blur-sm border-t border-stone-200 h-[52px] px-1 flex items-center justify-around shadow-sm"
      >
        <button
          type="button"
          onClick={() => setActiveView('browse')}
          className={`flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            activeView === 'browse' ? 'text-[#9F2089]' : 'text-stone-600'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>{t.navBrowse}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('sell')}
          className={`flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            activeView === 'sell' ? 'text-[#9F2089]' : 'text-stone-600'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t.navSell}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('payments')}
          className={`flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            activeView === 'payments' ? 'text-[#9F2089]' : 'text-stone-600'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>{t.navPayments}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('addresses')}
          className={`flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            activeView === 'addresses' ? 'text-[#9F2089]' : 'text-stone-600'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>{t.navAddresses}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('orders')}
          className={`flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
            activeView === 'orders' ? 'text-[#9F2089]' : 'text-stone-600'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{t.navOrders}</span>
        </button>
        <button
          type="button"
          onClick={() => setMenuDrawerOpen(true)}
          className="flex flex-col items-center justify-center text-[10px] font-semibold text-stone-600 hover:text-[#9F2089] cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>{t.navSettings}</span>
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveView('admin')}
            className={`flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
              activeView === 'admin' ? 'text-[#9F2089]' : 'text-stone-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t.navAdmin}</span>
          </button>
        )}
      </nav>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-28 right-4 z-50 px-4 py-2.5 bg-[#9F2089] text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <ListingDetailModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        lang={lang}
      />

      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        user={appUser}
        addresses={addresses}
        paymentMethods={paymentMethods}
        onRefreshAddresses={refreshAddresses}
        onOpenPaymentsPage={() => setActiveView('payments')}
        onRequireAuth={() => setAuthModalOpen(true)}
        onOrderComplete={() => {
          void refreshOrders();
        }}
        lang={lang}
      />

      <MenuSettingsDrawer
        isOpen={menuDrawerOpen}
        onClose={() => setMenuDrawerOpen(false)}
        activeView={activeView}
        onNavigate={setActiveView}
        user={appUser}
        isAdmin={isAdmin}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={() => void handleSignOut()}
        lang={lang}
        onChangeLang={handleLanguageChange}
        freeDeliveryOnly={freeDeliveryOnly}
        onToggleFreeDeliveryOnly={() => setFreeDeliveryOnly((prev) => !prev)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onMobileOtpSuccess={(mobileUser) => {
          setMobileOtpUser(mobileUser);
          showToast(
            isHindi
              ? `+91 ${mobileUser.phone} से लॉगिन सफल`
              : `Signed in with +91 ${mobileUser.phone}`,
          );
        }}
        lang={lang}
      />
    </div>
  );
}
