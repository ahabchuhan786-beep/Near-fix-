import React, { useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Plus, Loader2 } from 'lucide-react';
import { WalletTransaction } from '../types/dropr';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  balancePkr: number;
  transactions: WalletTransaction[];
  onTopUp: (amountPkr: number) => void;
  onOpenFullWallet?: () => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  onClose,
  balancePkr,
  transactions,
  onTopUp,
  onOpenFullWallet,
}) => {
  const [customAmt, setCustomAmt] = useState('');
  const [isToppingUp, setIsToppingUp] = useState(false);

  if (!isOpen) return null;

  const handleTopUp = (amount: number, resetInput = false) => {
    if (isToppingUp) return;
    setIsToppingUp(true);
    setTimeout(() => {
      onTopUp(amount);
      if (resetInput) setCustomAmt('');
      setIsToppingUp(false);
    }, 280);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/45 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-stone-900 border border-neutral-200 dark:border-stone-800 rounded-2xl shadow-xl overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-neutral-200 dark:border-stone-800">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-stone-100">
              NearFix Wallet
            </h2>
            <p className="text-xs text-neutral-500 dark:text-stone-400">
              Instant refunds, credits, and zero-cash checkout
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallet"
            className="p-2 text-neutral-500 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-stone-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="bg-neutral-900 dark:bg-stone-950 text-white rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-neutral-300">Available Balance</p>
              <p className="text-2xl font-semibold font-mono tabular-nums mt-0.5">
                PKR {balancePkr.toLocaleString()}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={isToppingUp}
                onClick={() => handleTopUp(1000)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 text-white rounded-xl transition-colors whitespace-nowrap"
              >
                {isToppingUp ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>{isToppingUp ? 'Adding...' : 'Add PKR 1,000'}</span>
              </button>
              <button
                type="button"
                disabled={isToppingUp}
                onClick={() => handleTopUp(2500)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-neutral-800 hover:bg-neutral-700 disabled:opacity-60 text-neutral-100 rounded-xl transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add PKR 2,500</span>
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = Math.max(100, Number(customAmt) || 0);
              if (val >= 100) {
                handleTopUp(val, true);
              }
            }}
            className="flex gap-2"
          >
            <input
              type="number"
              min={100}
              step={50}
              value={customAmt}
              onChange={(e) => setCustomAmt(e.target.value)}
              placeholder="Custom top-up amount (PKR)"
              className="flex-1 px-3 py-2 text-xs font-mono bg-[#faf8f3] dark:bg-stone-800 border border-neutral-200 dark:border-stone-700 rounded-xl dark:text-stone-100"
            />
            <button
              type="submit"
              disabled={isToppingUp}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4d7c0f] hover:bg-[#3f6212] disabled:opacity-60 rounded-xl whitespace-nowrap"
            >
              {isToppingUp && (
                <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
              )}
              <span>{isToppingUp ? 'Adding...' : 'Top Up'}</span>
            </button>
          </form>

          <div>
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-stone-400 mb-1.5">
              Recent Ledger Activity
            </h3>
            <div className="divide-y divide-neutral-200 dark:divide-stone-800 max-h-56 overflow-y-auto">
              {transactions.map((txn) => (
                <div key={txn.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#faf8f3] dark:bg-stone-800 flex items-center justify-center shrink-0">
                      {txn.type === 'credit' ? (
                        <ArrowDownLeft className="w-4 h-4 text-[#4d7c0f] dark:text-lime-400" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 text-neutral-600 dark:text-stone-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-neutral-900 dark:text-stone-100 truncate">
                        {txn.label}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-stone-400">
                        {txn.date}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${
                      txn.type === 'credit'
                        ? 'text-[#4d7c0f] dark:text-lime-400'
                        : 'text-neutral-900 dark:text-stone-100'
                    }`}
                  >
                    {txn.type === 'credit' ? '+' : '-'}PKR {txn.amountPkr.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {onOpenFullWallet && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullWallet();
              }}
              className="w-full py-2 text-xs font-semibold text-[#3f6212] dark:text-[#bef264] bg-[#f4f8ee] dark:bg-[#22291d] border border-[#d6e4c3] dark:border-[#37462d] hover:border-[#4d7c0f] rounded-xl transition-colors"
            >
              Open Full Wallet &amp; Withdrawals Tab
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
