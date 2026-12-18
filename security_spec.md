# Ashol Product Shop — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Admin Gate**: Only a verified Firebase user with `request.auth.token.email.lower() == 'pdas27266@gmail.com'` and `request.auth.token.email_verified == true` satisfies `isAdmin()`. Unverified emails, guests, and all other accounts are strictly denied admin privileges.
2. **PII Isolation (`/users/{userId}`)**: Customer profiles (`phone`, `district`, `address`, `email`) are readable only by their owner (`isOwner(userId)`). Collection listing (`allow list`) is strictly `false`.
3. **Order Ownership & Admin Fulfillment (`/orders/{orderId}`)**:
   - Customers can only create orders for themselves (`userId == request.auth.uid`, `status == 'pending'`, valid Bangladesh delivery charge ৳70/৳120, `total == subtotal + deliveryCharge`).
   - Customers can only read/list their own orders and cancel their own `pending` orders.
   - Only `isAdmin()` can list all orders and transition order statuses (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`).
4. **Public Catalog vs Private Wholesale Cost (`/products/{productId}` & `/adminProductCosts/{productId}`)**:
   - `/products/{productId}` is publicly readable for storefront display and writable **only** by `isAdmin()`. It never stores `buyPrice`.
   - `/adminProductCosts/{productId}` stores private `buyPrice` and is strictly `allow read, write: if isAdmin();`.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Profile**: Authenticated customer `user_abc_123` creates `/users/victim_999`.
2. **Unverified Admin Email Spoof Attack**: User with `email: 'pdas27266@gmail.com'` and `email_verified: false` attempts to write `/products/sakura-sleeping-mask` or list `/orders`.
3. **Non-Admin Product Tampering**: Authenticated non-admin customer (`customer@gmail.com`) attempts to create, edit, or delete `/products/sakura-sleeping-mask`.
4. **Non-Admin Wholesale Cost Read**: Authenticated non-admin customer attempts `get` or `list` on `/adminProductCosts/sakura-sleeping-mask`.
5. **Shadow Field Injection on Profile**: Customer includes `isAdmin: true` or `role: 'admin'` on `/users/{userId}`.
6. **Non-Admin Order Status Hijack**: Customer attempts to update their own order status from `pending` to `delivered` or update another user's order.
7. **Order Identity Spoofing**: Customer sets `userId: 'victim_999'` on `/orders/APS-261216-4821`.
8. **Order Price / Delivery Tampering**: Customer submits `deliveryZone: 'outside'` with `deliveryCharge: 0` or `total: 1`.
9. **State Shortcutting on Order Create**: Customer creates an order with `status: 'delivered'`.
10. **Terminal State Resurrection by Customer**: Customer tries to alter an order whose status is already `delivered` or `cancelled`.
11. **Client Timestamp Forgery**: Payload uses forged past timestamp instead of `request.time`.
12. **Resource Poisoning & Oversized Payload**: Path traversal ID (`../poison`), oversized `address` (>300 chars), or wishlist >50 entries.
