import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FolderKanban,
  Home,
  PlusCircle,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types/logistics';
import { computeTrackerFolderStats, type TrackerFolderId } from '../utils/trackerFolders';
import { KxExpressLogo, SidebarCargoIllustration } from './BrandFlags';

interface PrimaryNavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface FolderNavItem {
  folderId: TrackerFolderId;
  label: string;
  count: number;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

export function Sidebar() {
  const {
    activeNav,
    setActiveNav,
    activeTrackerFolder,
    openTrackerFolder,
    orders,
    t,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useApp();

  const [moreExpanded, setMoreExpanded] = useState(
    activeNav === 'trackerFolders' ||
      activeNav === 'customerOrders' ||
      activeNav === 'companyPayments' ||
      activeNav === 'users',
  );

  const folderStats = useMemo(() => computeTrackerFolderStats(orders), [orders]);

  // Exact 10 menu items in the requested order matching reference mockup
  const primaryMenuItems: PrimaryNavItem[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Home },
    { id: 'addShipment', label: t.nav.addShipment, icon: PlusCircle },
    { id: 'orders', label: t.nav.orders, icon: Truck },
    { id: 'customers', label: t.nav.customers, icon: Users },
    { id: 'tracking', label: t.nav.tracking, icon: Search },
    { id: 'payments', label: t.nav.payments, icon: CreditCard },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'import', label: t.nav.import, icon: Upload },
    { id: 'exportReports', label: t.nav.exportShort, icon: Download },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const folderItems: FolderNavItem[] = [
    {
      folderId: 'total',
      label: t.trackerFolders.folderTotal,
      count: folderStats.totalCount,
      icon: FolderKanban,
      accentClass: 'text-[#60A5FA]',
    },
    {
      folderId: 'delivered',
      label: t.trackerFolders.folderDelivered,
      count: folderStats.deliveredCount,
      icon: CheckCircle2,
      accentClass: 'text-[#4ADE80]',
    },
    {
      folderId: 'pending',
      label: t.trackerFolders.folderPending,
      count: folderStats.pendingCount,
      icon: Clock,
      accentClass: 'text-[#FBBF24]',
    },
    {
      folderId: 'returned',
      label: t.trackerFolders.folderReturned,
      count: folderStats.returnedCount,
      icon: RotateCcw,
      accentClass: 'text-[#F87171]',
    },
  ];

  const extraNavItems: PrimaryNavItem[] = [
    { id: 'customerOrders', label: t.nav.customerOrders, icon: ClipboardList },
    { id: 'companyPayments', label: t.nav.companyPayments, icon: Building2 },
    { id: 'users', label: t.nav.users, icon: ShieldCheck },
  ];

  const handleSelect = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  const handleSelectFolder = (folderId: TrackerFolderId) => {
    openTrackerFolder(folderId);
    setMobileMenuOpen(false);
  };

  const renderSidebarBody = (showMobileHeader: boolean) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#072053] via-[#082256] to-[#06183D] text-white select-none">
      {showMobileHeader && (
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
          <KxExpressLogo compact />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t.common.close}
            className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1" aria-label="Main Navigation">
        {primaryMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition-colors text-left ${
                isActive
                  ? 'bg-[#1677FF] text-white shadow-sm'
                  : 'text-blue-100/90 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-blue-200'}`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {/* Compact collapsible disclosure preserving 4 KX Folders & extra modules */}
        <div className="pt-2 mt-2 border-t border-white/10">
          <button
            type="button"
            aria-expanded={moreExpanded}
            onClick={() => setMoreExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[11.5px] font-bold text-[#93C5FD] hover:text-white hover:bg-white/8 transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              {moreExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{t.navGroups.moreFolders}</span>
            </span>
            <span className="text-[10.5px] font-mono-tabular px-1.5 py-0.5 rounded bg-white/10 text-blue-100 shrink-0">
              {folderStats.totalCount}
            </span>
          </button>

          {moreExpanded && (
            <div className="mt-1 space-y-0.5 pl-1">
              {folderItems.map((folder) => {
                const Icon = folder.icon;
                const isActive =
                  activeNav === 'trackerFolders' && activeTrackerFolder === folder.folderId;
                return (
                  <button
                    key={folder.folderId}
                    type="button"
                    onClick={() => handleSelectFolder(folder.folderId)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors text-left ${
                      isActive
                        ? 'bg-[#1677FF] text-white'
                        : 'text-blue-100/85 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : folder.accentClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{folder.label}</span>
                    </span>
                    <span
                      className={`text-[10.5px] font-mono-tabular font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-blue-200'
                      }`}
                    >
                      {folder.count}
                    </span>
                  </button>
                );
              })}

              {extraNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors text-left ${
                      isActive
                        ? 'bg-[#1677FF] text-white'
                        : 'text-blue-100/85 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0 text-blue-200" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Bottom Shipping Containers & Forklift Graphic matching mockup */}
      <SidebarCargoIllustration />
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 border-r border-[#0B2D70] no-print">
        <div className="sticky top-[68px] h-[calc(100vh-68px)]">{renderSidebarBody(false)}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
