import { Archive, CheckCircle2, Download, Lock, RotateCcw, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { OFFICIAL_TRACKER_53_ROWS } from '../data/seedData';
import {
  computeDashboardMetrics,
  computeOrderPaymentSummary,
  computeWarehouseOperationsSummary,
  createDefaultMonthFilter,
  filterOrdersByMonthFilter,
  findMissingOfficialRows,
  formatUsd,
  roundUsd,
} from '../utils/logisticsMath';
import { getMonthFilterLabel, MonthFilterBar } from './MonthFilterBar';
import { StatusBadge } from './StatusBadge';

const PIE_COLORS = ['#16A34A', '#D97706', '#DC2626'];

export function DashboardView() {
  const {
    orders,
    customers,
    customerPayments,
    companyPayments,
    permissions,
    t,
    setActiveNav,
    syncOfficialTrackerOrders,
  } = useApp();
  const [monthFilter, setMonthFilter] = useState(createDefaultMonthFilter);
  const [syncingOfficial, setSyncingOfficial] = useState(false);

  const missingOfficialRows = useMemo(
    () => findMissingOfficialRows(orders, OFFICIAL_TRACKER_53_ROWS),
    [orders],
  );
  const missingOfficialTotalUsd = useMemo(
    () => roundUsd(missingOfficialRows.reduce((sum, r) => sum + r.amountUsd, 0)),
    [missingOfficialRows],
  );

  const handleSyncOfficial = async () => {
    setSyncingOfficial(true);
    try {
      await syncOfficialTrackerOrders();
    } finally {
      setSyncingOfficial(false);
    }
  };

  const filteredOrders = useMemo(
    () => filterOrdersByMonthFilter(orders, monthFilter),
    [orders, monthFilter],
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(filteredOrders, customers, customerPayments, companyPayments),
    [filteredOrders, customers, customerPayments, companyPayments],
  );

  const opsSummary = useMemo(
    () => computeWarehouseOperationsSummary(filteredOrders),
    [filteredOrders],
  );

  const recentOrders = useMemo(
    () => [...filteredOrders].sort((a, b) => b.no - a.no).slice(0, 6),
    [filteredOrders],
  );

  const periodLabel = getMonthFilterLabel(
    monthFilter,
    t.months.names,
    t.months.all,
    t.months.allYears,
    t.presets,
  );

  const primaryKpiCards = [
    {
      label: t.dashboard.totalOrders,
      value: metrics.totalOrders.toLocaleString(),
      sub: periodLabel,
      border: 'border-t-4 border-t-[#0B192C]',
      accent: 'text-[#0B192C]',
    },
    {
      label: t.dashboard.totalAmount,
      value: formatUsd(metrics.totalAmountUsd),
      sub: `${metrics.totalOrders} ${t.orders.title.toLowerCase()}`,
      border: 'border-t-4 border-t-[#2563EB]',
      accent: 'text-[#2563EB]',
    },
    {
      label: t.dashboard.delivered,
      value: metrics.deliveredCount.toLocaleString(),
      sub: formatUsd(metrics.deliveredAmount),
      border: 'border-t-4 border-t-[#16A34A]',
      accent: 'text-[#16A34A]',
    },
    {
      label: t.dashboard.pending,
      value: metrics.pendingCount.toLocaleString(),
      sub: formatUsd(metrics.pendingAmount),
      border: 'border-t-4 border-t-[#D97706]',
      accent: 'text-[#D97706]',
    },
    {
      label: t.dashboard.returned,
      value: metrics.returnedCount.toLocaleString(),
      sub: formatUsd(metrics.returnedAmount),
      border: 'border-t-4 border-t-[#DC2626]',
      accent: 'text-[#DC2626]',
    },
  ];

  const secondaryKpiCards = [
    {
      label: t.dashboard.paid,
      value: formatUsd(metrics.paidAmount),
      sub: `${metrics.paidCount} ${t.common.paid.toLowerCase()}`,
      accent: 'text-[#16A34A]',
    },
    {
      label: t.dashboard.unpaid,
      value: formatUsd(metrics.unpaidAmount),
      sub: `${metrics.unpaidCount} ${t.common.unpaid.toLowerCase()}`,
      accent: 'text-[#D97706]',
    },
    {
      label: t.dashboard.totalCustomers,
      value: metrics.totalCustomers.toLocaleString(),
      sub: `${t.dashboard.companyPaidLabel}: ${formatUsd(metrics.totalCompanyPaid)}`,
      accent: 'text-[#0B192C]',
    },
  ];

  const pieData = metrics.statusBreakdown.map((item) => ({
    name:
      item.status === 'Delivered'
        ? t.statuses.Delivered
        : item.status === 'Pending'
          ? t.statuses.Pending
          : t.statuses.Returned,
    value: item.count,
    amount: item.amount,
  }));

  return (
    <div className="space-y-4">
      {/* Official Blue Header Banner */}
      <div className="bg-gradient-to-r from-[#0F2D6B] via-[#1D4ED8] to-[#1E40AF] text-white rounded-xl px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-xl bg-white p-1.5 shadow-sm shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/photo_2026-12-23_10-47-59_f81ab371.jpg"
              alt="ARK KX Express Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold tracking-wide text-white leading-snug font-khmer-title">
              <span className="font-sans font-bold tracking-wide">KX EXPRESS</span>{' '}
              <span>{t.branchLocation}</span>
            </h2>
            <p className="text-xs sm:text-sm font-bold tracking-wide text-blue-100 mt-0.5 leading-snug">
              {t.businessSubtitle}
            </p>
            <p className="text-xs text-blue-100/85 mt-1 truncate">
              {t.dashboard.title} · {t.dashboard.subtitle}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveNav('exportReports')}
            className="px-3.5 py-2 bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            {t.nav.exportReports}
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('orders')}
            className="px-4 py-2 bg-white hover:bg-blue-50 text-[#1D4ED8] text-sm font-bold rounded-lg transition-colors whitespace-nowrap shadow-xs"
          >
            {t.orders.addNew}
          </button>
        </div>
      </div>

      {permissions.canConfirmImport && missingOfficialRows.length > 0 && (
        <div className="bg-orange-50/90 border border-orange-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#9A3412]">
            <Download className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">{t.orders.syncOfficialBanner}</span>
              <span className="ml-2 font-mono-tabular text-xs font-bold text-[#0B192C]">
                (+{missingOfficialRows.length} · {formatUsd(missingOfficialTotalUsd)})
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={syncingOfficial}
            onClick={() => void handleSyncOfficial()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{syncingOfficial ? t.common.loading : t.orders.syncOfficialBtn}</span>
          </button>
        </div>
      )}

      {/* Month & Year Filter Bar */}
      <MonthFilterBar
        orders={orders}
        filteredOrders={filteredOrders}
        value={monthFilter}
        onChange={setMonthFilter}
      />

      {/* Primary 5 Logistics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {primaryKpiCards.map((card) => (
          <div
            key={card.label}
            className={`bg-white border border-slate-200 ${card.border} rounded-xl p-4 flex flex-col justify-between shadow-xs`}
          >
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </div>
            <div className={`text-2xl font-bold mt-2 font-mono-tabular ${card.accent}`}>
              {card.value}
            </div>
            <div className="text-xs text-slate-500 mt-2 font-mono-tabular truncate">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Secondary 3 Payment & Customer KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {secondaryKpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">{card.label}</div>
              <div className={`text-xl font-bold mt-1 font-mono-tabular ${card.accent}`}>
                {card.value}
              </div>
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular text-right shrink-0">
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Warehouse Operations & Order Closing Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A]">{t.dashboard.warehouseOpsTitle}</h3>
          <button
            type="button"
            onClick={() => setActiveNav('orders')}
            className="text-xs font-semibold text-[#2563EB] hover:underline self-start sm:self-auto"
          >
            {t.nav.orders}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200/80">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#92400E]">
              <span>{t.dashboard.inWarehouse}</span>
              <Archive className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 font-mono-tabular">
              <span className="text-xl font-bold text-[#D97706]">{opsSummary.inWarehouseCount}</span>
              <span className="text-sm font-semibold text-[#92400E]">
                {formatUsd(opsSummary.inWarehouseAmount)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200/80">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#166534]">
              <span>{t.dashboard.dispatched}</span>
              <Truck className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 font-mono-tabular">
              <span className="text-xl font-bold text-[#16A34A]">{opsSummary.dispatchedCount}</span>
              <span className="text-sm font-semibold text-[#166534]">
                {formatUsd(opsSummary.dispatchedAmount)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-red-50/60 border border-red-200/80">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#991B1B]">
              <span>{t.dashboard.returnedBack}</span>
              <RotateCcw className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 font-mono-tabular">
              <span className="text-xl font-bold text-[#DC2626]">{opsSummary.returnedCount}</span>
              <span className="text-sm font-semibold text-[#991B1B]">
                {formatUsd(opsSummary.returnedAmount)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0B192C]">
              <span>{t.dashboard.closedOrders}</span>
              <Lock className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2 font-mono-tabular">
              <span className="text-xl font-bold text-[#0B192C]">
                {opsSummary.closedCount}
                <span className="text-xs font-medium text-slate-400">
                  /{opsSummary.totalValidCount}
                </span>
              </span>
              <span className="text-sm font-semibold text-[#0B192C]">
                {formatUsd(opsSummary.closedAmount)}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500 font-mono-tabular">
              {t.dashboard.openOrders}: {opsSummary.openCount} ({formatUsd(opsSummary.openAmount)})
            </div>
          </div>
        </div>
      </section>

      {/* Charts Row 1: Daily Orders + Monthly Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">{t.dashboard.ordersByDay}</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="orders" name={t.dashboard.totalOrders} fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">{t.dashboard.ordersByMonth}</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="orders" name={t.dashboard.totalOrders} fill="#0B192C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2: Monthly Amount USD + Status Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="bg-white border border-slate-200 rounded-xl p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">{t.dashboard.amountByMonth}</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val) => formatUsd(Number(val ?? 0))} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  name={t.dashboard.totalAmount}
                  stroke="#2563EB"
                  fill="#2563EB"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">{t.dashboard.statusRatio}</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 3: Revenue Over Time + Company Payment Settlement */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">
            {t.dashboard.revenueOverTime}
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val) => formatUsd(Number(val ?? 0))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  name={t.dashboard.totalAmount}
                  stroke="#0B192C"
                  fill="#0B192C"
                  fillOpacity={0.08}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="customerPaid"
                  name={t.dashboard.customerPaidLabel}
                  stroke="#16A34A"
                  fill="#16A34A"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F172A] mb-4">
            {t.dashboard.companyPaymentStats}
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val) => formatUsd(Number(val ?? 0))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="customerPaid"
                  name={t.dashboard.customerPaidLabel}
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="companyPaid"
                  name={t.dashboard.companyPaidLabel}
                  fill="#0B192C"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Shipments Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">{t.dashboard.recentShipments}</h3>
          <button
            type="button"
            onClick={() => setActiveNav('orders')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {t.nav.orders}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{t.common.no}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.date}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.customerName}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.trackingNumber}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.common.amountUsd}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.status}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.common.paid}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => {
                  const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-tabular text-slate-700">{order.no}</td>
                      <td className="py-2.5 px-4 font-mono-tabular text-slate-600 whitespace-nowrap">
                        {order.date}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#0F172A]">{order.customerName}</td>
                      <td className="py-2.5 px-4 font-mono-tabular text-slate-700">
                        {order.trackingNumber}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold text-[#0F172A]">
                        {formatUsd(order.amountUsd)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-slate-700">
                        {formatUsd(pay.customerPaid)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
