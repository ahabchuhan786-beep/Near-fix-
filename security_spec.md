# NearFix Firestore Security Specification (Phase 0)

## Data Invariants
1. A user profile at `/users/{userId}` can only be read or written by the verified owner (`request.auth.uid == userId`).
2. An order at `/orders/{orderId}` cannot be created without a verified `customerUid == request.auth.uid`, valid geographic pickup/dropoff coordinates, `riderUid == null`, and server `createdAt == request.time`.
3. Only an unassigned active order (`riderUid == null`) may be claimed by a signed-in verified rider setting `riderUid == request.auth.uid` and `status == 'rider_assigned'`, OR assigned by the order's `customerUid` atomically when accepting a verified rider offer in `/orders/{orderId}/offers/{riderUid}`.
4. Once an order is claimed/assigned, only the assigned rider (`existing().riderUid == request.auth.uid`) may advance delivery status (`rider_assigned -> picked_up -> on_the_way -> arriving_soon -> delivered`).
5. Once an order reaches a terminal state (`delivered` or `cancelled`), NO further updates are permitted on `/orders/{orderId}`.
6. Live GPS telemetry at `/orders/{orderId}/tracking/live` can ONLY be written by the assigned rider (`parentOrder.riderUid == request.auth.uid`) while the parent order is in an active delivery state (`rider_assigned`, `picked_up`, `on_the_way`, `arriving_soon`), and can only be read by the order's customer or assigned rider.
7. Rider Flex bids at `/orders/{orderId}/offers/{offerId}` MUST have `offerId == request.auth.uid`, `riderUid == request.auth.uid`, `customerUid == parentOrder.customerUid`, valid fee bounds (`50 <= offeredFeePkr <= 50000`), and `status == 'pending'` when created or counter-updated by the rider; only `parentOrder.customerUid` can accept/decline an offer, and accepting an offer MUST atomically assign `riderUid` and `deliveryFeePkr` on the parent `/orders/{orderId}` document.
8. Real-time chat messages at `/orders/{orderId}/messages/{messageId}` can ONLY be read or created by the parent order's `customerUid` or assigned `riderUid`, MUST set `senderUid == request.auth.uid`, MUST match `senderRole` to the caller's role on the parent order, and are immutable once created (`update, delete: false`).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/orders/{orderId}`, `/orders/{orderId}/offers/{offerId}`, `/orders/{orderId}/messages/{messageId}`, or `/orders/{orderId}/tracking/live`.
2. Unverified email user (`email_verified: false`) attempting write to `/orders/{orderId}` or `/orders/{orderId}/offers/{offerId}`.
3. Rider B attempting to write GPS coordinates to `/orders/{orderId}/tracking/live` when `riderUid == Rider A`.
4. Customer attempting to write fake rider GPS coordinates to `/orders/{orderId}/tracking/live` when `riderUid != customerUid`.
5. Assigned rider attempting to continue pushing GPS coordinates to `/orders/{orderId}/tracking/live` after order `status == 'delivered'`.
6. Assigned rider attempting to push GPS coordinates after order `status == 'cancelled'`.
7. Attacker attempting to hijack an already-claimed order by overwriting `riderUid`.
8. Shadow-field injection on `/orders/{orderId}` (`extraAdminFlag: true`), `/orders/{orderId}/offers/{offerId}`, `/orders/{orderId}/messages/{messageId}`, or `/orders/{orderId}/tracking/live` (`spoofed: true`).
9. Invalid coordinate injection (`lat: 999, lng: -400`) into `/orders/{orderId}/tracking/live`.
10. Rider attempting to create an offer under someone else's `riderUid` or immediately setting `status: 'accepted'` on their own offer.
11. Customer attempting to accept an offer without atomically updating `orders/{orderId}` with `riderUid == offerId` and `deliveryFeePkr == offer.offeredFeePkr`.
12. Blanket query scraping (`list` of `/orders`, `/orders/{orderId}/offers`, or `/orders/{orderId}/messages`) or spoofing `senderRole: 'rider'` by a customer.
