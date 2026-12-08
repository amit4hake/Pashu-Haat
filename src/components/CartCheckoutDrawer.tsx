import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Minus, Plus, Trash2, Truck, X } from 'lucide-react';
import type {
  AppUser,
  CartItem,
  DeliveryAddress,
  LanguageCode,
  LivestockOrder,
  PaymentMethod,
  PaymentMethodRecord,
} from '../types/livestock';
import {
  createOrder,
  formatInr,
  generateDocId,
  saveDeliveryAddress,
  type AddressInput,
} from '../lib/firestoreService';
import { saveLocalAddress, saveLocalOrder } from '../lib/localStoreFallback';
import { CATEGORY_IMAGES } from '../data/starterListings';
import { PinCodeAddressForm } from './PinCodeAddressForm';
import { getTranslation } from '../data/translations';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (listingId: string, delta: number) => void;
  onRemoveItem: (listingId: string) => void;
  onClearCart: () => void;
  user: AppUser | null;
  addresses: DeliveryAddress[];
  paymentMethods: PaymentMethodRecord[];
  onRefreshAddresses: () => Promise<void>;
  onOpenPaymentsPage: () => void;
  onRequireAuth: () => void;
  onOrderComplete: () => void;
  lang: LanguageCode;
}

const PAYMENT_OPTIONS: PaymentMethod[] = [
  'Cash on Delivery',
  'UPI on Delivery',
  'Bank Transfer',
  'Card / KCC',
  'Wallet / EMI',
];

export function CartCheckoutDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  user,
  addresses,
  paymentMethods,
  onRefreshAddresses,
  onOpenPaymentsPage,
  onRequireAuth,
  onOrderComplete,
  lang,
}: CartCheckoutDrawerProps) {
  const t = getTranslation(lang);
  const isHindi = lang !== 'en';
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [addingNewAddress, setAddingNewAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [selectedSavedPaymentId, setSelectedSavedPaymentId] = useState<string>('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrders, setPlacedOrders] = useState<LivestockOrder[]>([]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(def.id);
      setAddingNewAddress(false);
    } else if (addresses.length === 0) {
      setAddingNewAddress(true);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (paymentMethods.length > 0 && !selectedSavedPaymentId) {
      const def = paymentMethods.find((m) => m.isDefault) || paymentMethods[0];
      setSelectedSavedPaymentId(def.id);
    }
  }, [paymentMethods, selectedSavedPaymentId]);

  useEffect(() => {
    if (isOpen && items.length === 0 && step === 'checkout') {
      setStep('bag');
    }
  }, [isOpen, items.length, step]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.listing.priceInr * item.quantity, 0);
  const mrpTotal = items.reduce((sum, item) => sum + item.listing.mrpInr * item.quantity, 0);
  const totalSavings = Math.max(0, mrpTotal - subtotal);
  const deliveryTotal = items.reduce((sum, item) => sum + item.listing.deliveryFeeInr, 0);
  const grandTotal = subtotal + deliveryTotal;

  const handleSaveInlineAddress = async (input: AddressInput) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    let savedId: string;
    if (user.authMode === 'firebase') {
      const saved = await saveDeliveryAddress(user.uid, input, undefined, addresses);
      savedId = saved.id;
    } else {
      const id = generateDocId('addr');
      saveLocalAddress(user.uid, { id, ownerId: user.uid, ...input });
      savedId = id;
    }
    await onRefreshAddresses();
    setSelectedAddressId(savedId);
    setAddingNewAddress(false);
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const chosen = addresses.find((a) => a.id === selectedAddressId);
    if (!chosen) {
      setError(
        isHindi
          ? 'कृपया पहले डिलीवरी पता चुनें या सेव करें।'
          : 'Please save or select a PIN-synced delivery address first.',
      );
      return;
    }

    setError(null);
    setPlacing(true);
    try {
      const created: LivestockOrder[] = [];
      for (const item of items) {
        if (user.authMode === 'firebase') {
          const ord = await createOrder(user.uid, {
            listing: item.listing,
            quantity: item.quantity,
            paymentMethod,
            address: {
              recipientName: chosen.recipientName,
              phone: chosen.phone,
              pincode: chosen.pincode,
              postOffice: chosen.postOffice,
              locality: chosen.locality,
              district: chosen.district,
              state: chosen.state,
              landmark: chosen.landmark,
            },
          });
          created.push(ord);
        } else {
          if (item.listing.sellerId === user.uid) {
            throw new Error(
              isHindi
                ? 'आप अपना स्वयं का सूचीबद्ध पशु नहीं खरीद सकते।'
                : 'You cannot purchase your own livestock listing.',
            );
          }
          const ord: LivestockOrder = {
            id: generateDocId('ord'),
            buyerId: user.uid,
            sellerId: item.listing.sellerId,
            sellerName: item.listing.sellerName,
            listingId: item.listing.id,
            listingTitle: item.listing.title,
            category: item.listing.category,
            quantity: item.quantity,
            unitPriceInr: Math.round(item.listing.priceInr),
            deliveryFeeInr: Math.round(item.listing.deliveryFeeInr),
            totalInr: Math.round(item.listing.priceInr) * item.quantity + Math.round(item.listing.deliveryFeeInr),
            paymentMethod,
            recipientName: chosen.recipientName,
            recipientPhone: chosen.phone,
            deliveryPincode: chosen.pincode,
            deliveryPostOffice: chosen.postOffice,
            deliveryLocality: chosen.locality,
            deliveryDistrict: chosen.district,
            deliveryState: chosen.state,
            deliveryLandmark: chosen.landmark || '',
            status: 'placed',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          saveLocalOrder(ord);
          created.push(ord);
        }
      }
      setPlacedOrders(created);
      onClearCart();
      setStep('confirmed');
      onOrderComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and checkout"
    >
      <div className="w-full max-w-xl bg-white h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-stone-900">
            {step === 'bag'
              ? isHindi
                ? 'आपका पशु बैग'
                : 'Your Livestock Bag'
              : step === 'checkout'
                ? t.checkoutTitle
                : isHindi
                  ? 'ऑर्डर कन्फर्म हो गया'
                  : 'Order Confirmed'}
          </h2>
          <button
            type="button"
            onClick={() => {
              if (step === 'confirmed') setStep('bag');
              onClose();
            }}
            aria-label="Close drawer"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 'confirmed' && (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2.5 text-[#038D63] font-semibold text-base">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>
                    {isHindi
                      ? 'आपका ऑर्डर सफलतापूर्वक दर्ज हो गया है!'
                      : 'Order Confirmed — Preparing Livestock Transport'}
                  </span>
                </div>
                <p className="text-xs text-stone-700 mt-2 leading-relaxed">
                  {isHindi
                    ? 'विक्रेता को सूचना भेज दी गई है। आप "ऑर्डर" टैब में स्टेटस ट्रैक कर सकते हैं।'
                    : 'The verified seller has received your delivery PIN and schedule. Track shipment status anytime under Orders.'}
                </p>
              </div>

              {placedOrders.map((ord) => (
                <div key={ord.id} className="p-4 rounded-xl border border-stone-200 space-y-2 text-xs">
                  <div className="flex justify-between font-semibold text-stone-900">
                    <span>{ord.listingTitle}</span>
                    <span className="font-mono tabular-nums">{formatInr(ord.totalInr)}</span>
                  </div>
                  <p className="text-stone-600">
                    Order ID: <span className="font-mono">{ord.id}</span> · {ord.paymentMethod}
                  </p>
                  <p className="text-stone-600">
                    Deliver to: {ord.recipientName}, {ord.deliveryLocality}, {ord.deliveryPostOffice},{' '}
                    {ord.deliveryDistrict}, {ord.deliveryState} — PIN {ord.deliveryPincode}
                  </p>
                </div>
              ))}
            </div>
          )}

          {step === 'bag' && items.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-sm text-stone-600">
                {isHindi
                  ? 'आपका बैग खाली है। खरीदने के लिए मंडी से पशु चुनें।'
                  : 'Your bag is empty. Browse cows, buffaloes, goats, horses, and more to get started.'}
              </p>
            </div>
          )}

          {step === 'bag' && items.length > 0 && (
            <div className="space-y-4">
              {items.map(({ listing, quantity }) => (
                <div
                  key={listing.id}
                  className="flex gap-4 p-4 bg-[#F8F7FA] border border-stone-200 rounded-xl"
                >
                  <img
                    src={
                      listing.photoDataUrl && listing.photoDataUrl.length > 20
                        ? listing.photoDataUrl
                        : CATEGORY_IMAGES[listing.imageKey] || CATEGORY_IMAGES.other
                    }
                    alt={listing.title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-lg object-cover shrink-0 bg-stone-200"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-stone-500">
                      {listing.breed} · {listing.locationCity}
                    </p>
                    <h3 className="text-sm font-semibold text-stone-900 truncate">{listing.title}</h3>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                        {formatInr(listing.priceInr)}
                      </span>
                      {listing.discountPercent > 0 && (
                        <span className="text-xs font-semibold text-[#038D63] tabular-nums">
                          {listing.discountPercent}% off
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#038D63] flex items-center gap-1 mt-0.5 tabular-nums">
                      <Truck className="w-3 h-3 shrink-0" />
                      <span>Free Delivery up to {listing.freeDeliveryKm} km</span>
                    </p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-stone-300 bg-white rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(listing.id, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-stone-700 hover:bg-stone-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-mono font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(listing.id, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-stone-700 hover:bg-stone-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(listing.id)}
                        aria-label="Remove item"
                        className="p-1.5 text-stone-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 'checkout' && (
            <div className="space-y-6">
              {!user ? (
                <div className="p-5 bg-[#F8F7FA] border border-stone-200 rounded-xl text-center">
                  <p className="text-sm text-stone-700 mb-3">
                    {isHindi
                      ? 'ऑर्डर पूरा करने और डिलीवरी पता सेव करने के लिए लॉगिन करें।'
                      : 'Sign in with Mobile OTP or Google to save your PIN-synced delivery address and place this order.'}
                  </p>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-5 py-2.5 bg-[#9F2089] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {t.signIn}
                  </button>
                </div>
              ) : (
                <>
                  {/* Saved Addresses Selector */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-stone-900">
                        {isHindi ? '1. डिलीवरी पता चुनें' : '1. Select Delivery Address'}
                      </h3>
                      {addresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAddingNewAddress((prev) => !prev)}
                          className="text-xs font-semibold text-[#9F2089] hover:underline cursor-pointer"
                        >
                          {addingNewAddress
                            ? isHindi
                              ? 'सहेजे गए पते देखें'
                              : 'Use Saved Address'
                            : isHindi
                              ? '+ नया पिन कोड पता'
                              : '+ Add New PIN Address'}
                        </button>
                      )}
                    </div>

                    {!addingNewAddress && addresses.length > 0 ? (
                      <div className="space-y-2.5">
                        {addresses.map((addr) => (
                          <label
                            key={addr.id}
                            className={`block p-4 rounded-xl border cursor-pointer transition-colors ${
                              selectedAddressId === addr.id
                                ? 'border-[#9F2089] bg-[#FDF2FA]'
                                : 'border-stone-200 bg-white hover:border-stone-400'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="radio"
                                name="deliveryAddress"
                                checked={selectedAddressId === addr.id}
                                onChange={() => setSelectedAddressId(addr.id)}
                                className="mt-1 accent-[#9F2089]"
                              />
                              <div className="text-xs space-y-1">
                                <p className="font-semibold text-stone-900">
                                  {addr.recipientName} · {addr.label}
                                </p>
                                <p className="text-stone-600">
                                  {addr.locality}, {addr.postOffice}, {addr.district}, {addr.state} —{' '}
                                  <span className="font-mono font-semibold">{addr.pincode}</span>
                                </p>
                                <p className="font-mono text-stone-500 tabular-nums">
                                  +91 {addr.phone}
                                </p>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 border border-stone-200 rounded-xl bg-white">
                        <PinCodeAddressForm
                          defaultRecipientName={user.displayName || ''}
                          defaultPhone={user.phone || ''}
                          onSubmit={handleSaveInlineAddress}
                          onCancel={
                            addresses.length > 0 ? () => setAddingNewAddress(false) : undefined
                          }
                          submitLabel={
                            isHindi ? 'पता सेव करें और चुनें' : 'Save & Use This Address'
                          }
                          lang={lang}
                        />
                      </div>
                    )}
                  </div>

                  {/* All Payment Systems + Saved Bank/UPI Accounts */}
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <h3 className="text-sm font-semibold text-stone-900">
                        {isHindi ? '2. भुगतान का तरीका (सभी विकल्प)' : '2. All Payment Options'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenPaymentsPage();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#9F2089] hover:underline cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>{isHindi ? '+ बैंक / UPI जोड़ें' : '+ Manage Bank / UPI'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {PAYMENT_OPTIONS.map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                            paymentMethod === method
                              ? 'bg-[#9F2089] text-white border-[#9F2089]'
                              : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>

                    {paymentMethods.length > 0 && (
                      <div className="mt-3 p-3 rounded-xl bg-[#F8F7FA] border border-stone-200 space-y-2">
                        <p className="text-[11px] font-semibold text-stone-600">
                          {isHindi ? 'आपके सहेजे गए बैंक / UPI:' : 'Your Saved Bank / UPI:'}
                        </p>
                        {paymentMethods.map((pm) => (
                          <label
                            key={pm.id}
                            className="flex items-center gap-2.5 text-xs text-stone-800 cursor-pointer"
                          >
                            <input
                              type="radio"
                              name="savedPayment"
                              checked={selectedSavedPaymentId === pm.id}
                              onChange={() => {
                                setSelectedSavedPaymentId(pm.id);
                                setPaymentMethod(
                                  pm.methodType === 'upi'
                                    ? 'UPI on Delivery'
                                    : pm.methodType === 'bank'
                                      ? 'Bank Transfer'
                                      : 'Card / KCC',
                                );
                              }}
                              className="accent-[#9F2089]"
                            />
                            <span className="font-mono text-[11px] font-semibold text-[#9F2089] uppercase">
                              {pm.methodType}
                            </span>
                            <span className="truncate">
                              {pm.bankName ? `${pm.bankName} · ` : ''}
                              {pm.maskedNumber} ({pm.holderName})
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-6 border-t border-stone-200 bg-[#F8F7FA] space-y-4">
            <div className="space-y-1.5 text-xs">
              {totalSavings > 0 && (
                <div className="flex justify-between text-[#038D63] font-medium">
                  <span>{isHindi ? 'कुल छूट बचत (20–30%)' : 'Farm Discount Savings'}</span>
                  <span className="font-mono tabular-nums">- {formatInr(totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>{isHindi ? 'पशु मूल्य' : 'Animals Offer Total'}</span>
                <span className="font-mono tabular-nums">{formatInr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>{isHindi ? 'सीमा के बाद परिवहन शुल्क' : 'Out-of-Radius Transport'}</span>
                <span className="font-mono tabular-nums">{formatInr(deliveryTotal)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-stone-900 pt-2 border-t border-stone-200">
                <span>{isHindi ? 'कुल राशि' : 'Total Payable'}</span>
                <span className="font-mono tabular-nums">{formatInr(grandTotal)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-4 bg-[#9F2089] hover:bg-[#841972] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {isHindi
                  ? 'डिलीवरी पता चुनने आगे बढ़ें'
                  : 'Proceed to PIN Delivery Address'}
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 bg-white border border-stone-300 text-stone-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {isHindi ? 'वापस' : 'Back'}
                </button>
                <button
                  type="button"
                  disabled={placing || !user || addingNewAddress}
                  onClick={() => void handlePlaceOrder()}
                  className="flex-1 py-3 px-4 bg-[#9F2089] hover:bg-[#841972] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {placing
                    ? isHindi
                      ? 'ऑर्डर दर्ज हो रहा है...'
                      : 'Placing Order...'
                    : t.placeOrder}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
