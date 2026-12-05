"use client";

import React, { useEffect, useState } from "react";
import { Download, Smartphone, Share, X, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/components/Providers";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice && !standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function triggerInstall(): Promise<"accepted" | "dismissed" | "ios" | "unsupported"> {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return choice.outcome;
    }
    if (isIos) return "ios";
    return "unsupported";
  }

  return {
    canPrompt: Boolean(deferredPrompt),
    isIos,
    isInstalled,
    triggerInstall,
  };
}

export function PwaInstallButton({ compact = false }: { compact?: boolean }) {
  const { locale } = useLocale();
  const { canPrompt, isIos, isInstalled, triggerInstall } = usePwaInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  if (isInstalled || installedNow) return null;
  if (!canPrompt && !isIos) return null;

  async function onClick() {
    const result = await triggerInstall();
    if (result === "accepted") {
      setInstalledNow(true);
    } else if (result === "ios") {
      setShowIosGuide(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 rounded-xl font-semibold transition shadow-sm ${
          compact
            ? "px-2.5 py-1.5 text-xs bg-brand-600 hover:bg-brand-700 text-white"
            : "w-full justify-center px-3 py-2 text-xs bg-gold-500 hover:bg-gold-600 text-brand-950"
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{locale === "bn" ? "অ্যাপ ইনস্টল" : "Install App"}</span>
      </button>

      {showIosGuide && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl border border-stone-200">
            <div className="civic-stripe h-1" />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-ink">
                      {locale === "bn" ? "মোবাইল অ্যাপ হিসেবে ইনস্টল করুন" : "Install NIRAT MPMS App"}
                    </h3>
                    <p className="text-xs text-ink-muted">iPhone / iPad (Safari)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-ink-muted space-y-2.5 bg-canvas p-3.5 rounded-xl border border-stone-200/80">
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    {locale === "bn" ? (
                      <>
                        নিচের <Share className="w-3.5 h-3.5 inline mx-0.5 text-brand-600" />{" "}
                        <strong>Share</strong> বাটনে ট্যাপ করুন
                      </>
                    ) : (
                      <>
                        Tap the <Share className="w-3.5 h-3.5 inline mx-0.5 text-brand-600" />{" "}
                        <strong>Share</strong> button in Safari
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    {locale === "bn"
                      ? 'নিচে স্ক্রল করে "Add to Home Screen" নির্বাচন করুন'
                      : 'Scroll down and tap "Add to Home Screen"'}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    {locale === "bn"
                      ? 'উপরে ডানে "Add" চাপুন — অ্যাপটি হোম স্ক্রিনে যুক্ত হবে'
                      : 'Tap "Add" — launch anytime like a native app'}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="btn-primary w-full"
              >
                <CheckCircle2 className="w-4 h-4" />
                {locale === "bn" ? "বুঝেছি" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PwaInstallBanner() {
  const { locale } = useLocale();
  const { canPrompt, isIos, isInstalled, triggerInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(true);
  const [iosTip, setIosTip] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("mpms_pwa_dismissed");
    setDismissed(saved === "1");
  }, []);

  if (isInstalled || dismissed || (!canPrompt && !isIos)) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    localStorage.setItem("mpms_pwa_dismissed", "1");
  }

  async function handleInstall() {
    const res = await triggerInstall();
    if (res === "ios") {
      setIosTip(true);
    } else if (res === "accepted") {
      setDismissed(true);
    }
  }

  return (
    <div className="mb-4 rounded-2xl bg-brand-900 text-white p-3.5 sm:p-4 shadow-md border border-brand-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5 text-gold-400" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold leading-tight">
            {locale === "bn"
              ? "NIRAT MPMS মোবাইল অ্যাপ ইনস্টল করুন"
              : "Install NIRAT MPMS Mobile App"}
          </p>
          <p className="text-xs text-brand-100/85 mt-0.5">
            {iosTip
              ? locale === "bn"
                ? 'Safari-এর Share বাটনে চাপুন → "Add to Home Screen"'
                : 'In Safari tap Share → "Add to Home Screen"'
              : locale === "bn"
              ? "দ্রুত রিপোর্ট এন্ট্রি ও অফলাইন অ্যাক্সেসের জন্য হোম স্ক্রিনে যুক্ত করুন।"
              : "One-tap access from your home screen for quick daily & weekly report entry."}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-brand-950 text-xs font-bold transition"
        >
          <Download className="w-3.5 h-3.5" />
          {locale === "bn" ? "ইনস্টল করুন" : "Install Now"}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="p-2 rounded-xl text-brand-200 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
