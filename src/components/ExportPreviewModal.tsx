import { Download, FileSpreadsheet, FileText, Printer, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Order } from '../types/logistics';
import {
  exportOrdersToCsv,
  exportTemplateExcel,
  exportTemplatePdf,
} from '../utils/exportUtils';
import {
  computeMonthlySummaryReport,
  computePeriodSummary,
  formatUsd,
} from '../utils/logisticsMath';

interface ExportPreviewModalProps {
  open: boolean;
  onClose: () => void;
  orders: Order[];
  reportPeriodLabel?: string;
}

export function ExportPreviewModal({
  open,
  onClose,
  orders,
  reportPeriodLabel,
}: ExportPreviewModalProps) {
  const { customerPayments, companyPayments, language, t, showToast } = useApp();
  const [busyAction, setBusyAction] = useState<'excel' | 'pdf' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const sortedOrders = [...orders].sort((a, b) => a.no - b.no);
  const exportDate = new Date().toISOString().slice(0, 10);
  const summary = computePeriodSummary(sortedOrders);
  const monthlyReport = computeMonthlySummaryReport(sortedOrders);

  const handleExportExcel = async () => {
    setBusyAction('excel');
    setErrorMsg(null);
    try {
      await exportTemplateExcel({
        orders: sortedOrders,
        language,
        branchName: t.branchName,
        subtitle: t.businessSubtitle,
        periodLabel: reportPeriodLabel,
        fileName: `KX-Express-Krong-AreyKsat-${language}-${exportDate}.xlsx`,
      });
      showToast(`${t.common.exportExcel} — ${sortedOrders.length} ${t.orders.title.toLowerCase()}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.exportExcelFailed);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportPdf = async () => {
    setBusyAction('pdf');
    setErrorMsg(null);
    try {
      await exportTemplatePdf({
        orders: sortedOrders,
        language,
        branchName: t.branchName,
        subtitle: t.businessSubtitle,
        periodLabel: reportPeriodLabel,
        fileName: `KX-Express-Krong-AreyKsat-${language}-${exportDate}.pdf`,
      });
      showToast(`${t.common.exportPdf} — ${sortedOrders.length} ${t.orders.title.toLowerCase()}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.exportPdfFailed);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50 no-print">
          <div>
            <h3 className="font-bold text-sm text-[#0F172A]">{t.common.previewExport}</h3>
            <p className="text-xs text-slate-500">
              {summary.totalOrders} {t.orders.title.toLowerCase()} · {formatUsd(summary.totalAmount)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleExportExcel()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-semibold rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{busyAction === 'excel' ? t.common.loading : t.common.exportExcel}</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleExportPdf()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold rounded-lg"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{busyAction === 'pdf' ? t.common.loading : t.common.exportPdf}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportOrdersToCsv(
                  sortedOrders,
                  customerPayments,
                  companyPayments,
                  `KX-Express-Krong-AreyKsat-${exportDate}.csv`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-[#0F172A] text-xs font-semibold rounded-lg"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              <span>{t.common.exportCsv}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.printReport}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="px-5 py-2.5 bg-red-50 border-b border-red-200 text-xs text-[#DC2626] no-print">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-[#E2E8F0]">
          <div className="print-sheet mx-auto bg-white text-[#0F172A] border border-slate-300 max-w-[1080px] shadow-sm overflow-hidden rounded-lg">
            {/* Official Royal Blue Header */}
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
                  <h2 className="text-lg font-bold tracking-wide text-white font-khmer-title">
                    <span className="font-sans font-bold tracking-wide">KX EXPRESS</span>{' '}
                    <span>{t.branchLocation}</span>
                  </h2>
                  <p className="text-xs font-bold tracking-wide text-blue-100 mt-0.5">
                    {t.businessSubtitle}
                  </p>
                </div>
              </div>
              <div className="text-xs text-blue-100 sm:text-right font-mono-tabular">
                <div>
                  {t.reports.reportExportDate}: {exportDate}
                </div>
                {reportPeriodLabel && <div className="mt-0.5">{reportPeriodLabel}</div>}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* Part 1: Dashboard Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-lg bg-[#DCE6F1] border border-[#B8CCE4]">
                  <div className="text-[11px] font-bold text-[#1F4E78] uppercase">
                    {t.dashboard.totalOrders}
                  </div>
                  <div className="text-lg font-bold font-mono-tabular text-[#0B192C] mt-0.5">
                    {summary.totalOrders}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#DCE6F1] border border-[#B8CCE4]">
                  <div className="text-[11px] font-bold text-[#1F4E78] uppercase">
                    {t.dashboard.totalAmount}
                  </div>
                  <div className="text-lg font-bold font-mono-tabular text-[#1D4ED8] mt-0.5">
                    {formatUsd(summary.totalAmount)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#DCFCE7] border border-emerald-200">
                  <div className="text-[11px] font-bold text-[#15803D] uppercase">
                    {t.dashboard.delivered}
                  </div>
                  <div className="text-sm font-bold font-mono-tabular text-[#16A34A] mt-0.5">
                    {summary.deliveredQty} · {formatUsd(summary.deliveredAmount)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FEF3C7] border border-amber-200">
                  <div className="text-[11px] font-bold text-[#B45309] uppercase">
                    {t.dashboard.pending}
                  </div>
                  <div className="text-sm font-bold font-mono-tabular text-[#D97706] mt-0.5">
                    {summary.pendingQty} · {formatUsd(summary.pendingAmount)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FEE2E2] border border-red-200 col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-bold text-[#B91C1C] uppercase">
                    {t.dashboard.returned}
                  </div>
                  <div className="text-sm font-bold font-mono-tabular text-[#DC2626] mt-0.5">
                    {summary.returnedQty} · {formatUsd(summary.returnedAmount)}
                  </div>
                </div>
              </div>

              {/* Part 2: Order Details */}
              <div className="overflow-x-auto">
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
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-center">{t.common.no}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-center">{t.common.date}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold">{t.common.customerName}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-center">{t.common.phoneNumber}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-center">{t.common.trackingNumber}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-right">{t.common.amountUsd}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-center">{t.common.status}</th>
                      <th className="py-2 px-2 border border-[#2C6496] font-semibold text-center">{t.orders.closingColumn}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOrders.map((order, idx) => (
                      <tr
                        key={order.id}
                        className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                      >
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center">
                          {order.no}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center whitespace-nowrap">
                          {order.date}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-medium break-words">
                          {order.customerName}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center whitespace-nowrap">
                          {order.phoneNumber || '-'}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-center break-all">
                          {order.trackingNumber || '-'}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 font-mono-tabular text-right font-semibold whitespace-nowrap">
                          ${order.amountUsd.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 text-center break-words">
                          {t.statuses[order.status]}
                        </td>
                        <td className="py-1.5 px-2 border border-slate-200 text-center break-words">
                          {order.isClosed ? t.orders.closedPaidLabel : t.orders.openLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Part 3: Monthly Summary Report */}
              <div className="overflow-x-auto">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1F4E78] mb-2">
                  {t.reports.monthlySummaryTitle}
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1F4E78] text-white">
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold">{t.common.month}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.dashboard.totalOrders}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.reports.deliveredQty}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.reports.deliveredAmt}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.reports.pendingQty}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.reports.pendingAmt}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.reports.returnedQty}</th>
                      <th className="py-2 px-2.5 border border-[#2C6496] font-semibold text-right">{t.reports.returnedAmt}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyReport.rows.map((row) => (
                      <tr key={row.month}>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular font-semibold">
                          {row.month}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right">
                          {row.totalOrders}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right text-[#16A34A]">
                          {row.deliveredQty}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right text-[#16A34A]">
                          {formatUsd(row.deliveredAmount)}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right text-[#D97706]">
                          {row.pendingQty}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right text-[#D97706]">
                          {formatUsd(row.pendingAmount)}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right text-[#DC2626]">
                          {row.returnedQty}
                        </td>
                        <td className="py-1.5 px-2.5 border border-slate-200 font-mono-tabular text-right text-[#DC2626]">
                          {formatUsd(row.returnedAmount)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-[#DCE6F1] font-bold">
                      <td className="py-2 px-2.5 border border-[#B8CCE4]">{t.reports.totalLabel}</td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right">
                        {monthlyReport.totals.totalOrders}
                      </td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right text-[#15803D]">
                        {monthlyReport.totals.deliveredQty}
                      </td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right text-[#15803D]">
                        {formatUsd(monthlyReport.totals.deliveredAmount)}
                      </td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right text-[#B45309]">
                        {monthlyReport.totals.pendingQty}
                      </td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right text-[#B45309]">
                        {formatUsd(monthlyReport.totals.pendingAmount)}
                      </td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right text-[#B91C1C]">
                        {monthlyReport.totals.returnedQty}
                      </td>
                      <td className="py-2 px-2.5 border border-[#B8CCE4] font-mono-tabular text-right text-[#B91C1C]">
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
    </div>
  );
}
