import React from 'react';
import { Loader2 } from 'lucide-react';

interface GlobalLoadingOverlayProps {
  visible: boolean;
  message?: string | null;
}

export const GlobalLoadingOverlay: React.FC<GlobalLoadingOverlayProps> = ({
  visible,
  message,
}) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-neutral-950/35 backdrop-blur-[1.5px] transition-opacity"
    >
      <div className="bg-white dark:bg-[#1a1f16] border border-stone-200 dark:border-[#2d3826] rounded-2xl shadow-xl px-5 py-4 flex items-center gap-3 max-w-xs w-full">
        <div className="w-9 h-9 rounded-xl bg-[#f4f8ee] dark:bg-[#22291d] border border-[#bef264]/70 dark:border-[#37462d] flex items-center justify-center shrink-0">
          <Loader2 className="w-5 h-5 text-[#4d7c0f] dark:text-[#bef264] animate-spin motion-reduce:animate-none" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
            {message || 'Processing request...'}
          </p>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Syncing live with NearFix Karachi
          </p>
        </div>
      </div>
    </div>
  );
};
