import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type {
  AppUser,
  LanguageCode,
  PaymentMethodRecord,
  PaymentRecordType,
} from '../types/livestock';
import { deletePaymentMethod, savePaymentMethod, generateDocId } from '../lib/firestoreService';
import {
  deleteLocalPaymentMethod,
  saveLocalPaymentMethod,
} from '../lib/localStoreFallback';
import { SuggestionInput } from './SuggestionInput';

interface PaymentsViewProps {
  user: AppUser | null;
  paymentMethods: PaymentMethodRecord[];
  onRefreshPayments: () => Promise<void>;
  onRequireAuth: () => void;
  lang: LanguageCode;
}

const BANK_SUGGESTIONS = [
  'State Bank of India (SBI)',
  'HDFC Bank',
  'ICICI Bank',
  'Punjab National Bank (PNB)',
  'Bank of Baroda',
  'Canara Bank',
  'Union Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Regional Rural / Gramin Bank',
];

const IFSC_SUGGESTIONS = [
  { value: 'SBIN0000691', label: 'SBI Branch IFSC Example' },
  { value: 'HDFC0000240', label: 'HDFC Bank IFSC Example' },
  { value: 'ICIC0000021', label: 'ICICI Bank IFSC Example' },
  { value: 'PUNB0015300', label: 'PNB Branch IFSC Example' },
  { value: 'BARB0JAIPUR', label: 'Bank of Baroda IFSC Example' },
];

const UPI_SUGGESTIONS = [
  '9241287617@ybl',
  'kisan@okicici',
  'dairy@oksbi',
  'pashufarm@paytm',
  'mandi@okaxis',
];

const CARD_LABEL_SUGGESTIONS = [
  'Kisan Credit Card (KCC)',
  'RuPay Debit Card',
  'SBI Debit / Credit Card',
  'HDFC Business Card',
];

export function PaymentsView({
  user,
  paymentMethods,
  onRefreshPayments,
  onRequireAuth,
  lang,
}: PaymentsViewProps) {
  const isHindi = lang !== 'en';
  const [activeType, setActiveType] = useState<PaymentRecordType>('upi');
  const [showForm, setShowForm] = useState(true);

  const [holderName, setHolderName] = useState(user?.displayName || '');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [cardLabel, setCardLabel] = useState('Kisan Credit Card (KCC)');
  const [cardLast4, setCardLast4] = useState('');
  const [isDefault, setIsDefault] = useState(true);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center">
          <Building2 className="w-8 h-8 text-[#9F2089] mx-auto mb-3" />
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mb-2">
            {isHindi ? 'बैंक खाता, UPI और भुगतान सेटिंग्स' : 'Bank Account, UPI & Payment Methods'}
          </h1>
          <p className="text-sm text-stone-600 max-w-md mx-auto mb-6">
            {isHindi
              ? 'अपना बैंक खाता, UPI ID (PhonePe / GPay / Paytm) और किसान क्रेडिट कार्ड जोड़ने के लिए लॉगिन करें।'
              : 'Sign in with Mobile OTP or Google to add your Bank Account, UPI ID, or Kisan Credit Card for instant payouts & checkout.'}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-3 bg-[#9F2089] hover:bg-[#841972] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {isHindi ? 'लॉगिन करें' : 'Sign In to Manage Payments'}
          </button>
        </div>
      </section>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanHolder = holderName.trim();
    if (cleanHolder.length < 2) {
      setError(isHindi ? 'खाताधारक का नाम दर्ज करें।' : 'Enter account holder name.');
      return;
    }

    let maskedNumber = '';
    if (activeType === 'upi') {
      const cleanUpi = upiId.trim();
      if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(cleanUpi)) {
        setError(
          isHindi
            ? 'सही UPI ID दर्ज करें (जैसे: name@okicici या 9876543210@ybl)'
            : 'Enter a valid UPI ID (e.g. name@okicici or mobile@ybl).',
        );
        return;
      }
      maskedNumber = cleanUpi;
    } else if (activeType === 'bank') {
      const digits = accountNumber.replace(/\D/g, '');
      const cleanIfsc = ifsc.trim().toUpperCase();
      if (bankName.trim().length < 2) {
        setError(isHindi ? 'बैंक का नाम चुनें या लिखें।' : 'Enter your Bank name.');
        return;
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
        setError(
          isHindi
            ? 'सही 11 अंकों का IFSC कोड दर्ज करें (जैसे: SBIN0000691)'
            : 'Enter a valid 11-character IFSC code (e.g. SBIN0000691).',
        );
        return;
      }
      if (digits.length < 6 || digits.length > 18) {
        setError(isHindi ? 'सही बैंक खाता नंबर दर्ज करें।' : 'Enter a valid bank account number.');
        return;
      }
      maskedNumber = `XXXX${digits.slice(-4)}`;
    } else {
      const last4 = cardLast4.replace(/\D/g, '');
      if (last4.length !== 4) {
        setError(
          isHindi
            ? 'सुरक्षा के लिए कार्ड के केवल अंतिम 4 अंक दर्ज करें।'
            : 'For security, enter only the last 4 digits of your card.',
        );
        return;
      }
      maskedNumber = `XXXX-${last4}`;
    }

    setSaving(true);
    try {
      const payload = {
        methodType: activeType,
        holderName: cleanHolder,
        upiId: activeType === 'upi' ? upiId.trim() : '',
        bankName:
          activeType === 'bank'
            ? bankName.trim()
            : activeType === 'card'
              ? cardLabel.trim()
              : '',
        ifsc: activeType === 'bank' ? ifsc.trim().toUpperCase() : '',
        maskedNumber,
        isDefault,
      };

      if (user.authMode === 'firebase') {
        await savePaymentMethod(user.uid, payload, paymentMethods);
      } else {
        saveLocalPaymentMethod(user.uid, {
          id: generateDocId('pay'),
          ownerId: user.uid,
          ...payload,
        });
      }

      await onRefreshPayments();
      setUpiId('');
      setAccountNumber('');
      setIfsc('');
      setCardLast4('');
      setSuccessMsg(
        isHindi
          ? 'भुगतान माध्यम सफलतापूर्वक सहेजा गया!'
          : 'Payment method saved securely!',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save payment method.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      if (user.authMode === 'firebase') {
        await deletePaymentMethod(user.uid, id);
      } else {
        deleteLocalPaymentMethod(user.uid, id);
      }
      await onRefreshPayments();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9F2089] mb-1">
            {isHindi ? 'पेमेंट व पेआउट सिस्टम' : 'Payments & Payout Center'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
            {isHindi ? 'बैंक खाता, UPI और सभी भुगतान विकल्प' : 'Bank Accounts, UPI & All Payment Options'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9F2089] hover:bg-[#841972] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? (isHindi ? 'फॉर्म छिपाएं' : 'Hide Form') : isHindi ? 'नया माध्यम जोड़ें' : 'Add Payment Method'}</span>
        </button>
      </div>

      {/* Supported Modes Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { title: 'UPI / QR', sub: 'PhonePe · GPay · Paytm' },
          { title: 'Bank Transfer', sub: 'IMPS · NEFT · RTGS' },
          { title: 'Cash on Delivery', sub: 'Pay at Doorstep' },
          { title: 'Card / KCC', sub: 'RuPay · Kisan Card' },
          { title: 'Wallet / EMI', sub: 'Easy Dairy Installments' },
        ].map((item) => (
          <div
            key={item.title}
            className="bg-white border border-stone-200 rounded-xl p-3.5 text-left"
          >
            <p className="text-xs font-semibold text-[#9F2089]">{item.title}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">{item.sub}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveType('upi');
                setError(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                activeType === 'upi'
                  ? 'bg-[#9F2089] text-white border-[#9F2089]'
                  : 'bg-white text-stone-700 border-stone-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>{isHindi ? 'UPI ID जोड़ें' : 'Add UPI ID'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveType('bank');
                setError(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                activeType === 'bank'
                  ? 'bg-[#9F2089] text-white border-[#9F2089]'
                  : 'bg-white text-stone-700 border-stone-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>{isHindi ? 'बैंक खाता जोड़ें' : 'Add Bank Account'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveType('card');
                setError(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                activeType === 'card'
                  ? 'bg-[#9F2089] text-white border-[#9F2089]'
                  : 'bg-white text-stone-700 border-stone-200'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>{isHindi ? 'कार्ड / KCC जोड़ें' : 'Add Card / KCC'}</span>
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pay-holder" className="block text-xs font-medium text-stone-700 mb-1">
                  {isHindi ? 'खाताधारक / लाभार्थी का नाम *' : 'Account / UPI Holder Name *'}
                </label>
                <SuggestionInput
                  id="pay-holder"
                  required
                  value={holderName}
                  onChange={setHolderName}
                  suggestions={[
                    user.displayName || 'रमेश यादव डेयरी फार्म',
                    'श्री गोपाल पशुधन केंद्र',
                    'किसान डेयरी एवं कृषि फार्म',
                  ]}
                  placeholder={isHindi ? 'नाम लिखें या चुनें' : 'Enter or pick holder name'}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                />
              </div>

              {activeType === 'upi' && (
                <div>
                  <label htmlFor="pay-upi" className="block text-xs font-medium text-stone-700 mb-1">
                    {isHindi ? 'UPI ID (PhonePe / Google Pay / Paytm) *' : 'UPI ID *'}
                  </label>
                  <SuggestionInput
                    id="pay-upi"
                    required
                    value={upiId}
                    onChange={setUpiId}
                    suggestions={
                      user.phone
                        ? [`${user.phone}@ybl`, `${user.phone}@paytm`, ...UPI_SUGGESTIONS]
                        : UPI_SUGGESTIONS
                    }
                    placeholder="e.g. 9241287617@ybl"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                  />
                </div>
              )}

              {activeType === 'bank' && (
                <>
                  <div>
                    <label htmlFor="pay-bank" className="block text-xs font-medium text-stone-700 mb-1">
                      {isHindi ? 'बैंक का नाम *' : 'Bank Name *'}
                    </label>
                    <SuggestionInput
                      id="pay-bank"
                      required
                      value={bankName}
                      onChange={setBankName}
                      suggestions={BANK_SUGGESTIONS}
                      placeholder="Click to choose Bank..."
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-ifsc" className="block text-xs font-medium text-stone-700 mb-1">
                      {isHindi ? 'IFSC कोड (11 अंक) *' : 'IFSC Code (11 chars) *'}
                    </label>
                    <SuggestionInput
                      id="pay-ifsc"
                      required
                      maxLength={11}
                      value={ifsc}
                      onChange={(v) => setIfsc(v.toUpperCase())}
                      suggestions={IFSC_SUGGESTIONS}
                      placeholder="e.g. SBIN0000691"
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 uppercase focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-acc" className="block text-xs font-medium text-stone-700 mb-1">
                      {isHindi ? 'बैंक खाता संख्या (सुरक्षित मास्क्ड स्टोरेज) *' : 'Bank Account Number (Stored Masked) *'}
                    </label>
                    <input
                      id="pay-acc"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={18}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18))}
                      placeholder="Enter account digits"
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                    />
                  </div>
                </>
              )}

              {activeType === 'card' && (
                <>
                  <div>
                    <label htmlFor="pay-card-label" className="block text-xs font-medium text-stone-700 mb-1">
                      {isHindi ? 'कार्ड का प्रकार *' : 'Card / KCC Type *'}
                    </label>
                    <SuggestionInput
                      id="pay-card-label"
                      required
                      value={cardLabel}
                      onChange={setCardLabel}
                      suggestions={CARD_LABEL_SUGGESTIONS}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-last4" className="block text-xs font-medium text-stone-700 mb-1">
                      {isHindi ? 'कार्ड के अंतिम 4 अंक *' : 'Last 4 Digits of Card *'}
                    </label>
                    <input
                      id="pay-last4"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="e.g. 4242"
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg font-mono text-sm text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#9F2089]"
                    />
                  </div>
                </>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 accent-[#9F2089] rounded"
              />
              <span>
                {isHindi ? 'इसे डिफ़ॉल्ट भुगतान माध्यम के रूप में सेट करें' : 'Set as default payment method'}
              </span>
            </label>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#038D63] font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-stone-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#038D63] shrink-0" />
                <span>
                  {isHindi
                    ? 'केवल अंतिम 4 अंक सुरक्षित सहेजे जाते हैं (पूर्ण कार्ड/CVV नहीं)।'
                    : 'Only masked references (last 4 digits) are stored for safety.'}
                </span>
              </p>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#9F2089] hover:bg-[#841972] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {saving
                  ? isHindi
                    ? 'सेव हो रहा है...'
                    : 'Saving...'
                  : isHindi
                    ? 'भुगतान माध्यम सहेजें'
                    : 'Save Payment Method'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Saved Payment Methods List */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-stone-900 mb-4">
          {isHindi ? 'सहेजे गए बैंक खाते और UPI ID' : 'Saved Bank Accounts & UPI IDs'}
        </h2>

        {paymentMethods.length === 0 ? (
          <p className="text-sm text-stone-500">
            {isHindi
              ? 'अभी कोई UPI या बैंक खाता नहीं जोड़ा गया है। ऊपर दिए गए फॉर्म से जोड़ें।'
              : 'No bank accounts, UPI IDs, or cards added yet. Add one above for instant checkout & payouts.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paymentMethods.map((m) => (
              <div
                key={m.id}
                className="p-4 border border-stone-200 rounded-xl flex items-center justify-between gap-3 bg-[#F8F7FA]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#9F2089] uppercase">
                    {m.methodType}
                    {m.isDefault ? (isHindi ? ' · डिफ़ॉल्ट' : ' · Default') : ''}
                  </p>
                  <p className="text-sm font-semibold text-stone-900 truncate mt-0.5">
                    {m.holderName}
                  </p>
                  <p className="text-xs font-mono text-stone-700 truncate mt-0.5">
                    {m.methodType === 'bank' && `${m.bankName} (${m.ifsc}) · `}
                    {m.methodType === 'card' && `${m.bankName} · `}
                    {m.maskedNumber}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === m.id}
                  onClick={() => void handleDelete(m.id)}
                  aria-label="Delete payment method"
                  className="p-2 text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
