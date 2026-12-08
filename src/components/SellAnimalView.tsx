import { useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import type {
  AnimalCategory,
  AnimalGender,
  AppUser,
  LanguageCode,
  LivestockListing,
} from '../types/livestock';
import {
  createListing,
  deleteListing,
  formatInr,
  generateDocId,
  updateListingStatus,
} from '../lib/firestoreService';
import {
  deleteLocalListing,
  saveLocalListing,
  updateLocalListing,
} from '../lib/localStoreFallback';
import { isValidIndianPincode, lookupIndianPincode } from '../lib/pincodeService';
import { OTHER_ANIMAL_SUBTYPES } from '../data/starterListings';
import { getTranslation } from '../data/translations';
import { SuggestionInput } from './SuggestionInput';

interface SellAnimalViewProps {
  user: AppUser | null;
  myListings: LivestockListing[];
  onRequireAuth: () => void;
  onListingCreated: () => void;
  lang: LanguageCode;
}

const MAIN_CATEGORY_OPTIONS: { id: AnimalCategory; en: string; hi: string; defaultSub: string }[] = [
  { id: 'cow', en: 'Cow (गाय)', hi: 'गाय (Cow)', defaultSub: 'Dairy Cow' },
  { id: 'buffalo', en: 'Buffalo (भैंस)', hi: 'भैंस (Buffalo)', defaultSub: 'Dairy Buffalo' },
  { id: 'goat', en: 'Goat (बकरी)', hi: 'बकरी (Goat)', defaultSub: 'Breeding & Dairy Goat' },
  { id: 'horse', en: 'Horse (घोड़ा)', hi: 'घोड़ा (Horse)', defaultSub: 'Riding & Stud Horse' },
  { id: 'other', en: 'Other Animals (अन्य पशु)', hi: 'अन्य पशु (Other)', defaultSub: OTHER_ANIMAL_SUBTYPES[0] },
];

const TITLE_SUGGESTIONS: Record<AnimalCategory, string[]> = {
  cow: [
    'शुद्ध गिर गाय बछड़े सहित — 16 लीटर दूध',
    'साहीवाल दुधारू गाय — 18 लीटर प्रतिदिन',
    'HF क्रॉस गाय पहले ब्यात की — 20 लीटर दूध',
    'थारपारकर स्वस्थ गाय — टीकाकरण पूर्ण',
  ],
  buffalo: [
    'मुर्रा भैंस कटिया (बछड़े) सहित — 18 लीटर दूध',
    'जाफराबादी भारी भैंस — 20 लीटर दूध',
    'नीली रावी दुधारू भैंस — शांत स्वभाव',
    'बन्नी नस्ल की स्वस्थ भैंस व बछड़ा',
  ],
  goat: [
    'जमुनापारी नस्ल की दुधारू बकरी',
    'सिरोही बकरा व बकरी जोड़ी — स्वस्थ वजन',
    'बरबरी बकरी 2 बच्चों सहित',
    'बीटल नस्ल प्रजनन बकरा',
  ],
  horse: [
    'मारवाड़ी सफेद घोड़ा — शानदार चाल',
    'काठियावाड़ी नस्ल का स्वस्थ घोड़ा',
    'नुकरा शुभ घोड़ा — शादी व सवारी हेतु',
    'सिंधी युवा घोड़ा प्रशिक्षित',
  ],
  other: [
    'बीकानेरी ऊँट स्वस्थ व मजबूत',
    'मारवाड़ी भेड़ प्रजनन जोड़ी',
    'हरियाणा नस्ल का जवान बैल',
    'कड़कनाथ व देसी मुर्गी फार्म लॉट',
  ],
};

const BREED_SUGGESTIONS: Record<AnimalCategory, string[]> = {
  cow: ['Gir (गिर)', 'Sahiwal (साहीवाल)', 'Tharparkar (थारपारकर)', 'Red Sindhi', 'Rathi', 'HF Cross'],
  buffalo: ['Murrah (मुर्रा)', 'Jaffarabadi (जाफराबादी)', 'Mehsana (मेहसाणा)', 'Nili-Ravi', 'Banni'],
  goat: ['Jamunapari (जमुनापारी)', 'Sirohi (सिरोही)', 'Barbari (बरबरी)', 'Beetal', 'Osmanabadi'],
  horse: ['Marwari (मारवाड़ी)', 'Kathiawari (काठियावाड़ी)', 'Nukra', 'Sindhi', 'Zanskari'],
  other: ['Bikaneri Camel', 'Marwari Sheep', 'Hariana Bull', 'Kadaknath Poultry', 'Gaddi Dog'],
};

const DESCRIPTION_SUGGESTIONS = [
  'टीकाकरण पूर्ण (FMD + HS), हरी चारा व खली खाने वाली शांत स्वभाव की स्वस्थ पशु। होम डिलीवरी उपलब्ध।',
  '2nd lactation, high fat milk yield, veterinary health certificate ready, and safe transport available.',
  'स्वस्थ व चंचल, समय पर सभी टीके लगे हैं। खरीदने से पहले वीडियो कॉल या व्हाट्सएप पर देख सकते हैं।',
];

const PIN_SUGGESTIONS = [
  { value: '302001', label: 'Jaipur, Rajasthan' },
  { value: '124001', label: 'Rohtak, Haryana' },
  { value: '362001', label: 'Junagadh, Gujarat' },
  { value: '226001', label: 'Lucknow, UP' },
  { value: '800001', label: 'Patna, Bihar' },
];

const DISCOUNT_PRESETS = [20, 25, 28, 30];
const DISTANCE_PRESETS = [50, 100, 150, 200];

async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read selected image file.'));
      image.src = objectUrl;
    });

    const maxWidth = 560;
    const scale = Math.min(1, maxWidth / img.width);
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unsupported.');
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.68);
    if (dataUrl.length > 95000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.45);
    }
    if (dataUrl.length > 105000) {
      throw new Error('Selected photo is too dense. Please choose a smaller photo.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function SellAnimalView({
  user,
  myListings,
  onRequireAuth,
  onListingCreated,
  lang,
}: SellAnimalViewProps) {
  const t = getTranslation(lang);
  const isHindi = lang !== 'en';

  const [category, setCategory] = useState<AnimalCategory>('cow');
  const [subType, setSubType] = useState('Dairy Cow');
  const [sellerName, setSellerName] = useState(user?.displayName || '');
  const [title, setTitle] = useState('');
  const [breed, setBreed] = useState('');
  const [ageMonths, setAgeMonths] = useState('36');
  const [milkYieldLiters, setMilkYieldLiters] = useState('12');
  const [weightKg, setWeightKg] = useState('380');
  const [gender, setGender] = useState<AnimalGender>('Female');
  const [vaccinated, setVaccinated] = useState(true);
  const [mrpInr, setMrpInr] = useState('85000');
  const [discountPercent, setDiscountPercent] = useState(25);
  const [freeDeliveryKm, setFreeDeliveryKm] = useState(100);
  const [deliveryFeeInr, setDeliveryFeeInr] = useState('2500');
  const [pincode, setPincode] = useState('');
  const [locationCity, setLocationCity] = useState('');
  const [locationState, setLocationState] = useState('');
  const [description, setDescription] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);

  const [pinLoading, setPinLoading] = useState(false);
  const [pinMessage, setPinMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !sellerName) {
      setSellerName(user.displayName);
    }
  }, [user, sellerName]);

  useEffect(() => {
    const clean = pincode.trim();
    if (clean.length !== 6 || !isValidIndianPincode(clean)) {
      setPinMessage('');
      return;
    }
    let cancelled = false;
    setPinLoading(true);
    void lookupIndianPincode(clean).then((res) => {
      if (cancelled) return;
      setPinLoading(false);
      if (res.status === 'success') {
        if (res.district) setLocationCity(res.district);
        if (res.state) setLocationState(res.state);
        setPinMessage(`Synced: ${res.district ? `${res.district}, ` : ''}${res.state}`);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pincode]);

  const handleCategoryChange = (cat: AnimalCategory) => {
    setCategory(cat);
    const meta = MAIN_CATEGORY_OPTIONS.find((c) => c.id === cat);
    if (meta) setSubType(meta.defaultSub);
    if (cat === 'horse' || cat === 'other') {
      setMilkYieldLiters('0');
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPhotoLoading(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process uploaded photo.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const calculatedPrice = Math.max(
    500,
    Math.round((Number(mrpInr) || 0) * (1 - discountPercent / 100)),
  );

  if (!user) {
    return (
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mb-2">
            {t.sellTitle}
          </h1>
          <p className="text-sm text-stone-600 max-w-lg mx-auto mb-6">
            {isHindi
              ? 'गाय, भैंस, बकरी, घोड़ा या अन्य कोई भी पशु बेचने के लिए मोबाइल नंबर OTP या Google से लॉगिन करें।'
              : 'Sign in with Mobile OTP or Google to upload animal photos, offer 20%–30% deals, and sell directly.'}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-3 bg-[#9F2089] hover:bg-[#841972] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {isHindi ? 'बेचने के लिए लॉगिन करें' : 'Sign In to Sell Animals'}
          </button>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const payload = {
        sellerName: sellerName || 'PashuPalak Seller',
        category,
        subType,
        title,
        breed,
        ageMonths: Number(ageMonths),
        milkYieldLiters: Number(milkYieldLiters) || 0,
        weightKg: Number(weightKg),
        gender,
        vaccinated,
        mrpInr: Number(mrpInr),
        discountPercent,
        freeDeliveryKm,
        deliveryFeeInr: Number(deliveryFeeInr) || 0,
        pincode,
        locationCity,
        locationState,
        description,
        photoDataUrl,
      };

      if (user.authMode === 'firebase') {
        await createListing(user.uid, payload);
      } else {
        const mrp = Math.round(payload.mrpInr);
        const priceInr = Math.max(500, Math.round(mrp * (1 - payload.discountPercent / 100)));
        saveLocalListing({
          id: generateDocId('lst'),
          sellerId: user.uid,
          ...payload,
          mrpInr: mrp,
          priceInr,
          imageKey: payload.category,
          status: 'available',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      setSuccessMsg(
        isHindi
          ? 'आपका पशु फोटो और ऑफर के साथ मंडी में सूचीबद्ध हो गया है!'
          : 'Your livestock listing with photo & offer is now live!',
      );
      setTitle('');
      setBreed('');
      setDescription('');
      setPhotoDataUrl('');
      onListingCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async (item: LivestockListing, status: 'available' | 'reserved' | 'sold') => {
    if (user.authMode === 'firebase' && !item.id.startsWith('lst_')) {
      await updateListingStatus(item.id, status);
    } else if (user.authMode === 'firebase') {
      await updateListingStatus(item.id, status);
    } else {
      updateLocalListing(item.id, { status });
    }
    onListingCreated();
  };

  const handleDelete = async (item: LivestockListing) => {
    if (user.authMode === 'firebase') {
      await deleteListing(item.id);
    } else {
      deleteLocalListing(item.id);
    }
    onListingCreated();
  };

  return (
    <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <p className="text-xs font-semibold text-[#9F2089] mb-1">
          {isHindi ? 'विक्रेता पोर्टल · हर कॉलम पर क्लिक कर सुझाव चुनें' : 'Seller Portal · Click any field for suggestions'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mb-2">
          {t.sellTitle}
        </h1>
        <p className="text-sm text-stone-600 mb-6">{t.sellSubtitle}</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Animal Photo Upload */}
          <div className="p-4 bg-[#F8F7FA] border border-dashed border-stone-300 rounded-xl">
            <span className="block text-xs font-semibold text-stone-800 mb-2">
              {isHindi ? 'पशु की फोटो अपलोड करें (ऐच्छिक)' : 'Upload Animal Photo (Optional)'}
            </span>

            {photoDataUrl ? (
              <div className="flex items-center gap-4">
                <img
                  src={photoDataUrl}
                  alt="Uploaded animal preview"
                  className="w-28 h-24 object-cover rounded-lg border border-stone-300 bg-white"
                />
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#038D63]">
                    {isHindi ? 'फोटो अपलोड के लिए तैयार है' : 'Photo compressed and ready to publish'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl('')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{isHindi ? 'फोटो हटाएं' : 'Remove Photo'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer p-3 rounded-lg bg-white border border-stone-200 hover:border-[#9F2089]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FDF2FA] text-[#9F2089] flex items-center justify-center shrink-0">
                    {photoLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-stone-900">
                      {isHindi
                        ? 'अपने फोन या कंप्यूटर से पशु की फोटो चुनें'
                        : 'Choose an animal photo from your phone or computer'}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      JPG, PNG or WebP — auto-optimized for fast loading
                    </p>
                  </div>
                </div>
                <span className="px-4 py-2 text-xs font-semibold text-[#9F2089] bg-[#FDF2FA] rounded-lg whitespace-nowrap shrink-0">
                  {isHindi ? 'फोटो अपलोड करें' : 'Upload Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {/* Category Selection */}
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-2">
              {isHindi ? 'पशु श्रेणी चुनें *' : 'Select Animal Category *'}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {MAIN_CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleCategoryChange(opt.id)}
                  className={`px-3.5 py-2.5 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                    category === opt.id
                      ? 'bg-[#9F2089] text-white border-[#9F2089]'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {isHindi ? opt.hi : opt.en}
                </button>
              ))}
            </div>
          </div>

          {category === 'other' && (
            <div>
              <label htmlFor="sell-subtype" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'अन्य पशु का प्रकार चुनें *' : 'Specify Animal Type *'}
              </label>
              <select
                id="sell-subtype"
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                className="w-full sm:max-w-sm px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
              >
                {OTHER_ANIMAL_SUBTYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Title & Breed with Click Suggestions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sell-title" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'शीर्षक (Title) *' : 'Listing Title *'}
              </label>
              <SuggestionInput
                id="sell-title"
                required
                minLength={4}
                maxLength={120}
                value={title}
                onChange={setTitle}
                suggestions={TITLE_SUGGESTIONS[category]}
                placeholder={isHindi ? 'क्लिक कर शीर्षक चुनें या लिखें' : 'Click to pick or write title'}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
              />
            </div>

            <div>
              <label htmlFor="sell-breed" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'नस्ल (Breed) *' : 'Breed *'}
              </label>
              <SuggestionInput
                id="sell-breed"
                required
                minLength={2}
                maxLength={80}
                value={breed}
                onChange={setBreed}
                suggestions={BREED_SUGGESTIONS[category]}
                placeholder={isHindi ? 'क्लिक कर नस्ल चुनें' : 'Click to pick breed'}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
              />
            </div>
          </div>

          {/* Age, Weight, Milk, Gender with Click Suggestions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="sell-age" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'उम्र (महीने) *' : 'Age (Months) *'}
              </label>
              <SuggestionInput
                id="sell-age"
                type="number"
                required
                min={1}
                max={360}
                value={ageMonths}
                onChange={setAgeMonths}
                suggestions={[
                  { value: '12', label: '12 महीने (1 साल)' },
                  { value: '24', label: '24 महीने (2 साल)' },
                  { value: '36', label: '36 महीने (3 साल)' },
                  { value: '48', label: '48 महीने (4 साल)' },
                  { value: '60', label: '60 महीने (5 साल)' },
                ]}
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sell-weight" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'वजन (किलो) *' : 'Weight (Kg) *'}
              </label>
              <SuggestionInput
                id="sell-weight"
                type="number"
                required
                min={1}
                max={2000}
                value={weightKg}
                onChange={setWeightKg}
                suggestions={[
                  { value: '45', label: '45 kg (बकरी/भेड़)' },
                  { value: '380', label: '380 kg (गाय)' },
                  { value: '520', label: '520 kg (भैंस)' },
                  { value: '420', label: '420 kg (घोड़ा)' },
                ]}
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sell-milk" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'दूध (लीटर/दिन)' : 'Milk (L/Day)'}
              </label>
              <SuggestionInput
                id="sell-milk"
                type="number"
                min={0}
                max={100}
                value={milkYieldLiters}
                onChange={setMilkYieldLiters}
                suggestions={[
                  { value: '0', label: '0 L (Non-dairy)' },
                  { value: '10', label: '10 L/day' },
                  { value: '14', label: '14 L/day' },
                  { value: '18', label: '18 L/day' },
                  { value: '22', label: '22 L/day' },
                ]}
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="sell-gender" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'लिंग *' : 'Gender *'}
              </label>
              <select
                id="sell-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as AnimalGender)}
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
              >
                <option value="Female">Female (मादा)</option>
                <option value="Male">Male (नर)</option>
                <option value="Pair">Pair (जोड़ी)</option>
              </select>
            </div>
          </div>

          {/* 20% - 30% Discount & Free Delivery Distance Limit */}
          <div className="p-4 sm:p-5 bg-[#FDF2FA] border border-[#F3CBEB] rounded-xl space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="sell-seller" className="block text-xs font-medium text-stone-700 mb-1">
                  {isHindi ? 'फार्म / विक्रेता नाम *' : 'Seller / Farm Name *'}
                </label>
                <SuggestionInput
                  id="sell-seller"
                  required
                  minLength={2}
                  maxLength={80}
                  value={sellerName}
                  onChange={setSellerName}
                  suggestions={[
                    user.displayName || 'श्री गोपाल डेयरी फार्म',
                    'किसान पशुधन केंद्र',
                    'जय जवान डेयरी फार्म',
                    'नंदिनी गोशाला',
                  ]}
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
                />
              </div>

              <div>
                <label htmlFor="sell-mrp" className="block text-xs font-medium text-stone-700 mb-1">
                  {isHindi ? 'असली कीमत MRP (₹) *' : 'Original MRP (₹ INR) *'}
                </label>
                <SuggestionInput
                  id="sell-mrp"
                  type="number"
                  required
                  min={500}
                  max={6000000}
                  value={mrpInr}
                  onChange={setMrpInr}
                  suggestions={[
                    { value: '18000', label: '₹18,000 (बकरी)' },
                    { value: '65000', label: '₹65,000 (गाय)' },
                    { value: '95000', label: '₹95,000 (भैंस)' },
                    { value: '145000', label: '₹1,45,000 (मुर्रा/घोड़ा)' },
                  ]}
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-stone-700 mb-1">
                  {isHindi ? 'अंतिम ऑफर कीमत' : 'Final Offer Price'}
                </span>
                <div className="px-3 py-2.5 bg-white border border-stone-200 rounded-lg flex items-baseline justify-between">
                  <span className="font-mono text-base font-bold text-[#9F2089] tabular-nums">
                    {formatInr(calculatedPrice)}
                  </span>
                  <span className="text-xs font-bold text-[#038D63] tabular-nums">
                    {discountPercent}% OFF
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-stone-800 mb-1.5">
                  {isHindi ? 'छूट ऑफर (20%–30% चुनें)' : 'Discount Offer (20%–30% Recommended)'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {DISCOUNT_PRESETS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPercent(pct)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer tabular-nums ${
                        discountPercent === pct
                          ? 'bg-[#9F2089] text-white border-[#9F2089]'
                          : 'bg-white text-stone-700 border-stone-300'
                      }`}
                    >
                      {pct}% OFF
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={80}
                    aria-label="Custom discount percentage"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Math.max(0, Math.min(80, Number(e.target.value) || 0)))}
                    className="w-16 px-2 py-1.5 bg-white border border-stone-300 rounded-lg font-mono text-xs text-center tabular-nums"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-800 mb-1.5">
                  {isHindi ? 'मुफ्त डिलीवरी दूरी सीमा (km)' : 'Free Delivery Distance Limit (km)'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {DISTANCE_PRESETS.map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() => setFreeDeliveryKm(km)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer tabular-nums ${
                        freeDeliveryKm === km
                          ? 'bg-[#038D63] text-white border-[#038D63]'
                          : 'bg-white text-stone-700 border-stone-300'
                      }`}
                    >
                      {km} km
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    aria-label="Custom free delivery km"
                    value={freeDeliveryKm}
                    onChange={(e) => setFreeDeliveryKm(Math.max(0, Math.min(1000, Number(e.target.value) || 0)))}
                    className="w-16 px-2 py-1.5 bg-white border border-stone-300 rounded-lg font-mono text-xs text-center tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Farm Location PIN Auto-Sync with Click Suggestions */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-[#F8F7FA] rounded-xl border border-stone-200">
            <div>
              <label htmlFor="sell-pin" className="block text-xs font-semibold text-stone-800 mb-1">
                {isHindi ? 'पिन कोड (ऑटो-सिंक) *' : 'Seller PIN Code *'}
              </label>
              <div className="relative">
                <SuggestionInput
                  id="sell-pin"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(v) => setPincode(v.replace(/\D/g, '').slice(0, 6))}
                  suggestions={PIN_SUGGESTIONS}
                  placeholder="6-digit PIN"
                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums"
                />
                {pinLoading && (
                  <Loader2 className="w-4 h-4 animate-spin text-stone-500 absolute right-3 top-3" />
                )}
              </div>
              {pinMessage && (
                <p className="mt-1 text-[11px] text-[#038D63] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>{pinMessage}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sell-city" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'जिला / शहर *' : 'City / District *'}
              </label>
              <SuggestionInput
                id="sell-city"
                required
                maxLength={80}
                value={locationCity}
                onChange={setLocationCity}
                suggestions={['Jaipur', 'Rohtak', 'Junagadh', 'Lucknow', 'Patna', 'Hisar']}
                placeholder="Auto-filled on PIN"
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
              />
            </div>

            <div>
              <label htmlFor="sell-state" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'राज्य *' : 'State *'}
              </label>
              <SuggestionInput
                id="sell-state"
                required
                maxLength={80}
                value={locationState}
                onChange={setLocationState}
                suggestions={['Rajasthan', 'Haryana', 'Gujarat', 'Uttar Pradesh', 'Bihar', 'Punjab']}
                placeholder="Auto-filled on PIN"
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900"
              />
            </div>

            <div>
              <label htmlFor="sell-delivery" className="block text-xs font-medium text-stone-700 mb-1">
                {isHindi ? 'सीमा के बाद शुल्क (₹)' : 'Fee Beyond Limit (₹)'}
              </label>
              <SuggestionInput
                id="sell-delivery"
                type="number"
                min={0}
                max={100000}
                value={deliveryFeeInr}
                onChange={setDeliveryFeeInr}
                suggestions={[
                  { value: '0', label: '₹0 (फ्री)' },
                  { value: '1500', label: '₹1,500' },
                  { value: '2500', label: '₹2,500' },
                  { value: '3500', label: '₹3,500' },
                ]}
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sell-desc" className="block text-xs font-medium text-stone-700 mb-1">
              {isHindi ? 'स्वास्थ्य व चारे का विवरण *' : 'Health, Diet & Temperament Details *'}
            </label>
            <SuggestionInput
              id="sell-desc"
              isTextarea
              rows={3}
              required
              minLength={10}
              maxLength={800}
              value={description}
              onChange={setDescription}
              suggestions={DESCRIPTION_SUGGESTIONS}
              placeholder={isHindi ? 'क्लिक कर विवरण चुनें या लिखें...' : 'Click for sample description or write details...'}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={vaccinated}
              onChange={(e) => setVaccinated(e.target.checked)}
              className="w-4 h-4 accent-[#9F2089] rounded"
            />
            <span>
              {isHindi
                ? 'पशु को FMD / आवश्यक टीकाकरण लगा हुआ है'
                : 'Animal is vaccinated and ready with health record'}
            </span>
          </label>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#038D63] font-medium">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || photoLoading}
            className="px-6 py-3 bg-[#9F2089] hover:bg-[#841972] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {submitting
              ? isHindi
                ? 'प्रकाशित हो रहा है...'
                : 'Publishing Listing...'
              : isHindi
                ? 'मंडी में पशु सूचीबद्ध करें'
                : 'Publish Animal Listing'}
          </button>
        </form>
      </div>

      {/* User's Own Active Listings */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-stone-900 mb-4">
          {isHindi ? 'मेरे द्वारा सूचीबद्ध पशु' : 'My Listed Animals'}
        </h2>
        {myListings.length === 0 ? (
          <p className="text-sm text-stone-500">
            {isHindi
              ? 'आपने अभी तक कोई पशु सूचीबद्ध नहीं किया है।'
              : 'You have not posted any animal listings yet.'}
          </p>
        ) : (
          <div className="divide-y divide-stone-200">
            {myListings.map((item) => (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-stone-500">
                    {item.subType} · {item.breed} · PIN {item.pincode}
                  </p>
                  <p className="text-sm font-semibold text-stone-900 mt-0.5">{item.title}</p>
                  <p className="text-xs font-mono text-stone-600 tabular-nums mt-0.5">
                    {formatInr(item.priceInr)} ({item.discountPercent}% off) · Free up to{' '}
                    {item.freeDeliveryKm} km · {item.status}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.status !== 'sold' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleStatusToggle(
                            item,
                            item.status === 'reserved' ? 'available' : 'reserved',
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 cursor-pointer"
                      >
                        {item.status === 'reserved' ? 'Mark Available' : 'Mark Reserved'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleStatusToggle(item, 'sold')}
                        className="px-3 py-1.5 text-xs font-medium text-[#038D63] border border-emerald-200 rounded-lg hover:bg-emerald-50 cursor-pointer"
                      >
                        Mark Sold
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    aria-label="Delete listing"
                    className="p-2 text-red-700 hover:bg-red-50 rounded-lg border border-red-200 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
