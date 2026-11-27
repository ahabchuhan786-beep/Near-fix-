import React from 'react';
import { X, Heart, Clock, MapPin, Star, Plus } from 'lucide-react';
import { Product, Shop } from '../types/dropr';

interface ShopDetailModalProps {
  shop: Shop | null;
  products: Product[];
  isFavourite: boolean;
  onClose: () => void;
  onToggleFavourite: (shopId: string) => void;
  onAddProduct: (product: Product) => void;
}

export const ShopDetailModal: React.FC<ShopDetailModalProps> = ({
  shop,
  products,
  isFavourite,
  onClose,
  onToggleFavourite,
  onAddProduct,
}) => {
  if (!shop) return null;

  const shopProducts = products.filter((p) => p.shopId === shop.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/45 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-stone-900 border border-neutral-200 dark:border-stone-800 rounded-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col animate-slide-up">
        <div className="p-3.5 sm:p-4 border-b border-neutral-200 dark:border-stone-800 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-stone-400">
              <span
                className={`font-semibold ${
                  shop.isOpen ? 'text-[#4d7c0f] dark:text-lime-400' : 'text-red-600'
                }`}
              >
                {shop.isOpen ? 'Open Now' : 'Closed'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{shop.openingHours}</span>
            </div>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-stone-100 mt-0.5">
              {shop.name}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600 dark:text-stone-300 mt-1.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#4d7c0f] dark:text-lime-400" />
                {shop.zone}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-neutral-500 dark:text-stone-400" />
                {shop.etaMinutes} min
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                {shop.rating} ({shop.reviewCount})
              </span>
              <span className="font-mono tabular-nums">
                Min PKR {shop.minOrderPkr} · Delivery PKR {shop.deliveryFeePkr}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavourite(shop.id)}
              aria-label="Favourite shop"
              className="p-2 rounded-lg border border-neutral-200 dark:border-stone-700 hover:bg-neutral-100 dark:hover:bg-stone-800"
            >
              <Heart
                className={`w-4 h-4 ${
                  isFavourite ? 'fill-rose-500 text-rose-500' : 'text-neutral-600 dark:text-stone-300'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop details"
              className="p-2 rounded-lg border border-neutral-200 dark:border-stone-700 hover:bg-neutral-100 dark:hover:bg-stone-800"
            >
              <X className="w-4 h-4 text-neutral-600 dark:text-stone-300" />
            </button>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 overflow-y-auto divide-y divide-neutral-100 dark:divide-stone-800">
          {shopProducts.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-stone-400 py-8 text-center">
              No catalog items published for this store yet.
            </p>
          ) : (
            shopProducts.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-900 dark:text-stone-100">
                    {p.name}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-stone-400 mt-0.5">
                    {p.unit} ·{' '}
                    <span className="font-mono tabular-nums text-neutral-900 dark:text-stone-100 font-semibold">
                      PKR {(p.discountPricePkr ?? p.pricePkr).toLocaleString()}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!p.inStock}
                  onClick={() => onAddProduct(p)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:bg-neutral-300 dark:disabled:bg-stone-700 rounded-xl whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{p.inStock ? 'Add' : 'Paused'}</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
