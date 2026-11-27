import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Clock,
  Zap,
  Calendar,
  Wallet,
  Banknote,
  CreditCard,
  Smartphone,
  Building2,
  Tag,
  Loader2,
  Bike,
  Car,
} from 'lucide-react';
import {
  CartItem,
  DeliverySpeed,
  FlexVehicleType,
  KarachiZone,
  PaymentMethod,
  PricingMode,
  PromoCode,
  SavedAddress,
  Shop,
} from '../types/dropr';
import { SCHEDULED_SLOTS } from '../data/seedData';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  shops: Shop[];
  selectedZone: KarachiZone;
  savedAddresses: SavedAddress[];
  activeAddressId: string;
  onSelectAddress: (addr: SavedAddress) => void;
  walletBalancePkr: number;
  hasDroprPlus: boolean;
  promoCodes: PromoCode[];
  onOpenWallet: () => void;
  onUpdateQty: (productId: string, variation: string | undefined, delta: number) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    street: string;
    speed: DeliverySpeed;
    scheduledSlot?: string;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    discountPkr: number;
    contactless: boolean;
    instructions: string;
    pricingMode: PricingMode;
    vehicleType: FlexVehicleType;
    offeredDeliveryFeePkr?: number;
  }) => Promise<void> | void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'wallet', label: 'NearFix Wallet', sub: 'Instant', icon: Wallet },
  { id: 'cod', label: 'Cash (COD)', sub: 'Pay rider', icon: Banknote },
  { id: 'jazzcash', label: 'JazzCash', sub: 'Mobile account', icon: Smartphone },
  { id: 'easypaisa', label: 'Easypaisa', sub: 'Mobile account', icon: Smartphone },
  { id: 'bank_transfer', label: 'Bank / Raast', sub: 'IBFT', icon: Building2 },
  { id: 'card', label: 'Debit / Credit', sub: 'Visa / Master', icon: CreditCard },
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  shops,
  selectedZone,
  savedAddresses,
  activeAddressId,
  onSelectAddress,
  walletBalancePkr,
  hasDroprPlus,
  promoCodes,
  onOpenWallet,
  onUpdateQty,
  onClearCart,
  onPlaceOrder,
}) => {
  const activeAddr = savedAddresses.find((a) => a.id === activeAddressId);
  const [street, setStreet] = useState(
    activeAddr?.street || 'House 24, Street 6, Marine Promenade'
  );
  const [speed, setSpeed] = useState<DeliverySpeed>('standard');
  const [scheduledSlot, setScheduledSlot] = useState(SCHEDULED_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [contactless, setContactless] = useState(false);
  const [instructions, setInstructions] = useState(activeAddr?.instructions || '');
  const [pricingMode, setPricingMode] = useState<PricingMode>('normal');
  const [vehicleType, setVehicleType] = useState<FlexVehicleType>('bike');
  const [offeredDeliveryFeePkr, setOfferedDeliveryFeePkr] = useState<number>(150);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (activeAddr) {
      setStreet(activeAddr.street);
      if (activeAddr.instructions) setInstructions(activeAddr.instructions);
    }
  }, [activeAddressId, activeAddr]);

  if (!isOpen) return null;

  const shopGroups = items.reduce<Record<string, { shop: Shop | undefined; items: CartItem[] }>>(
    (acc, item) => {
      const sId = item.product.shopId;
      if (!acc[sId]) {
        acc[sId] = {
          shop: shops.find((s) => s.id === sId),
          items: [],
        };
      }
      acc[sId].items.push(item);
      return acc;
    },
    {}
  );

  const uniqueShopIds = Object.keys(shopGroups);
  const uniqueShopCount = uniqueShopIds.length;

  const subtotalPkr = items.reduce(
    (sum, i) => sum + (i.product.discountPricePkr ?? i.product.pricePkr) * i.quantity,
    0
  );

  const rawDeliveryPkr = items.length === 0
    ? 0
    : uniqueShopIds.reduce((sum, sId) => {
        const s = shops.find((shop) => shop.id === sId);
        return sum + (s?.deliveryFeePkr || 99);
      }, 0);

  const baseDeliveryPkr =
    pricingMode === 'flex'
      ? items.length === 0
        ? 0
        : Math.max(50, Math.round(offeredDeliveryFeePkr))
      : hasDroprPlus && speed !== 'express'
      ? 0
      : rawDeliveryPkr;
  const expressFeePkr =
    pricingMode === 'normal' && speed === 'express' && items.length > 0 ? 150 : 0;
  const serviceFeePkr = items.length > 0 ? 25 : 0;

  const discountPkr =
    appliedPromo && subtotalPkr >= appliedPromo.minOrderPkr ? appliedPromo.discountPkr : 0;

  const totalPkr = Math.max(
    0,
    subtotalPkr + baseDeliveryPkr + expressFeePkr + serviceFeePkr - discountPkr
  );
  const insufficientWallet = paymentMethod === 'wallet' && walletBalancePkr < totalPkr;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const found = promoCodes.find((p) => p.code.toUpperCase() === code && p.active);
    if (!found) {
      setPromoError('Invalid or expired promo code.');
      setAppliedPromo(null);
      return;
    }
    if (subtotalPkr < found.minOrderPkr) {
      setPromoError(`Minimum subtotal PKR ${found.minOrderPkr.toLocaleString()} required.`);
      setAppliedPromo(null);
      return;
    }
    setPromoError(null);
    setAppliedPromo(found);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || insufficientWallet || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onPlaceOrder({
        street: street.trim() || 'Main Boulevard',
        speed: pricingMode === 'flex' ? 'standard' : speed,
        scheduledSlot: pricingMode === 'normal' && speed === 'scheduled' ? scheduledSlot : undefined,
        paymentMethod,
        promoCode: discountPkr > 0 ? appliedPromo?.code : undefined,
        discountPkr,
        contactless,
        instructions: instructions.trim(),
        pricingMode,
        vehicleType,
        offeredDeliveryFeePkr:
          pricingMode === 'flex' ? Math.max(50, Math.round(offeredDeliveryFeePkr)) : undefined,
      });
      setAppliedPromo(null);
      setPromoInput('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-neutral-950/45 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-stone-900 h-full flex flex-col border-l border-neutral-200 dark:border-stone-800 shadow-2xl animate-slide-in-right">
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-neutral-200 dark:border-stone-800 bg-[#faf8f3] dark:bg-stone-950">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-stone-100 truncate">
              Your Bag · {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-stone-400 truncate">
              {selectedZone} · {uniqueShopCount} {uniqueShopCount === 1 ? 'shop' : 'shops'}
              {uniqueShopCount > 1 ? ' · auto-splits at checkout' : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close bag"
            className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-stone-100 disabled:opacity-50 rounded-lg hover:bg-neutral-100 dark:hover:bg-stone-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-2.5">
          {items.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-medium text-neutral-900 dark:text-stone-100">
                Your bag is empty
              </p>
              <p className="text-xs text-neutral-500 dark:text-stone-400 max-w-xs mx-auto">
                Add items across groceries, food, pharmacy, or electronics. Multi-shop bags
                automatically split at checkout.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {Object.entries(shopGroups).map(([shopId, group]) => (
                  <div
                    key={shopId}
                    className="border-b border-neutral-200 dark:border-stone-800 pb-2 last:border-b-0"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-neutral-900 dark:text-stone-100">
                        {group.shop?.name || 'Partner Shop'}
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-stone-400">
                        {group.shop?.etaMinutes} min · Fee PKR {group.shop?.deliveryFeePkr || 99}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {group.items.map(({ product, selectedVariation, quantity }) => {
                        const effectivePrice = product.discountPricePkr ?? product.pricePkr;
                        return (
                          <div
                            key={`${product.id}-${selectedVariation || 'default'}`}
                            className="flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-stone-100 truncate">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-neutral-500 dark:text-stone-400 font-mono tabular-nums truncate">
                                PKR {effectivePrice.toLocaleString()} ·{' '}
                                {selectedVariation || product.unit}
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, selectedVariation, -1)}
                                aria-label={`Decrease quantity of ${product.name}`}
                                className="w-6 h-6 flex items-center justify-center border border-neutral-200 dark:border-stone-700 rounded-md text-neutral-700 dark:text-stone-200 hover:bg-neutral-100 dark:hover:bg-stone-800"
                              >
                                {quantity === 1 ? (
                                  <Trash2 className="w-3 h-3 text-neutral-500" />
                                ) : (
                                  <Minus className="w-3 h-3" />
                                )}
                              </button>
                              <span className="w-5 text-center text-xs font-mono tabular-nums text-neutral-900 dark:text-stone-100">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, selectedVariation, 1)}
                                aria-label={`Increase quantity of ${product.name}`}
                                className="w-6 h-6 flex items-center justify-center border border-neutral-200 dark:border-stone-700 rounded-md text-neutral-700 dark:text-stone-200 hover:bg-neutral-100 dark:hover:bg-stone-800"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <form id="checkout-form" onSubmit={handleCheckout} className="space-y-2 pt-0.5">
                {savedAddresses.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => onSelectAddress(addr)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                          addr.id === activeAddressId
                            ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-[#3f6212] dark:text-lime-400'
                            : 'border-neutral-200 dark:border-stone-700 text-neutral-600 dark:text-stone-300'
                        }`}
                      >
                        {addr.label} · {addr.zone}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-neutral-700 dark:text-stone-300 mb-1">
                    Delivery Street ({selectedZone})
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-neutral-200 dark:border-stone-700 rounded-xl bg-[#faf8f3] dark:bg-stone-800 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-900 focus:outline-none focus:border-[#4d7c0f]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Instructions (e.g., Ring bell)"
                    className="px-3 py-1.5 text-xs border border-neutral-200 dark:border-stone-700 rounded-xl bg-[#faf8f3] dark:bg-stone-800 dark:text-stone-100"
                  />
                  <label className="flex items-center gap-2 px-3 py-1.5 text-xs text-neutral-700 dark:text-stone-300 border border-neutral-200 dark:border-stone-700 rounded-xl bg-[#faf8f3] dark:bg-stone-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactless}
                      onChange={(e) => setContactless(e.target.checked)}
                      className="rounded border-neutral-300 text-[#4d7c0f]"
                    />
                    <span>Contactless drop</span>
                  </label>
                </div>

                {/* Promo Code */}
                <div>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Promo (NEARFIX100)"
                        className="w-full pl-8 pr-2.5 py-1.5 text-xs uppercase border border-neutral-200 dark:border-stone-700 rounded-xl bg-[#faf8f3] dark:bg-stone-800 dark:text-stone-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="px-3 py-1.5 text-xs font-semibold text-neutral-900 dark:text-stone-100 bg-neutral-100 dark:bg-stone-800 hover:bg-neutral-200 dark:hover:bg-stone-700 rounded-xl whitespace-nowrap shrink-0"
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && <p className="text-[11px] text-red-600 mt-1">{promoError}</p>}
                  {appliedPromo && (
                    <p className="text-[11px] text-[#4d7c0f] dark:text-lime-400 mt-1">
                      Applied {appliedPromo.code}: -PKR {discountPkr}
                    </p>
                  )}
                </div>

                {/* Delivery Mode: Normal vs NearFix Flex (Offer Your Price) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-700 dark:text-stone-300">
                      Delivery Mode
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-stone-400">
                      {pricingMode === 'flex' ? 'Riders bid or accept your fee' : 'Fixed shop rate'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPricingMode('normal')}
                      className={`px-3 py-2 text-left rounded-xl border transition-colors ${
                        pricingMode === 'normal'
                          ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-neutral-900 dark:text-stone-100'
                          : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-600 dark:text-stone-300'
                      }`}
                    >
                      <span className="text-xs font-semibold block">Normal Delivery</span>
                      <span className="text-[11px] text-neutral-500 dark:text-stone-400 font-mono tabular-nums">
                        PKR {rawDeliveryPkr} standard
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPricingMode('flex');
                        if (!offeredDeliveryFeePkr) setOfferedDeliveryFeePkr(150);
                      }}
                      className={`px-3 py-2 text-left rounded-xl border transition-colors ${
                        pricingMode === 'flex'
                          ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-neutral-900 dark:text-stone-100'
                          : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-600 dark:text-stone-300'
                      }`}
                    >
                      <span className="text-xs font-semibold block text-[#3f6212] dark:text-lime-400">
                        Flex · Offer Your Price
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-stone-400">
                        Choose your rider &amp; fee
                      </span>
                    </button>
                  </div>
                </div>

                {pricingMode === 'flex' ? (
                  <div className="p-3 rounded-xl border border-[#d6e4c3] dark:border-stone-700 bg-[#f4f8ee] dark:bg-stone-800/70 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setVehicleType('bike');
                          setOfferedDeliveryFeePkr(150);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                          vehicleType === 'bike'
                            ? 'border-[#4d7c0f] bg-white dark:bg-stone-900 text-neutral-900 dark:text-stone-100'
                            : 'border-neutral-200 dark:border-stone-700 text-neutral-600 dark:text-stone-300'
                        }`}
                      >
                        <Bike className="w-4 h-4 text-[#4d7c0f]" />
                        <span>Bike (Small)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setVehicleType('car_van');
                          setOfferedDeliveryFeePkr(400);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                          vehicleType === 'car_van'
                            ? 'border-[#4d7c0f] bg-white dark:bg-stone-900 text-neutral-900 dark:text-stone-100'
                            : 'border-neutral-200 dark:border-stone-700 text-neutral-600 dark:text-stone-300'
                        }`}
                      >
                        <Car className="w-4 h-4 text-[#4d7c0f]" />
                        <span>Car / Van (Heavy)</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-neutral-800 dark:text-stone-200">
                        Your Offered Delivery Fee (PKR)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOfferedDeliveryFeePkr((f) => Math.max(50, f - 20))
                          }
                          className="w-7 h-7 rounded-lg bg-white dark:bg-stone-900 border border-neutral-200 dark:border-stone-700 text-xs font-bold"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={50}
                          max={50000}
                          value={offeredDeliveryFeePkr}
                          onChange={(e) =>
                            setOfferedDeliveryFeePkr(Math.max(50, Number(e.target.value) || 50))
                          }
                          className="w-20 px-2.5 py-1 text-xs font-mono font-bold tabular-nums text-center bg-white dark:bg-stone-900 border border-[#4d7c0f] rounded-lg dark:text-stone-100"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setOfferedDeliveryFeePkr((f) => Math.min(50000, f + 20))
                          }
                          className="w-7 h-7 rounded-lg bg-white dark:bg-stone-900 border border-neutral-200 dark:border-stone-700 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Delivery Speed */
                  <div>
                    <span className="block text-xs font-medium text-neutral-700 dark:text-stone-300 mb-1.5">
                      Delivery Speed
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setSpeed('standard')}
                        className={`px-3 py-2 text-left rounded-xl border transition-colors ${
                          speed === 'standard'
                            ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-neutral-900 dark:text-stone-100'
                            : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-600 dark:text-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5 text-[#4d7c0f]" />
                          <span>Standard</span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-stone-400 mt-0.5 font-mono tabular-nums">
                          {hasDroprPlus ? 'Free (Plus)' : `PKR ${rawDeliveryPkr}`}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSpeed('express')}
                        className={`px-3 py-2 text-left rounded-xl border transition-colors ${
                          speed === 'express'
                            ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-neutral-900 dark:text-stone-100'
                            : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-600 dark:text-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Zap className="w-3.5 h-3.5 text-amber-600" />
                          <span>Express</span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-stone-400 mt-0.5 font-mono tabular-nums">
                          25m · +PKR 150
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSpeed('scheduled')}
                        className={`px-3 py-2 text-left rounded-xl border transition-colors ${
                          speed === 'scheduled'
                            ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-neutral-900 dark:text-stone-100'
                            : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-600 dark:text-stone-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-[#4d7c0f]" />
                          <span>Schedule</span>
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-stone-400 mt-0.5">
                          Pick slot
                        </p>
                      </button>
                    </div>

                    {speed === 'scheduled' && (
                      <select
                        value={scheduledSlot}
                        onChange={(e) => setScheduledSlot(e.target.value)}
                        aria-label="Scheduled delivery slot"
                        className="mt-2 w-full px-3 py-2 text-xs border border-neutral-200 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-800 dark:text-stone-100"
                      >
                        {SCHEDULED_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Pakistan Payment Methods */}
                <div>
                  <span className="block text-xs font-medium text-neutral-700 dark:text-stone-300 mb-1.5">
                    Payment Method (Pakistan)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = paymentMethod === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`px-3 py-2 text-left rounded-xl border transition-colors ${
                            active
                              ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-neutral-900 dark:text-stone-100'
                              : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-600 dark:text-stone-300'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <Icon className="w-3.5 h-3.5 text-[#4d7c0f] shrink-0" />
                            <span className="truncate">{opt.label}</span>
                          </div>
                          <p className="text-[11px] text-neutral-500 dark:text-stone-400 font-mono tabular-nums mt-0.5 truncate">
                            {opt.id === 'wallet'
                              ? `PKR ${walletBalancePkr.toLocaleString()}`
                              : opt.sub}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  {insufficientWallet && (
                    <div className="flex items-center justify-between gap-2 text-xs text-red-700 dark:text-red-400 mt-1.5">
                      <span>Wallet balance is lower than order total.</span>
                      <button
                        type="button"
                        onClick={onOpenWallet}
                        className="font-semibold text-[#4d7c0f] dark:text-lime-400 hover:underline whitespace-nowrap"
                      >
                        Top Up Wallet
                      </button>
                    </div>
                  )}
                </div>
              </form>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-neutral-200 dark:border-stone-800 px-3.5 py-2.5 bg-[#faf8f3] dark:bg-stone-950 space-y-2">
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-neutral-600 dark:text-stone-400">
              <div className="flex justify-between gap-2">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-neutral-900 dark:text-stone-100">
                  PKR {subtotalPkr.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Delivery ({uniqueShopCount})</span>
                <span className="font-mono tabular-nums text-neutral-900 dark:text-stone-100">
                  PKR {baseDeliveryPkr.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Service Fee</span>
                <span className="font-mono tabular-nums text-neutral-900 dark:text-stone-100">
                  PKR {serviceFeePkr}
                </span>
              </div>
              {expressFeePkr > 0 && (
                <div className="flex justify-between gap-2 text-amber-700 dark:text-amber-400">
                  <span>Express</span>
                  <span className="font-mono tabular-nums">PKR {expressFeePkr}</span>
                </div>
              )}
              {discountPkr > 0 && (
                <div className="flex justify-between gap-2 text-[#4d7c0f] dark:text-lime-400">
                  <span>Promo</span>
                  <span className="font-mono tabular-nums">-PKR {discountPkr}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1.5 border-t border-neutral-200 dark:border-stone-800 text-sm font-semibold text-neutral-900 dark:text-stone-100">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">PKR {totalPkr.toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClearCart}
                className="px-3 py-2 text-xs font-medium text-neutral-600 dark:text-stone-300 hover:text-neutral-900 disabled:opacity-50 border border-neutral-200 dark:border-stone-700 rounded-xl bg-white dark:bg-stone-800 whitespace-nowrap shrink-0 min-h-[38px]"
              >
                Clear
              </button>
              <button
                type="submit"
                form="checkout-form"
                disabled={insufficientWallet || isSubmitting}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:bg-neutral-300 dark:disabled:bg-stone-700 rounded-xl transition-colors whitespace-nowrap min-h-[38px]"
              >
                {isSubmitting && (
                  <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />
                )}
                <span>
                  {isSubmitting
                    ? 'Placing Order...'
                    : `Place ${uniqueShopCount > 1 ? `${uniqueShopCount} Orders` : 'Order'} · PKR ${totalPkr.toLocaleString()}`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
