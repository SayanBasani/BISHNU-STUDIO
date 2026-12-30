"use client";

import React from "react";
import { ShoppingBag, Zap, Check } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface MobileStickyOrderBarProps {
  totalAmount: number;
  calculating?: boolean;
  subtitle?: string;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  secondaryActive?: boolean;
  secondaryDisabled?: boolean;
  breakpoint?: "sm" | "lg";
}

/**
 * Sticky bottom conversion bar for mobile screens on product & custom service pages.
 */
export default function MobileStickyOrderBar({
  totalAmount,
  calculating = false,
  subtitle = "Taxes included",
  primaryLabel,
  onPrimary,
  primaryDisabled = false,
  secondaryLabel,
  onSecondary,
  secondaryActive = false,
  secondaryDisabled = false,
  breakpoint = "lg",
}: MobileStickyOrderBarProps) {
  const hideClass = breakpoint === "sm" ? "sm:hidden" : "lg:hidden";

  return (
    <div
      className={`${hideClass} fixed inset-x-0 bottom-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 py-3 shadow-[0_-8px_24px_-6px_rgba(15,23,42,0.12)] dark:shadow-[0_-8px_24px_-6px_rgba(0,0,0,0.45)]`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="min-w-0 shrink-0">
          <div
            className={`text-base font-extrabold text-slate-900 dark:text-white font-mono tabular-nums leading-tight transition-opacity ${
              calculating ? "opacity-60" : "opacity-100"
            }`}
          >
            {formatINR(totalAmount)}
          </div>
          <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
            {calculating ? "Updating quote..." : subtitle}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 justify-end">
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              disabled={secondaryDisabled}
              onClick={onSecondary}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border btn-press flex items-center justify-center gap-1.5 shrink-0 ${
                secondaryActive
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
              } disabled:opacity-50`}
            >
              {secondaryActive ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="whitespace-nowrap">{secondaryLabel}</span>
            </button>
          )}

          <button
            type="button"
            disabled={primaryDisabled}
            onClick={onPrimary}
            className="flex-1 max-w-[190px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm btn-press flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{primaryLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
