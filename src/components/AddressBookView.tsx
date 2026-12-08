import { useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AppUser, DeliveryAddress, LanguageCode } from '../types/livestock';
import {
  deleteDeliveryAddress,
  generateDocId,
  saveDeliveryAddress,
  type AddressInput,
} from '../lib/firestoreService';
import { deleteLocalAddress, saveLocalAddress } from '../lib/localStoreFallback';
import { PinCodeAddressForm } from './PinCodeAddressForm';

interface AddressBookViewProps {
  user: AppUser | null;
  addresses: DeliveryAddress[];
  onRefreshAddresses: () => Promise<void>;
  onRequireAuth: () => void;
  lang: LanguageCode;
}

export function AddressBookView({
  user,
  addresses,
  onRefreshAddresses,
  onRequireAuth,
  lang,
}: AddressBookViewProps) {
  const isHindi = lang !== 'en';
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<DeliveryAddress | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center">
          <MapPin className="w-8 h-8 text-[#1B4332] mx-auto mb-3" />
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mb-2">
            {isHindi ? 'पिन कोड डिलीवरी पता बुक' : 'PIN-Synced Delivery Address Book'}
          </h1>
          <p className="text-sm text-stone-600 max-w-md mx-auto mb-6">
            {isHindi
              ? 'अपने फार्म, घर या डेयरी के डिलीवरी पते सेव करने के लिए लॉगिन करें। पिन कोड डालते ही पोस्ट ऑफिस व जिला ऑटो-सिंक हो जाएगा।'
              : 'Sign in to save farm, dairy, and home delivery addresses. Entering any 6-digit Indian PIN code automatically fetches your Post Office, District, and State.'}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-3 bg-[#9F2089] hover:bg-[#841972] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {isHindi ? 'लॉगिन करें' : 'Sign In to Manage Addresses'}
          </button>
        </div>
      </section>
    );
  }

  const handleSave = async (input: AddressInput) => {
    if (user.authMode === 'firebase') {
      await saveDeliveryAddress(user.uid, input, editing?.id, addresses);
    } else {
      saveLocalAddress(user.uid, {
        id: editing?.id || generateDocId('addr'),
        ownerId: user.uid,
        ...input,
      });
    }
    await onRefreshAddresses();
    setShowForm(false);
    setEditing(null);
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      if (user.authMode === 'firebase') {
        await deleteDeliveryAddress(user.uid, id);
      } else {
        deleteLocalAddress(user.uid, id);
      }
      await onRefreshAddresses();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#1B4332] mb-1">
            {isHindi ? 'डिलीवरी प्रबंधन' : 'Delivery Management'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
            {isHindi ? 'सहेजे गए डिलीवरी पते' : 'Saved Delivery Addresses'}
          </h1>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9F2089] hover:bg-[#841972] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isHindi ? 'नया पता जोड़ें' : 'Add New Address'}</span>
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 mb-8">
          <h2 className="font-display text-xl font-semibold text-stone-900 mb-5">
            {editing
              ? isHindi
                ? 'पता संपादित करें'
                : 'Edit Delivery Address'
              : isHindi
                ? 'नया डिलीवरी पता जोड़ें'
                : 'Add Professional Delivery Address'}
          </h2>
          <PinCodeAddressForm
            initialAddress={editing}
            defaultRecipientName={user.displayName || ''}
            defaultPhone={user.phone || ''}
            onSubmit={handleSave}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
            lang={lang}
          />
        </div>
      )}

      {addresses.length === 0 && !showForm ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
          <p className="text-sm text-stone-600 mb-4">
            {isHindi
              ? 'अभी कोई डिलीवरी पता सेव नहीं है। पिन कोड डालकर पहला पता जोड़ें।'
              : 'No delivery addresses saved yet. Add your farm or home address with instant PIN code sync.'}
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="px-5 py-2.5 bg-[#9F2089] hover:bg-[#841972] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {isHindi ? 'पहला पता जोड़ें' : 'Add Your First Address'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-stone-500 mb-2">
                  <span className="font-semibold text-[#1B4332]">
                    {addr.label}
                    {addr.isDefault ? (isHindi ? ' · डिफ़ॉल्ट' : ' · Default') : ''}
                  </span>
                  <span className="font-mono tabular-nums">PIN {addr.pincode}</span>
                </div>

                <h3 className="text-base font-semibold text-stone-900">{addr.recipientName}</h3>
                <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                  {addr.locality}
                  {addr.landmark ? `, ${addr.landmark}` : ''}
                  <br />
                  {addr.postOffice}, {addr.district}, {addr.state} — {addr.pincode}
                </p>
                <p className="text-xs font-mono text-stone-600 mt-2 tabular-nums">
                  +91 {addr.phone}
                  {addr.altPhone ? ` / +91 ${addr.altPhone}` : ''}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(addr);
                    setShowForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isHindi ? 'बदलें' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === addr.id}
                  onClick={() => void handleDelete(addr.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isHindi ? 'हटाएं' : 'Delete'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
