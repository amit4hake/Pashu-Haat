import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, MapPin } from 'lucide-react';
import type { AddressLabel, DeliveryAddress, LanguageCode } from '../types/livestock';
import type { AddressInput } from '../lib/firestoreService';
import { isValidIndianPincode, lookupIndianPincode } from '../lib/pincodeService';
import { getTranslation } from '../data/translations';
import { SuggestionInput } from './SuggestionInput';

interface PinCodeAddressFormProps {
  initialAddress?: DeliveryAddress | null;
  defaultRecipientName?: string;
  defaultPhone?: string;
  onSubmit: (input: AddressInput) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  lang: LanguageCode;
  showSaveDefaultToggle?: boolean;
}

const ADDRESS_LABELS: { id: AddressLabel; en: string; hi: string }[] = [
  { id: 'Farm', en: 'Farm', hi: 'फार्म' },
  { id: 'Dairy', en: 'Dairy', hi: 'डेयरी' },
  { id: 'Home', en: 'Home', hi: 'घर' },
  { id: 'Stable', en: 'Stable', hi: 'अस्तबल' },
  { id: 'Other', en: 'Other', hi: 'अन्य' },
];

const QUICK_PINS = [
  { pin: '302001', city: 'Jaipur' },
  { pin: '124001', city: 'Rohtak' },
  { pin: '362001', city: 'Junagadh' },
  { pin: '226001', city: 'Lucknow' },
  { pin: '800001', city: 'Patna' },
];

export function PinCodeAddressForm({
  initialAddress,
  defaultRecipientName = '',
  defaultPhone = '',
  onSubmit,
  onCancel,
  submitLabel,
  lang,
  showSaveDefaultToggle = true,
}: PinCodeAddressFormProps) {
  const t = getTranslation(lang);
  const isHindi = lang !== 'en';

  const [label, setLabel] = useState<AddressLabel>(initialAddress?.label || 'Farm');
  const [recipientName, setRecipientName] = useState(
    initialAddress?.recipientName || defaultRecipientName,
  );
  const [phone, setPhone] = useState(initialAddress?.phone || defaultPhone);
  const [altPhone, setAltPhone] = useState(initialAddress?.altPhone || '');
  const [pincode, setPincode] = useState(initialAddress?.pincode || '');
  const [postOffice, setPostOffice] = useState(initialAddress?.postOffice || '');
  const [postOfficeOptions, setPostOfficeOptions] = useState<string[]>(
    initialAddress?.postOffice ? [initialAddress.postOffice] : [],
  );
  const [locality, setLocality] = useState(initialAddress?.locality || '');
  const [landmark, setLandmark] = useState(initialAddress?.landmark || '');
  const [district, setDistrict] = useState(initialAddress?.district || '');
  const [stateName, setStateName] = useState(initialAddress?.state || '');
  const [country, setCountry] = useState(initialAddress?.country || 'India');
  const [isDefault, setIsDefault] = useState(initialAddress?.isDefault ?? true);

  const [pinStatus, setPinStatus] = useState<'idle' | 'loading' | 'synced' | 'error'>(
    initialAddress?.pincode ? 'synced' : 'idle',
  );
  const [pinNote, setPinNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const cleanPin = pincode.trim();
    if (cleanPin.length !== 6) {
      if (cleanPin.length === 0) {
        setPinStatus('idle');
        setPinNote('');
      }
      return;
    }

    if (!isValidIndianPincode(cleanPin)) {
      setPinStatus('error');
      setPinNote(
        isHindi
          ? 'सही 6 अंकों का भारतीय पिन कोड दर्ज करें।'
          : 'Enter a valid 6-digit Indian PIN code (first digit 1-9).',
      );
      return;
    }

    let cancelled = false;
    setPinStatus('loading');
    setPinNote(t.pinFetching);

    void lookupIndianPincode(cleanPin).then((res) => {
      if (cancelled) return;
      if (res.status === 'success') {
        setPostOfficeOptions(res.postOffices);
        setPostOffice((prev) =>
          res.postOffices.includes(prev) ? prev : res.postOffices[0] || '',
        );
        if (res.district) setDistrict(res.district);
        if (res.state) setStateName(res.state);
        setCountry(res.country || 'India');
        setPinStatus('synced');
        const sourceNote =
          res.source === 'india-post'
            ? `${t.pinSynced} · ${res.postOffices.length} Post Office${res.postOffices.length > 1 ? 's' : ''}`
            : res.message || `${res.district ? `${res.district}, ` : ''}${res.state}`;
        setPinNote(sourceNote);
      } else {
        setPinStatus('error');
        setPostOfficeOptions([]);
        setPinNote(res.message || 'PIN code not found.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pincode, isHindi, t.pinFetching, t.pinSynced]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        label,
        recipientName,
        phone,
        altPhone,
        pincode,
        postOffice,
        locality,
        landmark,
        district,
        state: stateName,
        country: country || 'India',
        isDefault,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save address.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Address Type Selector */}
      <div>
        <span className="block text-xs font-semibold text-stone-700 mb-2">
          {isHindi ? 'पते का प्रकार' : 'Delivery Location Type'}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ADDRESS_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLabel(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                label === item.id
                  ? 'bg-[#9F2089] text-white border-[#9F2089]'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
              }`}
            >
              {isHindi ? item.hi : item.en}
            </button>
          ))}
        </div>
      </div>

      {/* PIN Code Auto-Sync Highlight Box */}
      <div className="p-4 rounded-xl bg-[#F7F6F2] border border-stone-200">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label htmlFor="pin-auto-sync" className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#1B4332]" />
            <span>{t.pinLabel}</span>
          </label>
          {pinStatus === 'loading' && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Syncing</span>
            </span>
          )}
          {pinStatus === 'synced' && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Synced</span>
            </span>
          )}
          {pinStatus === 'error' && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Invalid PIN</span>
            </span>
          )}
        </div>

        <SuggestionInput
          id="pin-auto-sync"
          type="text"
          inputMode="numeric"
          maxLength={6}
          required
          value={pincode}
          onChange={(v) => setPincode(v.replace(/\D/g, '').slice(0, 6))}
          suggestions={QUICK_PINS.map((q) => ({ value: q.pin, label: `${q.pin} — ${q.city}` }))}
          placeholder="e.g. 302001"
          className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-base font-medium tracking-widest text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332] tabular-nums"
        />

        <p
          className={`mt-1.5 text-xs ${
            pinStatus === 'error'
              ? 'text-red-700'
              : pinStatus === 'synced'
                ? 'text-[#1B4332]'
                : 'text-stone-500'
          }`}
        >
          {pinNote || t.pinHelp}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-stone-500 mr-1">
            {isHindi ? 'उदाहरण पिन:' : 'Sample PINs:'}
          </span>
          {QUICK_PINS.map((q) => (
            <button
              key={q.pin}
              type="button"
              onClick={() => setPincode(q.pin)}
              className="px-2 py-1 text-[11px] font-mono bg-white border border-stone-200 hover:border-stone-400 rounded text-stone-700 cursor-pointer"
            >
              {q.pin} · {q.city}
            </button>
          ))}
        </div>
      </div>

      {/* Auto-Synced Post Office, District, State */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label htmlFor="addr-po" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'पोस्ट ऑफिस *' : 'Post Office *'}
          </label>
          {postOfficeOptions.length > 0 ? (
            <select
              id="addr-po"
              required
              value={postOffice}
              onChange={(e) => setPostOffice(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            >
              {postOfficeOptions.map((po) => (
                <option key={po} value={po}>
                  {po}
                </option>
              ))}
            </select>
          ) : (
            <SuggestionInput
              id="addr-po"
              required
              maxLength={100}
              value={postOffice}
              onChange={setPostOffice}
              suggestions={['GPO Post Office', 'Sadar Post Office', 'Mandi Yard SO', 'Krishi Nagar BO']}
              placeholder="Auto-filled on PIN"
              className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            />
          )}
        </div>

        <div>
          <label htmlFor="addr-district" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'जिला / शहर *' : 'District / City *'}
          </label>
          <SuggestionInput
            id="addr-district"
            required
            maxLength={80}
            value={district}
            onChange={setDistrict}
            suggestions={['Jaipur', 'Rohtak', 'Junagadh', 'Lucknow', 'Patna', 'Hisar']}
            placeholder="Auto-filled"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>

        <div>
          <label htmlFor="addr-state" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'राज्य *' : 'State *'}
          </label>
          <SuggestionInput
            id="addr-state"
            required
            maxLength={80}
            value={stateName}
            onChange={setStateName}
            suggestions={['Rajasthan', 'Haryana', 'Gujarat', 'Uttar Pradesh', 'Bihar', 'Punjab']}
            placeholder="Auto-filled"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>
      </div>

      {/* Recipient Contact with Click Suggestions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label htmlFor="addr-name" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'प्राप्तकर्ता का नाम *' : 'Recipient Full Name *'}
          </label>
          <SuggestionInput
            id="addr-name"
            required
            minLength={2}
            maxLength={80}
            value={recipientName}
            onChange={setRecipientName}
            suggestions={[
              defaultRecipientName || 'रमेश यादव',
              'सुरेश चौधरी (गोपाल डेयरी)',
              'राजेंद्र सिंह फार्म',
            ]}
            placeholder="e.g. Ramesh Yadav"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>

        <div>
          <label htmlFor="addr-phone" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'मोबाइल नंबर (10 अंक) *' : 'Mobile Number (10 digits) *'}
          </label>
          <SuggestionInput
            id="addr-phone"
            type="tel"
            inputMode="numeric"
            required
            maxLength={10}
            value={phone}
            onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
            suggestions={defaultPhone ? [defaultPhone, '9241287617'] : ['9241287617']}
            placeholder="10-digit mobile"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332] tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="addr-alt-phone" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'वैकल्पिक नंबर (ऐच्छिक)' : 'Alternate Phone (Optional)'}
          </label>
          <input
            id="addr-alt-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={altPhone}
            onChange={(e) => setAltPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Optional 10 digits"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332] tabular-nums"
          />
        </div>
      </div>

      {/* Street / Village & Landmark with Click Suggestions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="addr-locality" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi
              ? 'मकान/फार्म नंबर, गांव, मोहल्ला या सड़क *'
              : 'House / Farm No., Village, Road *'}
          </label>
          <SuggestionInput
            id="addr-locality"
            required
            minLength={3}
            maxLength={160}
            value={locality}
            onChange={setLocality}
            suggestions={[
              'Plot 14, Gopal Dairy Farm, Gram Kheri',
              'ग्राम व पोस्ट रामपुर, तहसील सदर',
              'वार्ड संख्या 05, मुख्य पशुपालन मार्ग',
              'गायत्री गोशाला परिसर, रिंग रोड',
            ]}
            placeholder="Click to pick or enter house/village"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>

        <div>
          <label htmlFor="addr-landmark" className="block text-xs font-medium text-stone-700 mb-1">
            {isHindi ? 'पहचान चिह्न / लैंडमार्क (ऐच्छिक)' : 'Nearby Landmark (Optional)'}
          </label>
          <SuggestionInput
            id="addr-landmark"
            maxLength={120}
            value={landmark}
            onChange={setLandmark}
            suggestions={[
              'कृषि उपज मंडी गेट के पास',
              'सरकारी पशु चिकित्सालय के सामने',
              'डेयरी दूध संग्रह केंद्र के पास',
              'मुख्य बस स्टैंड रोड',
            ]}
            placeholder="e.g. Near Krishi Upaj Mandi Gate"
            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>
      </div>

      {showSaveDefaultToggle && (
        <label className="flex items-center gap-2.5 text-xs text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="w-4 h-4 accent-[#9F2089] rounded"
          />
          <span>
            {isHindi
              ? 'इसे डिफ़ॉल्ट डिलीवरी पता के रूप में सेट करें'
              : 'Set as default delivery address'}
          </span>
        </label>
      )}

      {formError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {formError}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 text-xs font-semibold text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors cursor-pointer"
          >
            {isHindi ? 'रद्द करें' : 'Cancel'}
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || pinStatus === 'loading'}
          className="px-6 py-2.5 text-xs font-semibold text-white bg-[#9F2089] hover:bg-[#841972] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
        >
          {submitting
            ? isHindi
              ? 'सेव हो रहा है...'
              : 'Saving...'
            : submitLabel || (isHindi ? 'पता सेव करें' : 'Save Delivery Address')}
        </button>
      </div>
    </form>
  );
}
