"use client";

import { useCallback, useEffect, useState } from "react";
import { CPNS_QUOTES } from "@/lib/quotes";
import { RefreshCw, Sparkles } from "lucide-react";

const STORAGE_KEY = "cpns_last_quote_idx";

export default function QuoteBanner() {
  const [index, setIndex] = useState<number>(0);

  const pickNextQuote = useCallback(() => {
    if (CPNS_QUOTES.length <= 1) return;

    let lastIdx = -1;
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved !== null) lastIdx = Number(saved);
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }

    let nextIdx = Math.floor(Math.random() * CPNS_QUOTES.length);
    if (nextIdx === lastIdx) {
      nextIdx = (nextIdx + 1) % CPNS_QUOTES.length;
    }

    try {
      sessionStorage.setItem(STORAGE_KEY, String(nextIdx));
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }

    setIndex(nextIdx);
  }, []);

  useEffect(() => {
    pickNextQuote();
  }, [pickNextQuote]);

  const quote = CPNS_QUOTES[index] ?? CPNS_QUOTES[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:px-5 flex items-start sm:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug">
            &ldquo;{quote.text}&rdquo;
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            — {quote.author}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={pickNextQuote}
        title="Ganti quote"
        aria-label="Ganti quote"
        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );
}
