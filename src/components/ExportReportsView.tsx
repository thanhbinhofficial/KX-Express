import { CheckCircle2, Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  exportOrdersToCsv,
  exportTemplateExcel,
  exportTemplatePdf,
} from '../utils/exportUtils';
import {
  computeMonthlySummaryReport,
  computePeriodSummary,
  createDefaultMonthFilter,
  filterOrdersByMonthFilter,
  formatUsd,
} from '../utils/logisticsMath';
import { getMonthFilterLabel, MonthFilterBar } from './MonthFilterBar';

export function ExportReportsView() {
  const { orders, customerPayments, companyPayments, language, t, showToast } = useApp();
  const [monthFilter, setMonthFilter] = useState(createDefaultMonthFilter);
  const [busyAction, setBusyAction] = useState<'excel' | 'pdf' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const filteredOrders = useMemo(
    () =>
      filterOrdersByMonthFilter(orders, monthFilter)
        .slice()
        .sort((a, b) => a.no - b.no),
    [orders, monthFilter],
  );

  const summary = useMemo(() => computePeriodSummary(filteredOrders), [filteredOrders]);
  const monthlyReport = useMemo(
    () => computeMonthlySummaryReport(filteredOrders),
    [filteredOrders],
  );

  const periodLabel = getMonthFilterLabel(
    monthFilter,
    t.months.names,
    t.months.all,
    t.months.allYears,
    t.presets,
  );

  const exportDate = new Date().toISOString().slice(0, 10);

  const handleExportExcel = async () => {
    setBusyAction('excel');
    setExportError(null);
    try {
      await exportTemplateExcel({
        orders: filteredOrders,
        language,
        branchName: t.branchName,
        subtitle: t.businessSubtitle,
        periodLabel,
        fileName: `KX-Express-Krong-AreyKsat-${language}-${exportDate}.xlsx`,
      });
      showToast(`${t.common.exportExcel} — ${filteredOrders.length} ${t.orders.title.toLowerCase()}`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : t.common.exportExcelFailed);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportPdf = async () => {
    setBusyAction('pdf');
    setExportError(null);
    try {
      await exportTemplatePdf({
        orders: filteredOrders,
        language,
        branchName: t.branchName,
        subtitle: t.businessSubtitle,
        periodLabel,
        fileName: `KX-Express-Krong-AreyKsat-${language}-${exportDate}.pdf`,
      });
      showToast(`${t.common.exportPdf} — ${filteredOrders.length} ${t.orders.title.toLowerCase()}`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : t.common.exportPdfFailed);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportCsv = () => {
    exportOrdersToCsv(
      filteredOrders,
      customerPayments,
      companyPayments,
      `KX-Express-Krong-AreyKsat-${exportDate}.csv`,
    );
    showToast(`${t.common.exportCsv} — ${filteredOrders.length} ${t.orders.title.toLowerCase()}`);
  };

  const statusTextStyle = (status: string) => {
    if (status === 'Delivered') return 'text-[#15803D] bg-[#DCFCE7]';
    if (status === 'Returned') return 'text-[#B91C1C] bg-[#FEE2E2]';
    if (status === 'Cancelled') return 'text-slate-600 bg-slate-100';
    return 'text-[#B45309] bg-[#FEF3C7]';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
            {t.reports.exportCenterTitle}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{t.reports.exportCenterSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleExportExcel()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>{busyAction === 'excel' ? t.common.loading : t.common.exportExcel}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>{busyAction === 'pdf' ? t.common.loading : t.common.exportPdf}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span>{t.common.exportCsv}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.printReport}</span>
          </button>
        </div>
      </div>

      {/* Format Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#16A34A] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#0F172A]">{t.common.exportExcel}</div>
            <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
              <span className="truncate">{t.reports.excelFormulaBadge}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#0F172A]">{t.common.exportPdf}</div>
            <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
              <span className="truncate">{t.reports.vectorPdfBadge}</span>
            </div>
          </div>
        </div>
      </div>

      {exportError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] no-print">
          {exportError}
        </div>
      )}

      {/* Month & Year Filter */}
      <div className="no-print">
        <MonthFilterBar
          orders={orders}
          filteredOrders={filteredOrders}
          value={monthFilter}
          onChange={setMonthFilter}
        />
      </div>

      {/* Live Official Template Preview (3 Parts matching PDF) */}
      <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm print-sheet">
        {/* Official Royal Blue Banner */}
        <div className="bg-gradient-to-r from-[#0F2D6B] via-[#1D4ED8] to-[#1E40AF] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-white p-1 shrink-0 overflow-hidden shadow-xs">
              <img
                src="/assets/aistudio/photo_2026-12-23_10-47-59_f81ab371.jpg"
                alt="ARK KX Express Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-wide text-white font-khmer-title">
                <span className="font-sans font-bold tracking-wide">KX EXPRESS</span>{' '}
                <span>{t.branchLocation}</span>
              </h3>
              <p className="text-xs font-bold text-blue-100 tracking-wide mt-0.5">
                {t.businessSubtitle}
              </p>
            </div>
          </div>
          <div className="text-xs text-blue-100 sm:text-right font-mono-tabular">
            <div>{periodLabel}</div>
            <div>
              {t.reports.reportExportDate}: {exportDate}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* PART 1: DASHBOARD SUMMARY */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1F4E78] mb-2.5">
              1. {t.dashboard.title} — {t.reports.reportSummary}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-lg bg-[#DCE6F1] border border-[#B8CCE4]">
                <div className="text-[11px] font-bold text-[#1F4E78] uppercase">
                  {t.dashboard.totalOrders}
                </div>
                <div className="text-lg font-bold font-mono-tabular text-[#0B192C] mt-1">
                  {summary.totalOrders.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#DCE6F1] border border-[#B8CCE4]">
                <div className="text-[11px] font-bold text-[#1F4E78] uppercase">
                  {t.dashboard.totalAmount}
                </div>
                <div className="text-lg font-bold font-mono-tabular text-[#1D4ED8] mt-1">
                  {formatUsd(summary.totalAmount)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#DCFCE7] border border-emerald-200">
                <div className="text-[11px] font-bold text-[#15803D] uppercase">
                  {t.dashboard.delivered}
                </div>
                <div className="text-base font-bold font-mono-tabular text-[#16A34A] mt-1">
                  {summary.deliveredQty} ({formatUsd(summary.deliveredAmount)})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#FEF3C7] border border-amber-200">
                <div className="text-[11px] font-bold text-[#B45309] uppercase">
                  {t.dashboard.pending}
                </div>
                <div className="text-base font-bold font-mono-tabular text-[#D97706] mt-1">
                  {summary.pendingQty} ({formatUsd(summary.pendingAmount)})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#FEE2E2] border border-red-200 col-span-2 sm:col-span-1">
                <div className="text-[11px] font-bold text-[#B91C1C] uppercase">
                  {t.dashboard.returned}
                </div>
                <div className="text-base font-bold font-mono-tabular text-[#DC2626] mt-1">
                  {summary.returnedQty} ({formatUsd(summary.returnedAmount)})
                </div>
              </div>
            </div>
          </div>

          {/* PART 2: ORDER DETAILS */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1F4E78] mb-2.5">
              2. {t.orders.title} ({filteredOrders.length})
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="print-table w-full text-xs text-left border-collapse table-fixed">
                <colgroup>
                  <col className="w-[5%]" />
                  <col className="w-[10%]" />
                  <col className="w-[17%]" />
                  <col className="w-[11%]" />
                  <col className="w-[17%]" />
                  <col className="w-[10%]" />
                  <col className="w-[13%]" />
                  <col className="w-[17%]" />
                </colgroup>
                <thead>
                  <tr className="bg-[#1F4E78] text-white">
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-center">{t.common.no}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-center">{t.common.date}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496]">{t.common.customerName}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-center">{t.common.phoneNumber}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-center">{t.common.trackingNumber}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-right">{t.common.amountUsd}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-center">{t.common.status}</th>
                    <th className="py-2 px-2 font-semibold border border-[#2C6496] text-center">{t.orders.closingColumn}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        {t.common.noData}
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((ord, idx) => (
                      <tr
                        key={ord.id}
                        className={idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'}
                      >
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular font-semibold text-center">
                          {ord.no}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center whitespace-nowrap">
                          {ord.date}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-medium text-[#0F172A] break-words">
                          {ord.customerName}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center whitespace-nowrap">
                          {ord.phoneNumber || '-'}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center break-all">
                          {ord.trackingNumber || '-'}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-right font-semibold whitespace-nowrap">
                          {formatUsd(ord.amountUsd)}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded font-semibold ${statusTextStyle(ord.status)}`}
                          >
                            {t.statuses[ord.status]}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 text-center text-slate-700 break-words">
                          {ord.isClosed ? t.orders.closedPaidLabel : t.orders.openLabel}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* PART 3: MONTHLY SUMMARY REPORT */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1F4E78] mb-2.5">
              3. {t.reports.monthlySummaryTitle}
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#1F4E78] text-white">
                    <th className="py-2 px-3 font-semibold border border-[#2C6496]">{t.common.month}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.dashboard.totalOrders}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.reports.deliveredQty}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.reports.deliveredAmt}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.reports.pendingQty}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.reports.pendingAmt}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.reports.returnedQty}</th>
                    <th className="py-2 px-3 font-semibold border border-[#2C6496] text-right">{t.reports.returnedAmt}</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyReport.rows.map((row, idx) => (
                    <tr key={row.month} className={idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'}>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular font-semibold text-[#0B192C]">
                        {row.month}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right font-semibold">
                        {row.totalOrders}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right text-[#16A34A]">
                        {row.deliveredQty}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right font-semibold text-[#16A34A]">
                        {formatUsd(row.deliveredAmount)}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right text-[#D97706]">
                        {row.pendingQty}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right font-semibold text-[#D97706]">
                        {formatUsd(row.pendingAmount)}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right text-[#DC2626]">
                        {row.returnedQty}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono-tabular text-right font-semibold text-[#DC2626]">
                        {formatUsd(row.returnedAmount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#DCE6F1] font-bold text-[#0B192C]">
                    <td className="py-2.5 px-3 border border-[#B8CCE4]">{t.reports.totalLabel}</td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right">
                      {monthlyReport.totals.totalOrders}
                    </td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right text-[#15803D]">
                      {monthlyReport.totals.deliveredQty}
                    </td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right text-[#15803D]">
                      {formatUsd(monthlyReport.totals.deliveredAmount)}
                    </td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right text-[#B45309]">
                      {monthlyReport.totals.pendingQty}
                    </td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right text-[#B45309]">
                      {formatUsd(monthlyReport.totals.pendingAmount)}
                    </td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right text-[#B91C1C]">
                      {monthlyReport.totals.returnedQty}
                    </td>
                    <td className="py-2.5 px-3 border border-[#B8CCE4] font-mono-tabular text-right text-[#B91C1C]">
                      {formatUsd(monthlyReport.totals.returnedAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
