import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FileDown,
  Lock,
  Search,
  Truck,
  Unlock,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { CustomerOrderGroup, MonthFilterState, Order } from '../types/logistics';
import {
  computeOrderPaymentSummary,
  createDefaultMonthFilter,
  filterOrdersByMonthFilter,
  formatUsd,
  getAvailableYears,
  groupOrdersByCustomer,
  isPendingGroup,
  roundUsd,
} from '../utils/logisticsMath';
import { ExportPreviewModal } from './ExportPreviewModal';
import { StatusBadge } from './StatusBadge';

type CustomerOrderCondition = 'ALL' | 'HAS_PENDING' | 'HAS_UNPAID' | 'HAS_RETURNED';
type CustomerOrderSort = 'MOST_ORDERS' | 'HIGHEST_AMOUNT' | 'LATEST' | 'NAME_ASC';

const MONTH_CODES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

export function CustomerOrdersView() {
  const {
    orders,
    customers,
    customerPayments,
    companyPayments,
    permissions,
    t,
    updateOrderStatusQuick,
    toggleOrderClosed,
  } = useApp();

  const [monthFilter, setMonthFilter] = useState<MonthFilterState>(createDefaultMonthFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [condition, setCondition] = useState<CustomerOrderCondition>('ALL');
  const [sortBy, setSortBy] = useState<CustomerOrderSort>('MOST_ORDERS');

  // Track explicitly toggled customer cards; when null, first 3 groups default to expanded
  const [expandedOverride, setExpandedOverride] = useState<Record<string, boolean>>({});
  const [allExpandedMode, setAllExpandedMode] = useState<'default' | 'all' | 'none'>('default');

  // Export modal state (either all filtered orders or a single customer's orders)
  const [exportTarget, setExportTarget] = useState<{
    orders: Order[];
    label: string;
  } | null>(null);

  const availableYears = useMemo(() => getAvailableYears(orders), [orders]);

  const monthFilteredOrders = useMemo(
    () => filterOrdersByMonthFilter(orders, monthFilter),
    [orders, monthFilter],
  );

  const allGroups = useMemo(
    () =>
      groupOrdersByCustomer(monthFilteredOrders, customers, customerPayments, companyPayments),
    [monthFilteredOrders, customers, customerPayments, companyPayments],
  );

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allGroups.filter((group) => {
      if (condition === 'HAS_PENDING' && group.pendingCount === 0) return false;
      if (condition === 'HAS_UNPAID' && group.customerRemaining <= 0.005) return false;
      if (condition === 'HAS_RETURNED' && group.returnedCount === 0) return false;

      if (!q) return true;
      const matchesHeader =
        group.customerName.toLowerCase().includes(q) ||
        group.phoneNumber.toLowerCase().includes(q) ||
        group.customerCode.toLowerCase().includes(q);
      if (matchesHeader) return true;

      return group.orders.some(
        (o) =>
          o.trackingNumber.toLowerCase().includes(q) ||
          o.orderCode.toLowerCase().includes(q) ||
          `#${o.no}` === q ||
          String(o.no) === q ||
          (o.warehouseNote || '').toLowerCase().includes(q),
      );
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'HIGHEST_AMOUNT':
        sorted.sort(
          (a, b) =>
            b.totalAmount - a.totalAmount ||
            b.totalOrders - a.totalOrders ||
            a.customerName.localeCompare(b.customerName),
        );
        break;
      case 'LATEST':
        sorted.sort(
          (a, b) =>
            b.latestOrderNo - a.latestOrderNo ||
            b.totalOrders - a.totalOrders ||
            a.customerName.localeCompare(b.customerName),
        );
        break;
      case 'NAME_ASC':
        sorted.sort((a, b) => a.customerName.localeCompare(b.customerName));
        break;
      case 'MOST_ORDERS':
      default:
        sorted.sort(
          (a, b) =>
            b.totalOrders - a.totalOrders ||
            b.totalAmount - a.totalAmount ||
            b.latestOrderNo - a.latestOrderNo ||
            a.customerName.localeCompare(b.customerName),
        );
        break;
    }
    return sorted;
  }, [allGroups, searchQuery, condition, sortBy]);

  const totals = useMemo(() => {
    let totalOrders = 0;
    let totalAmount = 0;
    let totalRemaining = 0;
    for (const g of filteredGroups) {
      totalOrders += g.totalOrders;
      totalAmount += g.totalAmount;
      totalRemaining += g.customerRemaining;
    }
    return {
      customerCount: filteredGroups.length,
      totalOrders,
      totalAmount: roundUsd(totalAmount),
      totalRemaining: roundUsd(totalRemaining),
    };
  }, [filteredGroups]);

  const allFilteredOrdersFlat = useMemo(
    () => filteredGroups.flatMap((g) => g.orders),
    [filteredGroups],
  );

  const isGroupExpanded = (groupKey: string, idx: number): boolean => {
    if (searchQuery.trim().length > 0) return true;
    if (groupKey in expandedOverride) return expandedOverride[groupKey];
    if (allExpandedMode === 'all') return true;
    if (allExpandedMode === 'none') return false;
    return idx < 3;
  };

  const toggleGroup = (groupKey: string, currentlyExpanded: boolean) => {
    setExpandedOverride((prev) => ({
      ...prev,
      [groupKey]: !currentlyExpanded,
    }));
  };

  const handleExpandAll = () => {
    setExpandedOverride({});
    setAllExpandedMode('all');
  };

  const handleCollapseAll = () => {
    setExpandedOverride({});
    setAllExpandedMode('none');
  };

  const handleMonthChange = (month: string) => {
    const nextYear =
      month !== 'ALL' && monthFilter.year === 'ALL'
        ? availableYears.includes('2026')
          ? '2026'
          : availableYears[0] || String(new Date().getFullYear())
        : monthFilter.year;
    setMonthFilter({
      ...monthFilter,
      mode: 'month_year',
      month,
      year: nextYear,
    });
  };

  const handleYearChange = (year: string) => {
    setMonthFilter({
      ...monthFilter,
      mode: 'month_year',
      year,
    });
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    condition !== 'ALL' ||
    monthFilter.month !== 'ALL' ||
    monthFilter.year !== 'ALL';

  const clearAllFilters = () => {
    setSearchQuery('');
    setCondition('ALL');
    setMonthFilter(createDefaultMonthFilter());
  };

  const openCustomerExport = (group: CustomerOrderGroup) => {
    const label = group.phoneNumber
      ? `${group.customerName} (${group.phoneNumber})`
      : group.customerName;
    setExportTarget({
      orders: group.orders,
      label,
    });
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
            {t.customerOrders.title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold text-[#0B192C]">
              {totals.customerCount} {t.customerOrders.customersUnit}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#0B192C]">
              {totals.totalOrders} {t.customerOrders.ordersUnit}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#2563EB]">{formatUsd(totals.totalAmount)}</span>
            {totals.totalRemaining > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#D97706] font-semibold">
                  {t.common.remaining}: {formatUsd(totals.totalRemaining)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center bg-white border border-slate-300 rounded-lg p-0.5"
            role="group"
            aria-label="Expand or collapse customer groups"
          >
            <button
              type="button"
              onClick={handleExpandAll}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                allExpandedMode === 'all' && Object.keys(expandedOverride).length === 0
                  ? 'bg-[#0B192C] text-white'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <ChevronsUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.customerOrders.expandAll}</span>
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                allExpandedMode === 'none' && Object.keys(expandedOverride).length === 0
                  ? 'bg-[#0B192C] text-white'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <ChevronsDownUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.customerOrders.collapseAll}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={allFilteredOrdersFlat.length === 0}
            onClick={() =>
              setExportTarget({
                orders: allFilteredOrdersFlat,
                label: t.customerOrders.title,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-[#0F172A] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span>{t.common.previewExport}</span>
          </button>
        </div>
      </div>

      {/* Single Compact Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.customerOrders.searchPlaceholder}
            aria-label={t.common.search}
            className="w-full pl-9 pr-8 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.orders.clearFilters}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label={t.orders.filterByMonth}
            value={monthFilter.month}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="ALL">{t.months.all}</option>
            {MONTH_CODES.map((code, idx) => (
              <option key={code} value={code}>
                {code} — {t.months.names[idx] || code}
              </option>
            ))}
          </select>

          <select
            aria-label={t.months.year}
            value={monthFilter.year}
            onChange={(e) => handleYearChange(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium font-mono-tabular border border-slate-300 rounded-lg bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="ALL">{t.months.allYears}</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            aria-label={t.orders.filterByStatus}
            value={condition}
            onChange={(e) => setCondition(e.target.value as CustomerOrderCondition)}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="ALL">{t.customerOrders.filterAll}</option>
            <option value="HAS_PENDING">{t.customerOrders.filterHasPending}</option>
            <option value="HAS_UNPAID">{t.customerOrders.filterHasUnpaid}</option>
            <option value="HAS_RETURNED">{t.customerOrders.filterHasReturned}</option>
          </select>

          <select
            aria-label="Sort customers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CustomerOrderSort)}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="MOST_ORDERS">{t.customerOrders.sortMostOrders}</option>
            <option value="HIGHEST_AMOUNT">{t.customerOrders.sortHighestAmount}</option>
            <option value="LATEST">{t.customerOrders.sortLatest}</option>
            <option value="NAME_ASC">{t.customerOrders.sortNameAsc}</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
            >
              {t.orders.clearFilters}
            </button>
          )}
        </div>
      </div>

      {/* Grouped Customer Order Blocks */}
      {filteredGroups.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-12 px-4 text-center text-sm text-slate-500">
          {t.common.noData}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredGroups.map((group, idx) => {
            const expanded = isGroupExpanded(group.key, idx);
            const q = searchQuery.trim().toLowerCase();

            return (
              <section
                key={group.key}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                {/* Customer Group Header Row */}
                <div className="px-3.5 py-2.5 bg-slate-50/75 hover:bg-slate-100/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggleGroup(group.key, expanded)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    <span className="text-slate-500 shrink-0" aria-hidden="true">
                      {expanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-bold text-sm text-[#0B192C] truncate">
                          {group.customerName}
                        </span>
                        {group.phoneNumber && (
                          <span className="text-xs font-mono-tabular text-slate-600 whitespace-nowrap">
                            {group.phoneNumber}
                          </span>
                        )}
                        <span className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap">
                          {group.customerCode}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 font-mono-tabular">
                        <span className="text-[#16A34A] font-medium">
                          {group.deliveredCount} {t.customers.deliveredOrders}
                        </span>
                        {group.pendingCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#D97706] font-semibold">
                              {group.pendingCount} {t.customers.pendingOrders}
                            </span>
                          </>
                        )}
                        {group.returnedCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#DC2626] font-semibold">
                              {group.returnedCount} {t.customers.returnedOrders}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Right KPI Metrics + Per-Customer Export */}
                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 pl-6 md:pl-0 shrink-0">
                    <div className="flex items-center gap-2.5 text-xs font-mono-tabular">
                      <span className="font-semibold text-[#0B192C] whitespace-nowrap">
                        {group.totalOrders} {t.customerOrders.ordersUnit}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-bold text-sm text-[#2563EB] whitespace-nowrap">
                        {formatUsd(group.totalAmount)}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      {group.customerRemaining > 0.005 ? (
                        <span className="font-semibold text-[#D97706] whitespace-nowrap">
                          {t.common.remaining} {formatUsd(group.customerRemaining)}
                        </span>
                      ) : (
                        <span className="font-semibold text-[#16A34A] whitespace-nowrap">
                          {t.common.paid}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openCustomerExport(group)}
                      aria-label={`${t.customerOrders.exportCustomerOrders} ${group.customerName}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-[#0B192C] bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>{t.customerOrders.exportCustomerOrders}</span>
                    </button>
                  </div>
                </div>

                {/* Expanded Inline Orders Table */}
                {expanded && (
                  <div className="border-t border-slate-200 overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50/50 text-[11px] text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2 pl-3.5 pr-2 font-semibold whitespace-nowrap">
                            {t.common.no}
                          </th>
                          <th className="py-2 px-2 font-semibold whitespace-nowrap">
                            {t.common.date}
                          </th>
                          <th className="py-2 px-2 font-semibold whitespace-nowrap">
                            {t.common.trackingNumber}
                          </th>
                          <th className="py-2 px-2 font-semibold text-right whitespace-nowrap">
                            {t.common.amountUsd}
                          </th>
                          <th className="py-2 px-2 font-semibold whitespace-nowrap">
                            {t.common.status}
                          </th>
                          <th className="py-2 px-2 font-semibold whitespace-nowrap">
                            {t.orders.closingColumn}
                          </th>
                          <th className="py-2 px-2 font-semibold text-right whitespace-nowrap">
                            {t.common.remaining}
                          </th>
                          {(permissions.canUpdateStatus || permissions.canEditFullOrder) && (
                            <th className="py-2 pl-2 pr-3.5 font-semibold text-right whitespace-nowrap">
                              {t.common.actions}
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {group.orders.map((order) => {
                          const pay = computeOrderPaymentSummary(
                            order,
                            customerPayments,
                            companyPayments,
                          );
                          const isLockedForUser = Boolean(order.isClosed && !permissions.isAdmin);
                          const canToggleLock = order.isClosed
                            ? permissions.isAdmin
                            : permissions.canEditFullOrder;
                          const highlightRow =
                            Boolean(q) &&
                            (order.trackingNumber.toLowerCase().includes(q) ||
                              String(order.no) === q ||
                              `#${order.no}` === q);

                          return (
                            <tr
                              key={order.id}
                              className={
                                highlightRow
                                  ? 'bg-blue-50/70'
                                  : order.isClosed
                                    ? 'bg-slate-50/40 hover:bg-slate-50'
                                    : 'hover:bg-slate-50/70'
                              }
                            >
                              <td className="py-2 pl-3.5 pr-2 font-mono-tabular font-semibold text-[#0F172A] whitespace-nowrap">
                                #{order.no}
                              </td>
                              <td className="py-2 px-2 font-mono-tabular text-slate-600 whitespace-nowrap">
                                {order.date}
                              </td>
                              <td className="py-2 px-2 font-mono-tabular text-slate-800 whitespace-nowrap">
                                {order.trackingNumber || <span className="text-slate-400">—</span>}
                                {order.warehouseNote && (
                                  <span className="ml-2 text-[11px] text-slate-400 font-sans">
                                    · {order.warehouseNote}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 font-mono-tabular text-right font-semibold text-[#0F172A] whitespace-nowrap">
                                {formatUsd(order.amountUsd)}
                              </td>
                              <td className="py-2 px-2 whitespace-nowrap">
                                <StatusBadge status={order.status} />
                              </td>
                              <td className="py-2 px-2 whitespace-nowrap">
                                {order.isClosed ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B192C]">
                                    <Lock
                                      className="w-3 h-3 text-[#F97316]"
                                      aria-hidden="true"
                                    />
                                    <span>{t.orders.closedLabel}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                    <Unlock
                                      className="w-3 h-3 text-slate-400"
                                      aria-hidden="true"
                                    />
                                    <span>{t.orders.openLabel}</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 font-mono-tabular text-right whitespace-nowrap">
                                {pay.isCustomerPaid ? (
                                  <span className="font-semibold text-[#16A34A]">
                                    {t.common.paid}
                                  </span>
                                ) : (
                                  <span className="font-semibold text-[#D97706]">
                                    {formatUsd(pay.customerRemaining)}
                                  </span>
                                )}
                              </td>
                              {(permissions.canUpdateStatus || permissions.canEditFullOrder) && (
                                <td className="py-2 pl-2 pr-3.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    {permissions.canUpdateStatus &&
                                      isPendingGroup(order.status) &&
                                      !isLockedForUser && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void updateOrderStatusQuick(order.id, 'Delivered')
                                          }
                                          aria-label={`${t.orders.actionDispatch} #${order.no}`}
                                          title={t.orders.actionDispatch}
                                          className="p-1 rounded-md text-[#16A34A] hover:bg-emerald-50"
                                        >
                                          <Truck className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    {canToggleLock && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void toggleOrderClosed(order.id, !order.isClosed)
                                        }
                                        aria-label={`${order.isClosed ? t.orders.actionReopenOrder : t.orders.actionCloseOrder} #${order.no}`}
                                        title={
                                          order.isClosed
                                            ? t.orders.actionReopenOrder
                                            : t.orders.actionCloseOrder
                                        }
                                        className={`p-1 rounded-md transition-colors ${
                                          order.isClosed
                                            ? 'text-[#F97316] hover:bg-orange-50'
                                            : 'text-slate-500 hover:bg-slate-100 hover:text-[#0B192C]'
                                        }`}
                                      >
                                        {order.isClosed ? (
                                          <Unlock className="w-3.5 h-3.5" />
                                        ) : (
                                          <Lock className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-slate-50/80 border-t border-slate-200 font-semibold text-[#0B192C]">
                        <tr>
                          <td colSpan={3} className="py-2 pl-3.5 pr-2">
                            {t.customerOrders.customerSubtotal} ({group.totalOrders})
                          </td>
                          <td className="py-2 px-2 font-mono-tabular text-right text-[#2563EB] whitespace-nowrap">
                            {formatUsd(group.totalAmount)}
                          </td>
                          <td colSpan={2} className="py-2 px-2 text-slate-500 font-normal">
                            {t.customers.totalPaid}:{' '}
                            <span className="font-mono-tabular font-semibold text-[#16A34A]">
                              {formatUsd(group.customerPaid)}
                            </span>
                          </td>
                          <td className="py-2 px-2 font-mono-tabular text-right whitespace-nowrap">
                            {group.customerRemaining > 0.005 ? (
                              <span className="text-[#D97706]">
                                {formatUsd(group.customerRemaining)}
                              </span>
                            ) : (
                              <span className="text-[#16A34A]">$0.00</span>
                            )}
                          </td>
                          {(permissions.canUpdateStatus || permissions.canEditFullOrder) && <td />}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Per-Customer or Filtered Export Preview Modal */}
      <ExportPreviewModal
        open={Boolean(exportTarget)}
        onClose={() => setExportTarget(null)}
        orders={exportTarget?.orders ?? []}
        reportPeriodLabel={exportTarget?.label}
      />
    </div>
  );
}
