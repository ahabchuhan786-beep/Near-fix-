import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Receipt,
  Home,
  Truck,
  DollarSign,
  History,
  Loader2,
  LogIn,
  Satellite,
  UserCheck,
  WifiOff,
  Car,
  Package,
  Send,
  X,
} from 'lucide-react';
import {
  FlexVehicleType,
  LiveTrackingSnapshot,
  Order,
  RequestChatMessage,
  RiderFlexOffer,
  RiderTab,
} from '../types/dropr';
import { subscribeMyRiderOffer, subscribeOrderMessages } from '../firebase';
import type { RiderGpsState } from '../services/locationTracker';
import { LiveMapTracker } from './LiveMapTracker';
import { WorkspaceSkeleton } from './Skeletons';

interface RiderWorkspaceProps {
  orders: Order[];
  riderEarningsPkr: number;
  authUser: User | null;
  onSignInGoogle: () => void;
  isOffline?: boolean;
  isOnline: boolean;
  onToggleOnline: () => void;
  gpsState: RiderGpsState;
  localTrackingSnapshot: LiveTrackingSnapshot | null;
  onClaimGig: (orderId: string, riderName: string) => void | Promise<void>;
  onSubmitFlexOffer: (
    order: Order,
    payload: {
      riderName: string;
      riderPhone: string;
      riderRating: number;
      vehicleType: FlexVehicleType;
      vehiclePlate: string;
      offeredFeePkr: number;
      etaMinutes: number;
      note?: string;
    }
  ) => void | Promise<void>;
  onUpdateRiderProgress: (
    orderId: string,
    status: Order['status'],
    progress: number,
    actualSourcedPkr?: number
  ) => void | Promise<void>;
  onSendRiderChat: (order: Order, text: string) => Promise<void> | void;
  onWithdrawRiderEarnings: (amountPkr: number) => void;
  isLoading?: boolean;
}

export const RiderWorkspace: React.FC<RiderWorkspaceProps> = ({
  orders,
  riderEarningsPkr,
  authUser,
  onSignInGoogle,
  isOffline = false,
  isOnline,
  onToggleOnline,
  gpsState,
  localTrackingSnapshot,
  onClaimGig,
  onSubmitFlexOffer,
  onUpdateRiderProgress,
  onSendRiderChat,
  onWithdrawRiderEarnings,
  isLoading = false,
}) => {
  const [activeTab, setActiveTab] = useState<RiderTab>('home');
  const [riderVehicleMode, setRiderVehicleMode] = useState<'bike' | 'car_van'>('bike');
  const [receiptInputs, setReceiptInputs] = useState<Record<string, string>>({});
  const [counterFeeInputs, setCounterFeeInputs] = useState<Record<string, string>>({});
  const [counterEtaInputs, setCounterEtaInputs] = useState<Record<string, string>>({});
  const [mySyncedOffers, setMySyncedOffers] = useState<Record<string, RiderFlexOffer | null>>({});
  const [biddingOrderId, setBiddingOrderId] = useState<string | null>(null);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});
  const [lastWithdrawnPkr, setLastWithdrawnPkr] = useState<number | null>(null);
  const [claimingOrderId, setClaimingOrderId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [completingOrderId, setCompletingOrderId] = useState<string | null>(null);
  const [openChatOrderId, setOpenChatOrderId] = useState<string | null>(null);
  const [chatDraft, setChatDraft] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [syncedRiderMessages, setSyncedRiderMessages] = useState<RequestChatMessage[]>([]);

  const riderName = authUser?.displayName || 'Bilal Ahmed';
  const activeVehiclePlate =
    riderVehicleMode === 'car_van'
      ? 'Suzuki Every · KHI-9204'
      : 'Honda CD 70 · KHI-4821';

  const availableGigs = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.fleetMode === 'nearfix_fleet' &&
          o.status !== 'delivered' &&
          o.status !== 'cancelled' &&
          !o.riderUid &&
          !o.riderName &&
          (o.status === 'placed' ||
            o.status === 'accepted' ||
            o.status === 'ready_for_pickup' ||
            o.status === 'sourcing')
      ),
    [orders]
  );

  // Enforce per-rider isolation: synced orders strictly require riderUid === authUser.uid
  const activeGigs = useMemo(
    () =>
      orders.filter((o) => {
        if (o.status === 'delivered' || o.status === 'cancelled') return false;
        if (o.isSynced) {
          return Boolean(authUser) && o.riderUid === authUser?.uid;
        }
        return o.riderName === 'Bilal Ahmed' || o.riderName === riderName;
      }),
    [orders, authUser, riderName]
  );

  const completedGigs = useMemo(
    () =>
      orders.filter((o) => {
        if (o.status !== 'delivered') return false;
        if (o.isSynced) {
          return Boolean(authUser) && o.riderUid === authUser?.uid;
        }
        return o.riderName === 'Bilal Ahmed' || o.riderName === riderName;
      }),
    [orders, authUser, riderName]
  );

  const activeSyncedOrderIds = useMemo(
    () => activeGigs.filter((o) => o.isSynced).map((o) => o.id),
    [activeGigs]
  );

  // Subscribe to this rider's own bids on synced open Flex orders
  React.useEffect(() => {
    if (!authUser) {
      setMySyncedOffers({});
      return;
    }
    const openSyncedFlex = availableGigs.filter((g) => g.isSynced && g.pricingMode === 'flex');
    if (openSyncedFlex.length === 0) return;
    const unsubs = openSyncedFlex.map((gig) =>
      subscribeMyRiderOffer(gig.id, authUser.uid, (offer) => {
        setMySyncedOffers((prev) => ({ ...prev, [gig.id]: offer }));
      })
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authUser, availableGigs]);

  // Subscribe to real-time messages for the currently opened active rider gig chat
  const openChatOrder = useMemo(
    () => activeGigs.find((g) => g.id === openChatOrderId) || null,
    [activeGigs, openChatOrderId]
  );

  useEffect(() => {
    if (!openChatOrder || !openChatOrder.isSynced || !authUser) {
      setSyncedRiderMessages([]);
      return;
    }
    const unsub = subscribeOrderMessages(openChatOrder, authUser.uid, (msgs) => {
      setSyncedRiderMessages(msgs);
    });
    return () => unsub();
  }, [openChatOrder?.id, openChatOrder?.isSynced, authUser?.uid]);

  const handleAdvanceStatus = async (
    orderId: string,
    status: Order['status'],
    progress: number,
    actualSourcedPkr?: number
  ) => {
    if (updatingOrderId) return;
    setUpdatingOrderId(orderId);
    try {
      await onUpdateRiderProgress(orderId, status, progress, actualSourcedPkr);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleOtpComplete = async (order: Order) => {
    if (completingOrderId) return;
    const entered = (otpInputs[order.id] || '').trim();
    if (entered !== order.deliveryOtp) {
      setOtpErrors((prev) => ({
        ...prev,
        [order.id]: `Invalid OTP. Ask customer for ${order.deliveryOtp}.`,
      }));
      return;
    }
    setOtpErrors((prev) => ({ ...prev, [order.id]: '' }));
    setCompletingOrderId(order.id);
    try {
      await onUpdateRiderProgress(order.id, 'delivered', 100);
    } finally {
      setCompletingOrderId(null);
    }
  };

  const handleWithdraw = () => {
    if (riderEarningsPkr <= 0 || isWithdrawing) return;
    setIsWithdrawing(true);
    const payout = riderEarningsPkr;
    setTimeout(() => {
      setLastWithdrawnPkr(payout);
      onWithdrawRiderEarnings(payout);
      setIsWithdrawing(false);
    }, 280);
  };

  if (isLoading) {
    return <WorkspaceSkeleton />;
  }

  return (
    <div className="flex flex-col gap-2.5 pb-1">
      {/* Rider 5-Tab Navigation */}
      <nav
        aria-label="Rider navigation"
        className="flex items-center gap-1.5 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-1 overflow-x-auto"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            {
              id: 'deliveries',
              label: `Deliveries (${activeGigs.length + availableGigs.length})`,
              icon: Truck,
            },
            { id: 'earnings', label: 'Earnings', icon: DollarSign },
            { id: 'history', label: `History (${completedGigs.length})`, icon: History },
            { id: 'account', label: 'Rider Account', icon: UserCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#4d7c0f] text-white'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-[#f4f8ee] dark:hover:bg-[#22291d]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Shift Header */}
      <section className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-stone-900 dark:bg-[#4d7c0f] text-white flex items-center justify-center shrink-0">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-stone-900 dark:text-stone-100">
              {riderName} · NearFix Rider Partner
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              <span>{activeVehiclePlate} · Clifton &amp; DHA Phase 6</span>
              <button
                type="button"
                onClick={() =>
                  setRiderVehicleMode((m) => (m === 'bike' ? 'car_van' : 'bike'))
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#faf8f3] dark:bg-[#22291d] border border-stone-200 dark:border-[#2d3826] text-[11px] font-semibold text-stone-800 dark:text-stone-200 hover:border-[#4d7c0f]"
              >
                {riderVehicleMode === 'bike' ? (
                  <>
                    <Bike className="w-3 h-3 text-[#4d7c0f]" />
                    <span>Switch to Car / Van</span>
                  </>
                ) : (
                  <>
                    <Car className="w-3 h-3 text-[#4d7c0f]" />
                    <span>Switch to Bike</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-xs text-stone-500 dark:text-stone-400 block">
              Today&apos;s Payout
            </span>
            <span className="text-lg font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100">
              PKR {riderEarningsPkr.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleOnline}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              isOnline
                ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                : 'bg-stone-100 dark:bg-[#22291d] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-[#2d3826]'
            }`}
          >
            {isOnline ? 'Online · GPS Ready' : 'Offline · Paused'}
          </button>
        </div>
      </section>

      {/* Real-Time Multi-Device Sync & GPS Telemetry Card */}
      {!authUser ? (
        <section className="bg-[#f4f8ee] dark:bg-[#1e2618] border border-[#d6e4c3] dark:border-[#37462d] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
              Multi-Device Live Dispatch Requires Rider Sign-In
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              Sign in with Google so customer devices can verify your rider identity and stream real-time GPS coordinates.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignInGoogle}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign in as Rider (Google)</span>
          </button>
        </section>
      ) : (
        <section className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            {isOffline ? (
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <Satellite className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264] shrink-0" />
            )}
            <div>
              <p className="font-semibold text-stone-900 dark:text-stone-100">
                {isOffline
                  ? 'Offline — GPS Sync Paused'
                  : activeSyncedOrderIds.length === 0
                  ? 'Live GPS Standby (Claim a synced order to stream device GPS)'
                  : gpsState.status === 'active'
                  ? `Broadcasting Real GPS every 4s (${activeSyncedOrderIds.length} active order${
                      activeSyncedOrderIds.length > 1 ? 's' : ''
                    })`
                  : gpsState.status === 'watching'
                  ? 'Acquiring GPS satellite fix...'
                  : 'GPS Signal Unavailable'}
              </p>
              {gpsState.syncError && (
                <p className="text-amber-700 dark:text-amber-300 mt-0.5 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{gpsState.syncError}</span>
                </p>
              )}
            </div>
          </div>

          <div className="font-mono tabular-nums text-[11px] text-stone-500 dark:text-stone-400">
            {gpsState.coords
              ? `${gpsState.coords.lat.toFixed(5)}, ${gpsState.coords.lng.toFixed(5)} (±${Math.round(
                  gpsState.coords.accuracy || 0
                )}m)`
              : `UID: ${authUser.uid.slice(0, 8)}...`}
          </div>
        </section>
      )}

      {/* HOME & DELIVERIES */}
      {(activeTab === 'home' || activeTab === 'deliveries') && (
        <div
          key={`rider-tab-${activeTab}`}
          className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 animate-slide-up"
        >
          <section className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                Active Route
              </h2>
              <span className="text-xs font-mono tabular-nums text-stone-500 dark:text-stone-400">
                {activeGigs.length} active
              </span>
            </div>

            {activeGigs.length === 0 ? (
              <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-8 text-center space-y-1.5">
                <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                  No active delivery assigned
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Claim an available pickup or Buy-For-Me request from the queue.
                </p>
              </div>
            ) : (
              activeGigs.map((order) => {
                const isBusy = updatingOrderId === order.id;
                const canConfirmPickup =
                  order.status === 'placed' ||
                  order.status === 'accepted' ||
                  order.status === 'ready_for_pickup' ||
                  order.status === 'rider_assigned';
                const isInTransit =
                  order.status === 'picked_up' ||
                  order.status === 'on_the_way' ||
                  order.status === 'arriving_soon';

                return (
                  <div
                    key={order.id}
                    className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                          <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                            #{order.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {order.type === 'anything_request'
                              ? 'Buy For Me / Custom'
                              : 'Marketplace'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#4d7c0f] dark:text-[#bef264] capitalize">
                            {order.status.replace(/_/g, ' ')}
                          </span>
                          {order.isSynced && (
                            <span className="px-1.5 py-0.5 rounded bg-[#f4f8ee] dark:bg-[#22291d] text-[#4d7c0f] dark:text-[#bef264] text-[10px] font-semibold">
                              Cloud Live
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 mt-1">
                          {order.type === 'anything_request'
                            ? order.anythingPrompt || order.productName
                            : order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                        </h3>
                      </div>

                      <span className="text-xs font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                        Collect:{' '}
                        {order.paymentMethod === 'cod'
                          ? `PKR ${order.totalPkr.toLocaleString()}`
                          : 'Prepaid'}
                      </span>
                    </div>

                    <LiveMapTracker
                      order={order}
                      localRiderTracking={localTrackingSnapshot}
                    />

                    {order.type === 'anything_request' && order.status === 'sourcing' && (
                      <div className="p-3.5 bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-stone-900 dark:text-stone-100">
                          <Receipt className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264]" />
                          <span>
                            Enter Purchased Receipt (Cap: PKR{' '}
                            {order.budgetCapPkr?.toLocaleString()})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="number"
                            min={50}
                            value={receiptInputs[order.id] || ''}
                            onChange={(e) =>
                              setReceiptInputs((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Receipt amount PKR"
                            className="flex-1 min-w-[150px] px-3 py-2 text-xs font-mono bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleAdvanceStatus(
                                order.id,
                                'picked_up',
                                50,
                                Number(receiptInputs[order.id]) ||
                                  Math.round((order.budgetCapPkr || 1500) * 0.75)
                              )
                            }
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl whitespace-nowrap"
                          >
                            Confirm Purchase &amp; Picked Up
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Synchronized Rider Trip Controls & OTP Delivery Verification */}
                    {isInTransit && (
                      <div className="p-3.5 bg-[#f4f8ee] dark:bg-[#22291d] border border-[#d6e4c3] dark:border-[#37462d] rounded-xl space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-stone-900 dark:text-stone-100">
                            Sync Trip Stage &amp; Verify Customer OTP
                          </span>
                          <span className="font-mono text-stone-600 dark:text-stone-300">
                            Customer OTP: {order.deliveryOtp}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {order.status === 'picked_up' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleAdvanceStatus(order.id, 'on_the_way', 72)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-900 dark:text-stone-100 bg-white dark:bg-[#1a1f16] border border-stone-300 dark:border-[#3d4c33] hover:border-[#4d7c0f] rounded-xl whitespace-nowrap"
                            >
                              <Navigation className="w-3.5 h-3.5 text-[#4d7c0f] dark:text-[#bef264]" />
                              <span>Start Trip (On the Way)</span>
                            </button>
                          )}

                          {(order.status === 'picked_up' || order.status === 'on_the_way') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleAdvanceStatus(order.id, 'arriving_soon', 88)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-900 dark:text-stone-100 bg-white dark:bg-[#1a1f16] border border-stone-300 dark:border-[#3d4c33] hover:border-[#4d7c0f] rounded-xl whitespace-nowrap"
                            >
                              <Truck className="w-3.5 h-3.5 text-amber-600" />
                              <span>Mark Arriving Soon</span>
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={4}
                            value={otpInputs[order.id] || ''}
                            onChange={(e) =>
                              setOtpInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder="4-digit OTP"
                            className="w-32 px-3 py-2 text-xs font-mono tabular-nums bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                          />
                          <button
                            type="button"
                            disabled={completingOrderId === order.id}
                            onClick={() => void handleOtpComplete(order)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl whitespace-nowrap"
                          >
                            {completingOrderId === order.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {completingOrderId === order.id
                                ? 'Completing...'
                                : 'Verify OTP & Deliver (Stop GPS)'}
                            </span>
                          </button>
                        </div>
                        {otpErrors[order.id] && (
                          <p className="text-xs text-red-600 dark:text-red-400">
                            {otpErrors[order.id]}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-stone-200 dark:border-[#2d3826]">
                      <div className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">
                          {order.customerStreet}, {order.customerAddress}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href="tel:+923008241102"
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-stone-800 dark:text-stone-200 bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] hover:border-[#4d7c0f] rounded-xl whitespace-nowrap"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#4d7c0f] dark:text-[#bef264]" />
                          <span>Call Customer</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenChatOrderId((prev) => (prev === order.id ? null : order.id))
                          }
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-xl border whitespace-nowrap ${
                            openChatOrderId === order.id
                              ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                              : 'bg-[#faf8f3] dark:bg-[#12160f] text-stone-800 dark:text-stone-200 border-stone-200 dark:border-[#2d3826] hover:border-[#4d7c0f]'
                          }`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Chat Customer</span>
                        </button>

                        {canConfirmPickup && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdvanceStatus(order.id, 'picked_up', 50)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] disabled:opacity-60 rounded-xl whitespace-nowrap"
                          >
                            Confirm Shop Pickup
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Customer Chat Drawer for Rider */}
                    {openChatOrderId === order.id && (
                      <div className="p-3 rounded-xl bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-stone-900 dark:text-stone-100">
                            Chat with {order.customerName || 'Customer'} (#{order.id})
                          </span>
                          <button
                            type="button"
                            onClick={() => setOpenChatOrderId(null)}
                            className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs">
                          {(order.isSynced && authUser
                            ? syncedRiderMessages
                            : order.chatMessages || []
                          ).length === 0 ? (
                            <p className="text-[11px] text-stone-500 dark:text-stone-400">
                              No messages yet. Let the customer know your arrival status.
                            </p>
                          ) : (
                            (order.isSynced && authUser
                              ? syncedRiderMessages
                              : order.chatMessages || []
                            ).map((msg) => {
                              const isMine =
                                authUser && msg.senderUid
                                  ? msg.senderUid === authUser.uid
                                  : msg.sender === 'rider';
                              return (
                                <div
                                  key={msg.id}
                                  className={`p-2 rounded-lg ${
                                    isMine
                                      ? 'bg-[#4d7c0f] text-white ml-8'
                                      : 'bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] text-stone-800 dark:text-stone-200 mr-8'
                                  }`}
                                >
                                  <p>{msg.text}</p>
                                  <span className="text-[10px] opacity-75 block mt-0.5">
                                    {msg.time}
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!chatDraft.trim() || isSendingChat) return;
                            setIsSendingChat(true);
                            try {
                              await onSendRiderChat(order, chatDraft.trim());
                              setChatDraft('');
                            } finally {
                              setIsSendingChat(false);
                            }
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={chatDraft}
                            onChange={(e) => setChatDraft(e.target.value)}
                            placeholder="Message customer (e.g., Reached main gate)..."
                            className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                          />
                          <button
                            type="submit"
                            disabled={isSendingChat || !chatDraft.trim()}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-50 rounded-lg"
                          >
                            <Send className="w-3 h-3" />
                            <span>Send</span>
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>

          <aside className="lg:col-span-5 space-y-3">
            <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Available Requests
                </h2>
                <span className="text-xs font-mono tabular-nums text-stone-500 dark:text-stone-400">
                  {availableGigs.length} open
                </span>
              </div>

              {!isOnline ? (
                <p className="text-xs text-stone-500 dark:text-stone-400 py-3">
                  Switch your shift status to Online to receive gigs.
                </p>
              ) : availableGigs.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-stone-400 py-3">
                  No unassigned gigs in your zone right now.
                </p>
              ) : (
                <div className="divide-y divide-stone-200 dark:divide-[#2d3826]">
                  {availableGigs.map((gig) => {
                    const isFlex = gig.pricingMode === 'flex';
                    const customerOfferFee =
                      gig.offeredDeliveryFeePkr ?? gig.deliveryFeePkr;
                    const myLocalOffer = gig.flexOffers?.find(
                      (o) =>
                        (authUser?.uid && o.riderUid === authUser.uid) ||
                        o.riderName === riderName
                    );
                    const myExistingOffer = gig.isSynced
                      ? mySyncedOffers[gig.id] || null
                      : myLocalOffer || null;
                    const counterVal = Number(
                      counterFeeInputs[gig.id] ||
                        Math.round(customerOfferFee + 30)
                    );
                    const etaVal = Number(counterEtaInputs[gig.id] || 6);
                    const isBidding = biddingOrderId === gig.id;

                    const submitOffer = async (feePkr: number, noteText: string) => {
                      if (isBidding) return;
                      setBiddingOrderId(gig.id);
                      try {
                        await onSubmitFlexOffer(gig, {
                          riderName,
                          riderPhone: '+92 321 9841203',
                          riderRating: 4.9,
                          vehicleType:
                            gig.vehicleType === 'parcel_pickup'
                              ? riderVehicleMode
                              : gig.vehicleType || riderVehicleMode,
                          vehiclePlate: activeVehiclePlate,
                          offeredFeePkr: Math.max(50, Math.round(feePkr)),
                          etaMinutes: Math.max(1, Math.min(180, Math.round(etaVal))),
                          note: noteText,
                        });
                      } finally {
                        setBiddingOrderId(null);
                      }
                    };

                    return (
                      <div key={gig.id} className="py-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                              #{gig.id}
                            </span>
                            {isFlex && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-semibold">
                                Flex Offer
                              </span>
                            )}
                            <span className="text-[11px] text-stone-500 dark:text-stone-400 inline-flex items-center gap-1">
                              {gig.vehicleType === 'car_van' ? (
                                <Car className="w-3 h-3" />
                              ) : gig.type === 'parcel_pickup' ? (
                                <Package className="w-3 h-3" />
                              ) : (
                                <Bike className="w-3 h-3" />
                              )}
                              <span>
                                {gig.vehicleType === 'car_van'
                                  ? 'Car / Van'
                                  : gig.type === 'parcel_pickup'
                                  ? 'Parcel'
                                  : 'Bike'}
                              </span>
                            </span>
                            {gig.isSynced && (
                              <span className="px-1.5 py-0.5 rounded bg-[#f4f8ee] dark:bg-[#22291d] text-[#4d7c0f] dark:text-[#bef264] text-[10px] font-semibold">
                                Cloud Live
                              </span>
                            )}
                          </div>
                          <span className="font-mono tabular-nums font-semibold text-[#4d7c0f] dark:text-[#bef264] shrink-0">
                            Offer: PKR{' '}
                            {(
                              customerOfferFee + Math.round(gig.expressFeePkr * 0.7)
                            ).toLocaleString()}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                          {gig.type === 'marketplace'
                            ? gig.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')
                            : gig.productName || gig.anythingPrompt}
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {gig.pickupAddress ? `Pickup: ${gig.pickupAddress} → ` : ''}
                          Drop-off: {gig.customerStreet}, {gig.customerAddress}
                        </p>

                        {isFlex ? (
                          <div className="space-y-2 pt-1">
                            {myExistingOffer && (
                              <div className="px-3 py-2 rounded-xl bg-[#f4f8ee] dark:bg-[#22291d] border border-[#d6e4c3] dark:border-[#37462d] text-[11px] text-[#3f6212] dark:text-[#bef264] flex items-center justify-between gap-2">
                                <span>
                                  Your bid sent: PKR {myExistingOffer.offeredFeePkr.toLocaleString()} ·{' '}
                                  {myExistingOffer.etaMinutes} min ETA ({myExistingOffer.status})
                                </span>
                              </div>
                            )}

                            {gig.isSynced && !authUser ? (
                              <button
                                type="button"
                                onClick={onSignInGoogle}
                                className="w-full py-2 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] rounded-xl"
                              >
                                Sign in with Google to Bid
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={isBidding}
                                  onClick={() =>
                                    void submitOffer(
                                      customerOfferFee,
                                      `Accepted your PKR ${customerOfferFee} offer.`
                                    )
                                  }
                                  className="w-full py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl transition-colors"
                                >
                                  {isBidding && (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                                  )}
                                  <span>
                                    Accept Customer Price (PKR {customerOfferFee.toLocaleString()})
                                  </span>
                                </button>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={50}
                                    max={50000}
                                    value={
                                      counterFeeInputs[gig.id] ??
                                      String(Math.round(customerOfferFee + 30))
                                    }
                                    onChange={(e) =>
                                      setCounterFeeInputs((prev) => ({
                                        ...prev,
                                        [gig.id]: e.target.value,
                                      }))
                                    }
                                    aria-label="Counteroffer fee PKR"
                                    className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                                  />
                                  <input
                                    type="number"
                                    min={1}
                                    max={120}
                                    value={counterEtaInputs[gig.id] ?? '6'}
                                    onChange={(e) =>
                                      setCounterEtaInputs((prev) => ({
                                        ...prev,
                                        [gig.id]: e.target.value,
                                      }))
                                    }
                                    aria-label="Arrival ETA minutes"
                                    title="Arrival ETA (mins)"
                                    className="w-16 px-2 py-1.5 text-xs font-mono tabular-nums bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                                  />
                                  <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                    min
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isBidding || counterVal < 50}
                                    onClick={() =>
                                      void submitOffer(
                                        counterVal,
                                        `Counteroffer: PKR ${counterVal} · arriving in ${etaVal} mins.`
                                      )
                                    }
                                    className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100 bg-[#faf8f3] dark:bg-[#22291d] border border-stone-300 dark:border-[#3d4c33] hover:border-[#4d7c0f] disabled:opacity-60 rounded-lg whitespace-nowrap"
                                  >
                                    <Send className="w-3 h-3 text-[#4d7c0f] dark:text-[#bef264]" />
                                    <span>Counter PKR {counterVal}</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={claimingOrderId === gig.id || (gig.isSynced && !authUser)}
                            onClick={async () => {
                              if (claimingOrderId) return;
                              setClaimingOrderId(gig.id);
                              try {
                                await onClaimGig(gig.id, riderName);
                              } finally {
                                setClaimingOrderId(null);
                              }
                            }}
                            className="w-full py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] disabled:opacity-60 rounded-xl transition-colors"
                          >
                            {claimingOrderId === gig.id && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                            )}
                            <span>
                              {gig.isSynced && !authUser
                                ? 'Sign in with Google to Claim'
                                : claimingOrderId === gig.id
                                ? 'Accepting...'
                                : 'Accept Delivery (Rider Assigned)'}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* EARNINGS TAB */}
      {activeTab === 'earnings' && (
        <section
          key="rider-tab-earnings"
          className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-3 animate-slide-up"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                Rider Earnings &amp; Wallet
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Instant withdrawals via Easypaisa, JazzCash, or Bank Transfer
              </p>
            </div>
            <button
              type="button"
              disabled={riderEarningsPkr <= 0 || isWithdrawing}
              onClick={handleWithdraw}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-40 rounded-xl whitespace-nowrap transition-colors"
            >
              {isWithdrawing && (
                <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
              )}
              <span>{isWithdrawing ? 'Processing...' : 'Request Instant Withdrawal'}</span>
            </button>
          </div>
          {lastWithdrawnPkr !== null && (
            <p className="text-xs text-[#4d7c0f] dark:text-[#bef264] bg-[#f4f8ee] dark:bg-[#22291d] border border-[#d6e4c3] dark:border-[#37462d] rounded-xl p-3">
              Withdrawal request for PKR {lastWithdrawnPkr.toLocaleString()} sent to JazzCash payout.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 border border-stone-200 dark:border-[#2d3826] rounded-xl bg-[#faf8f3] dark:bg-[#12160f]">
              <p className="text-xs text-stone-500 dark:text-stone-400">Available Earnings</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-1">
                PKR {riderEarningsPkr.toLocaleString()}
              </p>
            </div>
            <div className="p-4 border border-stone-200 dark:border-[#2d3826] rounded-xl bg-[#faf8f3] dark:bg-[#12160f]">
              <p className="text-xs text-stone-500 dark:text-stone-400">Weekly Bonus Progress</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-1">
                PKR 6,400
              </p>
            </div>
            <div className="p-4 border border-stone-200 dark:border-[#2d3826] rounded-xl bg-[#faf8f3] dark:bg-[#12160f]">
              <p className="text-xs text-stone-500 dark:text-stone-400">Customer Rating</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-1">
                4.9 / 5.0
              </p>
            </div>
          </div>
        </section>
      )}

      {/* HISTORY & ACCOUNT */}
      {(activeTab === 'history' || activeTab === 'account') && (
        <section
          key={`rider-tab-${activeTab}`}
          className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-2.5 animate-slide-up"
        >
          <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
            {activeTab === 'history'
              ? 'Completed Delivery History'
              : 'Rider Verification Profile'}
          </h2>
          {activeTab === 'history' ? (
            completedGigs.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                No completed deliveries in this session yet.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-[#2d3826] text-xs">
                {completedGigs.map((g) => (
                  <div key={g.id} className="py-2.5 flex justify-between">
                    <span className="text-stone-700 dark:text-stone-300">
                      #{g.id} · {g.customerAddress}
                    </span>
                    <span className="font-mono font-semibold text-[#4d7c0f] dark:text-[#bef264]">
                      +PKR {g.deliveryFeePkr.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-[#2d3826] text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">
                  CNIC &amp; Driving License
                </span>
                <span className="font-semibold text-[#4d7c0f] dark:text-[#bef264]">Verified</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Registered Vehicle</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  Honda CD 70 (KHI-4821)
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Assigned Zone</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  Clifton &amp; DHA Phase 6
                </span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Persistent Bottom Navigation */}
      <nav
        aria-label="Rider bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#4d7c0f]/95 backdrop-blur-md text-white shadow-[0_-4px_20px_rgba(0,0,0,0.14)] border-t border-[#65a30d]/40"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-5 h-14">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              {
                id: 'deliveries',
                label: 'Deliveries',
                icon: Truck,
                count: activeGigs.length + availableGigs.length,
              },
              { id: 'earnings', label: 'Earnings', icon: DollarSign },
              { id: 'history', label: 'History', icon: History },
              { id: 'account', label: 'Account', icon: UserCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center text-[10px] font-medium transition-colors ${
                  active ? 'opacity-100 font-semibold bg-[#3f6212]/70' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-white"
                  />
                )}
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {'count' in tab && tab.count > 0 && (
                    <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[9px] font-mono font-bold bg-white text-[#3f6212] rounded-full shadow-xs">
                      {tab.count}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 truncate max-w-full px-1">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
