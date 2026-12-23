import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_PDF_IMPORT_ROWS, SAMPLE_PDF_REVIEW_ROWS } from '../data/seedData';
import type { ImportReviewItem, OrderStatus, ParsedPdfRow } from '../types/logistics';
import { downloadExcelImportTemplate, parseExcelWorkbookBuffer } from '../utils/excelImport';
import {
  analyzeImportRows,
  formatUsd,
  normalizeImportedStatus,
  roundUsd,
  summarizeImportItems,
} from '../utils/logisticsMath';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Arrived',
  'Ready for Pickup',
  'Delivered',
  'Returned',
  'Cancelled',
];

function isSpreadsheetFile(name: string): boolean {
  return /\.(xlsx|xls|csv)$/i.test(name.trim());
}

export function ImportDataView() {
  const {
    orders,
    importBatches,
    nextOrderNo,
    permissions,
    t,
    setActiveNav,
    commitImportBatch,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workbookBufferRef = useRef<ArrayBuffer | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [reviewItems, setReviewItems] = useState<ImportReviewItem[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const summary = useMemo(() => {
    if (!reviewItems) return null;
    return summarizeImportItems(reviewItems, orders);
  }, [reviewItems, orders]);

  const processSelectedFile = async (file: File) => {
    setParseError(null);
    setSuccessMessage(null);
    setFileName(file.name);
    setSheetNames([]);
    setSelectedSheet('');
    workbookBufferRef.current = null;
    setParsing(true);

    try {
      if (isSpreadsheetFile(file.name)) {
        const buffer = await file.arrayBuffer();
        workbookBufferRef.current = buffer;
        const parsed = parseExcelWorkbookBuffer(buffer);
        setSheetNames(parsed.sheetNames);
        setSelectedSheet(parsed.selectedSheet);

        if (parsed.rows.length === 0) {
          setReviewItems(null);
          setParseError(t.importData.noRowsFound);
          return;
        }

        const analyzed = analyzeImportRows(parsed.rows, orders, nextOrderNo);
        setReviewItems(analyzed.items);
      } else {
        const base64Pdf = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read PDF file.'));
          reader.readAsDataURL(file);
        });

        const response = await fetch('/api/import/parse-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, base64Pdf }),
        });

        const data = (await response.json()) as { rows?: ParsedPdfRow[]; error?: string };
        if (!response.ok) {
          throw new Error(data.error || 'PDF parsing failed on server.');
        }

        if (!data.rows || data.rows.length === 0) {
          setReviewItems(null);
          setParseError(t.importData.noRowsFound);
          return;
        }

        const analyzed = analyzeImportRows(data.rows, orders, nextOrderNo);
        setReviewItems(analyzed.items);
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'File parsing failed.');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleSheetSwitch = (nextSheet: string) => {
    setSelectedSheet(nextSheet);
    if (!workbookBufferRef.current) return;
    setParseError(null);
    const parsed = parseExcelWorkbookBuffer(workbookBufferRef.current, nextSheet);
    if (parsed.rows.length === 0) {
      setReviewItems(null);
      setParseError(t.importData.noRowsFound);
      return;
    }
    const analyzed = analyzeImportRows(parsed.rows, orders, nextOrderNo);
    setReviewItems(analyzed.items);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleLoadSample = () => {
    setParseError(null);
    setSuccessMessage(null);
    setSheetNames([]);
    setSelectedSheet('');
    workbookBufferRef.current = null;
    setFileName('sample_areyksat_manifest.xlsx');
    const analyzed = analyzeImportRows(SAMPLE_PDF_REVIEW_ROWS, orders, nextOrderNo);
    setReviewItems(analyzed.items);
  };

  const handleLoadOfficialTracker = () => {
    setParseError(null);
    setSuccessMessage(null);
    setSheetNames([]);
    setSelectedSheet('');
    workbookBufferRef.current = null;
    setFileName('KX_Express.xlsx_-_Delivery_Tracker_53_Rows.xlsx');
    const analyzed = analyzeImportRows(OFFICIAL_PDF_IMPORT_ROWS, orders, nextOrderNo);
    setReviewItems(analyzed.items);
  };

  const updateRowField = (
    rowId: string,
    patch: Partial<Pick<ImportReviewItem, 'no' | 'amountUsd' | 'status' | 'classification'>>,
  ) => {
    if (!reviewItems) return;
    const existingNos = new Set(orders.map((o) => o.no));
    setReviewItems((prev) =>
      (prev ?? []).map((item) => {
        if (item.rowId !== rowId) return item;
        const updated = { ...item, ...patch };
        if (patch.classification === 'excluded') {
          return updated;
        }
        if (item.classification === 'needs_review' && patch.classification === undefined) {
          const validAmt =
            typeof updated.amountUsd === 'number' &&
            Number.isFinite(updated.amountUsd) &&
            updated.amountUsd >= 0;
          const validStatus = Boolean(normalizeImportedStatus(updated.status));
          const noConflict = updated.no !== null && existingNos.has(updated.no);
          if (
            validAmt &&
            validStatus &&
            !noConflict &&
            updated.customerName &&
            updated.date
          ) {
            updated.classification = 'ready';
            updated.issues = [];
            if (!updated.no) {
              updated.no = nextOrderNo + updated.sourceIndex - 1;
            }
          }
        }
        return updated;
      }),
    );
  };

  const handleConfirmImport = async () => {
    if (!summary || !permissions.canConfirmImport) return;
    if (summary.readyCount === 0) return;

    setCommitting(true);
    setParseError(null);
    try {
      await commitImportBatch(
        fileName || 'imported.xlsx',
        summary.items,
        summary.totalRowsRead,
        summary.duplicateCount,
        summary.reviewCount,
      );
      setSuccessMessage(
        `${t.importData.importSuccess} (+${summary.readyCount} · ${formatUsd(summary.readyTotalAmountUsd)})`,
      );
      setReviewItems(null);
      setFileName('');
      setSheetNames([]);
      setSelectedSheet('');
      workbookBufferRef.current = null;
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.importData.title}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.importData.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setActiveNav('orders')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-[#0B192C] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <span>{t.importData.viewAllOrders}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-[#16A34A] font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('orders')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <span>{t.importData.viewAllOrders}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {parseError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Drag & Drop Excel / PDF Upload Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`bg-white border-2 border-dashed rounded-xl p-6 transition-colors ${
          isDragging ? 'border-[#2563EB] bg-blue-50/40' : 'border-slate-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#0B192C] text-white flex items-center justify-center shrink-0">
              {fileName && isSpreadsheetFile(fileName) ? (
                <FileSpreadsheet className="w-6 h-6 text-[#4ADE80]" aria-hidden="true" />
              ) : (
                <FileUp className="w-6 h-6 text-[#FB923C]" aria-hidden="true" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">{t.importData.uploadPdf}</h3>
              <p className="text-xs text-slate-600 mt-1">{t.importData.dropHint}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{t.importData.uploadingHint}</p>
              {fileName && (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="text-xs font-mono-tabular font-semibold text-[#2563EB]">
                    {fileName}
                  </span>
                  {sheetNames.length > 1 && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <span className="font-medium">{t.importData.selectSheet}:</span>
                      <select
                        value={selectedSheet}
                        onChange={(e) => handleSheetSwitch(e.target.value)}
                        className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white text-[#0F172A] font-medium"
                      >
                        {sheetNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={downloadExcelImportTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
              <span>{t.importData.downloadTemplate}</span>
            </button>

            <button
              type="button"
              onClick={handleLoadOfficialTracker}
              className="px-3 py-2 bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              {t.importData.loadOfficialBtn}
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              {t.importData.loadSampleBtn}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              id="import-file-upload-input"
            />
            <label
              htmlFor="import-file-upload-input"
              className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{parsing ? t.importData.parsingPdf : t.importData.uploadPdf}</span>
            </label>
          </div>
        </div>
      </div>

      {/* Confirmation & Comparison Summary */}
      {summary && (
        <div className="space-y-5">
          {/* 5 Import Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.importData.totalRowsRead}</div>
              <div className="text-xl font-bold font-mono-tabular mt-1">
                {summary.totalRowsRead}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.importData.readyToImport}</div>
              <div className="text-xl font-bold font-mono-tabular text-[#16A34A] mt-1">
                {summary.readyCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.importData.duplicatesDetected}</div>
              <div className="text-xl font-bold font-mono-tabular text-[#DC2626] mt-1">
                {summary.duplicateCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{t.importData.needsReview}</div>
              <div className="text-xl font-bold font-mono-tabular text-[#D97706] mt-1">
                {summary.reviewCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 sm:col-span-1">
              <div className="text-xs text-slate-500">{t.importData.importTotalAmount}</div>
              <div className="text-xl font-bold font-mono-tabular text-[#2563EB] mt-1">
                {formatUsd(summary.readyTotalAmountUsd)}
              </div>
            </div>
          </div>

          {/* Before vs After Comparison */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-bold text-[#0F172A] mb-3">
              {t.importData.beforeAfterTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-semibold text-slate-500">
                  {t.importData.beforeImport}
                </div>
                <div className="flex justify-between">
                  <span>{t.importData.orderCount}:</span>
                  <span className="font-mono-tabular font-bold">
                    {summary.beforeStats.orderCount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.dashboard.totalAmount}:</span>
                  <span className="font-mono-tabular font-bold">
                    {formatUsd(summary.beforeStats.totalAmountUsd)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.importData.maxSequenceNo}:</span>
                  <span className="font-mono-tabular font-bold">
                    #{summary.beforeStats.maxOrderNo}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-blue-50/50 border border-blue-200 space-y-1.5">
                <div className="text-xs font-semibold text-[#2563EB]">
                  {t.importData.afterImport}
                </div>
                <div className="flex justify-between">
                  <span>{t.importData.orderCount}:</span>
                  <span className="font-mono-tabular font-bold text-[#0F172A]">
                    {summary.afterStats.orderCount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.dashboard.totalAmount}:</span>
                  <span className="font-mono-tabular font-bold text-[#2563EB]">
                    {formatUsd(summary.afterStats.totalAmountUsd)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.importData.maxSequenceNo}:</span>
                  <span className="font-mono-tabular font-bold text-[#0F172A]">
                    #{summary.afterStats.maxOrderNo}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Review Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">{t.common.no}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.date}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.customerName}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.phoneNumber}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.trackingNumber}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{t.common.amountUsd}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.status}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.notes}</th>
                    <th className="py-2.5 px-3 font-semibold">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.items.map((item) => {
                    const statusColor =
                      item.classification === 'ready'
                        ? 'text-[#16A34A]'
                        : item.classification === 'duplicate'
                          ? 'text-[#DC2626]'
                          : item.classification === 'needs_review'
                            ? 'text-[#D97706]'
                            : 'text-slate-400';

                    return (
                      <tr key={item.rowId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono-tabular">
                          {item.classification === 'needs_review' ? (
                            <input
                              type="number"
                              min="1"
                              value={item.no ?? ''}
                              aria-label={`Edit No for row ${item.sourceIndex}`}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Math.floor(Number(e.target.value));
                                updateRowField(item.rowId, { no: val });
                              }}
                              className="w-16 px-1.5 py-1 border border-amber-400 rounded bg-amber-50 font-mono-tabular"
                            />
                          ) : (
                            item.no ?? `#${item.sourceIndex}`
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular whitespace-nowrap">
                          {item.date || '-'}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#0F172A]">
                          {item.customerName || '-'}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular whitespace-nowrap">
                          {item.phoneNumber || '-'}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular">
                          <div>{item.trackingNumber || '-'}</div>
                          {item.issues.length > 0 && (
                            <div className="text-[11px] text-[#DC2626] mt-0.5">
                              {item.issues.join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {item.classification === 'needs_review' ? (
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.amountUsd ?? ''}
                              placeholder="USD"
                              aria-label={`Edit amount for row ${item.sourceIndex}`}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : roundUsd(Number(e.target.value));
                                updateRowField(item.rowId, { amountUsd: val });
                              }}
                              className="w-20 px-2 py-1 text-right border border-amber-400 rounded bg-amber-50 font-mono-tabular"
                            />
                          ) : item.amountUsd !== null ? (
                            formatUsd(item.amountUsd)
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {item.classification === 'needs_review' ? (
                            <select
                              value={item.status}
                              aria-label={`Edit status for row ${item.sourceIndex}`}
                              onChange={(e) =>
                                updateRowField(item.rowId, {
                                  status: e.target.value as OrderStatus,
                                })
                              }
                              className="px-2 py-1 border border-amber-400 rounded bg-amber-50"
                            >
                              <option value="">--</option>
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {t.statuses[st]}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span>{item.status ? t.statuses[item.status] : '-'}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{item.notes || '-'}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className={`font-semibold ${statusColor}`}>
                            {item.classification === 'ready'
                              ? t.importData.classificationReady
                              : item.classification === 'duplicate'
                                ? t.importData.classificationDuplicate
                                : item.classification === 'needs_review'
                                  ? t.importData.classificationReview
                                  : t.importData.classificationExcluded}
                          </span>
                          {item.classification !== 'excluded' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateRowField(item.rowId, { classification: 'excluded' })
                              }
                              className="ml-2 text-slate-400 hover:text-slate-700 underline"
                            >
                              Skip
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                <span>{t.importData.adminRequiredNote}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setReviewItems(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={!permissions.canConfirmImport || summary.readyCount === 0 || committing}
                  onClick={() => void handleConfirmImport()}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#16A34A] hover:bg-green-700 disabled:opacity-50 rounded-lg"
                >
                  {committing ? t.common.loading : t.importData.confirmImportBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.importData.historyTitle} ({importBatches.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">File</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.importData.totalRowsRead}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.importData.readyToImport}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.importData.duplicatesDetected}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.importData.needsReview}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.importData.importTotalAmount}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.date}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {importBatches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                importBatches.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4 font-medium text-[#0F172A]">{b.fileName}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right">{b.totalRowsRead}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right text-[#16A34A] font-semibold">
                      {b.importedCount}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right text-[#DC2626]">
                      {b.duplicateCount}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right text-[#D97706]">
                      {b.reviewCount}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold">
                      {formatUsd(b.totalAmountUsd)}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
                      {b.confirmedAt.slice(0, 16).replace('T', ' ')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
