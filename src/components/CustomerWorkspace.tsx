import React, { useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  MapPin,
  Search,
  Wallet,
  Plus,
  Minus,
  ArrowRight,
  ShoppingCart,
  ShoppingBasket,
  Utensils,
  HeartPulse,
  Store,
  Home,
  Compass,
  PlusCircle,
  ClipboardList,
  User,
  Heart,
  SlidersHorizontal,
  Sparkles,
  Mic,
  Bell,
  X,
  ChevronLeft,
  ChevronRight,
  Laptop,
  Shirt,
  Sofa,
  LayoutGrid,
  Headphones,
  Navigation,
  ShoppingBag,
} from 'lucide-react';
import {
  AccountPanelId,
  AccountSession,
  AppNotification,
  CartItem,
  CategoryMeta,
  CustomerProfile,
  CustomerTab,
  CustomQuote,
  FamilyMember,
  FeaturedCollection,
  KarachiZone,
  LiveTrackingSnapshot,
  NotificationPreferences,
  Order,
  PaymentMethod,
  Product,
  PromoCode,
  ReferralRecord,
  RefundRecord,
  RiderFlexOffer,
  SavedAddress,
  SavedPaymentMethod,
  Shop,
  SupportTicket,
  WalletBuckets,
  WalletTransaction,
} from '../types/dropr';
import { KARACHI_ZONES } from '../data/seedData';
import { ImageWithFallback } from './ImageWithFallback';
import { ProductDetailModal } from './ProductDetailModal';
import { ShopDetailModal } from './ShopDetailModal';
import { ExploreMarketplace } from './ExploreMarketplace';
import { AnythingRequestPayload, DroprPlusScreen } from './DroprPlusScreen';
import { FlexDeliveryPayload } from './FlexDeliveryScreen';
import { OrdersScreen } from './OrdersScreen';
import { AccountScreen } from './AccountScreen';
import {
  CategoryStripSkeleton,
  ProductGridSkeleton,
  ShopGridSkeleton,
} from './Skeletons';

interface CustomerWorkspaceProps {
  brandName: string;
  selectedZone: KarachiZone;
  onChangeZone: (zone: KarachiZone) => void;
  savedAddresses: SavedAddress[];
  activeAddressId: string;
  onSelectAddress: (addr: SavedAddress) => void;
  onAddAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  onUpdateAddress: (addr: SavedAddress) => void;
  onDeleteAddress: (addrId: string) => void;
  profile: CustomerProfile;
  onUpdateProfile: (patch: Partial<CustomerProfile>) => void;
  walletBuckets: WalletBuckets;
  walletTxns: WalletTransaction[];
  onTopUpWallet: (amountPkr: number) => void;
  onWithdrawWallet: (amountPkr: number, destination: string) => void;
  onRedeemPoints: (points: number) => void;
  paymentMethods: SavedPaymentMethod[];
  onSetDefaultPayment: (id: string) => void;
  onAddPaymentMethod: (pm: Omit<SavedPaymentMethod, 'id'>) => void;
  onDeletePaymentMethod: (id: string) => void;
  promoCodes: PromoCode[];
  referrals: ReferralRecord[];
  onInviteFriend: (friendName: string) => void;
  familyMembers: FamilyMember[];
  onAddFamilyMember: (member: Omit<FamilyMember, 'id'>) => void;
  onToggleFamilyMember: (id: string) => void;
  notifPrefs: NotificationPreferences;
  onToggleNotifPref: (key: keyof NotificationPreferences) => void;
  sessions: AccountSession[];
  onRevokeSession: (id: string) => void;
  onClearCache: () => void;
  categories: CategoryMeta[];
  collections: FeaturedCollection[];
  shops: Shop[];
  products: Product[];
  cart: CartItem[];
  onUpdateCart: (product: Product, delta: number, variation?: string) => void;
  onBuyNow: (product: Product, quantity: number, variation?: string) => void;
  orders: Order[];
  refunds: RefundRecord[];
  walletBalancePkr: number;
  hasDroprPlus: boolean;
  onToggleDroprPlus: () => void;
  wishlistIds: string[];
  favouriteShopIds: string[];
  priceDropWatchIds: string[];
  onToggleWishlist: (productId: string) => void;
  onToggleFavouriteShop: (shopId: string) => void;
  onTogglePriceDropWatch: (productId: string) => void;
  supportTickets: SupportTicket[];
  onSubmitTicket: (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => void;
  onOpenWallet: () => void;
  onOpenCart: () => void;
  notifications: AppNotification[];
  onMarkNotificationsRead: () => void;
  recentlyViewedIds: string[];
  onTrackProductView: (productId: string) => void;
  onSubmitAnythingRequest: (payload: AnythingRequestPayload) => Promise<void> | void;
  onApproveQuote: (
    orderId: string,
    selectedQuote: CustomQuote,
    paymentMethod: PaymentMethod
  ) => Promise<void> | void;
  onNegotiateQuote: (orderId: string, shopId: string, counterOfferPkr: number) => void;
  onToggleFavouriteRequest: (orderId: string) => void;
  onSendRequestChat: (orderId: string, target: 'merchant' | 'rider' | 'support', message: string) => void;
  onCancelOrder: (orderId: string, reason?: string) => void;
  onCancelPartialItem: (orderId: string, productId: string) => void;
  onToggleRecurringOrder: (orderId: string, interval: 'Weekly' | 'Bi-Weekly' | 'Monthly') => void;
  onReorder: (order: Order) => void;
  onSubmitReview: (orderId: string, shopRating: number, riderRating: number, comment: string) => void;
  onRequestRefund: (order: Order, amountPkr: number, reason: string) => void;
  onSubmitFlexDelivery: (payload: FlexDeliveryPayload) => Promise<void> | void;
  onSelectFlexOffer: (order: Order, offer: RiderFlexOffer) => Promise<void> | void;
  onDeclineFlexOffer: (order: Order, offer: RiderFlexOffer) => Promise<void> | void;
  onRaiseFlexOffer: (orderId: string, newFeePkr: number) => Promise<void> | void;
  authUser?: FirebaseUser | null;
  isAuthBusy?: boolean;
  isOffline?: boolean;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  localRiderTracking?: LiveTrackingSnapshot | null;
  navSignal?: {
    tab: CustomerTab;
    orderId?: string;
    plusMode?: 'anything' | 'flex';
    accountPanel?: AccountPanelId;
    seq: number;
  } | null;
  isLoading?: boolean;
}

const HOME_8_CATEGORIES = [
  { id: 'groceries', label: 'Groceries', sub: 'Fruits, veg, dairy', icon: ShoppingBasket },
  { id: 'food', label: 'Food', sub: 'Restaurants, fast food', icon: Utensils },
  { id: 'pharmacy', label: 'Pharmacy', sub: 'Medicines, surgical', icon: HeartPulse },
  { id: 'electronics', label: 'Electronics', sub: 'Mobiles, accessories', icon: Laptop },
  { id: 'fashion', label: 'Fashion', sub: 'Clothes, shoes', icon: Shirt },
  { id: 'beauty', label: 'Beauty', sub: 'Cosmetics, skincare', icon: Sparkles },
  { id: 'home_living', label: 'Home', sub: 'Furniture, household', icon: Sofa },
  { id: 'more', label: 'More', sub: 'All categories', icon: LayoutGrid },
];

const HOME_BANNERS = [
  {
    id: 'banner_first',
    kicker: 'First Order Discount · Code NEARFIX100',
    title: 'Get PKR 100 Off Your First Order!',
    subtitle: 'Valid across groceries, food, and pharmacy in Clifton, DHA & PECHS.',
    cta: 'Order Now',
    bgClass: 'bg-[#e8f0f7] dark:bg-[#19222b]',
    actionType: 'explore_deals' as const,
    image: '/src/assets/images/cat_groceries_fresh_1795552827026.jpg',
  },
  {
    id: 'banner_free_del',
    kicker: 'Free Delivery Promotion',
    title: 'Free Standard Delivery with NearFix Plus.',
    subtitle: 'Zero delivery fees across all verified Karachi partner shops.',
    cta: 'Activate Plus',
    bgClass: 'bg-[#eef4ea] dark:bg-[#1b2416]',
    actionType: 'account_plus' as const,
    image: '/src/assets/images/dropr_hero_delivery_1795552828190.jpg',
  },
  {
    id: 'banner_weekend',
    kicker: 'Weekend & Seasonal Deals',
    title: 'Mirpurkhas Sindhri Mangoes & BBQ Combos.',
    subtitle: 'Fresh farm crates and hot charcoal seekh kebabs in 25 mins.',
    cta: 'Shop Deals',
    bgClass: 'bg-[#f6efe4] dark:bg-[#262018]',
    actionType: 'cat_groceries' as const,
    image: '/src/assets/images/cat_food_biryani_1795552827950.jpg',
  },
  {
    id: 'banner_sponsored',
    kicker: 'Sponsored Shop · 18 min Express',
    title: 'Dvago Care Pharmacy — Open 24 Hours.',
    subtitle: 'Sealed medicines, thermometers & surgical care delivered discreetly.',
    cta: 'Visit Store',
    bgClass: 'bg-[#f4ecee] dark:bg-[#241c1f]',
    actionType: 'shop_dvago' as const,
    image: '/src/assets/images/cat_pharmacy_care_1795552828502.jpg',
  },
];

type HomeSectionFilter =
  | 'best_sellers'
  | 'recommended'
  | 'trending'
  | 'deals_flash'
  | 'new_arrivals'
  | 'fast_delivery'
  | 'recent_buy_again';

const HOME_SECTION_TABS: { id: HomeSectionFilter; label: string }[] = [
  { id: 'best_sellers', label: 'Best Sellers' },
  { id: 'recommended', label: 'Recommended For You' },
  { id: 'trending', label: 'Trending Near You' },
  { id: 'deals_flash', label: 'Best Deals & Flash Sales' },
  { id: 'new_arrivals', label: 'New Arrivals' },
  { id: 'fast_delivery', label: 'Fast Delivery' },
  { id: 'recent_buy_again', label: 'Recently Viewed & Buy Again' },
];

const TRENDING_SEARCHES = ['Sindhri Mangoes', 'Chicken Biryani', 'Panadol', '30W Charger'];

const STATUS_LABELS: Record<Order['status'], string> = {
  awaiting_quote: 'Awaiting Shop Quote',
  quote_received: 'Quotation Ready',
  placed: 'Confirmed',
  accepted: 'Preparing',
  sourcing: 'Rider Sourcing Item',
  ready_for_pickup: 'Preparing',
  rider_assigned: 'Rider Assigned',
  picked_up: 'Picked Up',
  on_the_way: 'On the Way',
  arriving_soon: 'Arriving Soon',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const CustomerWorkspace: React.FC<CustomerWorkspaceProps> = ({
  brandName,
  selectedZone,
  onChangeZone,
  savedAddresses,
  activeAddressId,
  onSelectAddress,
  onAddAddress,
  onUpdateAddress,
  onDeleteAddress,
  profile,
  onUpdateProfile,
  walletBuckets,
  walletTxns,
  onTopUpWallet,
  onWithdrawWallet,
  onRedeemPoints,
  paymentMethods,
  onSetDefaultPayment,
  onAddPaymentMethod,
  onDeletePaymentMethod,
  promoCodes,
  referrals,
  onInviteFriend,
  familyMembers,
  onAddFamilyMember,
  onToggleFamilyMember,
  notifPrefs,
  onToggleNotifPref,
  sessions,
  onRevokeSession,
  onClearCache,
  categories,
  collections,
  shops,
  products,
  cart,
  onUpdateCart,
  onBuyNow,
  orders,
  refunds,
  walletBalancePkr,
  hasDroprPlus,
  onToggleDroprPlus,
  wishlistIds,
  favouriteShopIds,
  priceDropWatchIds,
  onToggleWishlist,
  onToggleFavouriteShop,
  onTogglePriceDropWatch,
  supportTickets,
  onSubmitTicket,
  onOpenWallet,
  onOpenCart,
  notifications,
  onMarkNotificationsRead,
  recentlyViewedIds,
  onTrackProductView,
  onSubmitAnythingRequest,
  onApproveQuote,
  onNegotiateQuote,
  onToggleFavouriteRequest,
  onSendRequestChat,
  onCancelOrder,
  onCancelPartialItem,
  onToggleRecurringOrder,
  onReorder,
  onSubmitReview,
  onRequestRefund,
  onSubmitFlexDelivery,
  onSelectFlexOffer,
  onDeclineFlexOffer,
  onRaiseFlexOffer,
  authUser = null,
  isAuthBusy = false,
  isOffline = false,
  onSignInGoogle,
  onSignOutGoogle,
  localRiderTracking = null,
  navSignal = null,
  isLoading = false,
}) => {
  const [activeTab, setActiveTab] = useState<CustomerTab>('home');
  const [plusMode, setPlusMode] = useState<'anything' | 'flex'>('anything');
  const [accountPanelSignal, setAccountPanelSignal] = useState<{
    panel: AccountPanelId;
    seq: number;
  } | null>(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Whole Milk',
    'Seekh Kebabs',
    'Thermometer',
  ]);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const searchRecognitionRef = useRef<{ stop: () => void } | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [showAllHomeShops, setShowAllHomeShops] = useState(false);
  const [homeSection, setHomeSection] = useState<HomeSectionFilter>('best_sellers');
  const [homeCustomInput, setHomeCustomInput] = useState('');

  // Explore state
  const [exploreCategory, setExploreCategory] = useState<string>('all');

  // Modals
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailShop, setDetailShop] = useState<Shop | null>(null);

  // Custom Order (Dropr +) prefill state
  const [anythingPrompt, setAnythingPrompt] = useState('');

  // Orders Tab selected order
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');

  useEffect(() => {
    if (!navSignal) return;
    setActiveTab(navSignal.tab);
    if (navSignal.orderId) setSelectedOrderId(navSignal.orderId);
    if (navSignal.plusMode) setPlusMode(navSignal.plusMode);
    if (navSignal.accountPanel) {
      setAccountPanelSignal({ panel: navSignal.accountPanel, seq: navSignal.seq });
    }
  }, [navSignal?.seq]);

  useEffect(() => {
    return () => {
      try {
        searchRecognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const unreadNotifCount = notifications.filter((n) => n.unread).length;
  const activeOrdersList = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  );
  const primaryActiveOrder = activeOrdersList[0];
  const totalBagCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const openProductDetail = (p: Product) => {
    onTrackProductView(p.id);
    setDetailProduct(p);
  };

  const openExploreCategory = (catId: string) => {
    setExploreCategory(catId);
    setActiveTab('explore');
  };

  const commitSearchTerm = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setSearchQuery(clean);
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t !== clean)].slice(0, 5));
    setSearchFocused(false);
    setActiveTab('explore');
  };

  const handleVoiceSearch = () => {
    setVoiceNotice(null);
    if (voiceActive) {
      try {
        searchRecognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setVoiceActive(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (ev: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (ev: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNotice('Voice search is unavailable in this browser. Type your search query above.');
      return;
    }

    const rec = new SpeechCtor();
    rec.lang = 'en-PK';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    searchRecognitionRef.current = rec;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setSearchQuery(transcript);
        setSearchFocused(true);
      }
    };
    rec.onerror = () => {
      setVoiceActive(false);
      setVoiceNotice('Could not capture voice input. Please type your search query.');
    };
    rec.onend = () => setVoiceActive(false);

    try {
      setVoiceActive(true);
      rec.start();
    } catch {
      setVoiceActive(false);
      setVoiceNotice('Unable to access microphone right now.');
    }
  };

  const handleBannerAction = (actionType: (typeof HOME_BANNERS)[number]['actionType']) => {
    if (actionType === 'explore_deals') {
      openExploreCategory('all');
    } else if (actionType === 'account_plus') {
      setActiveTab('account');
    } else if (actionType === 'cat_groceries') {
      openExploreCategory('groceries');
    } else if (actionType === 'shop_dvago') {
      const dvago = shops.find((s) => s.id === 'shop_dvago');
      if (dvago) setDetailShop(dvago);
    }
  };

  const getCartQuantity = (productId: string) =>
    cart.filter((c) => c.product.id === productId).reduce((s, c) => s + c.quantity, 0);

  // Instant search matches for dropdown
  const instantProductMatches = searchQuery.trim()
    ? products
        .filter((p) => {
          const q = searchQuery.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            (p.brand || '').toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
          );
        })
        .slice(0, 4)
    : [];

  const instantShopMatches = searchQuery.trim()
    ? shops
        .filter((s) => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
        .slice(0, 3)
    : [];

  // Home special section products
  const previouslyBoughtIds = new Set(
    orders.flatMap((o) => o.items.map((i) => i.productId))
  );

  const homeSectionProducts = products.filter((p) => {
    const shop = shops.find((s) => s.id === p.shopId);
    if (shop && !shop.approved) return false;
    if (homeSection === 'best_sellers') return p.isBestSeller || p.isTrending;
    if (homeSection === 'recommended') return p.inStock;
    if (homeSection === 'trending') return p.isTrending;
    if (homeSection === 'deals_flash') return p.isDeal || p.isFlashSale || Boolean(p.discountPricePkr);
    if (homeSection === 'new_arrivals') return p.isNewArrival || !p.image;
    if (homeSection === 'fast_delivery') return (shop?.etaMinutes || 40) <= 28;
    if (homeSection === 'recent_buy_again') {
      return recentlyViewedIds.includes(p.id) || previouslyBoughtIds.has(p.id);
    }
    return true;
  });

  const currentBanner = HOME_BANNERS[bannerIndex];
  const currentAddrObj = savedAddresses.find((a) => a.id === activeAddressId);

  const renderProductCard = (product: Product) => {
    const shop = shops.find((s) => s.id === product.shopId);
    const qty = getCartQuantity(product.id);
    const effectivePrice = product.discountPricePkr ?? product.pricePkr;
    const isFav = wishlistIds.includes(product.id);

    return (
      <article
        key={product.id}
        className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => openProductDetail(product)}
          onKeyDown={(e) => e.key === 'Enter' && openProductDetail(product)}
          className="aspect-[4/3] bg-stone-100 dark:bg-[#12160f] overflow-hidden relative cursor-pointer"
        >
          <ImageWithFallback
            src={product.image}
            alt={product.name}
            category={product.category}
            label={product.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={`Favourite ${product.name}`}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 dark:bg-[#1a1f16]/90 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-rose-500 shadow-sm"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        </div>

        <div className="p-3 flex-1 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <button
                type="button"
                onClick={() => shop && setDetailShop(shop)}
                className="truncate font-medium text-stone-700 dark:text-stone-300 hover:text-[#4d7c0f] dark:hover:text-[#bef264]"
              >
                {shop?.name}
              </button>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{shop?.etaMinutes} min</span>
            </div>

            <button
              type="button"
              onClick={() => openProductDetail(product)}
              className="text-left block w-full"
            >
              <h3 className="text-[15px] font-semibold text-stone-900 dark:text-stone-100 mt-1 leading-snug hover:text-[#4d7c0f] dark:hover:text-[#bef264]">
                {product.name}
              </h3>
            </button>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              {product.brand ? `${product.brand} · ` : ''}
              {product.unit}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-[#2d3826]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-semibold font-mono tabular-nums text-stone-900 dark:text-stone-100">
                PKR {effectivePrice.toLocaleString()}
              </span>
              {product.discountPricePkr && (
                <span className="text-[11px] font-mono tabular-nums text-stone-400 dark:text-stone-500 line-through">
                  {product.pricePkr.toLocaleString()}
                </span>
              )}
            </div>

            {!product.inStock ? (
              <span className="text-xs font-medium text-stone-400 dark:text-stone-500">Out of stock</span>
            ) : qty === 0 ? (
              <button
                type="button"
                onClick={() => onUpdateCart(product, 1, product.variations?.[0])}
                aria-label={`Add ${product.name} to bag`}
                className="w-8 h-8 rounded-full bg-[#65a30d] hover:bg-[#4d7c0f] text-white flex items-center justify-center transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 bg-[#f4f8ee] dark:bg-[#22291d] rounded-full p-0.5 border border-[#bef264] dark:border-[#37462d]">
                <button
                  type="button"
                  onClick={() => onUpdateCart(product, -1, product.variations?.[0])}
                  aria-label={`Remove one ${product.name}`}
                  className="w-6 h-6 flex items-center justify-center bg-white dark:bg-[#1a1f16] rounded-full text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-[#2d3826]"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-5 text-center text-xs font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateCart(product, 1, product.variations?.[0])}
                  aria-label={`Add one ${product.name}`}
                  className="w-6 h-6 flex items-center justify-center bg-white dark:bg-[#1a1f16] rounded-full text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-[#2d3826]"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="flex flex-col gap-2.5 pb-1">
      {/* 1. HOME TOP HEADER (Shown on Home & Custom; Explore, Orders and Account have dedicated headers) */}
      {activeTab !== 'explore' &&
        activeTab !== 'orders' &&
        activeTab !== 'account' && (
        <section className="relative bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-2.5 sm:p-3 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Location & Address Selector */}
          <div className="relative flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#f4f8ee] dark:bg-[#22291d] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                <span>Express Delivery</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setLocationMenuOpen((v) => !v)}
                  className="font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline"
                >
                  Change location
                </button>
              </div>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                {currentAddrObj ? `${currentAddrObj.label} · ${currentAddrObj.street}` : selectedZone}
              </p>
            </div>

            {locationMenuOpen && (
              <div className="absolute left-0 top-11 z-30 w-72 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl shadow-lg p-3 space-y-2">
                <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 px-1">
                  Select Karachi Zone or Saved Address
                </p>
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      onSelectAddress(addr);
                      setLocationMenuOpen(false);
                    }}
                    className={`w-full text-left p-2 rounded-xl text-xs border ${
                      addr.id === activeAddressId
                        ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-[#22291d]'
                        : 'border-stone-200 dark:border-[#2d3826] hover:bg-stone-50 dark:hover:bg-[#22291d]'
                    }`}
                  >
                    <p className="font-semibold text-stone-900 dark:text-stone-100">
                      {addr.label} · {addr.zone}
                    </p>
                    <p className="text-stone-500 dark:text-stone-400 truncate">{addr.street}</p>
                  </button>
                ))}
                <select
                  value={selectedZone}
                  onChange={(e) => {
                    onChangeZone(e.target.value as KarachiZone);
                    setLocationMenuOpen(false);
                  }}
                  aria-label="Choose Karachi delivery zone"
                  className="w-full px-3 py-2 text-xs bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100"
                >
                  {KARACHI_ZONES.map((z) => (
                    <option key={z.zone} value={z.zone}>
                      {z.zone} ({z.phaseLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Right Utilities: Cart Shortcut, Wallet & Notification Bell */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWallet}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#faf8f3] dark:bg-[#12160f] hover:bg-[#f4f8ee] dark:hover:bg-[#22291d] border border-stone-200 dark:border-[#2d3826] rounded-xl text-xs font-medium min-h-[38px]"
            >
              <Wallet className="w-3.5 h-3.5 text-[#4d7c0f] dark:text-[#bef264]" />
              <span className="font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                PKR {walletBalancePkr.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open bag"
              className="relative w-9 h-9 rounded-xl border border-stone-200 dark:border-[#2d3826] bg-white dark:bg-[#12160f] hover:bg-[#faf8f3] dark:hover:bg-[#22291d] flex items-center justify-center text-stone-800 dark:text-stone-200"
            >
              <ShoppingCart className="w-4 h-4" />
              {totalBagCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4d7c0f] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {totalBagCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Open notifications"
                className="relative w-9 h-9 rounded-xl border border-stone-200 dark:border-[#2d3826] bg-white dark:bg-[#12160f] hover:bg-[#faf8f3] dark:hover:bg-[#22291d] flex items-center justify-center text-stone-800 dark:text-stone-200"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-30 w-80 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl shadow-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={onMarkNotificationsRead}
                      className="text-[11px] font-medium text-[#4d7c0f] dark:text-[#bef264] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-stone-100 dark:divide-[#2d3826] max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onMarkNotificationsRead();
                          setNotifOpen(false);
                          const match = `${n.title} ${n.body}`.match(/#((?:DRP|NFX)-\d+)/i);
                          if (match) {
                            setSelectedOrderId(match[1].toUpperCase());
                            setActiveTab('orders');
                          } else if (/quote|request/i.test(`${n.title} ${n.body}`)) {
                            setActiveTab('dropr_custom');
                          } else {
                            setActiveTab('orders');
                          }
                        }}
                        className="w-full text-left py-2 px-1.5 rounded-lg hover:bg-[#faf8f3] dark:hover:bg-[#22291d] text-xs transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-semibold ${
                              n.unread
                                ? 'text-stone-900 dark:text-stone-100'
                                : 'text-stone-500 dark:text-stone-400'
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="text-[10px] text-stone-400 shrink-0">{n.time}</span>
                        </div>
                        <p className="text-stone-600 dark:text-stone-300 mt-0.5">{n.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. SEARCH BAR (Voice Search, Clear, Filter, Suggestions, Recent & Trending) */}
        <div className="relative">
          <div className="flex items-center gap-2 bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl px-3.5 py-2 focus-within:bg-white dark:focus-within:bg-[#1a1f16] focus-within:border-[#4d7c0f]">
            <Search className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitSearchTerm(searchQuery);
                }
              }}
              placeholder={`Search anything on ${brandName}...`}
              className="flex-1 bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label="Voice search"
              className={`p-1.5 rounded-lg transition-colors ${
                voiceActive
                  ? 'bg-[#4d7c0f] text-white'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              aria-label="Open search filters"
              className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
          {voiceNotice && (
            <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300 px-1">
              {voiceNotice}
            </p>
          )}

          {searchFocused && (
            <div className="absolute left-0 right-0 top-11 z-30 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl shadow-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                  {searchQuery.trim() ? 'Instant Suggestions' : 'Recent & Trending Searches'}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchFocused(false)}
                  className="text-xs text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
                >
                  Close
                </button>
              </div>

              {searchQuery.trim() ? (
                <div className="space-y-2.5">
                  {instantProductMatches.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        openProductDetail(p);
                      }}
                      className="w-full text-left flex items-center justify-between py-1.5 text-xs text-stone-900 dark:text-stone-100 hover:text-[#4d7c0f] dark:hover:text-[#bef264]"
                    >
                      <span className="font-medium">
                        {p.name}{' '}
                        <span className="text-stone-400 dark:text-stone-500">· {p.brand || p.category}</span>
                      </span>
                      <span className="font-mono font-semibold">
                        PKR {(p.discountPricePkr ?? p.pricePkr).toLocaleString()}
                      </span>
                    </button>
                  ))}
                  {instantShopMatches.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        setDetailShop(s);
                      }}
                      className="w-full text-left flex items-center justify-between py-1.5 text-xs text-[#4d7c0f] dark:text-[#bef264]"
                    >
                      <span className="font-semibold">Shop: {s.name}</span>
                      <span>{s.etaMinutes} min</span>
                    </button>
                  ))}
                  {instantProductMatches.length === 0 && instantShopMatches.length === 0 && (
                    <div className="flex items-center justify-between text-xs py-1">
                      <span className="text-stone-500 dark:text-stone-400">
                        Not in catalog — try Custom Request
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAnythingPrompt(searchQuery);
                          setSearchFocused(false);
                          setActiveTab('dropr_custom');
                        }}
                        className="font-semibold text-[#4d7c0f] dark:text-[#bef264]"
                      >
                        Request &ldquo;{searchQuery}&rdquo;
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-stone-500 dark:text-stone-400 font-medium mb-1.5">Recent Searches</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => commitSearchTerm(term)}
                          className="px-2.5 py-1 bg-stone-100 dark:bg-[#22291d] hover:bg-stone-200 dark:hover:bg-[#2c3525] rounded-lg text-stone-800 dark:text-stone-200"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-stone-500 dark:text-stone-400 font-medium mb-1.5">
                      Trending on {brandName}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TRENDING_SEARCHES.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => commitSearchTerm(term)}
                          className="px-2.5 py-1 bg-[#f4f8ee] dark:bg-[#22291d] hover:bg-[#e5f1d4] dark:hover:bg-[#2c3525] rounded-lg text-[#3f6212] dark:text-[#bef264] font-medium"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      )}

      {/* Desktop 5-Tab Customer Switcher */}
      <nav
        aria-label="Customer App Tabs"
        className="hidden md:flex items-center justify-between gap-2 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-1"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'dropr_custom', label: `${brandName} (+) · Flex`, icon: PlusCircle },
            {
              id: 'orders',
              label: `Orders (${activeOrdersList.length})`,
              icon: ClipboardList,
            },
            { id: 'account', label: 'Account', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#4d7c0f] text-white'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-[#f4f8ee] dark:hover:bg-[#22291d]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* =====================================================================
          FEATURE 01: HOME SCREEN
      ===================================================================== */}
      {activeTab === 'home' && (
        <div key="tab-home" className="space-y-3.5 animate-slide-up">
          {/* 4. 8 MAIN CATEGORIES (Horizontal Swipe + View All) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">Categories</h2>
              <button
                type="button"
                onClick={() => openExploreCategory('all')}
                className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline whitespace-nowrap"
              >
                View All ({categories.length})
              </button>
            </div>

            {isLoading ? (
              <CategoryStripSkeleton count={8} />
            ) : (
              <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                {HOME_8_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        cat.id === 'more'
                          ? openExploreCategory('all')
                          : openExploreCategory(cat.id)
                      }
                      className="group min-w-[78px] flex-1 flex flex-col items-center text-center gap-1"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] group-hover:border-[#4d7c0f] flex items-center justify-center transition-colors shadow-xs">
                        <Icon className="w-5 h-5 text-stone-800 dark:text-stone-200 group-hover:text-[#4d7c0f] dark:group-hover:text-[#bef264] stroke-[1.75]" />
                      </div>
                      <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                        {cat.label}
                      </span>
                      <span className="text-[10px] text-stone-500 dark:text-stone-400 leading-tight line-clamp-1">
                        {cat.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. PROMOTIONAL SWIPEABLE BANNER CAROUSEL */}
          <section className="space-y-1.5">
            <div
              key={currentBanner.id}
              className={`${currentBanner.bgClass} border border-stone-200/80 dark:border-[#2d3826] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch animate-banner-slide`}
            >
              <div className="lg:col-span-5 min-h-[135px] sm:min-h-[160px] bg-white/40 dark:bg-black/20">
                <ImageWithFallback
                  src={currentBanner.image}
                  alt={currentBanner.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#3f6212] dark:text-[#bef264]">
                    {currentBanner.kicker}
                  </p>
                  <h1 className="text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-tight text-balance">
                    {currentBanner.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-xl">
                    {currentBanner.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => handleBannerAction(currentBanner.actionType)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] rounded-full transition-colors whitespace-nowrap min-h-[38px]"
                  >
                    <span>{currentBanner.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBannerIndex(
                          (prev) => (prev - 1 + HOME_BANNERS.length) % HOME_BANNERS.length
                        )
                      }
                      aria-label="Previous promo banner"
                      className="w-8 h-8 rounded-full bg-white/85 dark:bg-[#1a1f16]/90 hover:bg-white border border-stone-200 dark:border-[#2d3826] flex items-center justify-center text-stone-700 dark:text-stone-200"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBannerIndex((prev) => (prev + 1) % HOME_BANNERS.length)
                      }
                      aria-label="Next promo banner"
                      className="w-8 h-8 rounded-full bg-white/85 dark:bg-[#1a1f16]/90 hover:bg-white border border-stone-200 dark:border-[#2d3826] flex items-center justify-center text-stone-700 dark:text-stone-200"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5">
              {HOME_BANNERS.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBannerIndex(idx)}
                  aria-label={`Select banner ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    bannerIndex === idx
                      ? 'w-5 bg-stone-900 dark:bg-[#bef264]'
                      : 'w-1.5 bg-stone-300 dark:bg-stone-600'
                  }`}
                />
              ))}
            </div>
          </section>

          {/* 5. ANYTHING REQUEST SECTION ("Can't find it? — Dropr Exclusive") */}
          <section className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-0.5 max-w-xl">
              <p className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264]">
                {brandName} Exclusive
              </p>
              <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                Can&apos;t find it? Tell us what you need. We&apos;ll try to find it.
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Type an item name, or send a photo or voice note in Custom Order — nearby shops
                send price quotes or our riders arrange it.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (homeCustomInput.trim()) setAnythingPrompt(homeCustomInput.trim());
                setPlusMode('anything');
                setActiveTab('dropr_custom');
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:w-[440px] shrink-0"
            >
              <input
                type="text"
                value={homeCustomInput}
                onChange={(e) => setHomeCustomInput(e.target.value)}
                placeholder="What are you looking for?"
                className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#faf8f3] dark:bg-[#12160f] border border-stone-200 dark:border-[#2d3826] rounded-xl text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:bg-white dark:focus:bg-[#12160f] focus:outline-none focus:border-[#4d7c0f] min-h-[38px]"
              />
              <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl whitespace-nowrap min-h-[38px] text-center"
                >
                  Request Anything
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlusMode('flex');
                    setActiveTab('dropr_custom');
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-[#3f6212] dark:text-[#bef264] bg-[#f4f8ee] dark:bg-[#22291d] border border-[#d6e4c3] dark:border-[#37462d] hover:bg-[#e5f1d4] rounded-xl whitespace-nowrap min-h-[38px] text-center"
                >
                  Flex Price
                </button>
              </div>
            </form>
          </section>

          {/* 6. NEARBY SHOPS ("Stores Near You" + View All Shops) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Stores Near You
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Distance, rating, delivery time, fee &amp; live open status
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllHomeShops((v) => !v)}
                className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline whitespace-nowrap"
              >
                {showAllHomeShops ? 'Show Top 4' : `See all stores (${shops.filter((s) => s.approved).length})`}
              </button>
            </div>

            {isLoading ? (
              <ShopGridSkeleton count={4} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {shops
                  .filter((s) => s.approved)
                  .slice(0, showAllHomeShops ? shops.length : 4)
                  .map((shop) => (
                    <button
                      key={shop.id}
                      type="button"
                      onClick={() => setDetailShop(shop)}
                      className="text-left bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] hover:border-[#4d7c0f] rounded-2xl p-3 transition-colors flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-[#faf8f3] dark:bg-[#22291d] border border-stone-200 dark:border-[#2d3826] flex items-center justify-center shrink-0">
                          <Store className="w-5 h-5 text-[#4d7c0f] dark:text-[#bef264]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                            {shop.name}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                            {shop.distanceKm || 1.2} km · {shop.rating}★ ·{' '}
                            <span
                              className={
                                shop.isOpen
                                  ? 'text-[#4d7c0f] dark:text-[#bef264] font-medium'
                                  : 'text-red-600 dark:text-red-400'
                              }
                            >
                              {shop.isOpen ? 'Open' : 'Closed'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 pt-1.5 border-t border-stone-100 dark:border-[#2d3826]">
                        <span>{shop.etaMinutes} min ETA</span>
                        <span className="font-mono tabular-nums font-medium">
                          Fee PKR {shop.deliveryFeePkr}
                        </span>
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </section>

          {/* 7 & 8. POPULAR PRODUCTS & SPECIAL HOME SECTIONS */}
          <section className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {HOME_SECTION_TABS.find((t) => t.id === homeSection)?.label || 'Popular Products'}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Curated picks, flash deals, fast delivery &amp; buy-again essentials
                </p>
              </div>
              <button
                type="button"
                onClick={() => openExploreCategory('all')}
                className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline whitespace-nowrap self-start sm:self-auto"
              >
                See all products
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {HOME_SECTION_TABS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setHomeSection(sec.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                    homeSection === sec.id
                      ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                      : 'bg-white dark:bg-[#1a1f16] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-[#2d3826] hover:border-stone-300'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>

            {isLoading ? (
              <ProductGridSkeleton count={6} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {homeSectionProducts.slice(0, 6).map(renderProductCard)}
              </div>
            )}
          </section>

          {/* 9. ACTIVE ORDER MINI-CARD & SUPPORT SHORTCUT */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {primaryActiveOrder && (
              <div className="lg:col-span-8 bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#f4f8ee] dark:bg-[#22291d] flex items-center justify-center shrink-0">
                    <Navigation className="w-5 h-5 text-[#4d7c0f] dark:text-[#bef264]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264]">
                      Active Order · #{primaryActiveOrder.id}
                    </p>
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {STATUS_LABELS[primaryActiveOrder.status]} ·{' '}
                      {primaryActiveOrder.riderProgress}% route complete
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderId(primaryActiveOrder.id);
                    setActiveTab('orders');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-stone-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] rounded-xl whitespace-nowrap"
                >
                  Track Live
                </button>
              </div>
            )}

            <div
              className={`${
                primaryActiveOrder ? 'lg:col-span-4' : 'lg:col-span-12'
              } bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#faf8f3] dark:bg-[#22291d] flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5 text-stone-700 dark:text-stone-300" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">Need Help?</p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    24/7 order &amp; refund support
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('account')}
                className="px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-200 bg-[#faf8f3] dark:bg-[#22291d] hover:bg-stone-200 dark:hover:bg-[#2c3525] rounded-xl whitespace-nowrap"
              >
                Support
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: FEATURE 02 — EXPLORE SCREEN */}
      {activeTab === 'explore' && (
        <div key="tab-explore" className="animate-slide-up">
          <ExploreMarketplace
            brandName={brandName}
            selectedZone={selectedZone}
            onChangeZone={onChangeZone}
            categories={categories}
            collections={collections}
            shops={shops}
            products={products}
            cart={cart}
            wishlistIds={wishlistIds}
            favouriteShopIds={favouriteShopIds}
            recentlyViewedIds={recentlyViewedIds}
            priceDropWatchIds={priceDropWatchIds}
            searchQuery={searchQuery}
            onChangeSearchQuery={setSearchQuery}
            exploreCategory={exploreCategory}
            onSelectExploreCategory={setExploreCategory}
            notifications={notifications}
            onMarkNotificationsRead={onMarkNotificationsRead}
            onUpdateCart={onUpdateCart}
            onToggleWishlist={onToggleWishlist}
            onToggleFavouriteShop={onToggleFavouriteShop}
            onTogglePriceDropWatch={onTogglePriceDropWatch}
            onOpenProductDetail={openProductDetail}
            onOpenShopDetail={(shop) => setDetailShop(shop)}
            onRequestCustom={(prefill) => {
              if (prefill) setAnythingPrompt(prefill);
              setActiveTab('dropr_custom');
            }}
            isLoading={isLoading}
          />
        </div>
      )}

      {/* TAB 3: FEATURE 03 — NEARFIX (+) ANYTHING REQUEST & FLEX OFFER PRICE */}
      {activeTab === 'dropr_custom' && (
        <div key="tab-dropr-custom" className="animate-slide-up">
          <DroprPlusScreen
            brandName={brandName}
            selectedZone={selectedZone}
            savedAddresses={savedAddresses}
            activeAddressId={activeAddressId}
            shops={shops}
            products={products}
            orders={orders}
            walletBalancePkr={walletBalancePkr}
            cartCount={totalBagCount}
            initialPrompt={anythingPrompt}
            initialMode={plusMode}
            onChangeMode={setPlusMode}
            isLoading={isLoading}
            onOpenCart={onOpenCart}
            onSubmitAnythingRequest={onSubmitAnythingRequest}
            onApproveQuote={onApproveQuote}
            onNegotiateQuote={onNegotiateQuote}
            onCancelOrder={onCancelOrder}
            onToggleFavouriteRequest={onToggleFavouriteRequest}
            onSendRequestChat={onSendRequestChat}
            onOpenOrderInOrdersTab={(orderId) => {
              setSelectedOrderId(orderId);
              setActiveTab('orders');
            }}
            onSubmitFlexDelivery={onSubmitFlexDelivery}
            onSelectFlexOffer={onSelectFlexOffer}
            onDeclineFlexOffer={onDeclineFlexOffer}
            onRaiseFlexOffer={onRaiseFlexOffer}
          />
        </div>
      )}

      {/* TAB 4: FEATURE 04 — ORDERS SCREEN */}
      {activeTab === 'orders' && (
        <div key="tab-orders" className="animate-slide-up">
          <OrdersScreen
            brandName={brandName}
            orders={orders}
            shops={shops}
            products={products}
            refunds={refunds}
            notifications={notifications}
            selectedOrderId={selectedOrderId}
            onSelectOrderId={setSelectedOrderId}
            onMarkNotificationsRead={onMarkNotificationsRead}
            onCancelOrder={onCancelOrder}
            onCancelPartialItem={onCancelPartialItem}
            onToggleRecurringOrder={onToggleRecurringOrder}
            onReorder={onReorder}
            onSubmitReview={onSubmitReview}
            onSubmitTicket={onSubmitTicket}
            onRequestRefund={onRequestRefund}
            onSendOrderChat={onSendRequestChat}
            onOpenShopDetail={(shop) => setDetailShop(shop)}
            onSelectFlexOffer={onSelectFlexOffer}
            onDeclineFlexOffer={onDeclineFlexOffer}
            onRaiseFlexOffer={onRaiseFlexOffer}
            authUser={authUser}
            localRiderTracking={localRiderTracking}
            isLoading={isLoading}
          />
        </div>
      )}

      {/* TAB 5: FEATURE 05 — ACCOUNT SCREEN */}
      {activeTab === 'account' && (
        <div key="tab-account" className="animate-slide-up">
          <AccountScreen
            brandName={brandName}
            profile={profile}
            onUpdateProfile={onUpdateProfile}
            walletBuckets={walletBuckets}
            walletBalancePkr={walletBalancePkr}
            walletTxns={walletTxns}
            onTopUpWallet={onTopUpWallet}
            onWithdrawWallet={onWithdrawWallet}
            onRedeemPoints={onRedeemPoints}
            savedAddresses={savedAddresses}
            activeAddressId={activeAddressId}
            onSelectAddress={onSelectAddress}
            onAddAddress={onAddAddress}
            onUpdateAddress={onUpdateAddress}
            onDeleteAddress={onDeleteAddress}
            paymentMethods={paymentMethods}
            onSetDefaultPayment={onSetDefaultPayment}
            onAddPaymentMethod={onAddPaymentMethod}
            onDeletePaymentMethod={onDeletePaymentMethod}
            hasDroprPlus={hasDroprPlus}
            onToggleDroprPlus={onToggleDroprPlus}
            promoCodes={promoCodes}
            referrals={referrals}
            onInviteFriend={onInviteFriend}
            familyMembers={familyMembers}
            onAddFamilyMember={onAddFamilyMember}
            onToggleFamilyMember={onToggleFamilyMember}
            notifPrefs={notifPrefs}
            onToggleNotifPref={onToggleNotifPref}
            sessions={sessions}
            onRevokeSession={onRevokeSession}
            orders={orders}
            refunds={refunds}
            shops={shops}
            products={products}
            wishlistIds={wishlistIds}
            favouriteShopIds={favouriteShopIds}
            recentlyViewedIds={recentlyViewedIds}
            supportTickets={supportTickets}
            onSubmitTicket={onSubmitTicket}
            onUpdateCart={onUpdateCart}
            onReorder={onReorder}
            onOpenShopDetail={(shop) => setDetailShop(shop)}
            onOpenProductDetail={openProductDetail}
            onNavigateTab={setActiveTab}
            onClearCache={onClearCache}
            authUser={authUser}
            isAuthBusy={isAuthBusy}
            isOffline={isOffline}
            onSignInGoogle={onSignInGoogle}
            onSignOutGoogle={onSignOutGoogle}
            initialPanelSignal={accountPanelSignal}
            isLoading={isLoading}
          />
        </div>
      )}

      {/* Compact Floating Bag Shortcut (when bag has items) */}
      {totalBagCount > 0 && activeTab !== 'orders' && (
        <div className="hidden md:flex fixed bottom-16 right-5 z-40 animate-slide-up">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#3f6212] hover:bg-[#365314] text-white rounded-full shadow-lg text-xs font-semibold transition-transform hover:scale-[1.03] border border-[#bef264]/45 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono tabular-nums">Bag · {totalBagCount}</span>
          </button>
        </div>
      )}

      {/* 10. PERSISTENT BOTTOM NAVIGATION (Shown in Every Tab) */}
      <nav
        aria-label="Customer bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#4d7c0f]/95 backdrop-blur-md text-white shadow-[0_-4px_20px_rgba(0,0,0,0.14)] border-t border-[#65a30d]/40"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-5 h-14">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'explore', label: 'Explore', icon: Compass },
              { id: 'dropr_custom', label: `${brandName}+`, icon: PlusCircle },
              { id: 'orders', label: 'Orders', icon: ClipboardList, count: activeOrdersList.length },
              { id: 'account', label: 'Account', icon: User },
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

      <ProductDetailModal
        product={detailProduct}
        shop={shops.find((s) => s.id === detailProduct?.shopId)}
        isWishlisted={detailProduct ? wishlistIds.includes(detailProduct.id) : false}
        onClose={() => setDetailProduct(null)}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={(p, q, v) => onUpdateCart(p, q, v)}
        onBuyNow={(p, q, v) => {
          onBuyNow(p, q, v);
          setDetailProduct(null);
        }}
      />

      <ShopDetailModal
        shop={detailShop}
        products={products}
        isFavourite={detailShop ? favouriteShopIds.includes(detailShop.id) : false}
        onClose={() => setDetailShop(null)}
        onToggleFavourite={onToggleFavouriteShop}
        onAddProduct={(p) => onUpdateCart(p, 1, p.variations?.[0])}
      />
    </div>
  );
};
