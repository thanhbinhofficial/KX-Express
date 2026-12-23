import {
  ArrowRight,
  Calculator,
  FileSpreadsheet,
  Globe,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types/logistics';

const KX_LOGO_SRC = '/assets/aistudio/photo_2026-12-23_10-47-59_f81ab371.jpg';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'vi', label: 'VI' },
  { code: 'km', label: 'ខ្មែរ' },
  { code: 'en', label: 'EN' },
];

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthScreen() {
  const { t, language, setLanguage, loginWithGoogle, enterDemoMode } = useApp();
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const highlights = [
    {
      icon: PackageCheck,
      title: t.login.feature1Title,
      desc: t.login.feature1Desc,
    },
    {
      icon: Calculator,
      title: t.login.feature2Title,
      desc: t.login.feature2Desc,
    },
    {
      icon: FileSpreadsheet,
      title: t.login.feature3Title,
      desc: t.login.feature3Desc,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] grid lg:grid-cols-12">
      {/* Left Brand & Operations Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-7 bg-gradient-to-br from-[#0F2952] via-[#163B82] to-[#1D4ED8] text-white relative overflow-hidden flex-col justify-between p-12 xl:p-14">
        {/* Clean Subtle Architectural Grid */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #BFDBFE 1px, transparent 1px), linear-gradient(to bottom, #BFDBFE 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
          aria-hidden="true"
        />
        {/* Warm Orange Accent Strip matching ARK KX logo */}
        <div
          className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#60A5FA] via-[#F97316] to-[#EA580C]"
          aria-hidden="true"
        />

        {/* Top Official Brand Lockup */}
        <div className="relative z-10 flex items-center gap-5">
          <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-lg ring-4 ring-white/15 shrink-0 overflow-hidden">
            <img
              src={KX_LOGO_SRC}
              alt="ARK KX Express Official Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-[#FDE68A] uppercase">
              FAST · RELIABLE · GLOBAL
            </div>
            <h1 className="text-xl xl:text-2xl font-bold tracking-wide text-white mt-0.5 leading-snug font-khmer-title">
              <span className="font-sans font-bold tracking-wide">KX EXPRESS</span>{' '}
              <span>{t.branchLocation}</span>
            </h1>
            <p className="text-xs xl:text-sm font-semibold text-blue-100 tracking-wide mt-0.5">
              {t.businessSubtitle}
            </p>
          </div>
        </div>

        {/* Center Headline & Feature Highlights */}
        <div className="relative z-10 my-auto py-8 max-w-xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD] mb-3">
            {t.login.routeLabel}
          </div>
          <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-snug text-white">
            {t.welcomeTitle}
          </h2>
          <p className="text-sm xl:text-base text-blue-100/90 mt-3 leading-relaxed">
            {t.welcomeDesc}
          </p>

          <div className="mt-8 space-y-3.5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-4 rounded-xl bg-white/[0.04] border border-white/10"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#F97316]/15 border border-[#F97316]/30 text-[#FB923C] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>{t.login.portalSubtitle}</span>
          <span className="font-mono-tabular text-slate-300">KRONG AREYKSAT · KH</span>
        </div>
      </aside>

      {/* Right Enterprise Sign-In Panel */}
      <main className="lg:col-span-5 flex flex-col justify-between min-h-screen bg-[#F8FAFC] lg:bg-white">
        {/* Top Bar with Language Selector */}
        <header className="px-6 py-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-11 h-11 rounded-xl border border-blue-200 bg-white p-1 shadow-xs overflow-hidden">
              <img
                src={KX_LOGO_SRC}
                alt="ARK KX Express Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="font-bold text-sm text-[#0F2952] leading-tight">{t.appName}</div>
              <div className="text-[11px] text-slate-500 leading-tight">{t.login.portalTitle}</div>
            </div>
          </div>

          <div className="hidden lg:block text-xs font-semibold text-slate-400 uppercase tracking-wider">
            {t.login.portalTitle}
          </div>

          <div
            className="inline-flex items-center bg-blue-50/70 rounded-lg p-1 border border-blue-200/80"
            role="group"
            aria-label="Language"
          >
            <Globe className="w-3.5 h-3.5 text-[#1D4ED8] ml-1.5 mr-1" aria-hidden="true" />
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                  language === item.code
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-slate-600 hover:text-[#0F2952]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Centered Login Card */}
        <div className="flex-1 flex items-center justify-center px-6 py-8">
          <div className="w-full max-w-md bg-white lg:bg-transparent border border-blue-100 lg:border-0 rounded-2xl p-7 sm:p-8 lg:p-4 shadow-sm lg:shadow-none">
            <div className="flex flex-col items-center text-center">
              <div className="w-28 h-28 rounded-2xl bg-white p-2 border border-blue-200 shadow-sm overflow-hidden">
                <img
                  src={KX_LOGO_SRC}
                  alt="ARK KX Express – Fast Reliable Global"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="mt-4 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                {t.branchName}
              </div>
              <h2 className="text-2xl font-bold text-[#0F2952] tracking-tight mt-1 leading-snug">
                {t.login.signInHeading}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-sm">
                {t.login.signInDesc}
              </p>
            </div>

            {authError && (
              <div className="mt-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626]">
                {authError}
              </div>
            )}

            <div className="mt-7 space-y-3">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={signingIn}
                className="w-full flex items-center justify-center gap-3 px-4 py-3.5 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
                  <GoogleMark />
                </span>
                <span>{signingIn ? t.common.loading : t.signInWithGoogle}</span>
              </button>

              <div className="relative py-2 flex items-center">
                <div className="flex-1 border-t border-slate-200" />
                <span className="px-3 text-xs text-slate-400">{t.login.orDivider}</span>
                <div className="flex-1 border-t border-slate-200" />
              </div>

              <button
                type="button"
                onClick={enterDemoMode}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-slate-50 text-[#0B192C] text-sm font-semibold rounded-xl border border-slate-300 transition-colors"
              >
                <span>{t.exploreDemo}</span>
                <ArrowRight className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-7 pt-5 border-t border-slate-200 space-y-2">
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#0F172A]">{t.login.securityNote}</div>
                  <div className="text-slate-500 mt-0.5">{t.login.rolesSummary}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Attribution */}
        <footer className="px-6 py-4 text-center text-xs text-slate-400 border-t border-slate-200/70">
          {t.appName} · {t.businessSubtitle}
        </footer>
      </main>
    </div>
  );
}
