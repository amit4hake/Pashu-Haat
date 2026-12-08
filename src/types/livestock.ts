export type AnimalCategory = 'cow' | 'buffalo' | 'goat' | 'horse' | 'other';

export type AnimalGender = 'Female' | 'Male' | 'Pair';

export type ListingStatus = 'available' | 'reserved' | 'sold';

export type AddressLabel = 'Home' | 'Farm' | 'Dairy' | 'Stable' | 'Other';

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'UPI on Delivery'
  | 'Bank Transfer'
  | 'Card / KCC'
  | 'Wallet / EMI';

export type PaymentRecordType = 'upi' | 'bank' | 'card';

export interface PaymentMethodRecord {
  id: string;
  ownerId: string;
  methodType: PaymentRecordType;
  holderName: string;
  upiId?: string;
  bankName?: string;
  ifsc?: string;
  maskedNumber: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OrderStatus = 'placed' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled';

export type LanguageCode = 'hi' | 'en' | 'bho' | 'mr' | 'gu' | 'pa' | 'ta' | 'te' | 'bn';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  authMode: 'firebase' | 'mobile_otp';
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  preferredLanguage: LanguageCode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliveryAddress {
  id: string;
  ownerId: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LivestockListing {
  id: string;
  sellerId: string;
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
  priceInr: number;
  freeDeliveryKm: number;
  deliveryFeeInr: number;
  pincode: string;
  locationCity: string;
  locationState: string;
  description: string;
  imageKey: AnimalCategory;
  photoDataUrl?: string;
  status: ListingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
  isCurated?: boolean;
}

export interface LivestockOrder {
  id: string;
  buyerId: string;
  sellerId: string;
  sellerName: string;
  listingId: string;
  listingTitle: string;
  category: AnimalCategory;
  quantity: number;
  unitPriceInr: number;
  deliveryFeeInr: number;
  totalInr: number;
  paymentMethod: PaymentMethod;
  recipientName: string;
  recipientPhone: string;
  deliveryPincode: string;
  deliveryPostOffice: string;
  deliveryLocality: string;
  deliveryDistrict: string;
  deliveryState: string;
  deliveryLandmark?: string;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  listing: LivestockListing;
  quantity: number;
}

export interface PincodeLookupResult {
  status: 'success' | 'error';
  postOffices: string[];
  district: string;
  state: string;
  country: string;
  source: 'india-post' | 'directory';
  message?: string;
}
