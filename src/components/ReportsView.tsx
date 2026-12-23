import { FileDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  computeMonthlySummaryReport,
  computeReportMetricsFromOrders,
  createDefaultMonthFilter,
  filterOrdersByMonthFilter,
  formatUsd,
  getDateRangeForPreset,
} from '../utils/logisticsMath';
import { ExportPreviewModal } from './ExportPreviewModal';
import { getMonthFilterLabel, MonthFilterBar } from './MonthFilterBar';
import { StatusBadge } from './StatusBadge';

export function ReportsView() {
  const { orders, customerPayments, companyPayments, t } = useApp();
  const [monthFilter, setMonthFilter] = useState(createDefaultMonthFilter);
  const [previewOpen, setPreviewOpen] = useState(false);

  const filteredOrders = useMemo(
    () => filterOrdersByMonthFilter(orders, monthFilter),
    [orders, monthFilter],
  );

  const dateBounds = useMemo(() => {
    if (monthFilter.mode === 'preset') {
      return getDateRangeForPreset(
        monthFilter.preset,
        monthFilter.customStart,
        monthFilter.customEnd,
      );
    }
    if (monthFilter.year !== 'ALL' && monthFilter.month !== 'ALL') {
      const y = Number(monthFilter.year);
      const m = Number(monthFilter.month);
      const lastDay = new Date(y, m, 0).getDate();
      return {
        start: `${monthFilter.year}-${monthFilter.month}-01`,
        end: `${monthFilter.year}-${monthFilter.month}-${String(lastDay).padStart(2, '0')}`,
      };
    }
    if (monthFilter.year !== 'ALL') {
      return { start: `${monthFilter.year}-01-01`, end: `${monthFilter.year}-12-31` };
    }
    return { start: '1900-01-01', end: '2999-12-31' };
  }, [monthFilter]);

  const report = useMemo(
    () =>
      computeReportMetricsFromOrders(
        filteredOrders,
        customerPayments,
        companyPayments,
        dateBounds.start,
        dateBounds.end,
      ),
    [filteredOrders, customerPayments, companyPayments, dateBounds],
  );

  // Monthly Summary Report (Page 4 format): shows all months (or filtered by year if selected)
  const ordersForMonthlyTable = useMemo(() => {
    if (monthFilter.mode === 'month_year' && monthFilter.year !== 'ALL') {
      return orders.filter((o) => (o.date || '').startsWith(monthFilter.year));
    }
    return orders;
  }, [orders, monthFilter]);

  const monthlySummary = useMemo(
    () => computeMonthlySummaryReport(ordersForMonthlyTable),
    [ordersForMonthlyTable],
  );

  const periodLabel = getMonthFilterLabel(
    monthFilter,
    t.months.names,
    t.months.all,
    t.months.allYears,
    t.presets,
  );

  const metricRows = [
    { label: `1. ${t.dashboard.totalOrders}`, value: report.totalOrders.toLocaleString(), tone: 'text-[#0F172A]' },
    { label: `2. ${t.reports.deliveredQty}`, value: report.deliveredQuantity.toLocaleString(), tone: 'text-[#16A34A]' },
    { label: `3. ${t.reports.deliveredAmt}`, value: formatUsd(report.deliveredAmount), tone: 'text-[#16A34A]' },
    { label: `4. ${t.reports.pendingQty}`, value: report.pendingQuantity.toLocaleString(), tone: 'text-[#D97706]' },
    { label: `5. ${t.reports.pendingAmt}`, value: formatUsd(report.pendingAmount), tone: 'text-[#D97706]' },
    { label: `6. ${t.reports.returnedQty}`, value: report.returnedQuantity.toLocaleString(), tone: 'text-[#DC2626]' },
    { label: `7. ${t.reports.returnedAmt}`, value: formatUsd(report.returnedAmount), tone: 'text-[#DC2626]' },
    { label: `8. ${t.reports.totalShipmentAmt}`, value: formatUsd(report.totalShipmentAmount), tone: 'text-[#2563EB]' },
    { label: `9. ${t.reports.totalCustPayments}`, value: formatUsd(report.totalCustomerPayments), tone: 'text-[#16A34A]' },
    { label: `10. ${t.reports.totalCompPayments}`, value: formatUsd(report.totalCompanyPayments), tone: 'text-[#0B192C]' },
    { label: `11. ${t.reports.outstandingBal}`, value: formatUsd(report.outstandingBalance), tone: 'text-[#D97706]' },
  ];

  const handleSelectMonthRow = (monthKey: string) => {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return;
    setMonthFilter({
      ...monthFilter,
      mode: 'month_year',
      year: monthKey.slice(0, 4),
      month: monthKey.slice(5, 7),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.reports.title}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.reports.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.previewExport}</span>
        </button>
      </div>

      {/* Month & Year Filter Bar */}
      <MonthFilterBar
        orders={orders}
        filteredOrders={filteredOrders}
        value={monthFilter}
        onChange={setMonthFilter}
      />

      {/* Monthly Summary Report Table (Matches PDF Page 4 Format) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#0B192C] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold tracking-tight">{t.reports.monthlySummaryTitle}</h3>
            <p className="text-xs text-slate-300 mt-0.5">{t.reports.monthlySummarySubtitle}</p>
          </div>
          <span className="text-xs font-mono-tabular text-[#93C5FD]">
            {monthlySummary.rows.length} {t.common.month.toLowerCase()}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#1F4E78] text-xs text-white">
              <tr>
                <th className="py-3 px-4 font-semibold">{t.common.month}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.dashboard.totalOrders}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.reports.deliveredQty}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.reports.deliveredAmt}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.reports.pendingQty}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.reports.pendingAmt}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.reports.returnedQty}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.reports.returnedAmt}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlySummary.rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                monthlySummary.rows.map((row) => {
                  const isActiveMonth =
                    monthFilter.mode === 'month_year' &&
                    `${monthFilter.year}-${monthFilter.month}` === row.month;
                  return (
                    <tr
                      key={row.month}
                      onClick={() => handleSelectMonthRow(row.month)}
                      className={`cursor-pointer transition-colors ${
                        isActiveMonth ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono-tabular font-bold text-[#0B192C]">
                        {row.month}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold text-[#0F172A]">
                        {row.totalOrders}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#16A34A] font-medium">
                        {row.deliveredQty}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#16A34A] font-semibold">
                        {formatUsd(row.deliveredAmount)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#D97706] font-medium">
                        {row.pendingQty}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#D97706] font-semibold">
                        {formatUsd(row.pendingAmount)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#DC2626] font-medium">
                        {row.returnedQty}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#DC2626] font-semibold">
                        {formatUsd(row.returnedAmount)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[#DCE6F1] border-t-2 border-[#1F4E78] font-bold text-[#0B192C]">
                <td className="py-3 px-4">{t.reports.totalLabel}</td>
                <td className="py-3 px-4 font-mono-tabular text-right">
                  {monthlySummary.totals.totalOrders}
                </td>
                <td className="py-3 px-4 font-mono-tabular text-right text-[#15803D]">
                  {monthlySummary.totals.deliveredQty}
                </td>
                <td className="py-3 px-4 font-mono-tabular text-right text-[#15803D]">
                  {formatUsd(monthlySummary.totals.deliveredAmount)}
                </td>
                <td className="py-3 px-4 font-mono-tabular text-right text-[#B45309]">
                  {monthlySummary.totals.pendingQty}
                </td>
                <td className="py-3 px-4 font-mono-tabular text-right text-[#B45309]">
                  {formatUsd(monthlySummary.totals.pendingAmount)}
                </td>
                <td className="py-3 px-4 font-mono-tabular text-right text-[#B91C1C]">
                  {monthlySummary.totals.returnedQty}
                </td>
                <td className="py-3 px-4 font-mono-tabular text-right text-[#B91C1C]">
                  {formatUsd(monthlySummary.totals.returnedAmount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* 11 Live Period Report Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricRows.map((m) => (
          <div key={m.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500">{m.label}</div>
            <div className={`text-xl font-bold font-mono-tabular mt-1.5 ${m.tone}`}>
              {m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Period Shipments Preview Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.reports.reportSummary} — {periodLabel} ({filteredOrders.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{t.common.no}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.date}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.customerName}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.phoneNumber}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.trackingNumber}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.common.amountUsd}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                filteredOrders
                  .slice()
                  .sort((a, b) => b.no - a.no)
                  .map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-tabular font-semibold">{ord.no}</td>
                      <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap">{ord.date}</td>
                      <td className="py-2.5 px-4 font-medium">{ord.customerName}</td>
                      <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap text-slate-600">
                        {ord.phoneNumber || '-'}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular">{ord.trackingNumber}</td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold">
                        {formatUsd(ord.amountUsd)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={ord.status} />
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ExportPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        orders={filteredOrders}
        reportPeriodLabel={periodLabel}
      />
    </div>
  );
}
