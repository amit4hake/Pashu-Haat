import { useState } from 'react';
import { Package } from 'lucide-react';
import type { AppUser, LanguageCode, LivestockOrder, OrderStatus } from '../types/livestock';
import { formatInr, updateOrderStatus } from '../lib/firestoreService';
import { updateLocalOrderStatus } from '../lib/localStoreFallback';

interface OrdersViewProps {
  user: AppUser | null;
  purchases: LivestockOrder[];
  sales: LivestockOrder[];
  onRefreshOrders: () => Promise<void>;
  onRequireAuth: () => void;
  lang: LanguageCode;
}

const STATUS_LABELS: Record<OrderStatus, { en: string; hi: string }> = {
  placed: { en: 'Order Placed', hi: 'ऑर्डर दर्ज' },
  confirmed: { en: 'Confirmed by Seller', hi: 'विक्रेता द्वारा स्वीकृत' },
  in_transit: { en: 'In Transit', hi: 'रास्ते में है' },
  delivered: { en: 'Delivered', hi: 'डिलीवर हो गया' },
  cancelled: { en: 'Cancelled', hi: 'रद्द किया गया' },
};

export function OrdersView({
  user,
  purchases,
  sales,
  onRefreshOrders,
  onRequireAuth,
  lang,
}: OrdersViewProps) {
  const isHindi = lang !== 'en';
  const [tab, setTab] = useState<'purchases' | 'sales'>('purchases');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center">
          <Package className="w-8 h-8 text-[#1B4332] mx-auto mb-3" />
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mb-2">
            {isHindi ? 'आपके पशु ऑर्डर' : 'Your Livestock Orders'}
          </h1>
          <p className="text-sm text-stone-600 max-w-md mx-auto mb-6">
            {isHindi
              ? 'अपने खरीदे गए या बेचे गए पशुओं की डिलीवरी स्थिति देखने के लिए लॉगिन करें।'
              : 'Sign in to track your animal purchases, transport milestones, and incoming buyer orders.'}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-3 bg-[#9F2089] hover:bg-[#841972] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {isHindi ? 'लॉगिन करें' : 'Sign In to View Orders'}
          </button>
        </div>
      </section>
    );
  }

  const activeList = tab === 'purchases' ? purchases : sales;

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyId(orderId);
    try {
      if (user.authMode === 'firebase') {
        await updateOrderStatus(orderId, nextStatus);
      } else {
        updateLocalOrderStatus(orderId, nextStatus);
      }
      await onRefreshOrders();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#1B4332] mb-1">
            {isHindi ? 'ऑर्डर ट्रैकिंग' : 'Order Tracking'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
            {isHindi ? 'खरीद और बिक्री के ऑर्डर' : 'Orders & Shipments'}
          </h1>
        </div>

        <div className="inline-flex p-1 bg-stone-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('purchases')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
              tab === 'purchases' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            {isHindi ? 'मेरी खरीद' : 'My Purchases'} ({purchases.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sales')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
              tab === 'sales' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            {isHindi ? 'प्राप्त ऑर्डर (बिक्री)' : 'Incoming Sales'} ({sales.length})
          </button>
        </div>
      </div>

      {activeList.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
          <p className="text-sm text-stone-600">
            {tab === 'purchases'
              ? isHindi
                ? 'आपने अभी तक कोई पशु ऑर्डर नहीं किया है।'
                : 'You have not placed any livestock orders yet.'
              : isHindi
                ? 'अभी तक आपकी सूची पर कोई खरीदार ऑर्डर नहीं आया है।'
                : 'No buyer orders have been placed on your listings yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((ord) => {
            const isTerminal = ord.status === 'delivered' || ord.status === 'cancelled';
            const statusText = STATUS_LABELS[ord.status]?.[isHindi ? 'hi' : 'en'] || ord.status;
            return (
              <div
                key={ord.id}
                className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    <span className="font-mono">{ord.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1B4332]">{statusText}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ord.paymentMethod}</span>
                  </div>

                  <h3 className="text-base font-semibold text-stone-900">
                    {ord.listingTitle} (Qty {ord.quantity})
                  </h3>

                  <p className="text-xs text-stone-600">
                    {isHindi ? 'डिलीवरी पता:' : 'Delivery:'} {ord.recipientName} (+91{' '}
                    {ord.recipientPhone}) — {ord.deliveryLocality}, {ord.deliveryPostOffice},{' '}
                    {ord.deliveryDistrict}, {ord.deliveryState} ·{' '}
                    <span className="font-mono">PIN {ord.deliveryPincode}</span>
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
                  <p className="font-mono text-lg font-semibold text-stone-900 tabular-nums">
                    {formatInr(ord.totalInr)}
                  </p>

                  {!isTerminal && (
                    <div className="flex flex-wrap gap-2">
                      {tab === 'purchases' && ord.status === 'placed' && (
                        <button
                          type="button"
                          disabled={busyId === ord.id}
                          onClick={() => void handleStatusChange(ord.id, 'cancelled')}
                          className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          {isHindi ? 'ऑर्डर रद्द करें' : 'Cancel Order'}
                        </button>
                      )}

                      {tab === 'sales' && ord.status === 'placed' && (
                        <button
                          type="button"
                          disabled={busyId === ord.id}
                          onClick={() => void handleStatusChange(ord.id, 'confirmed')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#9F2089] rounded-lg hover:bg-[#841972] cursor-pointer"
                        >
                          Confirm Order
                        </button>
                      )}

                      {tab === 'sales' && ord.status === 'confirmed' && (
                        <button
                          type="button"
                          disabled={busyId === ord.id}
                          onClick={() => void handleStatusChange(ord.id, 'in_transit')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14261C] rounded-lg hover:bg-[#841972] cursor-pointer"
                        >
                          Mark In Transit
                        </button>
                      )}

                      {tab === 'sales' && ord.status === 'in_transit' && (
                        <button
                          type="button"
                          disabled={busyId === ord.id}
                          onClick={() => void handleStatusChange(ord.id, 'delivered')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1B4332] rounded-lg cursor-pointer"
                        >
                          Mark Delivered
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
