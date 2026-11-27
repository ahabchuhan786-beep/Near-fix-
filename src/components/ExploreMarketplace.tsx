import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Car,
  Check,
  Compass,
  Filter,
  Flower2,
  GitCompare,
  Heart,
  HeartPulse,
  Laptop,
  LayoutGrid,
  List,
  Map as MapIcon,
  MapPin,
  Minus,
  Package,
  PawPrint,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  SlidersHorizontal,
  Sofa,
  Sparkles,
  Star,
  Store,
  Tag,
  TrendingUp,
  Utensils,
  Wrench,
  X,
  Baby,
} from 'lucide-react';
import {
  AppNotification,
  CartItem,
  CategoryMeta,
  FeaturedCollection,
  KarachiZone,
  Product,
  Shop,
} from '../types/dropr';
import { KARACHI_ZONES } from '../data/seedData';
import { ImageWithFallback } from './ImageWithFallback';
import { CategoryStripSkeleton, ProductGridSkeleton, ShopGridSkeleton } from './Skeletons';

interface ExploreMarketplaceProps {
  brandName: string;
  selectedZone: KarachiZone;
  onChangeZone: (zone: KarachiZone) => void;
  categories: CategoryMeta[];
  collections: FeaturedCollection[];
  shops: Shop[];
  products: Product[];
  cart: CartItem[];
  wishlistIds: string[];
  favouriteShopIds: string[];
  recentlyViewedIds: string[];
  priceDropWatchIds: string[];
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  exploreCategory: string;
  onSelectExploreCategory: (catId: string) => void;
  notifications: AppNotification[];
  onMarkNotificationsRead: () => void;
  onUpdateCart: (product: Product, delta: number, variation?: string) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleFavouriteShop: (shopId: string) => void;
  onTogglePriceDropWatch: (productId: string) => void;
  onOpenProductDetail: (product: Product) => void;
  onOpenShopDetail: (shop: Shop) => void;
  onRequestCustom: (prefill?: string) => void;
  isLoading?: boolean;
}

type DiscoveryMode =
  | 'all'
  | 'trending'
  | 'best_sellers'
  | 'new_arrivals'
  | 'deals'
  | 'near_you'
  | 'top_rated'
  | 'lowest_price'
  | 'recently_viewed'
  | 'wishlist';

type ShopFilterTab =
  | 'all'
  | 'groceries'
  | 'food'
  | 'pharmacy'
  | 'electronics'
  | 'fashion'
  | 'open_now'
  | 'top_rated'
  | 'fast_delivery'
  | 'new_shops';

type SortOption =
  | 'relevance'
  | 'popularity'
  | 'price_asc'
  | 'price_desc'
  | 'rating'
  | 'fastest_delivery'
  | 'nearest_shops';

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  groceries: ShoppingBasket,
  food: Utensils,
  pharmacy: HeartPulse,
  electronics: Laptop,
  fashion: Shirt,
  beauty: Sparkles,
  home_living: Sofa,
  hardware: Wrench,
  gifts: Flower2,
  stationery: BookOpen,
  baby: Baby,
  pet: PawPrint,
  auto: Car,
};

const SHOP_PIN_POSITIONS: Record<string, { x: number; y: number }> = {
  shop_naheed: { x: 24, y: 66 },
  shop_dvago: { x: 34, y: 54 },
  shop_burns: { x: 52, y: 74 },
  shop_zari: { x: 64, y: 60 },
  shop_saddar_tech: { x: 46, y: 34 },
  shop_hardware: { x: 58, y: 26 },
  shop_bloom: { x: 76, y: 32 },
};

export const ExploreMarketplace: React.FC<ExploreMarketplaceProps> = ({
  brandName,
  selectedZone,
  onChangeZone,
  categories,
  collections,
  shops,
  products,
  cart,
  wishlistIds,
  favouriteShopIds,
  recentlyViewedIds,
  priceDropWatchIds,
  searchQuery,
  onChangeSearchQuery,
  exploreCategory,
  onSelectExploreCategory,
  notifications,
  onMarkNotificationsRead,
  onUpdateCart,
  onToggleWishlist,
  onToggleFavouriteShop,
  onTogglePriceDropWatch,
  onOpenProductDetail,
  onOpenShopDetail,
  onRequestCustom,
  isLoading = false,
}) => {
  // Category & Subcategory state
  const [showAllCategories, setShowAllCategories] = useState(true);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [recentCatIds, setRecentCatIds] = useState<string[]>(['groceries', 'food', 'pharmacy']);

  // Shops Discovery state
  const [shopFilter, setShopFilter] = useState<ShopFilterTab>('all');
  const [shopAreaFilter, setShopAreaFilter] = useState<string>('all');
  const [shopViewMode, setShopViewMode] = useState<'list' | 'map'>('list');
  const [selectedMapShopId, setSelectedMapShopId] = useState<string | null>(null);

  // Products Discovery, Filters & Sort state
  const [discoveryMode, setDiscoveryMode] = useState<DiscoveryMode>('all');
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [brandQuery, setBrandQuery] = useState('');

  // Advanced Filters Drawer/Panel state
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0); // 0 = any
  const [minRating, setMinRating] = useState<number>(0);
  const [onlyFastDelivery, setOnlyFastDelivery] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [onlyOpenShops, setOnlyOpenShops] = useState(false);
  const [specificShopId, setSpecificShopId] = useState<string>('all');

  // Compare Products & Price Drop state
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadNotifCount = notifications.filter((n) => n.unread).length;
  const approvedShops = useMemo(() => shops.filter((s) => s.approved), [shops]);

  const handleCategoryClick = (catId: string) => {
    onSelectExploreCategory(catId);
    setSelectedSubcategory('All');
    setActiveCollectionId(null);
    if (catId !== 'all') {
      setRecentCatIds((prev) => [catId, ...prev.filter((id) => id !== catId)].slice(0, 5));
    }
  };

  const activeCategoryMeta = categories.find((c) => c.id === exploreCategory);
  const activeCollection = collections.find((c) => c.id === activeCollectionId);

  const activeFilterCount = [
    minPrice !== '',
    maxPrice !== '',
    maxDistanceKm > 0,
    minRating > 0,
    onlyFastDelivery,
    onlyInStock,
    onlyDiscounted,
    onlyOpenShops,
    specificShopId !== 'all',
    selectedBrand !== 'all',
    activeCollectionId !== null,
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    onSelectExploreCategory('all');
    setSelectedSubcategory('All');
    setActiveCollectionId(null);
    setSelectedBrand('all');
    setDiscoveryMode('all');
    setMinPrice('');
    setMaxPrice('');
    setMaxDistanceKm(0);
    setMinRating(0);
    setOnlyFastDelivery(false);
    setOnlyInStock(false);
    setOnlyDiscounted(false);
    setOnlyOpenShops(false);
    setSpecificShopId('all');
    onChangeSearchQuery('');
  };

  // Filtered Nearby & Category Shops
  const filteredShops = useMemo(() => {
    return approvedShops
      .filter((shop) => {
        if (exploreCategory !== 'all' && shop.category !== exploreCategory) return false;
        if (shopAreaFilter !== 'all' && shop.zone !== shopAreaFilter) return false;
        if (shopFilter === 'open_now' && !shop.isOpen) return false;
        if (shopFilter === 'top_rated' && shop.rating < 4.8) return false;
        if (shopFilter === 'fast_delivery' && shop.etaMinutes > 30) return false;
        if (shopFilter === 'new_shops' && shop.reviewCount > 200) return false;
        if (
          ['groceries', 'food', 'pharmacy', 'electronics', 'fashion'].includes(shopFilter) &&
          shop.category !== shopFilter
        ) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (
            !shop.name.toLowerCase().includes(q) &&
            !shop.category.toLowerCase().includes(q) &&
            !shop.zone.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => (a.distanceKm || 1.5) - (b.distanceKm || 1.5));
  }, [approvedShops, exploreCategory, shopAreaFilter, shopFilter, searchQuery]);

  // Brand Aggregation
  const brandCards = useMemo(() => {
    const map = new Map<
      string,
      { brand: string; count: number; hasDeal: boolean; category: string }
    >();
    products.forEach((p) => {
      if (!p.brand) return;
      const prev = map.get(p.brand);
      if (prev) {
        prev.count += 1;
        if (p.discountPricePkr || p.isDeal) prev.hasDeal = true;
      } else {
        map.set(p.brand, {
          brand: p.brand,
          count: 1,
          hasDeal: Boolean(p.discountPricePkr || p.isDeal),
          category: p.category,
        });
      }
    });
    const list = Array.from(map.values());
    if (!brandQuery.trim()) return list;
    return list.filter((b) => b.brand.toLowerCase().includes(brandQuery.toLowerCase()));
  }, [products, brandQuery]);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        const shop = shops.find((s) => s.id === product.shopId);
        if (shop && !shop.approved) return false;

        // Category & Subcategory
        if (exploreCategory !== 'all' && product.category !== exploreCategory) return false;
        if (
          selectedSubcategory !== 'All' &&
          product.subcategory &&
          product.subcategory !== selectedSubcategory
        ) {
          return false;
        }
        if (selectedSubcategory !== 'All' && !product.subcategory) return false;

        // Collection filter
        if (activeCollection) {
          const price = product.discountPricePkr ?? product.pricePkr;
          if (activeCollection.filterTag === 'under_500' && price > 500) return false;
          if (
            activeCollection.filterTag === 'deals' &&
            !product.discountPricePkr &&
            !product.isDeal &&
            !product.isFlashSale
          ) {
            return false;
          }
          if (
            activeCollection.filterTag === 'essentials' &&
            !['groceries', 'pharmacy'].includes(product.category)
          ) {
            return false;
          }
          if (
            activeCollection.filterTag === 'weekend' &&
            !['food', 'groceries', 'gifts'].includes(product.category)
          ) {
            return false;
          }
          if (activeCollection.filterTag === 'gadgets' && product.category !== 'electronics') {
            return false;
          }
          if (activeCollection.filterTag === 'beauty' && product.category !== 'beauty') {
            return false;
          }
          if (activeCollection.filterTag === 'school' && product.category !== 'stationery') {
            return false;
          }
          if (
            activeCollection.filterTag === 'home' &&
            !['hardware', 'home_living'].includes(product.category)
          ) {
            return false;
          }
          if (activeCollection.filterTag === 'gifts' && product.category !== 'gifts') {
            return false;
          }
          if (activeCollection.filterTag === 'premium' && price < 2500) return false;
          if (
            activeCollection.filterTag === 'custom' &&
            activeCollection.categoryId &&
            product.category !== activeCollection.categoryId
          ) {
            return false;
          }
          if (activeCollection.maxPricePkr && price > activeCollection.maxPricePkr) return false;
        }

        // Brand filter
        if (selectedBrand !== 'all' && product.brand !== selectedBrand) return false;

        // Discovery Mode
        if (discoveryMode === 'trending' && !product.isTrending) return false;
        if (discoveryMode === 'best_sellers' && !product.isBestSeller) return false;
        if (discoveryMode === 'new_arrivals' && !product.isNewArrival) return false;
        if (
          discoveryMode === 'deals' &&
          !product.discountPricePkr &&
          !product.isDeal &&
          !product.isFlashSale
        ) {
          return false;
        }
        if (discoveryMode === 'near_you' && (shop?.distanceKm || 5) > 1.8) return false;
        if (
          discoveryMode === 'top_rated' &&
          (product.rating || shop?.rating || 4.5) < 4.8
        ) {
          return false;
        }
        if (discoveryMode === 'recently_viewed' && !recentlyViewedIds.includes(product.id)) {
          return false;
        }
        if (discoveryMode === 'wishlist' && !wishlistIds.includes(product.id)) return false;

        // Advanced Filters
        const price = product.discountPricePkr ?? product.pricePkr;
        if (minPrice !== '' && price < Number(minPrice)) return false;
        if (maxPrice !== '' && price > Number(maxPrice)) return false;
        if (maxDistanceKm > 0 && (shop?.distanceKm || 99) > maxDistanceKm) return false;
        if (minRating > 0 && (product.rating || shop?.rating || 0) < minRating) return false;
        if (onlyFastDelivery && (shop?.etaMinutes || 45) > 30) return false;
        if (onlyInStock && !product.inStock) return false;
        if (onlyDiscounted && !product.discountPricePkr && !product.isDeal) return false;
        if (onlyOpenShops && shop && !shop.isOpen) return false;
        if (specificShopId !== 'all' && product.shopId !== specificShopId) return false;

        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = product.name.toLowerCase().includes(q);
          const matchBrand = (product.brand || '').toLowerCase().includes(q);
          const matchShop = (shop?.name || '').toLowerCase().includes(q);
          const matchCat = product.category.toLowerCase().includes(q);
          const matchSub = (product.subcategory || '').toLowerCase().includes(q);
          if (!matchName && !matchBrand && !matchShop && !matchCat && !matchSub) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const priceA = a.discountPricePkr ?? a.pricePkr;
        const priceB = b.discountPricePkr ?? b.pricePkr;
        const shopA = shops.find((s) => s.id === a.shopId);
        const shopB = shops.find((s) => s.id === b.shopId);

        if (discoveryMode === 'lowest_price' || sortBy === 'price_asc') return priceA - priceB;
        if (sortBy === 'price_desc') return priceB - priceA;
        if (sortBy === 'popularity') return (b.orderCount || 100) - (a.orderCount || 100);
        if (sortBy === 'rating') {
          return (b.rating || shopB?.rating || 0) - (a.rating || shopA?.rating || 0);
        }
        if (sortBy === 'fastest_delivery') {
          return (shopA?.etaMinutes || 40) - (shopB?.etaMinutes || 40);
        }
        if (sortBy === 'nearest_shops') {
          return (shopA?.distanceKm || 5) - (shopB?.distanceKm || 5);
        }
        return 0;
      });
  }, [
    products,
    shops,
    exploreCategory,
    selectedSubcategory,
    activeCollection,
    selectedBrand,
    discoveryMode,
    recentlyViewedIds,
    wishlistIds,
    minPrice,
    maxPrice,
    maxDistanceKm,
    minRating,
    onlyFastDelivery,
    onlyInStock,
    onlyDiscounted,
    onlyOpenShops,
    specificShopId,
    searchQuery,
    sortBy,
  ]);

  const getCartQuantity = (productId: string) =>
    cart.filter((c) => c.product.id === productId).reduce((s, c) => s + c.quantity, 0);

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= 3) return [...prev.slice(1), productId];
      return [...prev, productId];
    });
  };

  const compareProducts = products.filter((p) => compareIds.includes(p.id));
  const selectedMapShop =
    filteredShops.find((s) => s.id === selectedMapShopId) || filteredShops[0] || null;

  return (
    <div className="space-y-3 pb-1">
      {/* =====================================================================
          1. EXPLORE SCREEN – TOP HEADER (Heading, Location, Bell, Search, Filter & Sort)
      ===================================================================== */}
      <section className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#4d7c0f] dark:text-[#bef264]" />
              <h1 className="text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-stone-100">
                Explore
              </h1>
            </div>
            <p className="text-xs text-neutral-500 dark:text-stone-400 mt-0.5">
              Complete {brandName} marketplace · {categories.length} categories,{' '}
              {approvedShops.length} verified shops &amp; {products.length} items in{' '}
              <span className="font-medium text-neutral-800 dark:text-stone-200">{selectedZone}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-xl text-xs">
              <MapPin className="w-3.5 h-3.5 text-[#4d7c0f] dark:text-[#bef264]" />
              <select
                value={selectedZone}
                onChange={(e) => onChangeZone(e.target.value as KarachiZone)}
                aria-label="Explore delivery area"
                className="bg-transparent font-medium text-neutral-800 dark:text-stone-100 focus:outline-none"
              >
                {KARACHI_ZONES.map((z) => (
                  <option key={z.zone} value={z.zone} className="dark:bg-[#1a1f16]">
                    {z.zone}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Explore notifications"
                className="relative w-10 h-10 rounded-xl border border-neutral-200 dark:border-[#2d3826] bg-white dark:bg-[#12160f] hover:bg-neutral-50 dark:hover:bg-[#232b1c] flex items-center justify-center text-neutral-800 dark:text-stone-200"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 z-30 w-80 bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl shadow-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-stone-100">
                      Price Drops &amp; Alerts
                    </span>
                    <button
                      type="button"
                      onClick={onMarkNotificationsRead}
                      className="text-[11px] font-medium text-[#4d7c0f] dark:text-[#bef264] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-neutral-100 dark:divide-[#2d3826] max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onMarkNotificationsRead();
                          setNotifOpen(false);
                          const text = `${n.title} ${n.body}`.toLowerCase();
                          if (text.includes('deal') || text.includes('flash') || text.includes('drop')) {
                            setDiscoveryMode('deals');
                          }
                        }}
                        className="w-full text-left py-2 px-1.5 rounded-lg hover:bg-[#faf8f3] dark:hover:bg-[#232b1c] text-xs transition-colors"
                      >
                        <p className="font-semibold text-neutral-900 dark:text-stone-100 flex items-center gap-1.5">
                          {n.unread && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#4d7c0f] dark:bg-[#bef264] shrink-0" />
                          )}
                          <span className="truncate">{n.title}</span>
                        </p>
                        <p className="text-neutral-600 dark:text-stone-400 mt-0.5">{n.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search + Filter + Sort row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex-1 flex items-center gap-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-xl px-3.5 py-2 focus-within:bg-white dark:focus-within:bg-[#1a1f16] focus-within:border-[#4d7c0f]">
            <Search className="w-4 h-4 text-neutral-500 dark:text-stone-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder="Search products, shops, brands, and categories..."
              className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-stone-100 placeholder:text-neutral-400 dark:placeholder:text-stone-500 focus:outline-none min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearchQuery('')}
                aria-label="Clear search"
                className="p-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors min-h-[40px] whitespace-nowrap ${
                filtersOpen || activeFilterCount > 0
                  ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                  : 'bg-white dark:bg-[#12160f] text-neutral-800 dark:text-stone-200 border-neutral-200 dark:border-[#2d3826] hover:border-neutral-300'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            <div className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-xl text-xs min-h-[40px]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500 dark:text-stone-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort Explore results"
                className="bg-transparent font-semibold text-neutral-800 dark:text-stone-100 focus:outline-none"
              >
                <option value="relevance" className="dark:bg-[#1a1f16]">Sort: Relevance</option>
                <option value="popularity" className="dark:bg-[#1a1f16]">Popularity</option>
                <option value="price_asc" className="dark:bg-[#1a1f16]">Price: Low to High</option>
                <option value="price_desc" className="dark:bg-[#1a1f16]">Price: High to Low</option>
                <option value="rating" className="dark:bg-[#1a1f16]">Highest Rated</option>
                <option value="fastest_delivery" className="dark:bg-[#1a1f16]">Fastest Delivery</option>
                <option value="nearest_shops" className="dark:bg-[#1a1f16]">Nearest Shops</option>
              </select>
            </div>
          </div>
        </div>

        {/* 6. EXPANDABLE FILTERS PANEL */}
        {filtersOpen && (
          <div className="pt-3 border-t border-neutral-200 dark:border-[#2d3826] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div>
                <label className="block text-neutral-500 dark:text-stone-400 font-medium mb-1">
                  Min Price (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-lg font-mono text-neutral-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-neutral-500 dark:text-stone-400 font-medium mb-1">
                  Max Price (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Any"
                  className="w-full px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-lg font-mono text-neutral-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-neutral-500 dark:text-stone-400 font-medium mb-1">
                  Distance
                </label>
                <select
                  value={maxDistanceKm}
                  onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-lg text-neutral-900 dark:text-stone-100"
                >
                  <option value={0}>Any distance</option>
                  <option value={1}>Within 1 km</option>
                  <option value={2}>Within 2 km</option>
                  <option value={3.5}>Within 3.5 km</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-500 dark:text-stone-400 font-medium mb-1">
                  Minimum Rating
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-lg text-neutral-900 dark:text-stone-100"
                >
                  <option value={0}>All ratings</option>
                  <option value={3}>3.0+ Stars</option>
                  <option value={4}>4.0+ Stars</option>
                  <option value={4.5}>4.5+ Stars</option>
                  <option value={4.8}>4.8+ Top Rated</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-500 dark:text-stone-400 font-medium mb-1">
                  Specific Merchant
                </label>
                <select
                  value={specificShopId}
                  onChange={(e) => setSpecificShopId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-lg text-neutral-900 dark:text-stone-100"
                >
                  <option value="all">All verified shops</option>
                  {approvedShops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  {
                    label: 'Express / Fast (≤30m)',
                    active: onlyFastDelivery,
                    toggle: () => setOnlyFastDelivery((v) => !v),
                  },
                  {
                    label: 'In Stock Only',
                    active: onlyInStock,
                    toggle: () => setOnlyInStock((v) => !v),
                  },
                  {
                    label: 'Discounted Offers',
                    active: onlyDiscounted,
                    toggle: () => setOnlyDiscounted((v) => !v),
                  },
                  {
                    label: 'Open Now',
                    active: onlyOpenShops,
                    toggle: () => setOnlyOpenShops((v) => !v),
                  },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.toggle}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      chip.active
                        ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                        : 'bg-[#faf8f3] dark:bg-[#12160f] text-neutral-700 dark:text-stone-300 border-neutral-200 dark:border-[#2d3826] hover:border-neutral-300'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Reset all filters
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          2 & 3. CATEGORY-FIRST MARKETPLACE GRID + SUBCATEGORIES
      ===================================================================== */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-stone-100">
              Browse Categories
            </h2>
            <p className="text-xs text-neutral-500 dark:text-stone-400">
              Category-first marketplace · select any category to inspect subcategories &amp; shops
            </p>
          </div>
          <div className="flex items-center gap-3">
            {exploreCategory !== 'all' && (
              <button
                type="button"
                onClick={() => handleCategoryClick('all')}
                className="text-xs font-medium text-neutral-600 dark:text-stone-400 hover:text-neutral-900 dark:hover:text-stone-100"
              >
                Show all ({categories.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline"
            >
              {showAllCategories ? 'Compact view' : `View all categories (${categories.length})`}
            </button>
          </div>
        </div>

        {/* Recently Viewed Categories */}
        {recentCatIds.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-neutral-500 dark:text-stone-400 shrink-0">Recently viewed:</span>
            {recentCatIds.map((cid) => {
              const cat = categories.find((c) => c.id === cid);
              if (!cat) return null;
              const active = exploreCategory === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => handleCategoryClick(cid)}
                  className={`px-3 py-1 rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                      : 'bg-white dark:bg-[#1a1f16] text-neutral-700 dark:text-stone-300 border-neutral-200 dark:border-[#2d3826] hover:border-[#4d7c0f]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Complete Main Categories Grid */}
        {isLoading ? (
          <CategoryStripSkeleton count={8} />
        ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => handleCategoryClick('all')}
            className={`text-left p-3 rounded-2xl border transition-colors flex flex-col justify-between gap-2 ${
              exploreCategory === 'all'
                ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                : 'bg-white dark:bg-[#1a1f16] text-neutral-900 dark:text-stone-100 border-neutral-200 dark:border-[#2d3826] hover:border-[#4d7c0f]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  exploreCategory === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#faf8f3] dark:bg-[#12160f] text-[#4d7c0f] dark:text-[#bef264]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] font-mono ${
                  exploreCategory === 'all'
                    ? 'text-white/80'
                    : 'text-neutral-500 dark:text-stone-400'
                }`}
              >
                {products.length} items
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold">All Marketplace</p>
              <p
                className={`text-[11px] line-clamp-1 ${
                  exploreCategory === 'all'
                    ? 'text-white/85'
                    : 'text-neutral-500 dark:text-stone-400'
                }`}
              >
                Every store &amp; category
              </p>
            </div>
          </button>

          {(showAllCategories ? categories : categories.slice(0, 7)).map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.id] || Package;
            const active = exploreCategory === cat.id;
            const itemCount = products.filter((p) => p.category === cat.id).length;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`text-left p-3 rounded-2xl border transition-colors flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-[#f4f8ee] dark:bg-[#232b1c] border-[#4d7c0f] dark:border-[#65a30d]'
                    : 'bg-white dark:bg-[#1a1f16] border-neutral-200 dark:border-[#2d3826] hover:border-[#4d7c0f]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  {cat.image ? (
                    <div className="w-9 h-9 rounded-xl overflow-hidden bg-neutral-100 dark:bg-[#12160f] shrink-0">
                      <ImageWithFallback
                        src={cat.image}
                        alt={cat.label}
                        category={cat.id}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264]" />
                    </div>
                  )}
                  <div className="text-right">
                    {cat.popular && (
                      <span className="block text-[10px] font-semibold text-[#4d7c0f] dark:text-[#bef264]">
                        Popular
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-neutral-500 dark:text-stone-400">
                      {itemCount} items
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-neutral-900 dark:text-stone-100 truncate">
                    {cat.label}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-stone-400 line-clamp-1">
                    {cat.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        )}

        {/* 3. SUBCATEGORIES STRIP (shown whenever a category with subcategories is active) */}
        {activeCategoryMeta &&
          activeCategoryMeta.subcategories &&
          activeCategoryMeta.subcategories.length > 0 && (
            <div className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-900 dark:text-stone-100">
                  {activeCategoryMeta.label} Subcategories
                </span>
                <span className="text-neutral-500 dark:text-stone-400">
                  {activeCategoryMeta.subcategories.length} sections
                </span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {['All', ...activeCategoryMeta.subcategories].map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubcategory(sub)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                      selectedSubcategory === sub
                        ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                        : 'bg-[#faf8f3] dark:bg-[#12160f] text-neutral-700 dark:text-stone-300 border-neutral-200 dark:border-[#2d3826] hover:border-neutral-300'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          )}
      </section>

      {/* =====================================================================
          5 & 9. DISCOVER NEARBY SHOPS + SHOP BY LOCATION + MAP VIEW
      ===================================================================== */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-stone-100">
              Nearby Shops ({filteredShops.length})
            </h2>
            <p className="text-xs text-neutral-500 dark:text-stone-400">
              Verified Karachi merchants · filter by category, delivery speed, or neighborhood map
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Shop by Location selector */}
            <select
              value={shopAreaFilter}
              onChange={(e) => setShopAreaFilter(e.target.value)}
              aria-label="Shop by location area"
              className="px-3 py-2 text-xs bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-xl font-medium text-neutral-800 dark:text-stone-100"
            >
              <option value="all">All Karachi Areas</option>
              {KARACHI_ZONES.map((z) => (
                <option key={z.zone} value={z.zone}>
                  {z.zone}
                </option>
              ))}
            </select>

            {/* List vs Map View toggle */}
            <div className="inline-flex items-center p-1 bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-xl">
              <button
                type="button"
                onClick={() => setShopViewMode('list')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg ${
                  shopViewMode === 'list'
                    ? 'bg-[#4d7c0f] text-white'
                    : 'text-neutral-600 dark:text-stone-300'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setShopViewMode('map')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg ${
                  shopViewMode === 'map'
                    ? 'bg-[#4d7c0f] text-white'
                    : 'text-neutral-600 dark:text-stone-300'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
            </div>
          </div>
        </div>

        {/* Shop Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All Nearby' },
              { id: 'open_now', label: 'Open Now' },
              { id: 'top_rated', label: 'Top Rated (4.8★+)' },
              { id: 'fast_delivery', label: 'Fast Delivery (≤30m)' },
              { id: 'groceries', label: 'Grocery Stores' },
              { id: 'food', label: 'Restaurants' },
              { id: 'pharmacy', label: 'Medical Stores' },
              { id: 'electronics', label: 'Electronics' },
              { id: 'fashion', label: 'Clothing Shops' },
              { id: 'new_shops', label: 'Newly Registered' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setShopFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border whitespace-nowrap shrink-0 transition-colors ${
                shopFilter === tab.id
                  ? 'bg-neutral-900 dark:bg-[#4d7c0f] text-white border-neutral-900 dark:border-[#4d7c0f]'
                  : 'bg-white dark:bg-[#1a1f16] text-neutral-700 dark:text-stone-300 border-neutral-200 dark:border-[#2d3826] hover:border-neutral-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Map View or List View */}
        {isLoading ? (
          <ShopGridSkeleton
            count={3}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3"
          />
        ) : shopViewMode === 'map' ? (
          <div className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-8 relative h-64 rounded-xl bg-[#f4f8ee] dark:bg-[#161e12] border border-neutral-200 dark:border-[#2d3826] overflow-hidden">
              {/* Subtle Street Grid */}
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #a3b18a 1px, transparent 1px), linear-gradient(to bottom, #a3b18a 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
              <div className="absolute top-3 left-3 bg-white/95 dark:bg-[#1a1f16]/95 border border-neutral-200 dark:border-[#2d3826] px-3 py-1.5 rounded-lg text-[11px] font-medium text-neutral-700 dark:text-stone-200">
                Karachi Live Shop Map · {selectedZone}
              </div>

              {filteredShops.map((shop) => {
                const pos = SHOP_PIN_POSITIONS[shop.id] || { x: 50, y: 50 };
                const active = selectedMapShop?.id === shop.id;
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => setSelectedMapShopId(shop.id)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full text-[11px] font-semibold shadow-md transition-transform ${
                      active
                        ? 'bg-[#4d7c0f] text-white scale-110 z-20'
                        : 'bg-white dark:bg-[#1a1f16] text-neutral-900 dark:text-stone-100 border border-neutral-300 dark:border-[#2d3826] hover:border-[#4d7c0f]'
                    }`}
                  >
                    {shop.name.split(' ')[0]} · {shop.distanceKm || 1.2}km
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-xl p-3.5">
              {selectedMapShop ? (
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#4d7c0f] dark:text-[#bef264]">
                        {selectedMapShop.zone} · {selectedMapShop.distanceKm || 1.2} km away
                      </p>
                      <h3 className="text-base font-semibold text-neutral-900 dark:text-stone-100 mt-0.5">
                        {selectedMapShop.name}
                      </h3>
                    </div>
                    {selectedMapShop.cnicVerified && (
                      <ShieldCheck className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264] shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-neutral-600 dark:text-stone-300">
                    {selectedMapShop.rating}★ ({selectedMapShop.reviewCount} reviews) ·{' '}
                    {selectedMapShop.etaMinutes} min ETA · Fee PKR{' '}
                    {selectedMapShop.deliveryFeePkr}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-stone-400">
                    Hours: {selectedMapShop.openingHours} ·{' '}
                    <span
                      className={
                        selectedMapShop.isOpen
                          ? 'text-[#4d7c0f] dark:text-[#bef264] font-semibold'
                          : 'text-red-600 dark:text-red-400'
                      }
                    >
                      {selectedMapShop.isOpen ? 'Open Now' : 'Closed'}
                    </span>
                  </p>

                  <button
                    type="button"
                    onClick={() => onOpenShopDetail(selectedMapShop)}
                    className="w-full py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl"
                  >
                    View Shop Menu
                  </button>
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-stone-400">
                  No shops match the selected filter.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {filteredShops.map((shop) => {
              const isFav = favouriteShopIds.includes(shop.id);
              return (
                <article
                  key={shop.id}
                  className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] hover:border-[#4d7c0f] rounded-2xl p-3 flex flex-col justify-between gap-2 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5 text-[#4d7c0f] dark:text-[#bef264]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-semibold text-neutral-900 dark:text-stone-100 truncate">
                            {shop.name}
                          </h3>
                          {shop.cnicVerified && (
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-[#4d7c0f] dark:text-[#bef264] shrink-0"
                              aria-label="Verified Merchant"
                            />
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-stone-400 capitalize truncate">
                          {shop.category.replace('_', ' ')} · {shop.zone}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavouriteShop(shop.id)}
                      aria-label={`Favourite ${shop.name}`}
                      className="p-1.5 text-neutral-400 hover:text-rose-500 shrink-0"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600 dark:text-stone-300">
                    <span>{shop.distanceKm || 1.2} km</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-neutral-900 dark:text-stone-100">
                      {shop.rating}★ ({shop.reviewCount})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{shop.etaMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Fee PKR {shop.deliveryFeePkr}</span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-[#2d3826]">
                    <span
                      className={`text-xs font-semibold ${
                        shop.isOpen
                          ? 'text-[#4d7c0f] dark:text-[#bef264]'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {shop.isOpen ? 'Open Now' : 'Closed'} · {shop.openingHours}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenShopDetail(shop)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-neutral-900 dark:bg-[#4d7c0f] hover:bg-[#4d7c0f] dark:hover:bg-[#3f6212] rounded-xl whitespace-nowrap"
                    >
                      View Shop
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================================================
          4, 6 & 9. DISCOVER PRODUCTS + COMPARE + PRICE DROP ALERTS
      ===================================================================== */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-stone-100">
              Discover Products ({filteredProducts.length})
            </h2>
            <p className="text-xs text-neutral-500 dark:text-stone-400">
              {activeCollection
                ? `Collection: ${activeCollection.title}`
                : selectedBrand !== 'all'
                ? `Brand: ${selectedBrand}`
                : 'Trending, deals, top-rated & lowest-price picks across Karachi'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare ({compareIds.length}/3)</span>
              </button>
            )}
            {(activeCollectionId || selectedBrand !== 'all' || discoveryMode !== 'all') && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline"
              >
                Reset view
              </button>
            )}
          </div>
        </div>

        {/* Discovery Mode Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All Products' },
              { id: 'trending', label: 'Trending' },
              { id: 'best_sellers', label: 'Best Selling' },
              { id: 'new_arrivals', label: 'New Arrivals' },
              { id: 'deals', label: 'Discounted' },
              { id: 'near_you', label: 'Near You' },
              { id: 'top_rated', label: 'Top Rated' },
              { id: 'lowest_price', label: 'Lowest Price' },
              { id: 'recently_viewed', label: `Recently Viewed (${recentlyViewedIds.length})` },
              { id: 'wishlist', label: `Wishlist (${wishlistIds.length})` },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setDiscoveryMode(mode.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border whitespace-nowrap shrink-0 transition-colors ${
                discoveryMode === mode.id
                  ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                  : 'bg-white dark:bg-[#1a1f16] text-neutral-700 dark:text-stone-300 border-neutral-200 dark:border-[#2d3826] hover:border-neutral-300'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <ProductGridSkeleton
            count={6}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3"
          />
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl p-6 text-center space-y-2.5">
            <p className="text-base font-semibold text-neutral-900 dark:text-stone-100">
              No product matches these Explore filters
            </p>
            <p className="text-sm text-neutral-500 dark:text-stone-400 max-w-md mx-auto">
              Clear filters or use {brandName} (+) Custom Order to source any exact brand or item.
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 text-xs font-semibold text-neutral-800 dark:text-stone-200 bg-neutral-100 dark:bg-[#12160f] hover:bg-neutral-200 dark:hover:bg-[#232b1c] rounded-xl"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={() => onRequestCustom(searchQuery)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-xl"
              >
                Request via {brandName} (+)
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {filteredProducts.map((product) => {
              const shop = shops.find((s) => s.id === product.shopId);
              const qty = getCartQuantity(product.id);
              const effectivePrice = product.discountPricePkr ?? product.pricePkr;
              const savingsPct = product.discountPricePkr
                ? Math.round(
                    ((product.pricePkr - product.discountPricePkr) / product.pricePkr) * 100
                  )
                : 0;
              const isFav = wishlistIds.includes(product.id);
              const isComparing = compareIds.includes(product.id);
              const isWatchingPrice = priceDropWatchIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenProductDetail(product)}
                    onKeyDown={(e) => e.key === 'Enter' && onOpenProductDetail(product)}
                    className="aspect-[4/3] bg-neutral-100 dark:bg-[#12160f] overflow-hidden relative cursor-pointer"
                  >
                    <ImageWithFallback
                      src={product.image}
                      alt={product.name}
                      category={product.category}
                      label={product.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePriceDropWatch(product.id);
                        }}
                        aria-label={`Price drop alert for ${product.name}`}
                        title="Notify me on price drop"
                        className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${
                          isWatchingPrice
                            ? 'bg-[#4d7c0f] text-white'
                            : 'bg-white/95 dark:bg-[#1a1f16]/90 text-neutral-600 dark:text-stone-300 hover:text-[#4d7c0f]'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(product.id);
                        }}
                        aria-label={`Favourite ${product.name}`}
                        className="w-8 h-8 rounded-full bg-white/95 dark:bg-[#1a1f16]/90 flex items-center justify-center text-neutral-600 dark:text-stone-300 hover:text-rose-500 shadow-sm"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-stone-400">
                        <button
                          type="button"
                          onClick={() => shop && onOpenShopDetail(shop)}
                          className="truncate font-medium text-neutral-700 dark:text-stone-300 hover:text-[#4d7c0f] dark:hover:text-[#bef264]"
                        >
                          {shop?.name}
                        </button>
                        <span className="whitespace-nowrap">
                          {product.rating || shop?.rating || 4.8}★ · {shop?.etaMinutes} min
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProductDetail(product)}
                        className="text-left block w-full"
                      >
                        <h3 className="text-[15px] font-semibold text-neutral-900 dark:text-stone-100 mt-1 leading-snug hover:text-[#4d7c0f] dark:hover:text-[#bef264]">
                          {product.name}
                        </h3>
                      </button>
                      <p className="text-xs text-neutral-500 dark:text-stone-400 mt-0.5">
                        {product.brand ? `${product.brand} · ` : ''}
                        {product.unit}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-[#2d3826]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[15px] font-semibold font-mono tabular-nums text-neutral-900 dark:text-stone-100">
                            PKR {effectivePrice.toLocaleString()}
                          </span>
                          {product.discountPricePkr && (
                            <>
                              <span className="text-[11px] font-mono tabular-nums text-neutral-400 dark:text-stone-500 line-through">
                                {product.pricePkr.toLocaleString()}
                              </span>
                              <span className="text-[11px] font-semibold text-[#4d7c0f] dark:text-[#bef264]">
                                -{savingsPct}%
                              </span>
                            </>
                          )}
                        </div>

                        {!product.inStock ? (
                          <span className="text-xs font-medium text-neutral-400 dark:text-stone-500">
                            Out of stock
                          </span>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => onUpdateCart(product, 1, product.variations?.[0])}
                            aria-label={`Add ${product.name} to bag`}
                            className="w-9 h-9 rounded-full bg-[#65a30d] hover:bg-[#4d7c0f] text-white flex items-center justify-center transition-colors shadow-sm"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 bg-[#f4f8ee] dark:bg-[#232b1c] rounded-full p-1 border border-[#bef264] dark:border-[#4d7c0f]">
                            <button
                              type="button"
                              onClick={() => onUpdateCart(product, -1, product.variations?.[0])}
                              aria-label={`Remove one ${product.name}`}
                              className="w-7 h-7 flex items-center justify-center bg-white dark:bg-[#1a1f16] rounded-full text-neutral-700 dark:text-stone-200 border border-neutral-200 dark:border-[#2d3826]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-mono tabular-nums font-semibold text-neutral-900 dark:text-stone-100">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCart(product, 1, product.variations?.[0])}
                              aria-label={`Add one ${product.name}`}
                              className="w-7 h-7 flex items-center justify-center bg-white dark:bg-[#1a1f16] rounded-full text-neutral-700 dark:text-stone-200 border border-neutral-200 dark:border-[#2d3826]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-stone-400">
                        <button
                          type="button"
                          onClick={() => toggleCompare(product.id)}
                          className={`inline-flex items-center gap-1 font-medium ${
                            isComparing
                              ? 'text-[#4d7c0f] dark:text-[#bef264]'
                              : 'hover:text-neutral-800 dark:hover:text-stone-200'
                          }`}
                        >
                          {isComparing ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <GitCompare className="w-3 h-3" />
                          )}
                          <span>{isComparing ? 'Added to compare' : 'Compare'}</span>
                        </button>
                        {isWatchingPrice && (
                          <span className="text-[#4d7c0f] dark:text-[#bef264] font-medium">
                            Price alert on
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================================================
          7. FEATURED COLLECTIONS (Manageable from Admin Dashboard)
      ===================================================================== */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-stone-100">
              Featured Collections
            </h2>
            <p className="text-xs text-neutral-500 dark:text-stone-400">
              Curated collections managed live from the Admin Console
            </p>
          </div>
          {activeCollectionId && (
            <button
              type="button"
              onClick={() => setActiveCollectionId(null)}
              className="text-xs font-semibold text-[#4d7c0f] dark:text-[#bef264] hover:underline"
            >
              Clear collection
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {collections
            .filter((c) => c.active)
            .map((col) => {
              const active = activeCollectionId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setActiveCollectionId(active ? null : col.id)}
                  className={`text-left p-3.5 rounded-2xl border transition-colors flex flex-col justify-between gap-2 ${
                    active
                      ? 'bg-[#4d7c0f] text-white border-[#4d7c0f]'
                      : 'bg-white dark:bg-[#1a1f16] text-neutral-900 dark:text-stone-100 border-neutral-200 dark:border-[#2d3826] hover:border-[#4d7c0f]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Tag
                      className={`w-4 h-4 ${
                        active ? 'text-white' : 'text-[#4d7c0f] dark:text-[#bef264]'
                      }`}
                    />
                    <span
                      className={`text-[10px] font-medium ${
                        active ? 'text-white/80' : 'text-neutral-500 dark:text-stone-400'
                      }`}
                    >
                      Collection
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{col.title}</p>
                    <p
                      className={`text-[11px] mt-0.5 line-clamp-2 ${
                        active ? 'text-white/85' : 'text-neutral-500 dark:text-stone-400'
                      }`}
                    >
                      {col.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
        </div>
      </section>

      {/* =====================================================================
          8. BRAND DISCOVERY
      ===================================================================== */}
      <section className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-stone-100">
              Brand Discovery
            </h2>
            <p className="text-xs text-neutral-500 dark:text-stone-400">
              Shop popular &amp; featured brands with verified batch quality
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#faf8f3] dark:bg-[#12160f] border border-neutral-200 dark:border-[#2d3826] rounded-xl px-3 py-2 sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-stone-500" />
            <input
              type="text"
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
              placeholder="Search brands..."
              className="flex-1 bg-transparent text-xs text-neutral-900 dark:text-stone-100 placeholder:text-neutral-400 dark:placeholder:text-stone-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {brandCards.map((b) => {
            const active = selectedBrand === b.brand;
            return (
              <button
                key={b.brand}
                type="button"
                onClick={() => setSelectedBrand(active ? 'all' : b.brand)}
                className={`text-left p-3 rounded-xl border transition-colors flex items-center gap-2.5 ${
                  active
                    ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-[#232b1c]'
                    : 'border-neutral-200 dark:border-[#2d3826] bg-[#faf8f3] dark:bg-[#12160f] hover:border-[#4d7c0f]'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] flex items-center justify-center font-display font-bold text-xs text-[#4d7c0f] dark:text-[#bef264] shrink-0">
                  {b.brand.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-neutral-900 dark:text-stone-100 truncate">
                    {b.brand}
                  </p>
                  <p className="text-[10px] text-neutral-500 dark:text-stone-400">
                    {b.count} items {b.hasDeal ? '· Offers' : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          9. COMPARE PRODUCTS MODAL
      ===================================================================== */}
      {compareModalOpen && compareProducts.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Compare products"
        >
          <div className="bg-white dark:bg-[#1a1f16] border border-neutral-200 dark:border-[#2d3826] rounded-2xl max-w-3xl w-full p-4 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-[#2d3826] pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#4d7c0f] dark:text-[#bef264]" />
                <h3 className="text-base font-semibold text-neutral-900 dark:text-stone-100">
                  Compare Products ({compareProducts.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="p-1.5 text-neutral-500 dark:text-stone-400 hover:text-neutral-900 dark:hover:text-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#2d3826] text-neutral-500 dark:text-stone-400">
                    <th className="py-2 pr-4 font-medium">Attribute</th>
                    {compareProducts.map((p) => (
                      <th key={p.id} className="py-2 px-3 font-semibold text-neutral-900 dark:text-stone-100">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-[#2d3826] text-neutral-700 dark:text-stone-300">
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-500 dark:text-stone-400">Price</td>
                    {compareProducts.map((p) => (
                      <td
                        key={p.id}
                        className="py-2.5 px-3 font-mono font-semibold text-neutral-900 dark:text-stone-100 tabular-nums"
                      >
                        PKR {(p.discountPricePkr ?? p.pricePkr).toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-500 dark:text-stone-400">Brand</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.brand || 'Local Store'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-500 dark:text-stone-400">Shop &amp; ETA</td>
                    {compareProducts.map((p) => {
                      const s = shops.find((shop) => shop.id === p.shopId);
                      return (
                        <td key={p.id} className="py-2.5 px-3">
                          {s?.name} · {s?.etaMinutes} min
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-500 dark:text-stone-400">Rating</td>
                    {compareProducts.map((p) => {
                      const s = shops.find((shop) => shop.id === p.shopId);
                      return (
                        <td key={p.id} className="py-2.5 px-3">
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                            <span>{p.rating || s?.rating || 4.8}</span>
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-500 dark:text-stone-400">Pack / Unit</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.unit}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-neutral-500 dark:text-stone-400">Action</td>
                    {compareProducts.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onUpdateCart(p, 1, p.variations?.[0])}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] rounded-lg"
                        >
                          Add to Bag
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
