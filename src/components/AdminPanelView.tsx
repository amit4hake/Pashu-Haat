import { useEffect, useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AppUser,
  LanguageCode,
  ListingStatus,
  LivestockListing,
  LivestockOrder,
  OrderStatus,
} from '../types/livestock';
import {
  adminUpdateListingOffer,
  deleteListing,
  fetchAllOrdersForAdmin,
  formatInr,
  updateOrderStatus,
} from '../lib/firestoreService';
import {
  deleteLocalListing,
  getLocalOrders,
  updateLocalListing,
  updateLocalOrderStatus,
} from '../lib/localStoreFallback';

interface AdminPanelViewProps {
  user: AppUser | null;
  isAdmin: boolean;
  listings: LivestockListing[];
  onListingsChanged: () => void;
  lang: LanguageCode;
}

export function AdminPanelView({
  user,
  isAdmin,
  listings,
  onListingsChanged,
  lang,
}: AdminPanelViewProps) {
  const isHindi = lang !== 'en';
  const [tab, setTab] = useState<'listings' | 'orders'>('listings');
  const [orders, setOrders] = useState<LivestockOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const localOrders = getLocalOrders();
      if (user?.authMode === 'firebase') {
        const fsOrders = await fetchAllOrdersForAdmin();
        setOrders([...fsOrders, ...localOrders]);
      } else {
        setOrders(localOrders);
      }
    } catch {
      setOrders(getLocalOrders());
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    void loadOrders();
  }, [isAdmin, user?.authMode]);

  if (!isAdmin) {
    return (
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <ShieldCheck className="w-8 h-8 text-[#9F2089] mx-auto mb-2" />
          <h1 className="font-display text-2xl font-semibold text-stone-900">
            Admin Access Restricted
          </h1>
          <p className="text-sm text-stone-600 mt-2">
            Please sign in with the authorized mobile number (9241287617) to manage marketplace offers and orders.
          </p>
        </div>
      </section>
    );
  }

  const liveListings = listings.filter((l) => !l.isCurated);

  const handleQuickOfferUpdate = async (
    item: LivestockListing,
    nextDiscount: number,
    nextKm: number,
    nextStatus: ListingStatus,
  ) => {
    setBusyId(item.id);
    setStatusNote(null);
    try {
      if (user?.authMode === 'firebase') {
        await adminUpdateListingOffer(item.id, item.mrpInr, nextDiscount, nextKm, nextStatus);
      } else {
        const cleanPrice = Math.max(500, Math.round(item.mrpInr * (1 - nextDiscount / 100)));
        updateLocalListing(item.id, {
          discountPercent: nextDiscount,
          priceInr: cleanPrice,
          freeDeliveryKm: nextKm,
          status: nextStatus,
        });
        onListingsChanged();
      }
      setStatusNote(`Updated "${item.title}" to ${nextDiscount}% OFF · ${nextKm} km free delivery.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      if (user?.authMode === 'firebase') {
        await deleteListing(id);
      } else {
        deleteLocalListing(id);
        onListingsChanged();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderUpdate = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyId(orderId);
    try {
      if (user?.authMode === 'firebase') {
        await updateOrderStatus(orderId, nextStatus);
      } else {
        updateLocalOrderStatus(orderId, nextStatus);
      }
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FDF2FA] text-[#9F2089] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#9F2089]">
              Admin Control · +91 9241287617
            </p>
            <h1 className="font-display text-2xl font-semibold text-stone-900">
              {isHindi ? 'पशुहाट एडमिन प्रबंधन' : 'PashuHaat Admin Console'}
            </h1>
          </div>
        </div>

        <div className="inline-flex p-1 bg-stone-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('listings')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer tabular-nums ${
              tab === 'listings' ? 'bg-white text-[#9F2089] shadow-xs' : 'text-stone-600'
            }`}
          >
            Seller Listings ({liveListings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer tabular-nums ${
              tab === 'orders' ? 'bg-white text-[#9F2089] shadow-xs' : 'text-stone-600'
            }`}
          >
            All Orders ({orders.length})
          </button>
        </div>
      </div>

      {statusNote && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#038D63] font-medium">
          {statusNote}
        </div>
      )}

      {tab === 'listings' ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-stone-900">
            {isHindi ? 'लाइव विक्रेता पशु सूची' : 'Live Seller Listings'}
          </h2>
          {liveListings.length === 0 ? (
            <p className="text-sm text-stone-500">
              No seller-submitted listings yet. Listings published via Sell Animal appear here for Admin offer &amp; radius control.
            </p>
          ) : (
            <div className="divide-y divide-stone-200">
              {liveListings.map((item) => (
                <div
                  key={item.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-stone-500">
                      {item.sellerName} · {item.breed} · PIN {item.pincode}
                    </p>
                    <p className="text-sm font-semibold text-stone-900">{item.title}</p>
                    <p className="text-xs font-mono text-stone-600 tabular-nums mt-0.5">
                      {formatInr(item.priceInr)} (MRP {formatInr(item.mrpInr)} · {item.discountPercent}% off) · Free {item.freeDeliveryKm} km · {item.status}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        void handleQuickOfferUpdate(item, 25, item.freeDeliveryKm, item.status)
                      }
                      className="px-3 py-1.5 text-xs font-medium bg-[#FDF2FA] text-[#9F2089] border border-[#F3CBEB] rounded-lg cursor-pointer"
                    >
                      Set 25% Off
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        void handleQuickOfferUpdate(item, 30, 150, item.status)
                      }
                      className="px-3 py-1.5 text-xs font-medium bg-emerald-50 text-[#038D63] border border-emerald-200 rounded-lg cursor-pointer"
                    >
                      Set 30% Off + 150 km Free
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDelete(item.id)}
                      aria-label="Delete listing"
                      className="p-2 text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-stone-900">
            {isHindi ? 'सभी प्लेटफॉर्म ऑर्डर' : 'Platform Orders'}
          </h2>
          {loadingOrders ? (
            <p className="text-sm text-stone-500">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="text-sm text-stone-500">No orders placed yet.</p>
          ) : (
            <div className="divide-y divide-stone-200">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-stone-500">
                      {ord.id} · {ord.status} · {ord.paymentMethod}
                    </p>
                    <p className="text-sm font-semibold text-stone-900">
                      {ord.listingTitle} (Qty {ord.quantity}) — {formatInr(ord.totalInr)}
                    </p>
                    <p className="text-xs text-stone-600">
                      {ord.recipientName} (+91 {ord.recipientPhone}) · {ord.deliveryDistrict},{' '}
                      {ord.deliveryState} PIN {ord.deliveryPincode}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['confirmed', 'in_transit', 'delivered'] as OrderStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyId === ord.id || ord.status === st}
                        onClick={() => void handleOrderUpdate(ord.id, st)}
                        className="px-3 py-1.5 text-xs font-semibold bg-stone-100 hover:bg-stone-200 disabled:opacity-40 text-stone-800 rounded-lg cursor-pointer"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
