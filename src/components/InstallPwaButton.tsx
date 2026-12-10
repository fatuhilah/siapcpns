"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPwaButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Cek apakah sudah dibuka dari pintasan aplikasi (standalone)
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);

    // Deteksi iPhone / iPad
    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));

    // Registrasi Service Worker sejak awal agar syarat PWA Android terpenuhi
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    });

    return () =>
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  // Sembunyikan tombol kalau user sudah membuka lewat aplikasi Home Screen
  if (isStandalone) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-300 hover:bg-[#6C5DD3] hover:text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
        title="Pasang aplikasi di layar utama HP"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="edu-card max-w-sm w-full p-5 space-y-3.5 relative">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#6C5DD3] text-white flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Pasang di Layar Utama HP
                </h3>
                <p className="text-[11px] text-slate-400">
                  Buka cepat layaknya aplikasi native
                </p>
              </div>
            </div>

            {isIos ? (
              <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  Ketuk tombol <b>Bagikan (Share)</b>{" "}
                  <Share className="w-3.5 h-3.5 inline text-[#6C5DD3]" /> di bar
                  bawah Safari.
                </li>
                <li>
                  Geser ke bawah lalu pilih{" "}
                  <b>
                    &ldquo;Tambah ke Layar Utama&rdquo; (Add to Home Screen)
                  </b>
                  .
                </li>
                <li>
                  Ketuk <b>Tambah (Add)</b> di pojok kanan atas.
                </li>
              </ol>
            ) : (
              <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  Ketuk ikon <b>titik tiga (⋮)</b> di pojok kanan atas browser
                  Chrome.
                </li>
                <li>
                  Pilih menu <b>&ldquo;Instal aplikasi&rdquo;</b> atau{" "}
                  <b>&ldquo;Tambahkan ke layar utama&rdquo;</b>.
                </li>
                <li>
                  Konfirmasi <b>Instal</b> dan tunggu ikon muncul di menu HP.
                </li>
              </ol>
            )}
          </div>
        </div>
      )}
    </>
  );
}
