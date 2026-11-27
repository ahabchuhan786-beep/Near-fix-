import { initializeApp } from 'firebase/app';
import {
  User,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { resolveOrderCoordinates } from './data/geoCoords';
import {
  FlexVehicleType,
  GpsTrackingStatus,
  KarachiZone,
  LiveTrackingSnapshot,
  Order,
  OrderStatus,
  PricingMode,
  RequestChatMessage,
  RiderFlexOffer,
} from './types/dropr';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; offline: boolean }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, offline: false };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('client is offline') || msg.includes('unavailable')) {
      return { ok: false, offline: true };
    }
    // Expected permission-denied on non-existent /test/connection confirms server reachability
    return { ok: true, offline: false };
  }
}

export async function signInWithGoogleAccount(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthUser(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function syncUserProfile(
  user: User,
  role: 'customer' | 'rider' | 'merchant',
  phone?: string
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        name: (user.displayName || user.email?.split('@')[0] || 'NearFix User').slice(0, 100),
        email: (user.email || '').slice(0, 160),
        phone: (phone || '').slice(0, 30),
        role,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  return `${hrs}h ago`;
}

function mapDocToOrder(docId: string, data: Record<string, unknown>): Order {
  const createdTs = data.createdAt as Timestamp | undefined;
  const createdAtMs =
    createdTs && typeof createdTs.toMillis === 'function' ? createdTs.toMillis() : Date.now();
  const rawType = String(data.orderType || 'marketplace');
  const orderType = (
    rawType === 'anything_request' || rawType === 'parcel_pickup' ? rawType : 'marketplace'
  ) as Order['type'];
  const summary = String(data.summary || 'NearFix Order');
  const shopId = typeof data.shopId === 'string' ? data.shopId : undefined;
  const shopName = typeof data.shopName === 'string' ? data.shopName : undefined;
  const itemsCount = Number(data.itemsCount || 1);
  const subtotalPkr = Number(data.subtotalPkr ?? data.totalPkr ?? 0);
  const pricingMode = (data.pricingMode === 'flex' ? 'flex' : 'normal') as PricingMode;
  const rawVehicle = String(data.vehicleType || 'bike');
  const vehicleType = (
    rawVehicle === 'car_van' || rawVehicle === 'parcel_pickup' ? rawVehicle : 'bike'
  ) as FlexVehicleType;

  return {
    id: String(data.id || docId),
    type: orderType,
    pricingMode,
    vehicleType,
    offeredDeliveryFeePkr:
      typeof data.offeredDeliveryFeePkr === 'number'
        ? data.offeredDeliveryFeePkr
        : Number(data.deliveryFeePkr || 0),
    customerUid: typeof data.customerUid === 'string' ? data.customerUid : undefined,
    customerName: typeof data.customerName === 'string' ? data.customerName : undefined,
    customerAddress: String(data.zone || 'Clifton Block 4') as KarachiZone,
    customerStreet: String(data.dropoffAddress || 'Karachi'),
    dropoffLat: typeof data.dropoffLat === 'number' ? data.dropoffLat : undefined,
    dropoffLng: typeof data.dropoffLng === 'number' ? data.dropoffLng : undefined,
    shopId,
    shopName,
    pickupAddress: typeof data.pickupAddress === 'string' ? data.pickupAddress : undefined,
    pickupLat: typeof data.pickupLat === 'number' ? data.pickupLat : undefined,
    pickupLng: typeof data.pickupLng === 'number' ? data.pickupLng : undefined,
    items:
      orderType === 'marketplace'
        ? [
            {
              productId: 'synced_item',
              name: summary,
              shopId: shopId || 'shop_naheed',
              shopName: shopName || 'Partner Shop',
              quantity: Math.max(1, itemsCount),
              unitPricePkr: Math.max(0, Math.round(subtotalPkr / Math.max(1, itemsCount))),
            },
          ]
        : [],
    productName: orderType !== 'marketplace' ? summary : undefined,
    anythingPrompt: orderType !== 'marketplace' ? summary : undefined,
    subtotalPkr,
    deliveryFeePkr: Number(data.deliveryFeePkr || 0),
    expressFeePkr: 0,
    serviceFeePkr: 0,
    discountPkr: 0,
    commissionPkr: 0,
    totalPkr: Number(data.totalPkr || 0),
    actualSourcedPkr:
      typeof data.actualSourcedPkr === 'number' ? data.actualSourcedPkr : undefined,
    paymentMethod: String(data.paymentMethod || 'cod') as Order['paymentMethod'],
    deliverySpeed: String(data.deliverySpeed || 'standard') as Order['deliverySpeed'],
    fleetMode: data.fleetMode === 'shop_own' ? 'shop_own' : 'nearfix_fleet',
    deliveryOtp: String(data.deliveryOtp || '4829'),
    status: String(data.status || 'placed') as OrderStatus,
    customStage:
      typeof data.customStage === 'string'
        ? (data.customStage as Order['customStage'])
        : undefined,
    riderUid: typeof data.riderUid === 'string' ? data.riderUid : null,
    riderName: typeof data.riderName === 'string' ? data.riderName : undefined,
    riderEmail: typeof data.riderEmail === 'string' ? data.riderEmail : undefined,
    riderPhone: typeof data.riderPhone === 'string' ? data.riderPhone : undefined,
    riderRating: typeof data.riderRating === 'number' ? data.riderRating : undefined,
    riderVehicle: typeof data.riderVehicle === 'string' ? data.riderVehicle : undefined,
    riderProgress: Number(data.riderProgress || 0),
    estimatedArrivalLabel:
      typeof data.estimatedArrivalLabel === 'string' ? data.estimatedArrivalLabel : undefined,
    createdAt: formatRelativeTime(createdAtMs),
    createdAtMs,
    isSynced: true,
  };
}

export async function createSyncedOrder(order: Order, user: User): Promise<void> {
  const path = `orders/${order.id}`;
  const coords = resolveOrderCoordinates(order);
  const summary =
    order.type === 'marketplace'
      ? (order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ') || 'Marketplace Order').slice(
          0,
          300
        )
      : (order.productName || order.anythingPrompt || 'Parcel Pickup / Custom Delivery').slice(
          0,
          300
        );
  const itemsCount =
    order.type === 'marketplace'
      ? Math.max(
          1,
          order.items.reduce((s, i) => s + i.quantity, 0)
        )
      : Math.max(1, order.anythingQuantity || 1);

  const payload: Record<string, unknown> = {
    id: order.id,
    customerUid: user.uid,
    customerName: (order.customerName || user.displayName || 'NearFix Customer').slice(0, 100),
    zone: order.customerAddress,
    dropoffAddress: (order.customerStreet || 'Karachi').slice(0, 220),
    dropoffLat: coords.dropoffLat,
    dropoffLng: coords.dropoffLng,
    shopId: order.shopId || null,
    shopName:
      order.shopName ||
      (order.type === 'parcel_pickup'
        ? 'Point-to-Point Parcel'
        : order.type === 'anything_request'
        ? 'NearFix Concierge'
        : 'Partner Shop'),
    pickupAddress: coords.pickupAddress.slice(0, 220),
    pickupLat: coords.pickupLat,
    pickupLng: coords.pickupLng,
    orderType: order.type,
    pricingMode: order.pricingMode || 'normal',
    vehicleType: order.vehicleType || 'bike',
    offeredDeliveryFeePkr: Number(order.offeredDeliveryFeePkr ?? order.deliveryFeePkr ?? 0),
    summary,
    itemsCount,
    subtotalPkr: Number(order.subtotalPkr || 0),
    deliveryFeePkr: Number(order.deliveryFeePkr || 0),
    totalPkr: Number(order.totalPkr || 0),
    paymentMethod: order.paymentMethod,
    deliverySpeed: order.deliverySpeed,
    fleetMode: order.fleetMode === 'shop_own' ? 'shop_own' : 'nearfix_fleet',
    deliveryOtp: order.deliveryOtp,
    status: order.status === 'awaiting_quote' ? 'awaiting_quote' : 'placed',
    customStage: order.customStage || 'Order Confirmed',
    riderUid: null,
    riderName: null,
    riderEmail: null,
    riderPhone: null,
    riderRating: null,
    riderVehicle: null,
    riderProgress: order.riderProgress || 10,
    estimatedArrivalLabel:
      order.estimatedArrivalLabel ||
      (order.pricingMode === 'flex'
        ? 'Receiving rider offers'
        : 'Awaiting rider assignment'),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', order.id), payload);
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.CREATE, path).error);
  }
}

export async function claimSyncedOrder(
  orderId: string,
  riderUser: User,
  riderPhone = '+92 321 9841203',
  vehicleLabel = 'Honda CD 70 (KHI-4821)'
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      riderUid: riderUser.uid,
      riderName: (riderUser.displayName || riderUser.email?.split('@')[0] || 'NearFix Rider').slice(
        0,
        100
      ),
      riderEmail: (riderUser.email || '').slice(0, 160),
      riderPhone: riderPhone.slice(0, 30),
      riderRating: 4.9,
      riderVehicle: vehicleLabel.slice(0, 80),
      status: 'rider_assigned',
      customStage: 'Rider Assigned',
      riderProgress: 35,
      estimatedArrivalLabel: 'Rider heading to pickup',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.UPDATE, path).error);
  }
}

function mapDocToOffer(docId: string, data: Record<string, unknown>): RiderFlexOffer {
  const createdTs = data.createdAt as Timestamp | undefined;
  const createdAtMs =
    createdTs && typeof createdTs.toMillis === 'function' ? createdTs.toMillis() : Date.now();
  return {
    id: String(data.id || docId),
    orderId: String(data.orderId || ''),
    customerUid: typeof data.customerUid === 'string' ? data.customerUid : undefined,
    riderUid: typeof data.riderUid === 'string' ? data.riderUid : docId,
    riderName: String(data.riderName || 'NearFix Rider'),
    riderPhone: String(data.riderPhone || '+92 321 9841203'),
    riderRating: Number(data.riderRating || 4.8),
    vehicleType: (String(data.vehicleType || 'bike') as FlexVehicleType),
    vehiclePlate: String(data.vehiclePlate || 'Honda CD 70'),
    offeredFeePkr: Number(data.offeredFeePkr || 150),
    originalCustomerOfferPkr: Number(data.originalCustomerOfferPkr || 150),
    etaMinutes: Number(data.etaMinutes || 8),
    note: typeof data.note === 'string' ? data.note : undefined,
    status: (String(data.status || 'pending') as RiderFlexOffer['status']),
    createdAt: formatRelativeTime(createdAtMs),
    createdAtMs,
  };
}

export async function submitSyncedRiderOffer(
  order: Order,
  riderUser: User,
  payload: {
    offeredFeePkr: number;
    etaMinutes: number;
    vehicleType: FlexVehicleType;
    vehiclePlate: string;
    riderPhone?: string;
    riderRating?: number;
    note?: string;
  }
): Promise<void> {
  if (!order.customerUid) {
    throw new Error('Order customerUid is missing for synced offer.');
  }
  const path = `orders/${order.id}/offers/${riderUser.uid}`;
  const offerRef = doc(db, 'orders', order.id, 'offers', riderUser.uid);
  try {
    const existingSnap = await getDoc(offerRef);
    if (existingSnap.exists()) {
      await updateDoc(offerRef, {
        offeredFeePkr: Math.max(50, Math.round(payload.offeredFeePkr)),
        etaMinutes: Math.max(1, Math.min(240, Math.round(payload.etaMinutes))),
        vehicleType: payload.vehicleType,
        vehiclePlate: payload.vehiclePlate.slice(0, 80),
        note: (payload.note || '').slice(0, 200) || null,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(offerRef, {
        id: riderUser.uid,
        orderId: order.id,
        customerUid: order.customerUid,
        riderUid: riderUser.uid,
        riderName: (riderUser.displayName || riderUser.email?.split('@')[0] || 'NearFix Rider').slice(
          0,
          100
        ),
        riderPhone: (payload.riderPhone || '+92 321 9841203').slice(0, 30),
        riderRating: Number(payload.riderRating || 4.9),
        vehicleType: payload.vehicleType,
        vehiclePlate: payload.vehiclePlate.slice(0, 80),
        offeredFeePkr: Math.max(50, Math.round(payload.offeredFeePkr)),
        originalCustomerOfferPkr: Math.max(
          50,
          Math.round(order.offeredDeliveryFeePkr ?? order.deliveryFeePkr ?? 150)
        ),
        etaMinutes: Math.max(1, Math.min(240, Math.round(payload.etaMinutes))),
        note: (payload.note || '').slice(0, 200) || null,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.WRITE, path).error);
  }
}

export async function acceptSyncedRiderOffer(order: Order, offer: RiderFlexOffer): Promise<void> {
  const riderUid = offer.riderUid || offer.id;
  const path = `orders/${order.id}`;
  const nextTotal = Math.max(
    0,
    order.subtotalPkr + offer.offeredFeePkr + order.expressFeePkr + order.serviceFeePkr - order.discountPkr
  );
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id, 'offers', riderUid), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', order.id), {
      riderUid,
      riderName: offer.riderName.slice(0, 100),
      riderPhone: offer.riderPhone.slice(0, 30),
      riderRating: offer.riderRating,
      riderVehicle: offer.vehiclePlate.slice(0, 80),
      deliveryFeePkr: offer.offeredFeePkr,
      totalPkr: nextTotal,
      status: 'rider_assigned',
      customStage: 'Rider Assigned',
      riderProgress: 35,
      estimatedArrivalLabel: `Rider arriving in ${offer.etaMinutes} mins`,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.WRITE, path).error);
  }
}

export async function declineSyncedRiderOffer(orderId: string, riderUid: string): Promise<void> {
  const path = `orders/${orderId}/offers/${riderUid}`;
  try {
    await updateDoc(doc(db, 'orders', orderId, 'offers', riderUid), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.UPDATE, path).error);
  }
}

export async function raiseSyncedFlexOffer(
  order: Order,
  newOfferedFeePkr: number
): Promise<void> {
  const path = `orders/${order.id}`;
  const cleanFee = Math.max(50, Math.round(newOfferedFeePkr));
  const nextTotal = Math.max(
    0,
    order.subtotalPkr + cleanFee + order.expressFeePkr + order.serviceFeePkr - order.discountPkr
  );
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      offeredDeliveryFeePkr: cleanFee,
      deliveryFeePkr: cleanFee,
      totalPkr: nextTotal,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.UPDATE, path).error);
  }
}

export function subscribeOrderOffers(
  orderId: string,
  customerUid: string,
  callback: (offers: RiderFlexOffer[]) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const path = `orders/${orderId}/offers`;
  const q = query(collection(db, 'orders', orderId, 'offers'), where('customerUid', '==', customerUid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToOffer(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.offeredFeePkr - b.offeredFeePkr);
      callback(items);
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.LIST, path));
    }
  );
}

export function subscribeMyRiderOffer(
  orderId: string,
  riderUid: string,
  callback: (offer: RiderFlexOffer | null) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const path = `orders/${orderId}/offers/${riderUid}`;
  return onSnapshot(
    doc(db, 'orders', orderId, 'offers', riderUid),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback(mapDocToOffer(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.GET, path));
    }
  );
}

const STATUS_STAGE_MAP: Partial<Record<OrderStatus, Order['customStage']>> = {
  placed: 'Order Confirmed',
  accepted: 'Preparing',
  ready_for_pickup: 'Preparing',
  rider_assigned: 'Rider Assigned',
  picked_up: 'Picked Up',
  on_the_way: 'On the Way',
  arriving_soon: 'Arriving Soon',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export async function updateSyncedOrderStatus(
  orderId: string,
  status: OrderStatus,
  riderProgress: number,
  options?: {
    actualSourcedPkr?: number;
    subtotalPkr?: number;
    totalPkr?: number;
    estimatedArrivalLabel?: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  const patch: Record<string, unknown> = {
    status,
    customStage: STATUS_STAGE_MAP[status] || 'Order Confirmed',
    riderProgress,
    updatedAt: serverTimestamp(),
  };
  if (typeof options?.actualSourcedPkr === 'number') {
    patch.actualSourcedPkr = options.actualSourcedPkr;
  }
  if (typeof options?.subtotalPkr === 'number') {
    patch.subtotalPkr = options.subtotalPkr;
  }
  if (typeof options?.totalPkr === 'number') {
    patch.totalPkr = options.totalPkr;
  }
  if (typeof options?.estimatedArrivalLabel === 'string') {
    patch.estimatedArrivalLabel = options.estimatedArrivalLabel.slice(0, 80);
  }

  try {
    await updateDoc(doc(db, 'orders', orderId), patch);
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.UPDATE, path).error);
  }
}

export async function completeOrderWithTrackingStop(
  orderId: string,
  riderUid: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId, 'tracking', 'live'), {
      riderUid,
      active: false,
      gpsStatus: 'stopped',
      lat: null,
      lng: null,
      accuracy: null,
      heading: null,
      speed: null,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', orderId), {
      status: 'delivered',
      customStage: 'Delivered',
      riderProgress: 100,
      estimatedArrivalLabel: 'Delivered safely with OTP',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.WRITE, path).error);
  }
}

export async function cancelSyncedOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      customStage: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.UPDATE, path).error);
  }
}

export async function publishRiderTracking(
  orderId: string,
  riderUid: string,
  payload: {
    active: boolean;
    gpsStatus: GpsTrackingStatus;
    lat?: number | null;
    lng?: number | null;
    accuracy?: number | null;
    heading?: number | null;
    speed?: number | null;
  }
): Promise<void> {
  const path = `orders/${orderId}/tracking/live`;
  const headingValid =
    typeof payload.heading === 'number' &&
    Number.isFinite(payload.heading) &&
    payload.heading >= 0 &&
    payload.heading <= 360
      ? payload.heading
      : null;
  const speedValid =
    typeof payload.speed === 'number' && Number.isFinite(payload.speed) && payload.speed >= 0
      ? payload.speed
      : null;
  const accuracyValid =
    typeof payload.accuracy === 'number' &&
    Number.isFinite(payload.accuracy) &&
    payload.accuracy >= 0
      ? payload.accuracy
      : null;

  try {
    await setDoc(doc(db, 'orders', orderId, 'tracking', 'live'), {
      riderUid,
      active: payload.active,
      gpsStatus: payload.gpsStatus,
      lat: payload.active && typeof payload.lat === 'number' ? payload.lat : null,
      lng: payload.active && typeof payload.lng === 'number' ? payload.lng : null,
      accuracy: payload.active ? accuracyValid : null,
      heading: payload.active ? headingValid : null,
      speed: payload.active ? speedValid : null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

export function subscribeCustomerOrders(
  customerUid: string,
  callback: (orders: Order[]) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const q = query(collection(db, 'orders'), where('customerUid', '==', customerUid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToOrder(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      callback(items);
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.LIST, 'orders?customerUid'));
    }
  );
}

export function subscribeRiderOrders(
  riderUid: string,
  callback: (orders: Order[]) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const q = query(collection(db, 'orders'), where('riderUid', '==', riderUid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToOrder(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      callback(items);
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.LIST, 'orders?riderUid'));
    }
  );
}

export function subscribeAvailableDispatchOrders(
  callback: (orders: Order[]) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const q = query(collection(db, 'orders'), where('riderUid', '==', null));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToOrder(d.id, d.data() as Record<string, unknown>))
        .filter((o) => ['placed', 'accepted', 'ready_for_pickup', 'sourcing'].includes(o.status))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      callback(items);
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.LIST, 'orders?riderUid==null'));
    }
  );
}

export function subscribeOrderTracking(
  orderId: string,
  callback: (tracking: LiveTrackingSnapshot | null) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const path = `orders/${orderId}/tracking/live`;
  return onSnapshot(
    doc(db, 'orders', orderId, 'tracking', 'live'),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      const updatedTs = d.updatedAt as Timestamp | undefined;
      callback({
        riderUid: String(d.riderUid || ''),
        active: Boolean(d.active),
        gpsStatus: (String(d.gpsStatus || 'stopped') as GpsTrackingStatus),
        lat: typeof d.lat === 'number' ? d.lat : null,
        lng: typeof d.lng === 'number' ? d.lng : null,
        accuracy: typeof d.accuracy === 'number' ? d.accuracy : null,
        heading: typeof d.heading === 'number' ? d.heading : null,
        speed: typeof d.speed === 'number' ? d.speed : null,
        updatedAtMs:
          updatedTs && typeof updatedTs.toMillis === 'function' ? updatedTs.toMillis() : Date.now(),
      });
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.GET, path));
    }
  );
}

export async function sendSyncedOrderMessage(
  order: Order,
  user: User,
  senderRole: 'customer' | 'rider',
  text: string
): Promise<void> {
  if (!order.customerUid) {
    throw new Error('Order customerUid is required for synced messaging.');
  }
  const cleanText = text.trim().slice(0, 500);
  if (!cleanText) return;
  if (senderRole === 'rider' && order.riderUid !== user.uid) {
    throw new Error('Only the assigned rider can send rider messages.');
  }
  if (senderRole === 'customer' && order.customerUid !== user.uid) {
    throw new Error('Only the order customer can send customer messages.');
  }

  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `orders/${order.id}/messages/${messageId}`;
  const senderName = (
    user.displayName ||
    user.email?.split('@')[0] ||
    (senderRole === 'rider' ? 'NearFix Rider' : 'NearFix Customer')
  ).slice(0, 100);

  try {
    await setDoc(doc(db, 'orders', order.id, 'messages', messageId), {
      id: messageId,
      orderId: order.id,
      customerUid: order.customerUid,
      riderUid: senderRole === 'rider' ? user.uid : order.riderUid || null,
      senderUid: user.uid,
      senderRole,
      senderName,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    throw new Error(handleFirestoreError(err, OperationType.CREATE, path).error);
  }
}

export function subscribeOrderMessages(
  order: Pick<Order, 'id' | 'customerUid' | 'riderUid'>,
  userUid: string,
  callback: (messages: RequestChatMessage[]) => void,
  onError?: (err: FirestoreErrorInfo) => void
): () => void {
  const path = `orders/${order.id}/messages`;
  const filterField = order.customerUid === userUid ? 'customerUid' : 'riderUid';
  const q = query(collection(db, 'orders', order.id, 'messages'), where(filterField, '==', userUid));
  return onSnapshot(
    q,
    (snap) => {
      const items: RequestChatMessage[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdTs = data.createdAt as Timestamp | undefined;
          const createdAtMs =
            createdTs && typeof createdTs.toMillis === 'function'
              ? createdTs.toMillis()
              : Date.now();
          const role: RequestChatMessage['sender'] =
            data.senderRole === 'rider' ? 'rider' : 'customer';
          return {
            id: String(data.id || d.id),
            orderId: String(data.orderId || order.id),
            customerUid: typeof data.customerUid === 'string' ? data.customerUid : undefined,
            riderUid: typeof data.riderUid === 'string' ? data.riderUid : null,
            senderUid: typeof data.senderUid === 'string' ? data.senderUid : undefined,
            senderName: typeof data.senderName === 'string' ? data.senderName : undefined,
            sender: role,
            text: String(data.text || ''),
            time: formatRelativeTime(createdAtMs),
            createdAtMs,
            isSynced: true,
          };
        })
        .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
      callback(items);
    },
    (err) => {
      onError?.(handleFirestoreError(err, OperationType.LIST, path));
    }
  );
}

