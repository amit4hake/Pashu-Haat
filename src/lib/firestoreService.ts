import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AddressLabel,
  AnimalCategory,
  AnimalGender,
  DeliveryAddress,
  LanguageCode,
  LivestockListing,
  LivestockOrder,
  ListingStatus,
  OrderStatus,
  PaymentMethod,
  PaymentMethodRecord,
  PaymentRecordType,
  UserProfile,
} from '../types/livestock';

const PHONE_REGEX = /^[6-9][0-9]{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function extractTenDigitPhone(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

export async function ensureUserProfile(user: User, preferredLanguage: LanguageCode = 'hi'): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const phone10 = extractTenDigitPhone(user.phoneNumber);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (phone10 && data.phone !== phone10) {
        await updateDoc(userRef, {
          phone: phone10,
          updatedAt: serverTimestamp(),
        });
        return { ...data, phone: phone10 };
      }
      return data;
    }
    const displayName =
      clampStr(
        user.displayName || (phone10 ? `किसान ${phone10.slice(-4)}` : user.email?.split('@')[0] || 'किसान'),
        80,
      ) || 'किसान';
    const email = clampStr(user.email || '', 160);
    const payload = {
      uid: user.uid,
      displayName,
      email,
      phone: phone10,
      preferredLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);
    return {
      uid: user.uid,
      displayName,
      email,
      phone: phone10,
      preferredLanguage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferredLanguage(uid: string, preferredLanguage: LanguageCode): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredLanguage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserAddresses(uid: string): Promise<DeliveryAddress[]> {
  const path = `users/${uid}/addresses`;
  try {
    const q = query(
      collection(db, 'users', uid, 'addresses'),
      where('ownerId', '==', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DeliveryAddress, 'id'>),
    }));
    return items.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface AddressInput {
  label: AddressLabel;
  recipientName: string;
  phone: string;
  altPhone?: string;
  pincode: string;
  postOffice: string;
  locality: string;
  landmark?: string;
  district: string;
  state: string;
  country: string;
  isDefault: boolean;
}

export function validateAddressInput(input: AddressInput): string | null {
  if (input.recipientName.trim().length < 2) return 'Recipient name must be at least 2 characters.';
  if (!PHONE_REGEX.test(input.phone.trim())) return 'Enter a valid 10-digit Indian mobile number starting with 6-9.';
  if (input.altPhone && input.altPhone.trim().length > 0 && !PHONE_REGEX.test(input.altPhone.trim())) {
    return 'Alternate phone must be a valid 10-digit Indian mobile number.';
  }
  if (!PINCODE_REGEX.test(input.pincode.trim())) return 'Enter a valid 6-digit Indian PIN code.';
  if (input.postOffice.trim().length < 2) return 'Select or enter a valid Post Office.';
  if (input.locality.trim().length < 3) return 'Enter House / Farm No., Village, or Street (min 3 characters).';
  if (input.district.trim().length < 2) return 'District / City is required.';
  if (input.state.trim().length < 2) return 'State is required.';
  return null;
}

export async function saveDeliveryAddress(
  uid: string,
  input: AddressInput,
  existingAddressId?: string,
  currentAddresses: DeliveryAddress[] = [],
): Promise<DeliveryAddress> {
  const validationError = validateAddressInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const addressId = existingAddressId && ID_REGEX.test(existingAddressId) ? existingAddressId : generateDocId('addr');
  const path = `users/${uid}/addresses/${addressId}`;

  const cleanData = {
    label: input.label,
    recipientName: clampStr(input.recipientName, 80),
    phone: clampStr(input.phone, 15),
    altPhone: clampStr(input.altPhone || '', 15),
    pincode: clampStr(input.pincode, 6),
    postOffice: clampStr(input.postOffice, 100),
    locality: clampStr(input.locality, 160),
    landmark: clampStr(input.landmark || '', 120),
    district: clampStr(input.district, 80),
    state: clampStr(input.state, 80),
    country: clampStr(input.country || 'India', 60),
    isDefault: Boolean(input.isDefault),
  };

  try {
    const batch = writeBatch(db);

    if (cleanData.isDefault) {
      for (const addr of currentAddresses) {
        if (addr.id !== addressId && addr.isDefault) {
          batch.update(doc(db, 'users', uid, 'addresses', addr.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    const targetRef = doc(db, 'users', uid, 'addresses', addressId);
    if (existingAddressId) {
      batch.update(targetRef, {
        ...cleanData,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(targetRef, {
        ownerId: uid,
        ...cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      id: addressId,
      ownerId: uid,
      ...cleanData,
    };
  } catch (error) {
    handleFirestoreError(error, existingAddressId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteDeliveryAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPaymentMethods(uid: string): Promise<PaymentMethodRecord[]> {
  const path = `users/${uid}/paymentMethods`;
  try {
    const q = query(
      collection(db, 'users', uid, 'paymentMethods'),
      where('ownerId', '==', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PaymentMethodRecord, 'id'>),
    }));
    return items.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PaymentMethodInput {
  methodType: PaymentRecordType;
  holderName: string;
  upiId?: string;
  bankName?: string;
  ifsc?: string;
  maskedNumber: string;
  isDefault: boolean;
}

export async function savePaymentMethod(
  uid: string,
  input: PaymentMethodInput,
  currentMethods: PaymentMethodRecord[] = [],
): Promise<PaymentMethodRecord> {
  const methodId = generateDocId('pay');
  const path = `users/${uid}/paymentMethods/${methodId}`;

  const cleanData = {
    ownerId: uid,
    methodType: input.methodType,
    holderName: clampStr(input.holderName, 80),
    upiId: clampStr(input.upiId || '', 80),
    bankName: clampStr(input.bankName || '', 80),
    ifsc: clampStr((input.ifsc || '').toUpperCase(), 16),
    maskedNumber: clampStr(input.maskedNumber, 24),
    isDefault: Boolean(input.isDefault),
  };

  try {
    const batch = writeBatch(db);
    if (cleanData.isDefault) {
      for (const m of currentMethods) {
        if (m.isDefault) {
          batch.update(doc(db, 'users', uid, 'paymentMethods', m.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    batch.set(doc(db, 'users', uid, 'paymentMethods', methodId), {
      ...cleanData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      id: methodId,
      ...cleanData,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePaymentMethod(uid: string, methodId: string): Promise<void> {
  const path = `users/${uid}/paymentMethods/${methodId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'paymentMethods', methodId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeListings(
  onData: (listings: LivestockListing[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'listings';
  const q = query(
    collection(db, path),
    where('status', 'in', ['available', 'reserved', 'sold']),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LivestockListing, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export interface CreateListingInput {
  sellerName: string;
  category: AnimalCategory;
  subType: string;
  title: string;
  breed: string;
  ageMonths: number;
  milkYieldLiters: number;
  weightKg: number;
  gender: AnimalGender;
  vaccinated: boolean;
  mrpInr: number;
  discountPercent: number;
  freeDeliveryKm: number;
  deliveryFeeInr: number;
  pincode: string;
  locationCity: string;
  locationState: string;
  description: string;
  photoDataUrl?: string;
}

export function validateListingInput(input: CreateListingInput): string | null {
  if (input.sellerName.trim().length < 2) return 'Seller / Farm name must be at least 2 characters.';
  if (input.title.trim().length < 4) return 'Listing title must be at least 4 characters.';
  if (input.breed.trim().length < 2) return 'Breed name is required.';
  if (input.subType.trim().length < 2) return 'Animal sub-type is required.';
  if (!Number.isFinite(input.ageMonths) || input.ageMonths < 1 || input.ageMonths > 360) {
    return 'Age must be between 1 and 360 months.';
  }
  if (!Number.isFinite(input.weightKg) || input.weightKg < 1 || input.weightKg > 2000) {
    return 'Weight must be between 1 and 2000 kg.';
  }
  if (!Number.isFinite(input.mrpInr) || input.mrpInr < 500 || input.mrpInr > 6000000) {
    return 'Original MRP must be between ₹500 and ₹60,00,000.';
  }
  if (!Number.isFinite(input.discountPercent) || input.discountPercent < 0 || input.discountPercent > 80) {
    return 'Discount must be between 0% and 80%.';
  }
  if (!Number.isFinite(input.freeDeliveryKm) || input.freeDeliveryKm < 0 || input.freeDeliveryKm > 1000) {
    return 'Free delivery distance must be between 0 and 1000 km.';
  }
  if (!PINCODE_REGEX.test(input.pincode.trim())) return 'Enter a valid 6-digit Indian PIN code.';
  if (input.locationCity.trim().length < 2) return 'City / District is required.';
  if (input.locationState.trim().length < 2) return 'State is required.';
  if (input.description.trim().length < 10) return 'Description must be at least 10 characters.';
  if (input.photoDataUrl && input.photoDataUrl.length > 115000) {
    return 'Uploaded photo is too large after compression. Try another image.';
  }
  return null;
}

export async function createListing(uid: string, input: CreateListingInput): Promise<LivestockListing> {
  const err = validateListingInput(input);
  if (err) {
    throw new Error(err);
  }

  const listingId = generateDocId('lst');
  const path = `listings/${listingId}`;

  const mrpInr = Math.round(input.mrpInr);
  const discountPercent = Math.round(input.discountPercent);
  const priceInr = Math.max(500, Math.round(mrpInr * (1 - discountPercent / 100)));

  const payload: Record<string, unknown> = {
    sellerId: uid,
    sellerName: clampStr(input.sellerName, 80),
    category: input.category,
    subType: clampStr(input.subType, 60),
    title: clampStr(input.title, 120),
    breed: clampStr(input.breed, 80),
    ageMonths: Math.round(input.ageMonths),
    milkYieldLiters: Math.max(0, Math.min(100, Number(input.milkYieldLiters) || 0)),
    weightKg: Math.round(input.weightKg),
    gender: input.gender,
    vaccinated: Boolean(input.vaccinated),
    mrpInr,
    discountPercent,
    priceInr,
    freeDeliveryKm: Math.max(0, Math.min(1000, Math.round(input.freeDeliveryKm))),
    deliveryFeeInr: Math.max(0, Math.min(100000, Math.round(input.deliveryFeeInr || 0))),
    pincode: clampStr(input.pincode, 6),
    locationCity: clampStr(input.locationCity, 80),
    locationState: clampStr(input.locationState, 80),
    description: clampStr(input.description, 800),
    imageKey: input.category,
    photoDataUrl: input.photoDataUrl || '',
    status: 'available' as ListingStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'listings', listingId), payload);
    return {
      id: listingId,
      sellerId: uid,
      sellerName: payload.sellerName as string,
      category: input.category,
      subType: payload.subType as string,
      title: payload.title as string,
      breed: payload.breed as string,
      ageMonths: payload.ageMonths as number,
      milkYieldLiters: payload.milkYieldLiters as number,
      weightKg: payload.weightKg as number,
      gender: input.gender,
      vaccinated: payload.vaccinated as boolean,
      mrpInr,
      discountPercent,
      priceInr,
      freeDeliveryKm: payload.freeDeliveryKm as number,
      deliveryFeeInr: payload.deliveryFeeInr as number,
      pincode: payload.pincode as string,
      locationCity: payload.locationCity as string,
      locationState: payload.locationState as string,
      description: payload.description as string,
      imageKey: input.category,
      photoDataUrl: input.photoDataUrl || '',
      status: 'available',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateListingStatus(listingId: string, status: ListingStatus): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateListingOffer(
  listingId: string,
  mrpInr: number,
  discountPercent: number,
  freeDeliveryKm: number,
  status: ListingStatus,
): Promise<void> {
  const path = `listings/${listingId}`;
  const cleanDiscount = Math.max(0, Math.min(80, Math.round(discountPercent)));
  const cleanMrp = Math.max(500, Math.round(mrpInr));
  const cleanPrice = Math.max(500, Math.round(cleanMrp * (1 - cleanDiscount / 100)));
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      mrpInr: cleanMrp,
      discountPercent: cleanDiscount,
      priceInr: cleanPrice,
      freeDeliveryKm: Math.max(0, Math.min(1000, Math.round(freeDeliveryKm))),
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListing(listingId: string): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CreateOrderInput {
  listing: LivestockListing;
  quantity: number;
  paymentMethod: PaymentMethod;
  address: {
    recipientName: string;
    phone: string;
    pincode: string;
    postOffice: string;
    locality: string;
    district: string;
    state: string;
    landmark?: string;
  };
}

export async function createOrder(uid: string, input: CreateOrderInput): Promise<LivestockOrder> {
  if (input.listing.sellerId === uid) {
    throw new Error('You cannot purchase your own livestock listing.');
  }
  const orderId = generateDocId('ord');
  const path = `orders/${orderId}`;

  const quantity = Math.max(1, Math.min(50, Math.round(input.quantity)));
  const unitPriceInr = Math.round(input.listing.priceInr);
  const deliveryFeeInr = Math.round(input.listing.deliveryFeeInr);
  const totalInr = unitPriceInr * quantity + deliveryFeeInr;

  const payload = {
    buyerId: uid,
    sellerId: clampStr(input.listing.sellerId, 128),
    sellerName: clampStr(input.listing.sellerName, 80),
    listingId: clampStr(input.listing.id, 128),
    listingTitle: clampStr(input.listing.title, 120),
    category: input.listing.category,
    quantity,
    unitPriceInr,
    deliveryFeeInr,
    totalInr,
    paymentMethod: input.paymentMethod,
    recipientName: clampStr(input.address.recipientName, 80),
    recipientPhone: clampStr(input.address.phone, 15),
    deliveryPincode: clampStr(input.address.pincode, 6),
    deliveryPostOffice: clampStr(input.address.postOffice, 100),
    deliveryLocality: clampStr(input.address.locality, 160),
    deliveryDistrict: clampStr(input.address.district, 80),
    deliveryState: clampStr(input.address.state, 80),
    deliveryLandmark: clampStr(input.address.landmark || '', 120),
    status: 'placed' as OrderStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
    return {
      id: orderId,
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<{
  purchases: LivestockOrder[];
  sales: LivestockOrder[];
}> {
  const path = 'orders';
  try {
    const buyerQuery = query(collection(db, path), where('buyerId', '==', uid), limit(30));
    const sellerQuery = query(collection(db, path), where('sellerId', '==', uid), limit(30));

    const [buyerSnap, sellerSnap] = await Promise.all([getDocs(buyerQuery), getDocs(sellerQuery)]);

    const purchases = buyerSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LivestockOrder, 'id'>),
    }));
    const sales = sellerSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LivestockOrder, 'id'>),
    }));

    return { purchases, sales };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<LivestockOrder[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LivestockOrder, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
