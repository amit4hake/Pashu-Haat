import type {
  AppUser,
  DeliveryAddress,
  LivestockListing,
  LivestockOrder,
  OrderStatus,
  PaymentMethodRecord,
} from '../types/livestock';

const SESSION_KEY = 'pashuhaat_mobile_session_v1';
const LISTINGS_KEY = 'pashuhaat_local_listings_v1';
const ADDRESSES_KEY = 'pashuhaat_local_addresses_v1';
const PAYMENTS_KEY = 'pashuhaat_local_payments_v1';
const ORDERS_KEY = 'pashuhaat_local_orders_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota
  }
}

export function getSavedMobileSession(): AppUser | null {
  return readJson<AppUser | null>(SESSION_KEY, null);
}

export function saveMobileSession(phone10: string): AppUser {
  const user: AppUser = {
    uid: `mobile_${phone10}`,
    displayName: `किसान ${phone10.slice(-4)}`,
    email: '',
    phone: phone10,
    authMode: 'mobile_otp',
  };
  writeJson(SESSION_KEY, user);
  return user;
}

export function clearMobileSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getLocalListings(): LivestockListing[] {
  return readJson<LivestockListing[]>(LISTINGS_KEY, []);
}

export function saveLocalListing(listing: LivestockListing): void {
  const existing = getLocalListings();
  writeJson(LISTINGS_KEY, [listing, ...existing.filter((l) => l.id !== listing.id)]);
}

export function updateLocalListing(id: string, patch: Partial<LivestockListing>): void {
  const existing = getLocalListings();
  writeJson(
    LISTINGS_KEY,
    existing.map((l) => (l.id === id ? { ...l, ...patch } : l)),
  );
}

export function deleteLocalListing(id: string): void {
  const existing = getLocalListings();
  writeJson(
    LISTINGS_KEY,
    existing.filter((l) => l.id !== id),
  );
}

export function getLocalAddresses(uid: string): DeliveryAddress[] {
  const all = readJson<Record<string, DeliveryAddress[]>>(ADDRESSES_KEY, {});
  return (all[uid] || []).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export function saveLocalAddress(uid: string, addr: DeliveryAddress): DeliveryAddress[] {
  const all = readJson<Record<string, DeliveryAddress[]>>(ADDRESSES_KEY, {});
  const current = all[uid] || [];
  const normalized = addr.isDefault
    ? current.map((a) => ({ ...a, isDefault: false }))
    : current;
  const exists = normalized.some((a) => a.id === addr.id);
  const next = exists
    ? normalized.map((a) => (a.id === addr.id ? addr : a))
    : [addr, ...normalized];
  all[uid] = next;
  writeJson(ADDRESSES_KEY, all);
  return next;
}

export function deleteLocalAddress(uid: string, addressId: string): DeliveryAddress[] {
  const all = readJson<Record<string, DeliveryAddress[]>>(ADDRESSES_KEY, {});
  const next = (all[uid] || []).filter((a) => a.id !== addressId);
  all[uid] = next;
  writeJson(ADDRESSES_KEY, all);
  return next;
}

export function getLocalPaymentMethods(uid: string): PaymentMethodRecord[] {
  const all = readJson<Record<string, PaymentMethodRecord[]>>(PAYMENTS_KEY, {});
  return (all[uid] || []).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export function saveLocalPaymentMethod(
  uid: string,
  method: PaymentMethodRecord,
): PaymentMethodRecord[] {
  const all = readJson<Record<string, PaymentMethodRecord[]>>(PAYMENTS_KEY, {});
  const current = all[uid] || [];
  const normalized = method.isDefault
    ? current.map((m) => ({ ...m, isDefault: false }))
    : current;
  const next = [method, ...normalized.filter((m) => m.id !== method.id)];
  all[uid] = next;
  writeJson(PAYMENTS_KEY, all);
  return next;
}

export function deleteLocalPaymentMethod(uid: string, methodId: string): PaymentMethodRecord[] {
  const all = readJson<Record<string, PaymentMethodRecord[]>>(PAYMENTS_KEY, {});
  const next = (all[uid] || []).filter((m) => m.id !== methodId);
  all[uid] = next;
  writeJson(PAYMENTS_KEY, all);
  return next;
}

export function getLocalOrders(): LivestockOrder[] {
  return readJson<LivestockOrder[]>(ORDERS_KEY, []);
}

export function saveLocalOrder(order: LivestockOrder): void {
  const all = getLocalOrders();
  writeJson(ORDERS_KEY, [order, ...all.filter((o) => o.id !== order.id)]);
}

export function updateLocalOrderStatus(orderId: string, status: OrderStatus): void {
  const all = getLocalOrders();
  writeJson(
    ORDERS_KEY,
    all.map((o) => (o.id === orderId ? { ...o, status } : o)),
  );
}
