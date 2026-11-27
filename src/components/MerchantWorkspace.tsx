import React, { useEffect, useState } from 'react';
import {
  Plus,
  Store,
  Check,
  Truck,
  PackageCheck,
  LayoutDashboard,
  Loader2,
  ClipboardList,
  Package,
  DollarSign,
  UserCheck,
  MessageSquareQuote,
} from 'lucide-react';
import {
  CategoryMeta,
  DeliveryFleetMode,
  KarachiZone,
  MerchantPlan,
  MerchantTab,
  Order,
  Product,
  Shop,
} from '../types/dropr';
import { KARACHI_ZONES } from '../data/seedData';
import { WorkspaceSkeleton } from './Skeletons';

interface MerchantWorkspaceProps {
  shops: Shop[];
  categories: CategoryMeta[];
  products: Product[];
  orders: Order[];
  onRegisterShop: (shop: Omit<Shop, 'id' | 'rating' | 'reviewCount'>) => string | void;
  onUpdateShopSettings: (
    shopId: string,
    patch: Partial<Pick<Shop, 'openingHours' | 'deliveryFeePkr' | 'minOrderPkr' | 'supportsOwnDelivery'>>
  ) => void;
  onToggleShopOpen: (shopId: string) => void;
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onToggleStock: (productId: string) => void;
  onAdvanceMerchantOrder: (
    orderId: string,
    nextStatus: Order['status'],
    fleetMode?: DeliveryFleetMode
  ) => void;
  onSendCustomQuote: (
    orderId: string,
    shopId: string,
    shopName: string,
    quotedPricePkr: number,
    note: string
  ) => void;
  isLoading?: boolean;
}

const PLAN_DETAILS: Record<MerchantPlan, { label: string; fee: string; commission: number }> = {
  starter: { label: 'Starter Plan', fee: 'PKR 0 / mo', commission: 0.14 },
  growth: { label: 'Growth Plan', fee: 'PKR 4,500 / mo', commission: 0.1 },
  featured: { label: 'Featured Shop', fee: 'PKR 9,500 / mo', commission: 0.08 },
};

export const MerchantWorkspace: React.FC<MerchantWorkspaceProps> = ({
  shops,
  categories,
  products,
  orders,
  onRegisterShop,
  onUpdateShopSettings,
  onToggleShopOpen,
  onAddProduct,
  onToggleStock,
  onAdvanceMerchantOrder,
  onSendCustomQuote,
  isLoading = false,
}) => {
  const [activeTab, setActiveTab] = useState<MerchantTab>('dashboard');
  const [selectedShopId, setSelectedShopId] = useState<string>(shops[0]?.id || '');
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [isRegisteringShop, setIsRegisteringShop] = useState(false);
  const [quotingOrderId, setQuotingOrderId] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Shop registration state
  const [newShopName, setNewShopName] = useState('');
  const [newShopCat, setNewShopCat] = useState<string>(categories[0]?.id || 'groceries');
  const [newShopZone, setNewShopZone] = useState<KarachiZone>('Clifton Block 4');
  const [newShopPlan, setNewShopPlan] = useState<MerchantPlan>('growth');
  const [newShopOwnDelivery, setNewShopOwnDelivery] = useState(true);

  // Add product state
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodDiscount, setProdDiscount] = useState('');
  const [prodUnit, setProdUnit] = useState('');

  // Custom quote inputs
  const [quotePrices, setQuotePrices] = useState<Record<string, string>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});

  const activeShop = shops.find((s) => s.id === selectedShopId) || shops[0];

  // Editable shop account settings
  const [editHours, setEditHours] = useState(activeShop?.openingHours || '9:00 AM – 11:00 PM');
  const [editDeliveryFee, setEditDeliveryFee] = useState(String(activeShop?.deliveryFeePkr ?? 99));
  const [editMinOrder, setEditMinOrder] = useState(String(activeShop?.minOrderPkr ?? 350));
  const [editOwnFleet, setEditOwnFleet] = useState(Boolean(activeShop?.supportsOwnDelivery));
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    if (!activeShop) return;
    setEditHours(activeShop.openingHours);
    setEditDeliveryFee(String(activeShop.deliveryFeePkr));
    setEditMinOrder(String(activeShop.minOrderPkr));
    setEditOwnFleet(activeShop.supportsOwnDelivery);
    setSettingsSaved(false);
  }, [activeShop?.id]);

  const shopProducts = products.filter((p) => p.shopId === activeShop?.id);
  const shopOrders = orders.filter(
    (o) =>
      o.status !== 'cancelled' &&
      ((o.type === 'marketplace' && o.items.some((item) => item.shopId === activeShop?.id)) ||
        (o.type === 'anything_request' && o.quote?.shopId === activeShop?.id))
  );
  const openCustomRequests = orders.filter(
    (o) =>
      o.type === 'anything_request' &&
      (o.status === 'placed' ||
        o.status === 'awaiting_quote' ||
        (o.status === 'quote_received' &&
          !(o.quotes || []).some((q) => q.shopId === activeShop?.id)))
  );

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShopName.trim() || isRegisteringShop) return;
    setIsRegisteringShop(true);
    const nameSnapshot = newShopName.trim();
    setTimeout(() => {
      const createdId = onRegisterShop({
        name: nameSnapshot,
        category: newShopCat,
        zone: newShopZone,
        etaMinutes: 25,
        minOrderPkr: 350,
        deliveryFeePkr: 99,
        openingHours: '9:00 AM – 11:00 PM',
        isOpen: true,
        approved: true,
        plan: newShopPlan,
        commissionRate: PLAN_DETAILS[newShopPlan].commission,
        supportsOwnDelivery: newShopOwnDelivery,
        featured: newShopPlan === 'featured',
        cnicVerified: true,
      });
      if (typeof createdId === 'string' && createdId) {
        setSelectedShopId(createdId);
      }
      setNewShopName('');
      setShowRegisterForm(false);
      setIsRegisteringShop(false);
    }, 280);
  };

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShop || !prodName.trim() || !prodPrice || isAddingProduct) return;
    setIsAddingProduct(true);
    const shopSnapshot = activeShop;
    const nameSnapshot = prodName.trim();
    const brandSnapshot = prodBrand.trim() || shopSnapshot.name;
    const priceSnapshot = Math.max(50, Number(prodPrice) || 100);
    const discountSnapshot = prodDiscount ? Number(prodDiscount) : undefined;
    const unitSnapshot = prodUnit.trim() || '1 unit';
    setTimeout(() => {
      onAddProduct({
        shopId: shopSnapshot.id,
        name: nameSnapshot,
        brand: brandSnapshot,
        category: shopSnapshot.category,
        pricePkr: priceSnapshot,
        discountPricePkr: discountSnapshot,
        unit: unitSnapshot,
        inStock: true,
      });
      setProdName('');
      setProdBrand('');
      setProdPrice('');
      setProdDiscount('');
      setProdUnit('');
      setIsAddingProduct(false);
    }, 280);
  };

  const handleSaveShopSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShop || isSavingSettings) return;
    setIsSavingSettings(true);
    const shopSnapshot = activeShop;
    setTimeout(() => {
      onUpdateShopSettings(shopSnapshot.id, {
        openingHours: editHours.trim() || shopSnapshot.openingHours,
        deliveryFeePkr: Math.max(0, Number(editDeliveryFee) || 0),
        minOrderPkr: Math.max(0, Number(editMinOrder) || 0),
        supportsOwnDelivery: editOwnFleet,
      });
      setIsSavingSettings(false);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    }, 280);
  };

  const grossSalesPkr = shopOrders.reduce((sum, o) => {
    if (o.type === 'anything_request') {
      return sum + (o.quote?.quotedPricePkr || 0);
    }
    return (
      sum +
      o.items
        .filter((i) => i.shopId === activeShop?.id)
        .reduce((s, i) => s + i.unitPricePkr * i.quantity, 0)
    );
  }, 0);
  const commissionOwedPkr = Math.round(grossSalesPkr * (activeShop?.commissionRate || 0.1));

  if (isLoading) {
    return <WorkspaceSkeleton />;
  }

  return (
    <div className="flex flex-col gap-2.5 pb-1">
      {/* Merchant 5-Tab Navigation */}
      <nav
        aria-label="Merchant navigation"
        className="flex items-center gap-1.5 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-1 overflow-x-auto"
      >
        {(
          [
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'orders', label: `Orders (${shopOrders.length})`, icon: ClipboardList },
            { id: 'products', label: `Products (${shopProducts.length})`, icon: Package },
            { id: 'earnings', label: 'Earnings', icon: DollarSign },
            { id: 'account', label: 'Shop Account', icon: UserCheck },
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Sidebar: Partner Shop Selector */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  Partner Shops
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">Switch store portal</p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] rounded-xl whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>

            {showRegisterForm && (
              <form
                onSubmit={handleRegisterSubmit}
                className="pt-3 border-t border-stone-200 dark:border-[#2d3826] space-y-2.5"
              >
                <input
                  type="text"
                  required
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  placeholder="Shop Name (e.g., Clifton Organics)"
                  className="w-full px-3 py-2 text-xs border border-stone-200 dark:border-[#2d3826] rounded-lg bg-[#faf8f3] dark:bg-[#12160f] text-stone-900 dark:text-stone-100"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newShopCat}
                    onChange={(e) => setNewShopCat(e.target.value)}
                    className="px-2.5 py-2 text-xs border border-stone-200 dark:border-[#2d3826] rounded-lg bg-[#faf8f3] dark:bg-[#12160f] text-stone-900 dark:text-stone-100"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newShopZone}
                    onChange={(e) => setNewShopZone(e.target.value as KarachiZone)}
                    className="px-2.5 py-2 text-xs border border-stone-200 dark:border-[#2d3826] rounded-lg bg-[#faf8f3] dark:bg-[#12160f] text-stone-900 dark:text-stone-100"
                  >
                    {KARACHI_ZONES.map((z) => (
                      <option key={z.zone} value={z.zone}>
                        {z.zone}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={newShopPlan}
                  onChange={(e) => setNewShopPlan(e.target.value as MerchantPlan)}
                  className="w-full px-2.5 py-2 text-xs border border-stone-200 dark:border-[#2d3826] rounded-lg bg-[#faf8f3] dark:bg-[#12160f] text-stone-900 dark:text-stone-100"
                >
                  <option value="starter">Starter · PKR 0/mo (14% commission)</option>
                  <option value="growth">Growth · PKR 4,500/mo (10% commission)</option>
                  <option value="featured">Featured · PKR 9,500/mo (8% commission)</option>
                </select>
                <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newShopOwnDelivery}
                    onChange={(e) => setNewShopOwnDelivery(e.target.checked)}
                    className="rounded border-stone-300 text-[#4d7c0f]"
                  />
                  <span>Support shop&apos;s own delivery riders</span>
                </label>
                <button
                  type="submit"
                  disabled={isRegisteringShop}
                  className="w-full py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl transition-colors"
                >
                  {isRegisteringShop && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                  )}
                  <span>{isRegisteringShop ? 'Activating...' : 'Activate Shop'}</span>
                </button>
              </form>
            )}

            <div className="divide-y divide-stone-100 dark:divide-[#2d3826]">
              {shops.map((shop) => {
                const active = shop.id === activeShop?.id;
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => setSelectedShopId(shop.id)}
                    className={`w-full text-left py-2.5 px-3 rounded-xl transition-colors flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#f4f8ee] dark:bg-[#22291d] text-stone-900 dark:text-stone-100'
                        : 'hover:bg-[#faf8f3] dark:hover:bg-[#1f261a] text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{shop.name}</p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        {shop.zone} · {shop.isOpen ? 'Open' : 'Paused'}
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-stone-500 dark:text-stone-400 shrink-0">
                      {Math.round(shop.commissionRate * 100)}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Merchant View */}
        <div className="lg:col-span-8 space-y-3">
          {activeShop && (
            <>
              <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#f4f8ee] dark:bg-[#22291d] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5 text-[#4d7c0f] dark:text-[#bef264]" />
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-xl font-semibold text-stone-900 dark:text-stone-100">
                      {activeShop.name}
                    </h1>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {activeShop.zone} · {activeShop.openingHours} ·{' '}
                      {activeShop.approved ? 'Admin Approved' : 'Suspended'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleShopOpen(activeShop.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                    activeShop.isOpen
                      ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                      : 'bg-stone-100 dark:bg-[#22291d] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-[#2d3826]'
                  }`}
                >
                  {activeShop.isOpen ? 'Store Online' : 'Store Closed'}
                </button>
              </div>

              {/* DASHBOARD & ORDERS */}
              {(activeTab === 'dashboard' || activeTab === 'orders') && (
                <div key={`merchant-tab-${activeTab}`} className="space-y-3 animate-slide-up">
                  {activeTab === 'dashboard' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                      <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3.5">
                        <p className="text-xs text-stone-500 dark:text-stone-400">Gross Sales</p>
                        <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-1">
                          PKR {grossSalesPkr.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-4">
                        <p className="text-xs text-stone-500 dark:text-stone-400">Active Shop Orders</p>
                        <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100 mt-1">
                          {shopOrders.length}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-4">
                        <p className="text-xs text-stone-500 dark:text-stone-400">Net Payout</p>
                        <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-[#4d7c0f] dark:text-[#bef264] mt-1">
                          PKR {(grossSalesPkr - commissionOwedPkr).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Incoming Shop Orders */}
                  <section className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-2.5">
                    <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                      Incoming Orders
                    </h2>
                    {shopOrders.length === 0 ? (
                      <p className="text-sm text-stone-500 dark:text-stone-400 py-4 text-center">
                        No orders yet for {activeShop.name}.
                      </p>
                    ) : (
                      <div className="divide-y divide-stone-200 dark:divide-[#2d3826]">
                        {shopOrders.map((order) => (
                          <div
                            key={order.id}
                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                                <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                                  #{order.id}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{order.customerAddress}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-[#4d7c0f] dark:text-[#bef264]">
                                  {order.status.replace(/_/g, ' ')}
                                </span>
                              </div>
                              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                                {order.type === 'anything_request'
                                  ? order.anythingPrompt
                                  : order.items
                                      .filter((i) => i.shopId === activeShop.id)
                                      .map((i) => `${i.quantity}x ${i.name}`)
                                      .join(', ')}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {order.status === 'placed' && (
                                <button
                                  type="button"
                                  onClick={() => onAdvanceMerchantOrder(order.id, 'accepted')}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl whitespace-nowrap"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Accept</span>
                                </button>
                              )}

                              {order.status === 'accepted' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAdvanceMerchantOrder(
                                        order.id,
                                        'ready_for_pickup',
                                        'nearfix_fleet'
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] rounded-xl whitespace-nowrap"
                                  >
                                    <PackageCheck className="w-3.5 h-3.5" />
                                    <span>Ready for NearFix Rider</span>
                                  </button>
                                  {activeShop.supportsOwnDelivery && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAdvanceMerchantOrder(order.id, 'picked_up', 'shop_own')
                                      }
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 bg-[#f4f8ee] dark:bg-[#22291d] hover:bg-[#e7f0dc] dark:hover:bg-[#2c3525] rounded-xl whitespace-nowrap"
                                    >
                                      <Truck className="w-3.5 h-3.5" />
                                      <span>Own Rider</span>
                                    </button>
                                  )}
                                </>
                              )}

                              {order.status === 'picked_up' && order.fleetMode === 'shop_own' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAdvanceMerchantOrder(order.id, 'delivered', 'shop_own')
                                  }
                                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl whitespace-nowrap"
                                >
                                  Mark Delivered
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Open Custom Requests Needing Shop Quotation */}
                  <section className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <MessageSquareQuote className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264]" />
                      <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                        Open Custom Requests (Send Quotation)
                      </h2>
                    </div>
                    {openCustomRequests.length === 0 ? (
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        No open customer requests waiting for quotes from {activeShop.name} right now.
                      </p>
                    ) : (
                      <div className="divide-y divide-stone-200 dark:divide-[#2d3826]">
                        {openCustomRequests.map((req) => (
                          <div key={req.id} className="py-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                              <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                                #{req.id} · {req.customerAddress}
                              </span>
                              <span className="font-mono tabular-nums">
                                Customer Cap: PKR {req.budgetCapPkr?.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                              {req.anythingPrompt}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <input
                                type="number"
                                min={100}
                                value={quotePrices[req.id] || ''}
                                onChange={(e) =>
                                  setQuotePrices((prev) => ({
                                    ...prev,
                                    [req.id]: e.target.value,
                                  }))
                                }
                                placeholder="Your Price (PKR)"
                                className="sm:col-span-3 px-3 py-2 text-xs font-mono bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                              />
                              <input
                                type="text"
                                value={quoteNotes[req.id] || ''}
                                onChange={(e) =>
                                  setQuoteNotes((prev) => ({
                                    ...prev,
                                    [req.id]: e.target.value,
                                  }))
                                }
                                placeholder="Availability note (e.g., Ready in blue)"
                                className="sm:col-span-6 px-3 py-2 text-xs bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                              />
                              <button
                                type="button"
                                disabled={quotingOrderId === req.id}
                                onClick={() => {
                                  if (quotingOrderId === req.id) return;
                                  setQuotingOrderId(req.id);
                                  const reqId = req.id;
                                  const shopId = activeShop.id;
                                  const shopName = activeShop.name;
                                  const price =
                                    Number(quotePrices[req.id]) ||
                                    Math.round((req.budgetCapPkr || 2000) * 0.9);
                                  const note = quoteNotes[req.id] || 'Available in stock right now.';
                                  setTimeout(() => {
                                    onSendCustomQuote(reqId, shopId, shopName, price, note);
                                    setQuotingOrderId(null);
                                  }, 280);
                                }}
                                className="sm:col-span-3 py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl whitespace-nowrap"
                              >
                                {quotingOrderId === req.id && (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                                )}
                                <span>{quotingOrderId === req.id ? 'Sending...' : 'Send Quote'}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* PRODUCTS TAB */}
              {activeTab === 'products' && (
                <section
                  key="merchant-tab-products"
                  className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-3 animate-slide-up"
                >
                  <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                    Manage Catalog ({shopProducts.length} SKUs)
                  </h2>
                  <form
                    onSubmit={handleAddProductSubmit}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl"
                  >
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="Product name"
                      className="sm:col-span-4 px-3 py-2 text-xs bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={prodBrand}
                      onChange={(e) => setProdBrand(e.target.value)}
                      placeholder="Brand"
                      className="sm:col-span-2 px-3 py-2 text-xs bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                    />
                    <input
                      type="text"
                      value={prodUnit}
                      onChange={(e) => setProdUnit(e.target.value)}
                      placeholder="Unit (e.g., 1 kg)"
                      className="sm:col-span-2 px-3 py-2 text-xs bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                    />
                    <input
                      type="number"
                      required
                      min={50}
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="Price PKR"
                      className="sm:col-span-2 px-3 py-2 text-xs font-mono bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                    />
                    <input
                      type="number"
                      min={50}
                      value={prodDiscount}
                      onChange={(e) => setProdDiscount(e.target.value)}
                      placeholder="Deal PKR"
                      className="sm:col-span-2 px-3 py-2 text-xs font-mono bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-lg text-stone-900 dark:text-stone-100"
                    />
                    <button
                      type="submit"
                      disabled={isAddingProduct}
                      className="sm:col-span-12 py-2 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {isAddingProduct && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                      )}
                      <span>
                        {isAddingProduct ? 'Adding SKU...' : `Add SKU to ${activeShop.name}`}
                      </span>
                    </button>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-stone-200 dark:border-[#2d3826] text-xs text-stone-500 dark:text-stone-400">
                          <th className="py-2 font-medium">Product</th>
                          <th className="py-2 font-medium text-right">Price</th>
                          <th className="py-2 font-medium text-right">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 dark:divide-[#2d3826]">
                        {shopProducts.map((p) => (
                          <tr key={p.id}>
                            <td className="py-2.5 font-medium text-stone-900 dark:text-stone-100">
                              {p.name}{' '}
                              <span className="text-xs text-stone-400 dark:text-stone-500 font-normal">
                                · {p.unit}
                              </span>
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-stone-900 dark:text-stone-100">
                              PKR {(p.discountPricePkr ?? p.pricePkr).toLocaleString()}
                            </td>
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => onToggleStock(p.id)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-lg ${
                                  p.inStock
                                    ? 'bg-[#f4f8ee] dark:bg-[#22291d] text-[#4d7c0f] dark:text-[#bef264]'
                                    : 'bg-stone-100 dark:bg-[#22291d] text-stone-500 dark:text-stone-400'
                                }`}
                              >
                                {p.inStock ? 'In Stock' : 'Paused'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* EARNINGS & ACCOUNT */}
              {(activeTab === 'earnings' || activeTab === 'account') && (
                <section
                  key={`merchant-tab-${activeTab}`}
                  className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 space-y-3 text-sm animate-slide-up"
                >
                  <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                    {activeTab === 'earnings' ? 'Financial Settlement Summary' : 'Store Verification & Settings'}
                  </h2>
                  <div className="divide-y divide-stone-100 dark:divide-[#2d3826] text-xs">
                    <div className="py-2.5 flex justify-between">
                      <span className="text-stone-600 dark:text-stone-400">Plan Tier</span>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {PLAN_DETAILS[activeShop.plan].label} ({PLAN_DETAILS[activeShop.plan].fee})
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-stone-600 dark:text-stone-400">CNIC &amp; Documents</span>
                      <span className="font-semibold text-[#4d7c0f] dark:text-[#bef264]">
                        {activeShop.cnicVerified ? 'Verified' : 'Pending'}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-stone-600 dark:text-stone-400">Gross Volume</span>
                      <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                        PKR {grossSalesPkr.toLocaleString()}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-stone-600 dark:text-stone-400">
                        Platform Commission ({Math.round(activeShop.commissionRate * 100)}%)
                      </span>
                      <span className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                        PKR {commissionOwedPkr.toLocaleString()}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between font-semibold text-sm">
                      <span className="text-stone-900 dark:text-stone-100">Pending Payout</span>
                      <span className="font-mono tabular-nums text-[#4d7c0f] dark:text-[#bef264]">
                        PKR {(grossSalesPkr - commissionOwedPkr).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {activeTab === 'account' && (
                    <form
                      onSubmit={handleSaveShopSettings}
                      className="pt-3 border-t border-stone-200 dark:border-[#2d3826] space-y-3"
                    >
                      <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                        Update Storefront Rules
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <label className="space-y-1">
                          <span className="text-stone-500 dark:text-stone-400 block">Opening Hours</span>
                          <input
                            type="text"
                            value={editHours}
                            onChange={(e) => setEditHours(e.target.value)}
                            className="w-full px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-stone-500 dark:text-stone-400 block">Delivery Fee (PKR)</span>
                          <input
                            type="number"
                            min={0}
                            value={editDeliveryFee}
                            onChange={(e) => setEditDeliveryFee(e.target.value)}
                            className="w-full px-3 py-2 font-mono bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-stone-500 dark:text-stone-400 block">Min Order (PKR)</span>
                          <input
                            type="number"
                            min={0}
                            value={editMinOrder}
                            onChange={(e) => setEditMinOrder(e.target.value)}
                            className="w-full px-3 py-2 font-mono bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                          />
                        </label>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editOwnFleet}
                          onChange={(e) => setEditOwnFleet(e.target.checked)}
                          className="rounded border-stone-300 text-[#4d7c0f]"
                        />
                        <span>Allow shop&apos;s own riders to fulfill orders</span>
                      </label>
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="submit"
                          disabled={isSavingSettings}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl transition-colors"
                        >
                          {isSavingSettings && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                          )}
                          <span>{isSavingSettings ? 'Saving...' : 'Save Store Settings'}</span>
                        </button>
                        {settingsSaved && (
                          <span className="text-xs font-medium text-[#4d7c0f] dark:text-[#bef264]">
                            Store rules updated live.
                          </span>
                        )}
                      </div>
                    </form>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Persistent Bottom Navigation */}
      <nav
        aria-label="Merchant bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#4d7c0f]/95 backdrop-blur-md text-white shadow-[0_-4px_20px_rgba(0,0,0,0.14)] border-t border-[#65a30d]/40"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-5 h-14">
          {(
            [
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'orders', label: 'Orders', icon: ClipboardList, count: shopOrders.length },
              { id: 'products', label: 'Products', icon: Package },
              { id: 'earnings', label: 'Earnings', icon: DollarSign },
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
