# GM Mobile Firestore Security Specification

## 1. Data Invariants
1. **Store Settings (`/settings/store`)**: Publicly readable so visitors see the shop name, WhatsApp number, currency, and delivery rates; writable only by a verified admin (`udmahii6@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}`).
2. **Products (`/products/{productId}`)**: Publicly readable catalog overrides and custom accessories; writable (`create`, `update`, `delete`) only by a verified admin. Every product ID matches `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
3. **Orders (`/orders/{orderId}`)**: Contains customer PII (`customerName`, `customerPhone`, `address`). Public storefront checkout can ONLY `create` an order when `status == 'new'`, all required keys exist, no shadow fields exist, `createdAt == request.time`, `updatedAt == request.time`, and numeric fields are bounded. `get`, `list`, `update`, and `delete` are strictly restricted to verified admins.
4. **Admins (`/admins/{uid}`)**: Never writable from client SDKs. A signed-in user may only `get` their own document (`request.auth.uid == uid`); admins may `get` or `list`.
5. **Default Deny**: Catch-all `match /{document=**} { allow read, write: if false; }` at the top of the database rules.

## 2. Dirty Dozen Malicious Payloads
1. Unauthenticated write to `/settings/store` modifying `whatsappNumber` -> `PERMISSION_DENIED`.
2. Unverified email spoof (`email: udmahii6@gmail.com`, `email_verified: false`) updating `/products/{id}` -> `PERMISSION_DENIED`.
3. Non-admin signed-in user calling `list` or `get` on `/orders` to scrape customer phones/addresses -> `PERMISSION_DENIED`.
4. Non-admin user creating `/admins/{ownUid}` to self-escalate -> `PERMISSION_DENIED`.
5. Public checkout creating an order with `status: 'delivered'` -> `PERMISSION_DENIED`.
6. Public checkout creating an order with shadow field `isPaid: true` -> `PERMISSION_DENIED`.
7. Public checkout creating an order with forged `createdAt` timestamp -> `PERMISSION_DENIED`.
8. Public checkout creating an order with negative `total: -500` or `itemsText` > 2400 chars -> `PERMISSION_DENIED`.
9. Malicious document ID poisoning (`../evil` or 200-char ID) on `/products/{id}` or `/orders/{id}` -> `PERMISSION_DENIED`.
10. Admin updating `/products/{id}` with invalid category enum or string `price: "free"` -> `PERMISSION_DENIED`.
11. Admin updating `/orders/{id}` altering immutable `createdAt` or `orderNumber` -> `PERMISSION_DENIED`.
12. Deleting `/settings/store` by non-admin -> `PERMISSION_DENIED`.
