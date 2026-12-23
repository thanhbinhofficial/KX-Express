import {
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  CloudCheck,
  FileDown,
  FolderOpen,
  HardDrive,
  Lock,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { MonthFilterState, OrderStatus } from '../types/logistics';
import {
  computeMonthlySummaryReport,
  computeOrderPaymentSummary,
  createDefaultMonthFilter,
  filterOrdersByMonthFilter,
  normalizePhone,
  parseAndSumAmountExpression,
  roundUsd,
} from '../utils/logisticsMath';
import { planSettleRemainingOrdersAsPaid } from '../utils/orderSettlement';
import {
  computeTrackerFolderStats,
  filterOrdersByTrackerFolder,
  formatTrackerDateDmy,
  formatTrackerUsd,
  getBilingualTrackerStatus,
  type TrackerFolderId,
} from '../utils/trackerFolders';
import { ExportPreviewModal } from './ExportPreviewModal';
import { getMonthFilterLabel, MonthFilterBar } from './MonthFilterBar';

type SheetStatusOption = 'Delivered' | 'Pending' | 'Returned';

function getStatusSelectClasses(status: OrderStatus): string {
  const mapped = getBilingualTrackerStatus(status).category;
  if (mapped === 'delivered') {
    return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0] hover:bg-[#BBF7D0]/80';
  }
  if (mapped === 'returned') {
    return 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA] hover:bg-[#FECACA]/80';
  }
  return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A] hover:bg-[#FDE68A]/80';
}

function toSheetStatusValue(status: OrderStatus): SheetStatusOption {
  if (status === 'Delivered') return 'Delivered';
  if (status === 'Returned') return 'Returned';
  return 'Pending';
}

export function TrackerFoldersView() {
  const {
    orders,
    customers,
    customerPayments,
    companyPayments,
    activeTrackerFolder,
    setActiveTrackerFolder,
    addOrder,
    updateOrderStatusQuick,
    settleRemainingOrdersAsPaid,
    permissions,
    isDemoMode,
    lastSavedAt,
    nextOrderNo,
    t,
    showToast,
  } = useApp();

  const [monthFilter, setMonthFilter] = useState<MonthFilterState>(createDefaultMonthFilter);
  const [showMonthBar, setShowMonthBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);

  // Quick inline new-customer order entry state
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [entryCustomer, setEntryCustomer] = useState('');
  const [entryPhone, setEntryPhone] = useState('');
  const [entryTracking, setEntryTracking] = useState('');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryStatus, setEntryStatus] = useState<SheetStatusOption>('Pending');
  const [entryError, setEntryError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [settlingAll, setSettlingAll] = useState(false);

  const settlementPlan = useMemo(
    () =>
      planSettleRemainingOrdersAsPaid({
        orders,
        customerPayments,
        actorName: 'Admin',
        actorUid: 'ui-preview',
        reopenClosedKeptOrders: permissions.isAdmin,
      }),
    [orders, customerPayments, permissions.isAdmin],
  );

  const pendingSettlementCount =
    settlementPlan.ordersToClose.length +
    (permissions.canManagePayments ? settlementPlan.paymentsToCreate.length : 0) +
    (permissions.isAdmin ? settlementPlan.ordersToReopenKept.length : 0);

  const handleSettleAll = async () => {
    setSettlingAll(true);
    try {
      await settleRemainingOrdersAsPaid();
    } finally {
      setSettlingAll(false);
    }
  };

  const monthFilteredOrders = useMemo(
    () => filterOrdersByMonthFilter(orders, monthFilter),
    [orders, monthFilter],
  );

  const folderStats = useMemo(
    () => computeTrackerFolderStats(monthFilteredOrders),
    [monthFilteredOrders],
  );

  const folderOrders = useMemo(
    () => filterOrdersByTrackerFolder(monthFilteredOrders, activeTrackerFolder),
    [monthFilteredOrders, activeTrackerFolder],
  );

  const displayedOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? folderOrders.filter((o) => {
          return (
            String(o.no).includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.phoneNumber.toLowerCase().includes(q) ||
            o.trackingNumber.toLowerCase().includes(q) ||
            formatTrackerDateDmy(o.date).toLowerCase().includes(q)
          );
        })
      : folderOrders;

    return [...filtered].sort((a, b) => (sortAsc ? a.no - b.no : b.no - a.no));
  }, [folderOrders, searchQuery, sortAsc]);

  const displayedTotalUsd = useMemo(
    () => roundUsd(displayedOrders.reduce((sum, o) => sum + o.amountUsd, 0)),
    [displayedOrders],
  );

  const monthlyReport = useMemo(
    () => computeMonthlySummaryReport(monthFilteredOrders),
    [monthFilteredOrders],
  );

  const periodLabel = useMemo(
    () =>
      getMonthFilterLabel(
        monthFilter,
        t.months.names,
        t.months.all,
        t.months.allYears,
        t.presets,
      ),
    [monthFilter, t],
  );

  const parsedEntryAmount = useMemo(
    () => parseAndSumAmountExpression(entryAmount),
    [entryAmount],
  );

  const handleCustomerNameChange = (value: string) => {
    setEntryCustomer(value);
    setEntryError(null);
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) return;
    const match = customers.find((c) => c.fullName.trim().toLowerCase() === trimmed);
    if (match && !entryPhone.trim()) {
      setEntryPhone(match.phoneNumber);
    }
  };

  const handlePhoneChange = (value: string) => {
    setEntryPhone(value);
    setEntryError(null);
    const norm = normalizePhone(value);
    if (norm.length < 6) return;
    const match = customers.find((c) => normalizePhone(c.phoneNumber) === norm);
    if (match && !entryCustomer.trim()) {
      setEntryCustomer(match.fullName);
    }
  };

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.canCreateOrder) return;

    const cleanName = entryCustomer.trim();
    const cleanPhone = entryPhone.trim();
    const cleanTracking = entryTracking.trim();
    const amountVal = entryAmount.trim() ? parsedEntryAmount.total : 0;

    if (!cleanName) {
      setEntryError(t.trackerFolders.customerNameRequired);
      return;
    }
    if (entryAmount.trim() && !parsedEntryAmount.valid) {
      setEntryError(t.trackerFolders.invalidAmount);
      return;
    }

    setSubmitting(true);
    setEntryError(null);
    try {
      const created = await addOrder({
        date: entryDate || new Date().toISOString().slice(0, 10),
        customerName: cleanName,
        phoneNumber: cleanPhone,
        trackingNumber: cleanTracking,
        amountUsd: roundUsd(amountVal),
        status: entryStatus,
      });

      setRecentlyAddedId(created.id);
      setEntryCustomer('');
      setEntryPhone('');
      setEntryTracking('');
      setEntryAmount('');

      // Ensure the user can immediately see their newly added order if current folder filters it out
      if (
        (activeTrackerFolder === 'delivered' && entryStatus !== 'Delivered') ||
        (activeTrackerFolder === 'pending' && entryStatus !== 'Pending') ||
        (activeTrackerFolder === 'returned' && entryStatus !== 'Returned')
      ) {
        setActiveTrackerFolder('total');
      }

      showToast(
        `${t.trackerFolders.savedNewCustomerToast} (#${created.no} · ${created.customerName} · ${formatTrackerUsd(created.amountUsd)})`,
      );
    } catch (err) {
      setEntryError(err instanceof Error ? err.message : 'Failed to save order');
    } finally {
      setSubmitting(false);
    }
  };

  const sheetStatusOptions: { value: SheetStatusOption; label: string }[] = [
    { value: 'Delivered', label: t.statuses.Delivered },
    { value: 'Pending', label: t.statuses.Pending },
    { value: 'Returned', label: t.statuses.Returned },
  ];

  const handleInlineStatusChange = async (orderId: string, nextStatus: SheetStatusOption) => {
    if (!permissions.canUpdateStatus) return;
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatusQuick(orderId, nextStatus);
      showToast(`${t.trackerFolders.statusSavedToast}: ${t.statuses[nextStatus]}`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const folderTabs: {
    id: TrackerFolderId;
    label: string;
    count: number;
    amount: number;
    activeStyle: string;
    badgeStyle: string;
  }[] = [
    {
      id: 'total',
      label: t.trackerFolders.folderTotal,
      count: folderStats.totalCount,
      amount: folderStats.totalAmount,
      activeStyle: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
      badgeStyle: 'bg-white/20 text-white',
    },
    {
      id: 'delivered',
      label: t.trackerFolders.folderDelivered,
      count: folderStats.deliveredCount,
      amount: folderStats.deliveredAmount,
      activeStyle: 'bg-[#15803D] text-white border-[#15803D]',
      badgeStyle: 'bg-white/20 text-white',
    },
    {
      id: 'pending',
      label: t.trackerFolders.folderPending,
      count: folderStats.pendingCount,
      amount: folderStats.pendingAmount,
      activeStyle: 'bg-[#B45309] text-white border-[#B45309]',
      badgeStyle: 'bg-white/20 text-white',
    },
    {
      id: 'returned',
      label: t.trackerFolders.folderReturned,
      count: folderStats.returnedCount,
      amount: folderStats.returnedAmount,
      activeStyle: 'bg-[#B91C1C] text-white border-[#B91C1C]',
      badgeStyle: 'bg-white/20 text-white',
    },
  ];

  const savedTimeText = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="space-y-4">
      {/* Compact Top Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[210px] max-w-sm">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.orders.searchPlaceholder}
              aria-label={t.common.search}
              className="w-full pl-9 pr-8 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2563EB]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.common.close}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMonthBar((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              showMonthBar
                ? 'bg-[#0B192C] text-white border-[#0B192C]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{periodLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setSortAsc((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{sortAsc ? t.orders.sortOriginal : t.orders.sortNewest}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium">
            {isDemoMode ? (
              <HardDrive className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
            ) : (
              <CloudCheck className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
            )}
            <span className="whitespace-nowrap">
              {isDemoMode ? t.trackerFolders.autoSavedLocal : t.trackerFolders.cloudSynced}
              {savedTimeText ? ` · ${savedTimeText}` : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.previewExport}</span>
          </button>
        </div>
      </div>

      {showMonthBar && (
        <MonthFilterBar
          orders={orders}
          filteredOrders={monthFilteredOrders}
          value={monthFilter}
          onChange={setMonthFilter}
        />
      )}

      {/* Main KX Express Official Spreadsheet Tracker Card */}
      <div className="bg-white border border-blue-200 rounded-xl overflow-hidden shadow-xs">
        {/* Royal Blue Header Banner with Crisp White Text & Official ARK KX EXPRESS Logo */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#0F2D6B] via-[#1D4ED8] to-[#1E40AF] text-white border-b border-blue-900/30">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 text-center sm:text-left">
            <div className="w-16 h-16 rounded-xl bg-white p-1.5 shadow-sm shrink-0 overflow-hidden">
              <img
                src="/assets/aistudio/photo_2026-12-23_10-47-59_f81ab371.jpg"
                alt="ARK KX Express Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="text-center">
              <h2 className="text-base sm:text-xl font-bold tracking-wide text-white leading-snug font-khmer-title">
                <span className="font-sans font-bold tracking-wide">KX EXPRESS</span>{' '}
                <span>{t.branchLocation}</span>
              </h2>
              <p className="text-sm sm:text-base font-bold tracking-wide text-blue-100 mt-0.5 leading-snug">
                {t.businessSubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* 4-Column Interactive Summary & Folder Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-blue-200 text-center">
          <button
            type="button"
            onClick={() => setActiveTrackerFolder('total')}
            className={`group text-center border-b lg:border-b-0 border-r border-blue-200 transition-colors ${
              activeTrackerFolder === 'total' ? 'ring-2 ring-inset ring-[#1D4ED8]' : 'hover:bg-blue-50/40'
            }`}
          >
            <div className="bg-[#DBEAFE] px-3 py-2 text-xs sm:text-[13px] font-bold font-khmer-title text-[#0F2952] border-b border-blue-200 truncate">
              {t.trackerFolders.folderTotal}
            </div>
            <div className="py-2.5 text-base sm:text-lg font-extrabold font-mono-tabular text-[#1D4ED8]">
              {folderStats.totalCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTrackerFolder('total')}
            className="text-center border-b lg:border-b-0 lg:border-r border-blue-200 hover:bg-blue-50/40 transition-colors"
          >
            <div className="bg-[#DBEAFE] px-3 py-2 text-xs sm:text-[13px] font-bold font-khmer-title text-[#0F2952] border-b border-blue-200 truncate">
              {t.dashboard.totalAmount}
            </div>
            <div className="py-2.5 text-base sm:text-lg font-extrabold font-mono-tabular text-[#1D4ED8]">
              {formatTrackerUsd(folderStats.totalAmount)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTrackerFolder('delivered')}
            className={`text-center border-r border-blue-200 transition-colors ${
              activeTrackerFolder === 'delivered'
                ? 'ring-2 ring-inset ring-[#15803D]'
                : 'hover:bg-blue-50/40'
            }`}
          >
            <div className="bg-[#DBEAFE] px-3 py-2 text-xs sm:text-[13px] font-bold font-khmer-title text-[#0F2952] border-b border-blue-200 truncate">
              {t.trackerFolders.folderDelivered}
            </div>
            <div className="py-2.5 text-base sm:text-lg font-extrabold font-mono-tabular text-[#15803D]">
              {folderStats.deliveredCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTrackerFolder('pending')}
            className={`text-center transition-colors ${
              activeTrackerFolder === 'pending'
                ? 'ring-2 ring-inset ring-[#B45309]'
                : 'hover:bg-blue-50/40'
            }`}
          >
            <div className="bg-[#DBEAFE] px-3 py-2 text-xs sm:text-[13px] font-bold font-khmer-title text-[#0F2952] border-b border-blue-200 truncate">
              {t.trackerFolders.folderPending}
            </div>
            <div className="py-2.5 text-base sm:text-lg font-extrabold font-mono-tabular text-[#B45309]">
              {folderStats.pendingCount}
            </div>
          </button>
        </div>

        {/* Dedicated Folder Tabs Bar (Total Orders, Delivered, Pending, Returned) */}
        <div className="px-3 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={t.trackerFolders.foldersAriaLabel}>
            {folderTabs.map((tab) => {
              const isActive = activeTrackerFolder === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTrackerFolder(tab.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                    isActive
                      ? tab.activeStyle
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono-tabular ${
                      isActive ? tab.badgeStyle : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count} · {formatTrackerUsd(tab.amount)}
                  </span>
                </button>
              );
            })}
          </div>

          {activeTrackerFolder === 'pending' && (
            <div className="text-[11px] font-medium text-[#92400E] whitespace-nowrap">
              {t.trackerFolders.pendingStatusTip}
            </div>
          )}
        </div>

        {/* Inline New Customer Order Entry Form (auto-saves immediately to system) */}
        {permissions.canCreateOrder && (
          <form
            onSubmit={(e) => void handleQuickAddSubmit(e)}
            className="px-3 sm:px-4 py-3 bg-[#F8FAFC] border-b border-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0B192C]">
                <Plus className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>
                  {t.trackerFolders.quickCustomerEntryTitle} (#{nextOrderNo})
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                {t.trackerFolders.quickCustomerEntryHint}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
              <div className="lg:col-span-2">
                <input
                  type="date"
                  aria-label={t.common.date}
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="lg:col-span-2">
                <input
                  type="text"
                  list="kx-tracker-customers-list"
                  aria-label={t.common.customerName}
                  placeholder={t.common.customerName}
                  value={entryCustomer}
                  onChange={(e) => handleCustomerNameChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                <datalist id="kx-tracker-customers-list">
                  {customers.map((c) => (
                    <option key={c.id} value={c.fullName}>
                      {c.phoneNumber}
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="lg:col-span-2">
                <input
                  type="text"
                  aria-label={t.common.phoneNumber}
                  placeholder={t.common.phoneNumber}
                  value={entryPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="lg:col-span-2">
                <input
                  type="text"
                  aria-label={t.common.trackingNumber}
                  placeholder={t.common.trackingNumber}
                  value={entryTracking}
                  onChange={(e) => setEntryTracking(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="lg:col-span-1">
                <input
                  type="text"
                  aria-label={t.common.amountUsd}
                  placeholder="$0.00"
                  value={entryAmount}
                  onChange={(e) => {
                    setEntryAmount(e.target.value);
                    setEntryError(null);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label={t.common.status}
                  value={entryStatus}
                  onChange={(e) => setEntryStatus(e.target.value as SheetStatusOption)}
                  className={`w-full px-2.5 py-1.5 text-xs font-semibold border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${getStatusSelectClasses(
                    entryStatus,
                  )}`}
                >
                  {sheetStatusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-white text-slate-900">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.save}</span>
                </button>
              </div>
            </div>

            {entryError && (
              <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{entryError}</p>
            )}
          </form>
        )}

        {permissions.canEditFullOrder &&
          permissions.canManagePayments &&
          pendingSettlementCount > 0 && (
            <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-900 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{t.orders.settleAllBanner}</span>
              </div>
              <button
                type="button"
                disabled={settlingAll}
                onClick={() => void handleSettleAll()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{settlingAll ? t.common.loading : t.orders.settleAllBtn}</span>
              </button>
            </div>
          )}

        {/* 7-Column Official KX Express Royal Blue Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#1E40AF] text-white text-center font-khmer-title">
                <th className="py-2.5 px-2.5 border border-[#2563EB] font-bold w-20 whitespace-nowrap">
                  {t.common.no}
                </th>
                <th className="py-2.5 px-3 border border-[#2563EB] font-bold w-28">
                  {t.common.date}
                </th>
                <th className="py-2.5 px-3 border border-[#2563EB] font-bold text-left min-w-[160px]">
                  {t.common.customerName}
                </th>
                <th className="py-2.5 px-3 border border-[#2563EB] font-bold min-w-[125px]">
                  {t.common.phoneNumber}
                </th>
                <th className="py-2.5 px-3 border border-[#2563EB] font-bold min-w-[160px]">
                  {t.common.trackingNumber}
                </th>
                <th className="py-2.5 px-3 border border-[#2563EB] font-bold w-28">
                  {t.common.amountUsd}
                </th>
                <th className="py-2.5 px-3 border border-[#2563EB] font-bold min-w-[185px]">
                  {t.common.status}
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-sm text-slate-500 border-b border-slate-200"
                  >
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                displayedOrders.map((order) => {
                  const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);
                  const isLocked = Boolean(order.isClosed && !permissions.isAdmin);
                  const canEditRowStatus = permissions.canUpdateStatus && !isLocked;
                  const isHighlighted = recentlyAddedId === order.id;
                  const sheetVal = toSheetStatusValue(order.status);
                  const isSettledPaid =
                    order.status === 'Delivered' && Boolean(order.isClosed) && pay.isCustomerPaid;

                  return (
                    <tr
                      key={order.id}
                      className={`transition-colors ${
                        isHighlighted
                          ? 'bg-[#EFF6FF]'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-2.5 border border-slate-200 text-center font-mono-tabular text-slate-800">
                        {order.no}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-center font-mono-tabular whitespace-nowrap text-slate-800">
                        {formatTrackerDateDmy(order.date)}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-medium text-[#0F172A]">
                        {order.customerName}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-center font-mono-tabular whitespace-nowrap text-slate-800">
                        {order.phoneNumber || '-'}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-center font-mono-tabular whitespace-nowrap text-slate-800">
                        {order.trackingNumber || '-'}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-center font-mono-tabular font-semibold whitespace-nowrap text-[#0F172A]">
                        {formatTrackerUsd(order.amountUsd)}
                      </td>
                      <td className="py-1.5 px-2.5 border border-slate-200 text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                          <select
                            aria-label={`${t.common.status} #${order.no}`}
                            disabled={!canEditRowStatus || updatingOrderId === order.id}
                            value={sheetVal}
                            onChange={(e) =>
                              void handleInlineStatusChange(
                                order.id,
                                e.target.value as SheetStatusOption,
                              )
                            }
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${getStatusSelectClasses(
                              order.status,
                            )}`}
                          >
                            {sheetStatusOptions.map((opt) => (
                              <option
                                key={opt.value}
                                value={opt.value}
                                className="bg-white text-slate-900"
                              >
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {isSettledPaid && (
                            <span
                              title={t.orders.closedPaidLabel}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                              <span>{t.common.paid}</span>
                            </span>
                          )}
                          {isLocked && (
                            <span title={t.orders.lockedHint}>
                              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Pale Blue Grand Total Row */}
              <tr className="bg-[#DBEAFE] font-bold text-[#0F2952]">
                <td
                  colSpan={5}
                  className="py-2.5 px-4 border border-blue-200 text-right text-xs sm:text-sm font-khmer-title tracking-wide"
                >
                  {t.trackerFolders.totalAmountRow}
                </td>
                <td className="py-2.5 px-3 border border-blue-200 text-center font-mono-tabular text-sm sm:text-base font-extrabold text-[#1D4ED8] whitespace-nowrap">
                  {formatTrackerUsd(displayedTotalUsd)}
                </td>
                <td className="py-2.5 px-3 border border-blue-200 text-center font-mono-tabular text-xs font-semibold text-[#0F2952] whitespace-nowrap">
                  {displayedOrders.length} {t.customerOrders.ordersUnit}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Monthly Summary Report Section */}
        <div className="p-3 sm:p-4 bg-white border-t border-blue-200">
          <div className="overflow-x-auto border border-blue-200 rounded-lg">
            <div className="bg-[#1E40AF] text-white text-center font-bold font-khmer-title text-xs sm:text-sm py-2.5 px-3">
              {t.trackerFolders.monthlySummaryBanner}
            </div>
            <table className="w-full text-xs sm:text-[13px] border-collapse text-center">
              <thead>
                <tr className="bg-[#DBEAFE] text-[#0F2952] font-bold font-khmer-title">
                  <th className="py-2 px-2.5 border border-blue-200">{t.common.month}</th>
                  <th className="py-2 px-2.5 border border-blue-200">{t.dashboard.totalOrders}</th>
                  <th className="py-2 px-2.5 border border-blue-200">{t.trackerFolders.monthlyDeliveredQty}</th>
                  <th className="py-2 px-2.5 border border-[#B8CCE4]">{t.trackerFolders.monthlyDeliveredAmt}</th>
                  <th className="py-2 px-2.5 border border-[#B8CCE4]">{t.trackerFolders.monthlyPendingQty}</th>
                  <th className="py-2 px-2.5 border border-[#B8CCE4]">{t.trackerFolders.monthlyPendingAmt}</th>
                  <th className="py-2 px-2.5 border border-[#B8CCE4]">{t.trackerFolders.monthlyReturnedQty}</th>
                </tr>
              </thead>
              <tbody>
                {monthlyReport.rows.map((row) => (
                  <tr key={row.month} className="bg-white hover:bg-slate-50">
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular font-semibold text-slate-900">
                      {row.month}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-slate-800">
                      {row.totalOrders}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-[#15803D] font-medium">
                      {row.deliveredQty}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-[#15803D] font-medium">
                      {formatTrackerUsd(row.deliveredAmount)}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-[#B45309] font-medium">
                      {row.pendingQty}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-[#B45309] font-medium">
                      {formatTrackerUsd(row.pendingAmount)}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-[#B91C1C] font-medium">
                      {row.returnedQty}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#DCE6F5] font-extrabold text-[#0F172A] border-t-2 border-[#2F547E]">
                  <td className="py-2 px-2.5 border border-[#B8CCE4]">{t.trackerFolders.monthlyTotalRow}</td>
                  <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular">
                    {monthlyReport.totals.totalOrders}
                  </td>
                  <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-[#15803D]">
                    {monthlyReport.totals.deliveredQty}
                  </td>
                  <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-[#15803D]">
                    {formatTrackerUsd(monthlyReport.totals.deliveredAmount)}
                  </td>
                  <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-[#B45309]">
                    {monthlyReport.totals.pendingQty}
                  </td>
                  <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-[#B45309]">
                    {formatTrackerUsd(monthlyReport.totals.pendingAmount)}
                  </td>
                  <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-[#B91C1C]">
                    {monthlyReport.totals.returnedQty}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ExportPreviewModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        orders={displayedOrders}
        reportPeriodLabel={`${periodLabel} · ${
          folderTabs.find((tab) => tab.id === activeTrackerFolder)?.label || ''
        }`}
      />
    </div>
  );
}
