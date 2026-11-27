import React, { useState } from 'react';
import {
  ShoppingBasket,
  Utensils,
  Pill,
  Headphones,
  Shirt,
  Wrench,
  Gift,
  Package,
} from 'lucide-react';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
  label?: string;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  groceries: ShoppingBasket,
  food: Utensils,
  pharmacy: Pill,
  electronics: Headphones,
  fashion: Shirt,
  hardware: Wrench,
  gifts: Gift,
};

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  category = 'all',
  className = 'w-full h-full object-cover',
  label,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon = CATEGORY_ICONS[category] || Package;
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center bg-stone-100 text-stone-500 p-4 select-none"
      >
        <Icon className="w-7 h-7 stroke-[1.5] text-stone-400 mb-2" />
        <span className="text-xs font-medium text-stone-500 text-center line-clamp-2">
          {label || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
