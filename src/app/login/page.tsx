"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Globe,
  ShieldCheck,
  Award,
  Smartphone,
  CheckCircle2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { PwaInstallButton } from "@/components/PwaInstallPrompt";
import { useLocale } from "@/components/Providers";

export default function LoginPage() {
  const router = useRouter();
  const { locale, setLocale } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);
    if (res?.error) {
      setError(
        locale === "bn"
          ? "ইমেইল বা পাসওয়ার্ড সঠিক নয়, অথবা অ্যাকাউন্টটি নিষ্ক্রিয় আছে।"
          : "Invalid email or password, or account is disabled."
      );
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      {/* Signature Bangladesh Civic 3-Tone Top Accent Bar */}
      <div className="civic-stripe h-1.5 w-full shrink-0" />

      {/* Top Utility Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="w-9 h-9" />
          <div>
            <p className="font-display font-extrabold text-sm sm:text-base text-brand-800 leading-tight">
              NIRAT MPMS
            </p>
            <p className="text-[11px] text-ink-subtle">
              {locale === "bn" ? "সবার আগে বাংলাদেশ" : "Sobar Age Bangladesh"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PwaInstallButton compact />
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "bn" : "en")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:border-brand-500 text-xs font-semibold text-ink transition shadow-sm"
          >
            <Globe className="w-3.5 h-3.5 text-brand-600" />
            {locale === "en" ? "বাংলা" : "English"}
          </button>
        </div>
      </header>

      {/* Main Centered Editorial Split Card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
        <div className="w-full max-w-5xl bg-white rounded-3xl border border-stone-200/90 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Heritage Civic Panel */}
          <section className="lg:col-span-5 civic-hero text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-gold-200">
                <span className="w-2 h-2 rounded-full bg-crimson-500" />
                {locale === "bn"
                  ? "জাতীয়তাবাদী গবেষণা, কার্যক্রম ও প্রযুক্তি"
                  : "Research • Analysis • Action • Tech"}
              </div>

              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
                  {locale === "bn"
                    ? "মেম্বার পারফরম্যান্স ও কেপিআই স্কোরিং পোর্টাল"
                    : "Member Performance & KPI Scoring Portal"}
                </h1>
                <p className="text-sm text-brand-100/90 leading-relaxed">
                  {locale === "bn"
                    ? "স্বচ্ছ, সুশৃঙ্খল ও তথ্যভিত্তিক সাংগঠনিক মূল্যায়ন ব্যবস্থা — দৈনিক, সাপ্তাহিক ও মাসিক কার্যক্রম সহজেই জমা দিন এবং রিয়েল-টাইমে অগ্রগতি দেখুন।"
                    : "A disciplined, transparent, data-driven performance platform. Submit daily, weekly, and monthly activities effortlessly and track your score in real time."}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Award className="w-4 h-4 text-gold-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {locale === "bn" ? "ডায়নামিক ১০০+ পয়েন্ট কেপিআই ইঞ্জিন" : "Dynamic 100+ Point KPI Engine"}
                  </p>
                  <p className="text-[11px] text-brand-100/80">
                    {locale === "bn"
                      ? "শৃঙ্খলা, অধ্যয়ন, জনসংযোগ, মিডিয়া ও সাংগঠনিক কাজের সমন্বিত মূল্যায়ন"
                      : "Structured tracking across discipline, study, outreach, media & teamwork"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-gold-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {locale === "bn" ? "ভূমিকাভিত্তিক অনুমোদন ও প্রমাণপত্র" : "Role-Verified Approvals & Proof"}
                  </p>
                  <p className="text-[11px] text-brand-100/80">
                    {locale === "bn"
                      ? "ডিরেক্টর, মডারেটর, কোষাধ্যক্ষ ও সংগঠক পর্যায়ে দ্রুত যাচাইকরণ"
                      : "Dedicated review workflows for Director, Moderator, Treasurer & Organizer"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Smartphone className="w-4 h-4 text-gold-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {locale === "bn" ? "মোবাইল অ্যাপ (PWA) সুবিধা" : "Installable Mobile App (PWA)"}
                  </p>
                  <p className="text-[11px] text-brand-100/80">
                    {locale === "bn"
                      ? "অ্যান্ড্রয়েড ও আইফোনের হোম স্ক্রিনে ইনস্টল করে সরাসরি ব্যবহার করুন"
                      : "Install directly to your Android or iPhone home screen for instant access"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right Sign-In Form */}
          <section className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-ink">
                  {locale === "bn" ? "পোর্টালে সাইন ইন করুন" : "Sign in to your account"}
                </h2>
                <p className="text-sm text-ink-muted mt-1">
                  {locale === "bn"
                    ? "আপনার নিবন্ধিত ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন"
                    : "Enter your registered email and password to continue"}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-crimson-50 border border-crimson-200 text-crimson-700 text-xs font-medium"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="civic-label">
                    {locale === "bn" ? "ইমেইল ঠিকানা" : "Email Address"}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="member@mpms.local"
                      className="civic-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="civic-label">
                    {locale === "bn" ? "পাসওয়ার্ড" : "Password"}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="civic-input pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-3 text-sm"
                >
                  <span>
                    {loading
                      ? locale === "bn"
                        ? "প্রবেশ করা হচ্ছে..."
                        : "Signing in..."
                      : locale === "bn"
                      ? "সাইন ইন করুন"
                      : "Sign In"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Quick Demo Account Switcher */}
              <div className="pt-5 border-t border-stone-200/80 space-y-2.5">
                <p className="text-xs font-bold text-ink-muted flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" />
                  {locale === "bn" ? "ডেমো অ্যাকাউন্ট (এক ক্লিকে পূরণ করুন):" : "Quick Demo Accounts (click to fill):"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => fillDemo("admin@mpms.local", "Admin@123!")}
                    className="px-3 py-2 rounded-xl border border-stone-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 text-left transition"
                  >
                    <span className="block text-xs font-bold text-brand-800">Admin</span>
                    <span className="block text-[10px] text-ink-subtle truncate">admin@mpms.local</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo("director@mpms.local", "Member@123!")}
                    className="px-3 py-2 rounded-xl border border-stone-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 text-left transition"
                  >
                    <span className="block text-xs font-bold text-crimson-700">Director</span>
                    <span className="block text-[10px] text-ink-subtle truncate">director@mpms.local</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo("member1@mpms.local", "Member@123!")}
                    className="px-3 py-2 rounded-xl border border-stone-200 bg-canvas hover:border-brand-500 hover:bg-brand-50 text-left transition"
                  >
                    <span className="block text-xs font-bold text-gold-700">Member</span>
                    <span className="block text-[10px] text-ink-subtle truncate">member1@mpms.local</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="text-center text-[11px] text-ink-subtle py-4 px-4">
        © {new Date().getFullYear()} NIRAT MPMS •{" "}
        {locale === "bn" ? "সবার আগে বাংলাদেশ" : "Sobar Age Bangladesh"}
      </footer>
    </div>
  );
}
