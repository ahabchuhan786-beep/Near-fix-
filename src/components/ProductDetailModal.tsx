import React, { useEffect, useState } from 'react';
import { X, Heart, Plus, Minus, ShoppingBag } from 'lucide-react';
import { Product, Shop } from '../types/dropr';
import { ImageWithFallback } from './ImageWithFallback';

interface ProductDetailModalProps {
  product: Product | null;
  shop: Shop | undefined;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number, variation?: string) => void;
  onBuyNow: (product: Product, quantity: number, variation?: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  shop,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const [selectedVariation, setSelectedVariation] = useState<string | undefined>(
    product?.variations?.[0]
  );
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setSelectedVariation(product?.variations?.[0]);
    setQty(1);
  }, [product?.id]);

  if (!product) return null;

  const activeVariation = selectedVariation || product.variations?.[0];
  const price = product.discountPricePkr ?? product.pricePkr;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/45 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-stone-900 border border-neutral-200 dark:border-stone-800 rounded-2xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 animate-slide-up">
        <div className="md:col-span-5 bg-neutral-100 dark:bg-stone-800 aspect-[4/3] md:aspect-auto">
          <ImageWithFallback
            src={product.image}
            alt={product.name}
            category={product.category}
            label={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="md:col-span-7 p-3.5 sm:p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-neutral-500 dark:text-stone-400">
                  {product.brand || shop?.name} · {shop?.etaMinutes || 25} min delivery
                </p>
                <h2 className="text-xl font-semibold text-neutral-900 dark:text-stone-100 mt-0.5">
                  {product.name}
                </h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-stone-800 text-neutral-600 dark:text-stone-300"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close product detail"
                  className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-stone-800 text-neutral-500 dark:text-stone-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="text-xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-stone-100">
                PKR {price.toLocaleString()}
              </span>
              {product.discountPricePkr && (
                <span className="text-xs font-mono tabular-nums text-neutral-400 line-through">
                  PKR {product.pricePkr.toLocaleString()}
                </span>
              )}
              <span className="text-xs text-neutral-500 dark:text-stone-400">
                · {product.unit}
              </span>
            </div>

            <p className="text-xs text-neutral-600 dark:text-stone-300 leading-relaxed">
              {product.description ||
                `Verified inventory from ${shop?.name || 'partner store'} in ${
                  shop?.zone || 'Karachi'
                }.`}
            </p>

            {product.variations && product.variations.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-xs font-medium text-neutral-700 dark:text-stone-300 block">
                  Select Option
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.variations.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSelectedVariation(v)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        activeVariation === v
                          ? 'border-[#4d7c0f] bg-[#f4f8ee] dark:bg-stone-800 text-[#3f6212] dark:text-lime-400'
                          : 'border-neutral-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-neutral-700 dark:text-stone-300'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-neutral-200 dark:border-stone-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-neutral-500 dark:text-stone-400">
                {product.inStock ? 'In Stock · Ready to pack' : 'Currently Out of Stock'}
              </span>
              <div className="inline-flex items-center gap-2 bg-[#faf8f3] dark:bg-stone-800 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 flex items-center justify-center bg-white dark:bg-stone-900 rounded-md border border-neutral-200 dark:border-stone-700"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-xs font-mono tabular-nums font-semibold">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-7 h-7 flex items-center justify-center bg-white dark:bg-stone-900 rounded-md border border-neutral-200 dark:border-stone-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => {
                  onAddToCart(product, qty, activeVariation);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-neutral-900 dark:text-stone-100 bg-neutral-100 dark:bg-stone-800 hover:bg-neutral-200 dark:hover:bg-stone-700 disabled:opacity-50 rounded-xl"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Bag</span>
              </button>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => {
                  onBuyNow(product, qty, activeVariation);
                  onClose();
                }}
                className="py-2.5 px-4 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-50 rounded-xl"
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
