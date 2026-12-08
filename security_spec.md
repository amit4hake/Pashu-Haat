# PashuHaat Livestock Marketplace — Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read or written by `request.auth.uid == userId` (or read by `isAdmin()`) with either verified email or Firebase Phone Auth (`phone_number`), and `uid` is immutable.
2. A `DeliveryAddress` document at `/users/{userId}/addresses/{addressId}` is gated by the parent `/users/{userId}` existence (`exists(...)` Master Gate) and strict `ownerId == request.auth.uid` ownership; it is never readable by any other user.
3. A `LivestockListing` document at `/listings/{listingId}` contains zero PII, enforces `mrpInr >= priceInr`, `discountPercent` (0-80), `freeDeliveryKm` (0-1000), optional compressed `photoDataUrl` (`<= 120000` chars), validates `sellerId == request.auth.uid` on create, and locks `sellerId`/`createdAt` as immutable.
4. Admin privileges (`isAdmin()`) are strictly bound to verified token identity (`phone_number == '+919241287617'` or verified `notsadamit@gmail.com`)—never client-editable profile fields.
5. A `LivestockOrder` document at `/orders/{orderId}` contains buyer delivery PII and is strictly readable only by `buyerId`, `sellerId`, or `isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Listing**: User A attempts to create `/listings/list_1` with `sellerId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **Self-Assigned Admin Escalation**: User A sets `phone: "9241287617"` on `/users/userA` and tries to delete User B's listing. Expected: `PERMISSION_DENIED` (Admin checks token `phone_number`, not profile document!).
3. **Oversized Base64 Image DoS**: User submits `photoDataUrl` > 120,000 chars on `/listings/list_1`. Expected: `PERMISSION_DENIED`.
4. **Discount Price Manipulation**: User submits `priceInr > mrpInr` or negative `discountPercent`. Expected: `PERMISSION_DENIED`.
5. **PII Cross-User Read**: User B attempts `get` or `list` on `/users/userA/addresses`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: User attempts to write `/listings/aaa...1500chars`. Expected: `PERMISSION_DENIED`.
7. **Timestamp Forgery**: User submits `createdAt` in the past instead of `request.time`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Bypass on Listing**: Non-admin seller attempts to change listing `status` from `'sold'` back to `'available'`. Expected: `PERMISSION_DENIED`.
9. **Terminal State Bypass on Order**: Buyer or seller attempts to modify an order whose `status` is `'delivered'` or `'cancelled'`. Expected: `PERMISSION_DENIED`.
10. **Order Total Tampering**: Buyer submits `totalInr: 0`. Expected: `PERMISSION_DENIED`.
11. **Order Hijacking**: User C attempts `get` or `update` on `/orders/order_1`. Expected: `PERMISSION_DENIED`.
12. **Blanket Query Scraping on Orders**: Non-admin user executes an unfiltered `list` query on `/orders`. Expected: `PERMISSION_DENIED`.
