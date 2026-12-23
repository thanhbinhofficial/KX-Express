import {
  Bell,
  ChevronDown,
  CloudUpload,
  LogIn,
  LogOut,
  Menu,
  UserCircle2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types/logistics';
import { computeTrackerFolderStats } from '../utils/trackerFolders';
import {
  CambodiaFlagIcon,
  ChinaToCambodiaRouteGraphic,
  KxExpressLogo,
  UkFlagIcon,
  VietnamFlagIcon,
} from './BrandFlags';

const LANG_OPTIONS: {
  code: Language;
  label: string;
  ariaLabel: string;
  Flag: React.ComponentType<{ className?: string }>;
}[] = [
  { code: 'km', label: 'ខ្មែរ', ariaLabel: 'ភាសាខ្មែរ (Khmer)', Flag: CambodiaFlagIcon },
  { code: 'vi', label: 'Việt', ariaLabel: 'Tiếng Việt (Vietnamese)', Flag: VietnamFlagIcon },
  { code: 'en', label: 'EN', ariaLabel: 'English', Flag: UkFlagIcon },
];

export function TopBar() {
  const {
    orders,
    openTrackerFolder,
    setActiveNav,
    t,
    language,
    setLanguage,
    userProfile,
    isDemoMode,
    unsyncedLocalCount,
    syncLocalRecordsToCloud,
    showToast,
    logout,
    loginWithGoogle,
    setMobileMenuOpen,
  } = useApp();

  const [syncingCloud, setSyncingCloud] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const pendingCount = useMemo(
    () => computeTrackerFolderStats(orders).pendingCount,
    [orders],
  );

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSyncToCloud = async () => {
    setSyncingCloud(true);
    try {
      const count = await syncLocalRecordsToCloud();
      if (count > 0) {
        showToast(`${t.trackerFolders.syncSuccessToast} (+${count})`);
      }
      setProfileMenuOpen(false);
    } finally {
      setSyncingCloud(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 no-print shadow-md">
      {/* Main Full-Width Navy Brand Header matching reference mockup */}
      <div className="bg-gradient-to-r from-[#061A44] via-[#0B2D70] to-[#0D3788] text-white border-b border-white/10">
        <div className="min-h-[64px] lg:min-h-[68px] px-2.5 sm:px-4 lg:px-0 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left Logo Block (aligned above 240px Sidebar on Desktop) */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:w-60 lg:px-4 lg:border-r lg:border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveNav('addShipment')}
              aria-label="KX EXPRESS Home"
              className="flex items-center focus:outline-none rounded-lg hover:opacity-95 transition-opacity"
            >
              <KxExpressLogo className="h-8 sm:h-11 w-auto shrink-0" />
            </button>
          </div>

          {/* Center-Left Branch Title + China to Cambodia Flags */}
          <div className="flex-1 min-w-0 flex items-center justify-end md:justify-between gap-2 sm:gap-3 lg:px-4">
            <div className="hidden md:flex items-center min-w-0">
              <div className="min-w-0">
                <p className="text-sm lg:text-[17px] font-extrabold font-khmer-title tracking-tight text-white leading-snug truncate">
                  <span className="font-sans font-extrabold tracking-wide">KX EXPRESS</span>{' '}
                  <span>– {t.branchLocation}</span>
                </p>
                <p className="text-[11px] lg:text-xs font-medium text-[#BFDBFE] tracking-[0.03em] truncate">
                  {t.businessSubtitle}
                </p>
              </div>
              <ChinaToCambodiaRouteGraphic />
            </div>

            {/* Right Controls: 3-Language Flag Switcher + Pending Bell + User Menu */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Language Flag Switcher */}
              <div
                className="flex items-center bg-white rounded-lg p-0.5 shadow-xs border border-white/25 divide-x divide-slate-200"
                role="group"
                aria-label="Language switcher"
              >
                {LANG_OPTIONS.map((opt) => {
                  const Flag = opt.Flag;
                  const active = language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-label={opt.ariaLabel}
                      aria-pressed={active}
                      onClick={() => setLanguage(opt.code)}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-colors first:rounded-l-[6px] last:rounded-r-[6px] whitespace-nowrap ${
                        active
                          ? 'bg-[#DBEAFE] text-[#0B2252]'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Flag className="w-3.5 h-2.5 sm:w-5 sm:h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Pending Orders Shortcut Bell */}
              <button
                type="button"
                onClick={() => openTrackerFolder('pending')}
                title={`${t.addShipment.pendingOrdersTooltip} (${pendingCount})`}
                aria-label={`${t.addShipment.pendingOrdersTooltip} (${pendingCount})`}
                className="relative p-1.5 sm:p-2 rounded-lg text-blue-100 hover:text-white hover:bg-white/12 transition-colors shrink-0"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                {pendingCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] sm:min-w-[18px] h-[16px] sm:h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[9.5px] sm:text-[10px] font-mono-tabular font-extrabold flex items-center justify-center shadow-xs">
                    {pendingCount}
                  </span>
                )}
              </button>

              {/* Admin / Profile Dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={userProfile ? t.roles[userProfile.role] : t.roles.Admin}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-white text-xs font-bold transition-colors border border-white/15 shrink-0"
                >
                  <UserCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-100 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {userProfile ? t.roles[userProfile.role] : t.roles.Admin}
                  </span>
                  <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-200 shrink-0" aria-hidden="true" />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl bg-white text-slate-900 shadow-xl border border-slate-200 py-1.5 z-50"
                  >
                    {userProfile && (
                      <div className="px-3.5 py-2.5 border-b border-slate-100">
                        <p className="text-xs font-bold text-[#0B2252] truncate">
                          {userProfile.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {userProfile.email}
                        </p>
                        <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-[#EDF4FC] text-[#1D4ED8] text-[10px] font-bold">
                          {t.roles[userProfile.role]}
                        </span>
                      </div>
                    )}

                    {isDemoMode && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          void loginWithGoogle();
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 flex items-center gap-2"
                      >
                        <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.signInWithGoogle}</span>
                      </button>
                    )}

                    {!isDemoMode && unsyncedLocalCount > 0 && (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={syncingCloud}
                        onClick={() => void handleSyncToCloud()}
                        className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#15803D] hover:bg-green-50 flex items-center gap-2 disabled:opacity-60"
                      >
                        <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {syncingCloud
                            ? t.common.loading
                            : `${t.trackerFolders.syncNowBtn} (${unsyncedLocalCount})`}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void logout();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.signOut}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slim cloud-sync banner only when signed in with unsynced local records */}
      {!isDemoMode && unsyncedLocalCount > 0 && (
        <div className="bg-[#EFF6FF] border-b border-blue-200 text-[#1E3A8A] text-xs px-4 py-1.5 flex items-center justify-between gap-3">
          <span className="truncate font-medium">
            {unsyncedLocalCount} {t.trackerFolders.unsyncedCloudBanner}
          </span>
          <button
            type="button"
            disabled={syncingCloud}
            onClick={() => void handleSyncToCloud()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white font-semibold rounded-md whitespace-nowrap shrink-0"
          >
            <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{syncingCloud ? t.common.loading : t.trackerFolders.syncNowBtn}</span>
          </button>
        </div>
      )}
    </header>
  );
}
