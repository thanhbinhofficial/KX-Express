import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import type { Language, Order, OrderStatus } from '../src/types/logistics';
import {
  computeMonthlySummaryReport,
  computePeriodSummary,
  computeWarehouseOperationsSummary,
  roundUsd,
  safeNumber,
} from '../src/utils/logisticsMath';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const KX_LOGO_CANDIDATES = [
  path.join('public', 'assets', 'aistudio', 'photo_2026-12-23_10-47-59_f81ab371.jpg'),
  path.join('public', 'assets', 'aistudio', 'photo_2026-12-14_21-21-03_6e938a1d.jpg'),
];

export interface ExportPayload {
  orders: Order[];
  language?: Language;
  branchName?: string;
  subtitle?: string;
  periodLabel?: string;
}

export interface ExportLocaleStrings {
  lang: Language;
  defaultBranchName: string;
  defaultSubtitle: string;
  exportDateLabel: string;
  periodLabel: string;
  sheetTrackerName: string;
  sheetMonthlyName: string;
  kpiTotalOrders: string;
  kpiTotalAmount: string;
  kpiDelivered: string;
  kpiWarehouse: string;
  kpiReturned: string;
  kpiClosed: string;
  colNo: string;
  colDate: string;
  colMonthYear: string;
  colCustomerName: string;
  colPhone: string;
  colTracking: string;
  colAmount: string;
  colStatus: string;
  colClosing: string;
  statuses: Record<OrderStatus, string>;
  closedLabel: string;
  openLabel: string;
  closedMatchToken: string;
  totalAmountBanner: string;
  ordersUnit: string;
  closedUnit: string;
  monthlyBanner: string;
  monthlyColMonth: string;
  monthlyColTotalOrders: string;
  monthlyColDeliveredQty: string;
  monthlyColDeliveredAmt: string;
  monthlyColWarehouseQty: string;
  monthlyColWarehouseAmt: string;
  monthlyColReturnedQty: string;
  monthlyColReturnedAmt: string;
  monthlyColTotalAmt: string;
  monthlyTotalLabel: string;
  noRecordsText: string;
  noMonthlyText: string;
}

const EXPORT_LOCALES: Record<Language, ExportLocaleStrings> = {
  km: {
    lang: 'km',
    defaultBranchName: 'KX EXPRESS – សាខាក្រុងអរិយក្សត្រ',
    defaultSubtitle: 'សេវាទទួលដឹកជញ្ជូនទំនិញពីចិនមកកម្ពុជា',
    exportDateLabel: 'កាលបរិច្ឆេទនាំចេញ',
    periodLabel: 'រយៈពេល',
    sheetTrackerName: 'បញ្ជីដឹកជញ្ជូន',
    sheetMonthlyName: 'សរុបប្រចាំខែ',
    kpiTotalOrders: 'សរុបការកុម្ម៉ង់',
    kpiTotalAmount: 'សរុបទឹកប្រាក់ ($)',
    kpiDelivered: 'បានប្រគល់',
    kpiWarehouse: 'នៅសល់ / ឃ្លាំង',
    kpiReturned: 'បង្វិលសងវិញ',
    kpiClosed: 'បានបិទ · បង់ប្រាក់',
    colNo: 'លេខរៀង',
    colDate: 'កាលបរិច្ឆេទ',
    colMonthYear: 'ខែ/ឆ្នាំ',
    colCustomerName: 'ឈ្មោះអតិថិជន',
    colPhone: 'លេខទូរស័ព្ទ',
    colTracking: 'លេខកូដបញ្ញើ',
    colAmount: 'ចំនួនទឹកប្រាក់ ($)',
    colStatus: 'ស្ថានភាព',
    colClosing: 'ការបិទបញ្ជី',
    statuses: {
      Delivered: 'បានប្រគល់',
      Pending: 'កំពុងរង់ចាំ',
      Arrived: 'មកដល់ឃ្លាំង',
      'Ready for Pickup': 'រង់ចាំមកទទួល',
      Returned: 'បង្វិលសងវិញ',
      Cancelled: 'បានលុបចោល',
    },
    closedLabel: 'បានបិទ · បានបង់ប្រាក់',
    openLabel: 'កំពុងបើក',
    closedMatchToken: 'បានបិទ',
    totalAmountBanner: 'សរុបទាំងអស់',
    ordersUnit: 'ការបញ្ជាទិញ',
    closedUnit: 'បានបិទ',
    monthlyBanner: 'របាយការណ៍សរុបប្រចាំខែ (តាមខែ និងឆ្នាំ)',
    monthlyColMonth: 'ខែ/ឆ្នាំ',
    monthlyColTotalOrders: 'សរុបការកុម្ម៉ង់',
    monthlyColDeliveredQty: 'បានប្រគល់ (ចំនួន)',
    monthlyColDeliveredAmt: 'បានប្រគល់ ($)',
    monthlyColWarehouseQty: 'នៅសល់ (ចំនួន)',
    monthlyColWarehouseAmt: 'នៅសល់ ($)',
    monthlyColReturnedQty: 'បង្វិលសងវិញ (ចំនួន)',
    monthlyColReturnedAmt: 'បង្វិលសងវិញ ($)',
    monthlyColTotalAmt: 'សរុប ($)',
    monthlyTotalLabel: 'សរុប',
    noRecordsText: 'មិនមានទិន្នន័យការបញ្ជាទិញក្នុងរយៈពេលនេះទេ។',
    noMonthlyText: 'មិនមានទិន្នន័យសរុបប្រចាំខែទេ។',
  },
  vi: {
    lang: 'vi',
    defaultBranchName: 'KX EXPRESS – CHI NHÁNH KRONG AREYKSAT',
    defaultSubtitle: 'NHẬN HÀNG VẬN CHUYỂN TỪ TRUNG QUỐC VỀ CAMPUCHIA',
    exportDateLabel: 'Ngày xuất báo cáo',
    periodLabel: 'Kỳ báo cáo',
    sheetTrackerName: 'Danh sách đơn hàng',
    sheetMonthlyName: 'Tổng hợp theo tháng',
    kpiTotalOrders: 'Tổng số đơn',
    kpiTotalAmount: 'Tổng số tiền ($)',
    kpiDelivered: 'Đã giao',
    kpiWarehouse: 'Đang chờ / Kho',
    kpiReturned: 'Trả hàng',
    kpiClosed: 'Đã chốt · Đã thanh toán',
    colNo: 'STT',
    colDate: 'Ngày',
    colMonthYear: 'Tháng/Năm',
    colCustomerName: 'Tên khách hàng',
    colPhone: 'Số điện thoại',
    colTracking: 'Mã vận đơn',
    colAmount: 'Số tiền ($)',
    colStatus: 'Trạng thái',
    colClosing: 'Chốt đơn',
    statuses: {
      Delivered: 'Đã giao',
      Pending: 'Đang chờ',
      Arrived: 'Đã đến kho',
      'Ready for Pickup': 'Chờ nhận hàng',
      Returned: 'Trả hàng',
      Cancelled: 'Đã hủy',
    },
    closedLabel: 'Đã chốt · Đã thanh toán',
    openLabel: 'Đang mở',
    closedMatchToken: 'Đã chốt',
    totalAmountBanner: 'TỔNG CỘNG TIỀN HÀNG',
    ordersUnit: 'đơn',
    closedUnit: 'đã chốt',
    monthlyBanner: 'BÁO CÁO TỔNG HỢP THEO THÁNG / NĂM',
    monthlyColMonth: 'Tháng/Năm',
    monthlyColTotalOrders: 'Tổng đơn',
    monthlyColDeliveredQty: 'Đã giao (SL)',
    monthlyColDeliveredAmt: 'Đã giao ($)',
    monthlyColWarehouseQty: 'Đang chờ (SL)',
    monthlyColWarehouseAmt: 'Đang chờ ($)',
    monthlyColReturnedQty: 'Trả hàng (SL)',
    monthlyColReturnedAmt: 'Trả hàng ($)',
    monthlyColTotalAmt: 'Tổng tiền ($)',
    monthlyTotalLabel: 'TỔNG CỘNG',
    noRecordsText: 'Không có đơn hàng nào trong khoảng thời gian đã chọn.',
    noMonthlyText: 'Không có dữ liệu tổng hợp theo tháng.',
  },
  en: {
    lang: 'en',
    defaultBranchName: 'KX EXPRESS – KRONG AREYKSAT BRANCH',
    defaultSubtitle: 'CHINA SHIPMENT RECEIVING TO CAMPUCHEA',
    exportDateLabel: 'Export Date',
    periodLabel: 'Period',
    sheetTrackerName: 'Delivery Tracker',
    sheetMonthlyName: 'Monthly Summary',
    kpiTotalOrders: 'Total Orders',
    kpiTotalAmount: 'Total Amount ($)',
    kpiDelivered: 'Delivered',
    kpiWarehouse: 'Pending / Warehouse',
    kpiReturned: 'Returned',
    kpiClosed: 'Closed · Paid',
    colNo: 'No.',
    colDate: 'Date',
    colMonthYear: 'Month-Year',
    colCustomerName: 'Customer Name',
    colPhone: 'Phone Number',
    colTracking: 'Tracking No.',
    colAmount: 'Amount ($)',
    colStatus: 'Status',
    colClosing: 'Closing',
    statuses: {
      Delivered: 'Delivered',
      Pending: 'Pending',
      Arrived: 'Arrived',
      'Ready for Pickup': 'Ready for Pickup',
      Returned: 'Returned',
      Cancelled: 'Cancelled',
    },
    closedLabel: 'Closed · Paid',
    openLabel: 'Open',
    closedMatchToken: 'Closed',
    totalAmountBanner: 'TOTAL AMOUNT',
    ordersUnit: 'orders',
    closedUnit: 'closed',
    monthlyBanner: 'MONTHLY SUMMARY REPORT (BY MONTH & YEAR)',
    monthlyColMonth: 'Month-Year',
    monthlyColTotalOrders: 'Total Orders',
    monthlyColDeliveredQty: 'Delivered (Qty)',
    monthlyColDeliveredAmt: 'Delivered ($)',
    monthlyColWarehouseQty: 'Pending (Qty)',
    monthlyColWarehouseAmt: 'Pending ($)',
    monthlyColReturnedQty: 'Returned (Qty)',
    monthlyColReturnedAmt: 'Returned ($)',
    monthlyColTotalAmt: 'Total ($)',
    monthlyTotalLabel: 'TOTAL',
    noRecordsText: 'No shipment records found in the selected period.',
    noMonthlyText: 'No monthly summary rows available.',
  },
};

export function normalizeExportLanguage(lang?: string): Language {
  if (lang === 'vi' || lang === 'en' || lang === 'km') return lang;
  return 'km';
}

export function getExportLocale(lang?: string): ExportLocaleStrings {
  return EXPORT_LOCALES[normalizeExportLanguage(lang)];
}

function hasKhmerChars(text: string): boolean {
  return /[\u1780-\u17FF]/.test(text);
}

function escapeExcelCriteria(value: string): string {
  return value.replace(/"/g, '""');
}

function extractYearMonth(dateStr: string): string {
  const trimmed = (dateStr || '').trim();
  return /^\d{4}-\d{2}/.test(trimmed) ? trimmed.slice(0, 7) : '';
}

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveFontPath(fileName: string): string {
  const localPath = path.join(PROJECT_ROOT, 'fonts', fileName);
  if (fs.existsSync(localPath)) return localPath;
  const sysPath = path.join('/usr/share/fonts/truetype/noto', fileName);
  if (fs.existsSync(sysPath)) return sysPath;
  return localPath;
}

function resolveLogoPath(): string | null {
  for (const rel of KX_LOGO_CANDIDATES) {
    const fullPath = path.join(PROJECT_ROOT, rel);
    if (fs.existsSync(fullPath)) return fullPath;
  }
  return null;
}

function loadLogoDataUri(): string | null {
  const logoPath = resolveLogoPath();
  if (!logoPath) return null;
  try {
    const buf = fs.readFileSync(logoPath);
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

function findChromiumBinary(): string | null {
  const candidates = [
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

function computeExcelRowHeight(texts: { text: string; colWidth: number }[], isKhmer: boolean): number {
  let maxLines = 1;
  for (const item of texts) {
    const clean = String(item.text || '');
    if (!clean) continue;
    const effectiveWidth = Math.max(8, item.colWidth - 3);
    const lines = clean
      .split('\n')
      .reduce((acc, line) => acc + Math.max(1, Math.ceil(line.length / effectiveWidth)), 0);
    if (lines > maxLines) maxLines = lines;
  }
  const baseLineHeight = isKhmer ? 20 : 16;
  const minHeight = isKhmer ? 26 : 23;
  return Math.max(minHeight, maxLines * baseLineHeight + 8);
}

/**
 * Generates an Excel (.xlsx) workbook matching the official KX Express Krong AreyKsat
 * template with live localized Excel formulas (zero #REF! / #VALUE!), Khmer OS Muol Light /
 * Khmer OS Battambang for Khmer, Arial for Vietnamese/English, and non-distorting A4 Landscape print setup.
 */
export async function generateExcelWorkbookBuffer(payload: ExportPayload): Promise<Buffer> {
  const loc = getExportLocale(payload.language);
  const isKhmer = loc.lang === 'km';
  const sortedOrders = [...payload.orders].sort((a, b) => a.no - b.no);
  const summary = computePeriodSummary(sortedOrders);
  const ops = computeWarehouseOperationsSummary(sortedOrders);
  const monthly = computeMonthlySummaryReport(sortedOrders);

  // Fonts requested by user: Khmer OS Muol Light (headings), Khmer OS Battambang (Khmer body), Arial (Vietnamese / English)
  const titleFontName = isKhmer ? 'Khmer OS Muol Light' : 'Arial';
  const bodyFontName = isKhmer ? 'Khmer OS Battambang' : 'Arial';
  const numFontName = 'Arial';

  const pickCellFont = (text: string): string => {
    if (isKhmer || hasKhmerChars(text)) return 'Khmer OS Battambang';
    return bodyFontName;
  };

  const branchTitle = payload.branchName?.trim() || loc.defaultBranchName;
  const branchSubtitle = payload.subtitle?.trim() || loc.defaultSubtitle;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'KX Express – Krong AreyKsat Branch';
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;

  const sheet = workbook.addWorksheet(loc.sheetTrackerName, {
    views: [{ state: 'frozen', ySplit: 7, showGridLines: true }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.15, footer: 0.15 },
    },
  });

  // Generous balanced column widths (9 Columns: A..I) so cells never squish or clip
  const colWidths = {
    no: 8,
    date: 13,
    yearMonth: 12,
    customerName: 27,
    phoneNumber: 16,
    trackingNumber: 24,
    amountUsd: 15,
    status: 22,
    closing: 24,
  };

  sheet.columns = [
    { key: 'no', width: colWidths.no },
    { key: 'date', width: colWidths.date },
    { key: 'yearMonth', width: colWidths.yearMonth },
    { key: 'customerName', width: colWidths.customerName },
    { key: 'phoneNumber', width: colWidths.phoneNumber },
    { key: 'trackingNumber', width: colWidths.trackingNumber },
    { key: 'amountUsd', width: colWidths.amountUsd },
    { key: 'status', width: colWidths.status },
    { key: 'closing', width: colWidths.closing },
  ];

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF1E3A5F' } },
    left: { style: 'thin', color: { argb: 'FF2C6496' } },
    bottom: { style: 'thin', color: { argb: 'FF1E3A5F' } },
    right: { style: 'thin', color: { argb: 'FF2C6496' } },
  };

  // Row 1 & 2: Official Title Banner
  sheet.mergeCells('A1:I1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = isKhmer ? branchTitle : branchTitle.toUpperCase();
  titleCell.font = {
    name: hasKhmerChars(branchTitle) ? 'Khmer OS Muol Light' : titleFontName,
    size: isKhmer ? 14 : 15,
    bold: !isKhmer,
    color: { argb: 'FF0B3D91' },
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  sheet.getRow(1).height = isKhmer ? 32 : 28;

  sheet.mergeCells('A2:I2');
  const subCell = sheet.getCell('A2');
  const fullSubtitle = payload.periodLabel
    ? `${branchSubtitle}  (${payload.periodLabel})`
    : branchSubtitle;
  subCell.value = isKhmer ? fullSubtitle : fullSubtitle.toUpperCase();
  subCell.font = {
    name: pickCellFont(fullSubtitle),
    size: 11,
    bold: true,
    color: { argb: 'FF1D4ED8' },
  };
  subCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  sheet.getRow(2).height = isKhmer ? 25 : 22;

  sheet.getRow(3).height = 8;

  // Section 1: Dashboard KPI Summary (Rows 4 & 5)
  const dataStartRow = 8;
  const visibleBlankRows = 5;
  const blankStart = dataStartRow + sortedOrders.length;
  const effectiveFormulaEnd = Math.max(dataStartRow, blankStart + visibleBlankRows - 1);

  sheet.mergeCells('A4:B4');
  sheet.mergeCells('C4:D4');
  sheet.mergeCells('E4:F4');
  sheet.mergeCells('A5:B5');
  sheet.mergeCells('C5:D5');
  sheet.mergeCells('E5:F5');

  const kpiHeaders: { cell: string; text: string }[] = [
    { cell: 'A4', text: loc.kpiTotalOrders },
    { cell: 'C4', text: loc.kpiTotalAmount },
    { cell: 'E4', text: loc.kpiDelivered },
    { cell: 'G4', text: loc.kpiWarehouse },
    { cell: 'H4', text: loc.kpiReturned },
    { cell: 'I4', text: loc.kpiClosed },
  ];

  sheet.getRow(4).height = isKhmer ? 28 : 24;
  sheet.getRow(5).height = 25;

  for (const h of kpiHeaders) {
    const c = sheet.getCell(h.cell);
    c.value = h.text;
    c.font = {
      name: bodyFontName,
      size: 10,
      bold: true,
      color: { argb: 'FF0F172A' },
    };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  }

  // Exact localized criteria for formulas so COUNTIF / COUNTIFS / SUMIFS match cell strings 100%
  const critCancelled = escapeExcelCriteria(loc.statuses.Cancelled);
  const critDelivered = escapeExcelCriteria(loc.statuses.Delivered);
  const critPending = escapeExcelCriteria(loc.statuses.Pending);
  const critArrived = escapeExcelCriteria(loc.statuses.Arrived);
  const critReady = escapeExcelCriteria(loc.statuses['Ready for Pickup']);
  const critReturned = escapeExcelCriteria(loc.statuses.Returned);
  const critClosed = escapeExcelCriteria(loc.closedMatchToken);

  const setKpiValue = (
    addr: string,
    formula: string,
    result: number,
    colorArgb: string,
    numFmt?: string,
  ) => {
    const c = sheet.getCell(addr);
    c.value = { formula, result };
    c.font = { name: numFontName, size: 12, bold: true, color: { argb: colorArgb } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    if (numFmt) c.numFmt = numFmt;
  };

  setKpiValue(
    'A5',
    `COUNTIFS(D${dataStartRow}:D${effectiveFormulaEnd},"<>",H${dataStartRow}:H${effectiveFormulaEnd},"<>*${critCancelled}*")`,
    summary.totalOrders,
    'FF1D4ED8',
    '#,##0',
  );
  setKpiValue(
    'C5',
    `SUMIFS(G${dataStartRow}:G${effectiveFormulaEnd},D${dataStartRow}:D${effectiveFormulaEnd},"<>",H${dataStartRow}:H${effectiveFormulaEnd},"<>*${critCancelled}*")`,
    summary.totalAmount,
    'FF0B3D91',
    '$#,##0.00',
  );
  setKpiValue(
    'E5',
    `COUNTIF(H${dataStartRow}:H${effectiveFormulaEnd},"*${critDelivered}*")`,
    summary.deliveredQty,
    'FF16A34A',
    '#,##0',
  );
  setKpiValue(
    'G5',
    `COUNTIF(H${dataStartRow}:H${effectiveFormulaEnd},"*${critPending}*")+COUNTIF(H${dataStartRow}:H${effectiveFormulaEnd},"*${critArrived}*")+COUNTIF(H${dataStartRow}:H${effectiveFormulaEnd},"*${critReady}*")`,
    summary.pendingQty,
    'FFD97706',
    '#,##0',
  );
  setKpiValue(
    'H5',
    `COUNTIF(H${dataStartRow}:H${effectiveFormulaEnd},"*${critReturned}*")`,
    summary.returnedQty,
    'FFDC2626',
    '#,##0',
  );
  setKpiValue(
    'I5',
    `COUNTIF(I${dataStartRow}:I${effectiveFormulaEnd},"*${critClosed}*")`,
    ops.closedCount,
    'FF0F172A',
    '#,##0',
  );

  for (const r of [4, 5]) {
    for (let col = 1; col <= 9; col++) {
      sheet.getRow(r).getCell(col).border = thinBorder;
    }
  }

  sheet.getRow(6).height = 8;

  // Section 2: Order Details Table Header (Row 7)
  const headerLabels = [
    loc.colNo,
    loc.colDate,
    loc.colMonthYear,
    loc.colCustomerName,
    loc.colPhone,
    loc.colTracking,
    loc.colAmount,
    loc.colStatus,
    loc.colClosing,
  ];

  const headerRow = sheet.getRow(7);
  headerRow.height = isKhmer ? 34 : 30;
  headerLabels.forEach((label, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = label;
    cell.font = {
      name: isKhmer ? 'Khmer OS Muol Light' : titleFontName,
      size: isKhmer ? 9.5 : 10,
      bold: !isKhmer,
      color: { argb: 'FFFFFFFF' },
    };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = headerBorder;
  });

  // Order Rows
  sortedOrders.forEach((order, i) => {
    const rowIdx = dataStartRow + i;
    const row = sheet.getRow(rowIdx);

    const statusText = loc.statuses[order.status] || order.status;
    const closingText = order.isClosed ? loc.closedLabel : loc.openLabel;

    row.height = computeExcelRowHeight(
      [
        { text: order.customerName, colWidth: colWidths.customerName },
        { text: order.trackingNumber || '', colWidth: colWidths.trackingNumber },
        { text: statusText, colWidth: colWidths.status },
        { text: closingText, colWidth: colWidths.closing },
      ],
      isKhmer || hasKhmerChars(order.customerName),
    );

    const values: (string | number)[] = [
      order.no,
      order.date,
      extractYearMonth(order.date),
      order.customerName,
      order.phoneNumber || '',
      order.trackingNumber || '',
      roundUsd(safeNumber(order.amountUsd)),
      statusText,
      closingText,
    ];

    values.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.border = thinBorder;
      if (i % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }

      if (cIdx === 0 || cIdx === 1 || cIdx === 2 || cIdx === 4 || cIdx === 5) {
        cell.font = { name: numFontName, size: 10, color: { argb: 'FF0F172A' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: cIdx === 5 };
      } else if (cIdx === 6) {
        cell.font = { name: numFontName, size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.numFmt = '$#,##0.00';
      } else if (cIdx === 7) {
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        const statusColor =
          order.status === 'Delivered'
            ? 'FF15803D'
            : order.status === 'Returned'
              ? 'FFB91C1C'
              : order.status === 'Cancelled'
                ? 'FF64748B'
                : 'FFB45309';
        cell.font = {
          name: bodyFontName,
          size: 10,
          bold: order.status !== 'Cancelled',
          color: { argb: statusColor },
        };
      } else if (cIdx === 8) {
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.font = {
          name: bodyFontName,
          size: 9.5,
          bold: Boolean(order.isClosed),
          color: { argb: order.isClosed ? 'FF15803D' : 'FF64748B' },
        };
      } else {
        // Customer Name
        const nameText = String(val || '');
        cell.font = { name: pickCellFont(nameText), size: 10, color: { argb: 'FF0F172A' } };
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      }
    });
  });

  // Add 5 blank formatted entry rows right after data so staff can continue typing in Excel
  for (let b = 0; b < visibleBlankRows; b++) {
    const r = sheet.getRow(blankStart + b);
    r.height = 22;
    for (let col = 1; col <= 9; col++) {
      const c = r.getCell(col);
      c.font = { name: col === 4 || col === 8 || col === 9 ? bodyFontName : numFontName, size: 10 };
      c.border = thinBorder;
      if (col === 7) c.numFmt = '$#,##0.00';
    }
  }

  // Total Amount Banner Row
  const totalBannerRowIdx = blankStart + visibleBlankRows;
  sheet.mergeCells(`A${totalBannerRowIdx}:F${totalBannerRowIdx}`);
  const totalLabelCell = sheet.getCell(`A${totalBannerRowIdx}`);
  totalLabelCell.value = loc.totalAmountBanner;
  totalLabelCell.font = {
    name: isKhmer ? 'Khmer OS Muol Light' : titleFontName,
    size: 10.5,
    bold: !isKhmer,
    color: { argb: 'FF0F172A' },
  };
  totalLabelCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const totalAmtCell = sheet.getCell(`G${totalBannerRowIdx}`);
  totalAmtCell.value = {
    formula: `SUMIFS(G${dataStartRow}:G${effectiveFormulaEnd},D${dataStartRow}:D${effectiveFormulaEnd},"<>",H${dataStartRow}:H${effectiveFormulaEnd},"<>*${critCancelled}*")`,
    result: summary.totalAmount,
  };
  totalAmtCell.font = { name: numFontName, size: 11, bold: true, color: { argb: 'FF0B3D91' } };
  totalAmtCell.alignment = { horizontal: 'right', vertical: 'middle' };
  totalAmtCell.numFmt = '$#,##0.00';

  sheet.mergeCells(`H${totalBannerRowIdx}:I${totalBannerRowIdx}`);
  const totalCountBanner = sheet.getCell(`H${totalBannerRowIdx}`);
  totalCountBanner.value = `${summary.totalOrders} ${loc.ordersUnit} · ${ops.closedCount} ${loc.closedUnit}`;
  totalCountBanner.font = { name: bodyFontName, size: 10, bold: true, color: { argb: 'FF0F172A' } };
  totalCountBanner.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  const totalRowObj = sheet.getRow(totalBannerRowIdx);
  totalRowObj.height = isKhmer ? 28 : 25;
  for (let col = 1; col <= 9; col++) {
    const c = totalRowObj.getCell(col);
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } };
    c.border = thinBorder;
  }

  // Section 3: Monthly Summary Report (separated by Year-Month)
  const monthlyBannerRowIdx = totalBannerRowIdx + 2;
  sheet.mergeCells(`A${monthlyBannerRowIdx}:I${monthlyBannerRowIdx}`);
  const mBanner = sheet.getCell(`A${monthlyBannerRowIdx}`);
  mBanner.value = loc.monthlyBanner;
  mBanner.font = {
    name: isKhmer ? 'Khmer OS Muol Light' : titleFontName,
    size: 10.5,
    bold: !isKhmer,
    color: { argb: 'FFFFFFFF' },
  };
  mBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  mBanner.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  sheet.getRow(monthlyBannerRowIdx).height = isKhmer ? 28 : 25;

  const monthlyHeaders = [
    loc.monthlyColMonth,
    loc.monthlyColTotalOrders,
    loc.monthlyColDeliveredQty,
    loc.monthlyColDeliveredAmt,
    loc.monthlyColWarehouseQty,
    loc.monthlyColWarehouseAmt,
    loc.monthlyColReturnedQty,
    loc.monthlyColReturnedAmt,
    loc.monthlyColTotalAmt,
  ];
  const mHeaderRowIdx = monthlyBannerRowIdx + 1;
  const mHeaderRow = sheet.getRow(mHeaderRowIdx);
  mHeaderRow.height = isKhmer ? 32 : 28;
  monthlyHeaders.forEach((h, idx) => {
    const c = mHeaderRow.getCell(idx + 1);
    c.value = h;
    c.font = { name: bodyFontName, size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = thinBorder;
  });

  const mDataStart = mHeaderRowIdx + 1;
  monthly.rows.forEach((mRow, idx) => {
    const rIdx = mDataStart + idx;
    const row = sheet.getRow(rIdx);
    row.height = 23;

    const ymRange = `C${dataStartRow}:C${effectiveFormulaEnd}`;
    const amtRange = `G${dataStartRow}:G${effectiveFormulaEnd}`;
    const statusRange = `H${dataStartRow}:H${effectiveFormulaEnd}`;
    const ymVal = `"${mRow.month}"`;

    row.getCell(1).value = mRow.month;
    row.getCell(2).value = {
      formula: `COUNTIFS(${ymRange},${ymVal},${statusRange},"<>*${critCancelled}*")`,
      result: mRow.totalOrders,
    };
    row.getCell(3).value = {
      formula: `COUNTIFS(${ymRange},${ymVal},${statusRange},"*${critDelivered}*")`,
      result: mRow.deliveredQty,
    };
    row.getCell(4).value = {
      formula: `SUMIFS(${amtRange},${ymRange},${ymVal},${statusRange},"*${critDelivered}*")`,
      result: mRow.deliveredAmount,
    };
    row.getCell(5).value = {
      formula: `COUNTIFS(${ymRange},${ymVal},${statusRange},"*${critPending}*")+COUNTIFS(${ymRange},${ymVal},${statusRange},"*${critArrived}*")+COUNTIFS(${ymRange},${ymVal},${statusRange},"*${critReady}*")`,
      result: mRow.pendingQty,
    };
    row.getCell(6).value = {
      formula: `SUMIFS(${amtRange},${ymRange},${ymVal},${statusRange},"*${critPending}*")+SUMIFS(${amtRange},${ymRange},${ymVal},${statusRange},"*${critArrived}*")+SUMIFS(${amtRange},${ymRange},${ymVal},${statusRange},"*${critReady}*")`,
      result: mRow.pendingAmount,
    };
    row.getCell(7).value = {
      formula: `COUNTIFS(${ymRange},${ymVal},${statusRange},"*${critReturned}*")`,
      result: mRow.returnedQty,
    };
    row.getCell(8).value = {
      formula: `SUMIFS(${amtRange},${ymRange},${ymVal},${statusRange},"*${critReturned}*")`,
      result: mRow.returnedAmount,
    };
    row.getCell(9).value = {
      formula: `SUMIFS(${amtRange},${ymRange},${ymVal},${statusRange},"<>*${critCancelled}*")`,
      result: mRow.totalAmount,
    };

    for (let col = 1; col <= 9; col++) {
      const c = row.getCell(col);
      c.font = { name: numFontName, size: 10, color: { argb: 'FF0F172A' } };
      c.border = thinBorder;
      const isMoney = col === 4 || col === 6 || col === 8 || col === 9;
      c.alignment = { horizontal: isMoney ? 'right' : 'center', vertical: 'middle' };
      if (isMoney) c.numFmt = '$#,##0.00';
      if (col === 2 || col === 3 || col === 5 || col === 7) c.numFmt = '#,##0';
    }
  });

  const mTotalRowIdx = mDataStart + monthly.rows.length;
  const mTotalRow = sheet.getRow(mTotalRowIdx);
  mTotalRow.height = isKhmer ? 27 : 24;
  mTotalRow.getCell(1).value = loc.monthlyTotalLabel;

  if (monthly.rows.length > 0) {
    const mDataEnd = mDataStart + monthly.rows.length - 1;
    mTotalRow.getCell(2).value = { formula: `SUM(B${mDataStart}:B${mDataEnd})`, result: monthly.totals.totalOrders };
    mTotalRow.getCell(3).value = { formula: `SUM(C${mDataStart}:C${mDataEnd})`, result: monthly.totals.deliveredQty };
    mTotalRow.getCell(4).value = { formula: `SUM(D${mDataStart}:D${mDataEnd})`, result: monthly.totals.deliveredAmount };
    mTotalRow.getCell(5).value = { formula: `SUM(E${mDataStart}:E${mDataEnd})`, result: monthly.totals.pendingQty };
    mTotalRow.getCell(6).value = { formula: `SUM(F${mDataStart}:F${mDataEnd})`, result: monthly.totals.pendingAmount };
    mTotalRow.getCell(7).value = { formula: `SUM(G${mDataStart}:G${mDataEnd})`, result: monthly.totals.returnedQty };
    mTotalRow.getCell(8).value = { formula: `SUM(H${mDataStart}:H${mDataEnd})`, result: monthly.totals.returnedAmount };
    mTotalRow.getCell(9).value = { formula: `SUM(I${mDataStart}:I${mDataEnd})`, result: monthly.totals.totalAmount };
  } else {
    for (let col = 2; col <= 9; col++) {
      mTotalRow.getCell(col).value = 0;
    }
  }

  for (let col = 1; col <= 9; col++) {
    const c = mTotalRow.getCell(col);
    c.font = {
      name: col === 1 ? bodyFontName : numFontName,
      size: 10,
      bold: true,
      color: { argb: 'FF0B3D91' },
    };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } };
    c.border = thinBorder;
    const isMoney = col === 4 || col === 6 || col === 8 || col === 9;
    c.alignment = { horizontal: isMoney ? 'right' : 'center', vertical: 'middle' };
    if (isMoney) c.numFmt = '$#,##0.00';
    if (col === 2 || col === 3 || col === 5 || col === 7) c.numFmt = '#,##0';
  }

  sheet.pageSetup.printTitlesRow = '1:7';

  // Sheet 2: Dedicated Monthly Summary
  const mSheet = workbook.addWorksheet(loc.sheetMonthlyName, {
    views: [{ state: 'frozen', ySplit: 3, showGridLines: true }],
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.15, footer: 0.15 },
    },
  });
  mSheet.columns = [
    { key: 'month', width: 15 },
    { key: 'totalOrders', width: 16 },
    { key: 'deliveredQty', width: 17 },
    { key: 'deliveredAmt', width: 16 },
    { key: 'pendingQty', width: 17 },
    { key: 'pendingAmt', width: 16 },
    { key: 'returnedQty', width: 17 },
    { key: 'returnedAmt', width: 16 },
    { key: 'totalAmt', width: 16 },
  ];
  mSheet.mergeCells('A1:I1');
  mSheet.getCell('A1').value = `${branchTitle} — ${loc.monthlyBanner}`;
  mSheet.getCell('A1').font = {
    name: titleFontName,
    size: 12.5,
    bold: !isKhmer,
    color: { argb: 'FF0B3D91' },
  };
  mSheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  mSheet.getRow(1).height = isKhmer ? 30 : 26;

  const m2HRow = mSheet.getRow(3);
  m2HRow.height = isKhmer ? 32 : 28;
  monthlyHeaders.forEach((h, idx) => {
    const c = m2HRow.getCell(idx + 1);
    c.value = h;
    c.font = {
      name: isKhmer ? 'Khmer OS Muol Light' : titleFontName,
      size: 9.5,
      bold: !isKhmer,
      color: { argb: 'FFFFFFFF' },
    };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = headerBorder;
  });

  monthly.rows.forEach((r, idx) => {
    const row = mSheet.getRow(4 + idx);
    row.height = 23;
    const vals = [
      r.month,
      r.totalOrders,
      r.deliveredQty,
      r.deliveredAmount,
      r.pendingQty,
      r.pendingAmount,
      r.returnedQty,
      r.returnedAmount,
      r.totalAmount,
    ];
    vals.forEach((v, cIdx) => {
      const c = row.getCell(cIdx + 1);
      c.value = v;
      c.font = { name: numFontName, size: 10, color: { argb: 'FF0F172A' } };
      c.border = thinBorder;
      if (idx % 2 === 1) {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      const isMoney = cIdx === 3 || cIdx === 5 || cIdx === 7 || cIdx === 8;
      c.alignment = { horizontal: isMoney ? 'right' : 'center', vertical: 'middle' };
      if (isMoney) c.numFmt = '$#,##0.00';
      if (cIdx === 1 || cIdx === 2 || cIdx === 4 || cIdx === 6) c.numFmt = '#,##0';
    });
  });

  const m2TotRow = mSheet.getRow(4 + monthly.rows.length);
  m2TotRow.height = isKhmer ? 27 : 24;
  const totVals = [
    loc.monthlyTotalLabel,
    monthly.totals.totalOrders,
    monthly.totals.deliveredQty,
    monthly.totals.deliveredAmount,
    monthly.totals.pendingQty,
    monthly.totals.pendingAmount,
    monthly.totals.returnedQty,
    monthly.totals.returnedAmount,
    monthly.totals.totalAmount,
  ];
  totVals.forEach((v, cIdx) => {
    const c = m2TotRow.getCell(cIdx + 1);
    c.value = v;
    c.font = {
      name: cIdx === 0 ? bodyFontName : numFontName,
      size: 10,
      bold: true,
      color: { argb: 'FF0B3D91' },
    };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } };
    c.border = thinBorder;
    const isMoney = cIdx === 3 || cIdx === 5 || cIdx === 7 || cIdx === 8;
    c.alignment = { horizontal: isMoney ? 'right' : 'center', vertical: 'middle' };
    if (isMoney) c.numFmt = '$#,##0.00';
    if (cIdx === 1 || cIdx === 2 || cIdx === 4 || cIdx === 6) c.numFmt = '#,##0';
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export function buildPrintableReportHtml(payload: ExportPayload): string {
  const loc = getExportLocale(payload.language);
  const isKhmer = loc.lang === 'km';
  const sortedOrders = [...payload.orders].sort((a, b) => a.no - b.no);
  const summary = computePeriodSummary(sortedOrders);
  const ops = computeWarehouseOperationsSummary(sortedOrders);
  const monthly = computeMonthlySummaryReport(sortedOrders);
  const logoDataUri = loadLogoDataUri();

  const rawTitle = payload.branchName?.trim() || loc.defaultBranchName;
  const rawSubtitle = payload.subtitle?.trim() || loc.defaultSubtitle;
  const branchTitle = escapeHtml(isKhmer ? rawTitle : rawTitle.toUpperCase());
  const branchSubtitle = escapeHtml(isKhmer ? rawSubtitle : rawSubtitle.toUpperCase());
  const periodLabel = payload.periodLabel ? escapeHtml(payload.periodLabel) : '';
  const exportDate = new Date().toISOString().slice(0, 10);

  // Resolve embedded TTF fonts: Battambang (Khmer OS Battambang), Moul (Khmer OS Muol Light), NotoSans (Latin/Vietnamese)
  const battambangReg = resolveFontPath('Battambang-Regular.ttf');
  const battambangBold = resolveFontPath('Battambang-Bold.ttf');
  const moulReg = resolveFontPath('Moul-Regular.ttf');
  const fallbackKhmerReg = resolveFontPath('NotoSansKhmer-Regular.ttf');
  const fallbackKhmerBold = resolveFontPath('NotoSansKhmer-Bold.ttf');
  const latinReg = resolveFontPath('NotoSans-Regular.ttf');
  const latinBold = resolveFontPath('NotoSans-Bold.ttf');

  const khmerBodyRegUrl = pathToFileURL(
    fs.existsSync(battambangReg) ? battambangReg : fallbackKhmerReg,
  ).href;
  const khmerBodyBoldUrl = pathToFileURL(
    fs.existsSync(battambangBold) ? battambangBold : fallbackKhmerBold,
  ).href;
  const khmerTitleUrl = pathToFileURL(
    fs.existsSync(moulReg) ? moulReg : fallbackKhmerBold,
  ).href;
  const latinRegularUrl = pathToFileURL(latinReg).href;
  const latinBoldUrl = pathToFileURL(latinBold).href;

  const bodyFontStack = isKhmer
    ? `'Khmer OS Battambang', 'KXBattambang', 'KXLatin', Arial, sans-serif`
    : loc.lang === 'vi'
      ? `Arial, 'Times New Roman', 'KXLatin', 'Khmer OS Battambang', 'KXBattambang', sans-serif`
      : `Arial, 'KXLatin', 'Khmer OS Battambang', 'KXBattambang', sans-serif`;

  const headingFontStack = isKhmer
    ? `'Khmer OS Muol Light', 'KXMoul', 'Khmer OS Battambang', 'KXBattambang', sans-serif`
    : loc.lang === 'vi'
      ? `Arial, 'Times New Roman', 'KXLatin', 'Khmer OS Muol Light', 'KXMoul', sans-serif`
      : `Arial, 'KXLatin', 'Khmer OS Muol Light', 'KXMoul', sans-serif`;

  const headingWeight = isKhmer ? 400 : 700;

  const statusColor = (status: OrderStatus): string => {
    if (status === 'Delivered') return '#15803D';
    if (status === 'Returned') return '#B91C1C';
    if (status === 'Cancelled') return '#64748B';
    return '#B45309';
  };

  const statusBg = (status: OrderStatus): string => {
    if (status === 'Delivered') return '#DCFCE7';
    if (status === 'Returned') return '#FEE2E2';
    if (status === 'Cancelled') return '#F1F5F9';
    return '#FEF3C7';
  };

  const orderRowsHtml =
    sortedOrders.length === 0
      ? `<tr><td colspan="8" class="col-center" style="padding:16px;color:#64748B;">${escapeHtml(loc.noRecordsText)}</td></tr>`
      : sortedOrders
          .map(
            (o, idx) => `
      <tr class="${idx % 2 === 1 ? 'alt' : ''}">
        <td class="col-center mono">${o.no}</td>
        <td class="col-center mono nowrap">${escapeHtml(o.date)}</td>
        <td class="col-left cell-wrap">${escapeHtml(o.customerName)}</td>
        <td class="col-center mono nowrap">${escapeHtml(o.phoneNumber || '-')}</td>
        <td class="col-center mono cell-break">${escapeHtml(o.trackingNumber || '-')}</td>
        <td class="col-right mono bold nowrap">$${roundUsd(safeNumber(o.amountUsd)).toFixed(2)}</td>
        <td class="col-center cell-wrap">
          <span class="status-tag" style="color:${statusColor(o.status)};background:${statusBg(o.status)};">${escapeHtml(loc.statuses[o.status] || o.status)}</span>
        </td>
        <td class="col-center cell-wrap" style="color:${o.isClosed ? '#15803D' : '#64748B'};font-weight:${o.isClosed ? 700 : 400};">${escapeHtml(o.isClosed ? loc.closedLabel : loc.openLabel)}</td>
      </tr>`,
          )
          .join('');

  const monthlyRowsHtml =
    monthly.rows.length === 0
      ? `<tr><td colspan="8" class="col-center" style="padding:12px;color:#64748B;">${escapeHtml(loc.noMonthlyText)}</td></tr>`
      : monthly.rows
          .map(
            (r, idx) => `
      <tr class="${idx % 2 === 1 ? 'alt' : ''}">
        <td class="col-center mono bold">${escapeHtml(r.month)}</td>
        <td class="col-center mono">${r.totalOrders}</td>
        <td class="col-center mono" style="color:#15803D;font-weight:700;">${r.deliveredQty}</td>
        <td class="col-right mono" style="color:#15803D;font-weight:700;">$${r.deliveredAmount.toFixed(2)}</td>
        <td class="col-center mono" style="color:#B45309;font-weight:700;">${r.pendingQty}</td>
        <td class="col-right mono" style="color:#B45309;font-weight:700;">$${r.pendingAmount.toFixed(2)}</td>
        <td class="col-center mono" style="color:#B91C1C;font-weight:700;">${r.returnedQty}</td>
        <td class="col-right mono bold" style="color:#0B3D91;">$${r.totalAmount.toFixed(2)}</td>
      </tr>`,
          )
          .join('');

  return `<!DOCTYPE html>
<html lang="${loc.lang}">
<head>
<meta charset="UTF-8" />
<style>
  @font-face {
    font-family: 'KXLatin';
    src: url('${latinRegularUrl}') format('truetype');
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: 'KXLatin';
    src: url('${latinBoldUrl}') format('truetype');
    font-weight: 700;
    font-style: normal;
  }
  @font-face {
    font-family: 'KXBattambang';
    src: url('${khmerBodyRegUrl}') format('truetype');
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: 'KXBattambang';
    src: url('${khmerBodyBoldUrl}') format('truetype');
    font-weight: 700;
    font-style: normal;
  }
  @font-face {
    font-family: 'KXMoul';
    src: url('${khmerTitleUrl}') format('truetype');
    font-weight: 400;
    font-style: normal;
  }

  @page {
    size: A4 landscape;
    margin: 8mm;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    font-family: ${bodyFontStack};
    color: #0F172A;
    font-size: ${isKhmer ? '8.8pt' : '8.6pt'};
    line-height: ${isKhmer ? '1.58' : '1.42'};
    background: #FFFFFF;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
    padding: 8px 12px;
    border-radius: 6px;
    background: linear-gradient(90deg, #0F2D6B 0%, #1D4ED8 60%, #1E40AF 100%);
    color: #FFFFFF;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  .header-logo-wrap {
    width: 48px;
    height: 48px;
    border-radius: 8px;
    background: #FFFFFF;
    padding: 3px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .header-logo {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .header-text {
    text-align: left;
  }
  .header h1 {
    margin: 0;
    font-family: ${headingFontStack};
    font-size: ${isKhmer ? '12.5pt' : '13.5pt'};
    font-weight: ${headingWeight};
    color: #FFFFFF;
    line-height: 1.45;
  }
  .header h2 {
    margin: 2px 0 0 0;
    font-family: ${bodyFontStack};
    font-size: 9pt;
    font-weight: 700;
    color: #DBEAFE;
  }
  .header-meta {
    text-align: right;
    font-size: 8pt;
    color: #E0F2FE;
    line-height: 1.45;
    flex-shrink: 0;
  }

  .kpi-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 9px;
    table-layout: fixed;
  }
  .kpi-table th {
    background: #DCE6F1;
    color: #0F2952;
    font-weight: 700;
    font-size: ${isKhmer ? '8.2pt' : '8pt'};
    padding: 5px 5px;
    border: 1px solid #94A3B8;
    text-align: center;
    vertical-align: middle;
    word-wrap: break-word;
  }
  .kpi-table td {
    background: #FFFFFF;
    font-weight: 700;
    font-size: 9.8pt;
    padding: 5px 5px;
    border: 1px solid #94A3B8;
    text-align: center;
    vertical-align: middle;
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    margin-bottom: 10px;
  }
  .data-table thead {
    display: table-header-group;
  }
  .data-table tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .data-table th {
    background: #1F4E78;
    color: #FFFFFF;
    font-family: ${headingFontStack};
    font-weight: ${headingWeight};
    font-size: ${isKhmer ? '8.2pt' : '8.2pt'};
    padding: 6px 5px;
    border: 1px solid #1E3A5F;
    text-align: center;
    vertical-align: middle;
    word-wrap: break-word;
  }
  .data-table td {
    padding: 4.5px 6px;
    border: 1px solid #CBD5E1;
    font-size: ${isKhmer ? '8.4pt' : '8.3pt'};
    vertical-align: middle;
  }
  .data-table tbody tr.alt {
    background: #F8FAFC;
  }
  .status-tag {
    display: inline-block;
    padding: 1.5px 6px;
    border-radius: 4px;
    font-weight: 700;
    font-size: ${isKhmer ? '8pt' : '7.9pt'};
    line-height: 1.4;
  }
  .total-row td {
    background: #DCE6F1 !important;
    font-weight: 700;
    font-size: 8.8pt;
    border: 1px solid #94A3B8 !important;
    padding: 6px;
  }
  .total-label {
    font-family: ${headingFontStack};
    font-weight: ${headingWeight};
  }

  .monthly-block {
    break-inside: avoid;
    page-break-inside: avoid;
    margin-top: 8px;
  }
  .monthly-banner {
    background: #1F4E78;
    color: #FFFFFF;
    font-family: ${headingFontStack};
    font-weight: ${headingWeight};
    font-size: ${isKhmer ? '9.2pt' : '9.4pt'};
    text-align: center;
    padding: 6px 8px;
    border: 1px solid #1E3A5F;
  }
  .monthly-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  .monthly-table th {
    background: #E2E8F0;
    color: #0F172A;
    font-weight: 700;
    font-size: 8pt;
    padding: 5px 4px;
    border: 1px solid #94A3B8;
    text-align: center;
    vertical-align: middle;
    word-wrap: break-word;
  }
  .monthly-table td {
    padding: 4.5px 6px;
    border: 1px solid #CBD5E1;
    font-size: 8.4pt;
    vertical-align: middle;
  }
  .monthly-table tr.alt td {
    background: #F8FAFC;
  }
  .monthly-total td {
    background: #DCE6F1 !important;
    font-weight: 700;
    color: #0B3D91;
    border-top: 1.5px solid #1F4E78 !important;
    border-bottom: 1.5px solid #1F4E78 !important;
  }

  .col-center { text-align: center; }
  .col-left { text-align: left; }
  .col-right { text-align: right; }
  .bold { font-weight: 700; }
  .nowrap { white-space: nowrap; }
  .cell-wrap { word-wrap: break-word; overflow-wrap: break-word; }
  .cell-break { word-break: break-all; overflow-wrap: anywhere; }
  .mono { font-variant-numeric: tabular-nums; }
</style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      ${
        logoDataUri
          ? `<div class="header-logo-wrap"><img class="header-logo" src="${logoDataUri}" alt="KX Express Logo" /></div>`
          : ''
      }
      <div class="header-text">
        <h1>${branchTitle}</h1>
        <h2>${branchSubtitle}</h2>
      </div>
    </div>
    <div class="header-meta">
      <div>${escapeHtml(loc.exportDateLabel)}: <strong class="mono">${exportDate}</strong></div>
      ${periodLabel ? `<div>${escapeHtml(loc.periodLabel)}: <strong>${periodLabel}</strong></div>` : ''}
    </div>
  </div>

  <!-- Part 1: Dashboard Summary -->
  <table class="kpi-table">
    <colgroup>
      <col style="width:13%;" />
      <col style="width:16%;" />
      <col style="width:18%;" />
      <col style="width:18%;" />
      <col style="width:17%;" />
      <col style="width:18%;" />
    </colgroup>
    <thead>
      <tr>
        <th>${escapeHtml(loc.kpiTotalOrders)}</th>
        <th>${escapeHtml(loc.kpiTotalAmount)}</th>
        <th>${escapeHtml(loc.kpiDelivered)}</th>
        <th>${escapeHtml(loc.kpiWarehouse)}</th>
        <th>${escapeHtml(loc.kpiReturned)}</th>
        <th>${escapeHtml(loc.kpiClosed)}</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="color:#1D4ED8;" class="mono">${summary.totalOrders}</td>
        <td style="color:#0B3D91;" class="mono">$${summary.totalAmount.toFixed(2)}</td>
        <td style="color:#15803D;" class="mono">${summary.deliveredQty} ($${summary.deliveredAmount.toFixed(2)})</td>
        <td style="color:#B45309;" class="mono">${summary.pendingQty} ($${summary.pendingAmount.toFixed(2)})</td>
        <td style="color:#B91C1C;" class="mono">${summary.returnedQty} ($${summary.returnedAmount.toFixed(2)})</td>
        <td style="color:#0F172A;" class="mono">${ops.closedCount} ($${ops.closedAmount.toFixed(2)})</td>
      </tr>
    </tbody>
  </table>

  <!-- Part 2: Order Details (Fixed 100% balanced column proportions - zero distortion) -->
  <table class="data-table">
    <colgroup>
      <col style="width:5%;" />
      <col style="width:9.5%;" />
      <col style="width:19.5%;" />
      <col style="width:11.5%;" />
      <col style="width:18%;" />
      <col style="width:9.5%;" />
      <col style="width:13.5%;" />
      <col style="width:13.5%;" />
    </colgroup>
    <thead>
      <tr>
        <th>${escapeHtml(loc.colNo)}</th>
        <th>${escapeHtml(loc.colDate)}</th>
        <th>${escapeHtml(loc.colCustomerName)}</th>
        <th>${escapeHtml(loc.colPhone)}</th>
        <th>${escapeHtml(loc.colTracking)}</th>
        <th>${escapeHtml(loc.colAmount)}</th>
        <th>${escapeHtml(loc.colStatus)}</th>
        <th>${escapeHtml(loc.colClosing)}</th>
      </tr>
    </thead>
    <tbody>
      ${orderRowsHtml}
      <tr class="total-row">
        <td colspan="5" class="col-right total-label">${escapeHtml(loc.totalAmountBanner)}</td>
        <td class="col-right mono nowrap" style="color:#0B3D91;">$${summary.totalAmount.toFixed(2)}</td>
        <td class="col-center mono">${summary.totalOrders} ${escapeHtml(loc.ordersUnit)}</td>
        <td class="col-center mono">${ops.closedCount} ${escapeHtml(loc.closedUnit)}</td>
      </tr>
    </tbody>
  </table>

  <!-- Part 3: Monthly Summary Report -->
  <div class="monthly-block">
    <div class="monthly-banner">${escapeHtml(loc.monthlyBanner)}</div>
    <table class="monthly-table">
      <colgroup>
        <col style="width:12%;" />
        <col style="width:12%;" />
        <col style="width:12.5%;" />
        <col style="width:13%;" />
        <col style="width:12.5%;" />
        <col style="width:13%;" />
        <col style="width:12%;" />
        <col style="width:13%;" />
      </colgroup>
      <thead>
        <tr>
          <th>${escapeHtml(loc.monthlyColMonth)}</th>
          <th>${escapeHtml(loc.monthlyColTotalOrders)}</th>
          <th>${escapeHtml(loc.monthlyColDeliveredQty)}</th>
          <th>${escapeHtml(loc.monthlyColDeliveredAmt)}</th>
          <th>${escapeHtml(loc.monthlyColWarehouseQty)}</th>
          <th>${escapeHtml(loc.monthlyColWarehouseAmt)}</th>
          <th>${escapeHtml(loc.monthlyColReturnedQty)}</th>
          <th>${escapeHtml(loc.monthlyColTotalAmt)}</th>
        </tr>
      </thead>
      <tbody>
        ${monthlyRowsHtml}
        <tr class="monthly-total">
          <td class="col-center">${escapeHtml(loc.monthlyTotalLabel)}</td>
          <td class="col-center mono">${monthly.totals.totalOrders}</td>
          <td class="col-center mono">${monthly.totals.deliveredQty}</td>
          <td class="col-right mono">$${monthly.totals.deliveredAmount.toFixed(2)}</td>
          <td class="col-center mono">${monthly.totals.pendingQty}</td>
          <td class="col-right mono">$${monthly.totals.pendingAmount.toFixed(2)}</td>
          <td class="col-center mono">${monthly.totals.returnedQty}</td>
          <td class="col-right mono">$${monthly.totals.totalAmount.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;
}

async function generatePdfViaPdfKit(payload: ExportPayload): Promise<Buffer> {
  const loc = getExportLocale(payload.language);
  const isKhmer = loc.lang === 'km';
  const sortedOrders = [...payload.orders].sort((a, b) => a.no - b.no);
  const summary = computePeriodSummary(sortedOrders);
  const ops = computeWarehouseOperationsSummary(sortedOrders);
  const monthly = computeMonthlySummaryReport(sortedOrders);
  const logoPath = resolveLogoPath();

  const branchTitle = payload.branchName?.trim() || loc.defaultBranchName;
  const branchSubtitle = payload.subtitle?.trim() || loc.defaultSubtitle;

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 24,
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const battambangReg = resolveFontPath('Battambang-Regular.ttf');
    const battambangBold = resolveFontPath('Battambang-Bold.ttf');
    const moulReg = resolveFontPath('Moul-Regular.ttf');
    const latinReg = resolveFontPath('NotoSans-Regular.ttf');
    const latinBold = resolveFontPath('NotoSans-Bold.ttf');

    let fontRegular = 'Helvetica';
    let fontBold = 'Helvetica-Bold';
    let fontTitle = 'Helvetica-Bold';

    if (isKhmer && fs.existsSync(battambangReg) && fs.existsSync(battambangBold)) {
      doc.registerFont('KXBattambang', battambangReg);
      doc.registerFont('KXBattambangBold', battambangBold);
      fontRegular = 'KXBattambang';
      fontBold = 'KXBattambangBold';
      if (fs.existsSync(moulReg)) {
        doc.registerFont('KXMoul', moulReg);
        fontTitle = 'KXMoul';
      } else {
        fontTitle = 'KXBattambangBold';
      }
    } else if (fs.existsSync(latinReg) && fs.existsSync(latinBold)) {
      doc.registerFont('KXLatin', latinReg);
      doc.registerFont('KXLatinBold', latinBold);
      fontRegular = 'KXLatin';
      fontBold = 'KXLatinBold';
      fontTitle = 'KXLatinBold';
    }

    const pageWidth = doc.page.width - 48;
    const startX = 24;
    const bottomLimit = doc.page.height - 32;

    const drawHeader = () => {
      if (logoPath) {
        try {
          doc.image(logoPath, startX, 18, { width: 38, height: 38 });
        } catch {
          // ignore if image fails
        }
      }
      doc
        .font(fontTitle)
        .fontSize(13)
        .fillColor('#0B3D91')
        .text(isKhmer ? branchTitle : branchTitle.toUpperCase(), startX, 20, {
          width: pageWidth,
          align: 'center',
        });
      doc
        .font(fontBold)
        .fontSize(9.5)
        .fillColor('#1D4ED8')
        .text(isKhmer ? branchSubtitle : branchSubtitle.toUpperCase(), startX, 39, {
          width: pageWidth,
          align: 'center',
        });
    };

    drawHeader();

    let y = 62;
    const kpiCols = [
      { label: loc.kpiTotalOrders, val: String(summary.totalOrders), color: '#1D4ED8' },
      { label: loc.kpiTotalAmount, val: `$${summary.totalAmount.toFixed(2)}`, color: '#0B3D91' },
      { label: loc.kpiDelivered, val: `${summary.deliveredQty} ($${summary.deliveredAmount.toFixed(2)})`, color: '#15803D' },
      { label: loc.kpiWarehouse, val: `${summary.pendingQty} ($${summary.pendingAmount.toFixed(2)})`, color: '#B45309' },
      { label: loc.kpiReturned, val: `${summary.returnedQty} ($${summary.returnedAmount.toFixed(2)})`, color: '#B91C1C' },
      { label: loc.kpiClosed, val: `${ops.closedCount} ($${ops.closedAmount.toFixed(2)})`, color: '#0F172A' },
    ];
    const kpiW = pageWidth / kpiCols.length;
    kpiCols.forEach((k, idx) => {
      const x = startX + idx * kpiW;
      doc.rect(x, y, kpiW, 18).fillAndStroke('#DCE6F1', '#94A3B8');
      doc.font(fontBold).fontSize(7.8).fillColor('#0F172A').text(k.label, x + 2, y + 4, { width: kpiW - 4, align: 'center' });
      doc.rect(x, y + 18, kpiW, 20).fillAndStroke('#FFFFFF', '#94A3B8');
      doc.font(fontBold).fontSize(9).fillColor(k.color).text(k.val, x + 2, y + 22, { width: kpiW - 4, align: 'center' });
    });

    y += 46;

    const colSpecs = [
      { label: loc.colNo, width: pageWidth * 0.05, align: 'center' as const },
      { label: loc.colDate, width: pageWidth * 0.10, align: 'center' as const },
      { label: loc.colCustomerName, width: pageWidth * 0.20, align: 'left' as const },
      { label: loc.colPhone, width: pageWidth * 0.12, align: 'center' as const },
      { label: loc.colTracking, width: pageWidth * 0.18, align: 'center' as const },
      { label: loc.colAmount, width: pageWidth * 0.095, align: 'right' as const },
      { label: loc.colStatus, width: pageWidth * 0.13, align: 'center' as const },
      { label: loc.colClosing, width: pageWidth * 0.125, align: 'center' as const },
    ];

    const drawOrderTableHeader = (topY: number) => {
      let x = startX;
      colSpecs.forEach((col) => {
        doc.rect(x, topY, col.width, 22).fillAndStroke('#1F4E78', '#1E3A5F');
        doc
          .font(fontTitle)
          .fontSize(7.8)
          .fillColor('#FFFFFF')
          .text(col.label, x + 3, topY + 6, { width: col.width - 6, align: 'center' });
        x += col.width;
      });
      return topY + 22;
    };

    y = drawOrderTableHeader(y);

    sortedOrders.forEach((ord, idx) => {
      const rowH = 19;
      if (y + rowH > bottomLimit) {
        doc.addPage({ size: 'A4', layout: 'landscape', margin: 24 });
        drawHeader();
        y = drawOrderTableHeader(62);
      }

      const bg = idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      const cells = [
        String(ord.no),
        ord.date,
        ord.customerName,
        ord.phoneNumber || '-',
        ord.trackingNumber || '-',
        `$${roundUsd(safeNumber(ord.amountUsd)).toFixed(2)}`,
        loc.statuses[ord.status] || ord.status,
        ord.isClosed ? loc.closedLabel : loc.openLabel,
      ];
      let x = startX;
      colSpecs.forEach((col, cIdx) => {
        doc.rect(x, y, col.width, rowH).fillAndStroke(bg, '#CBD5E1');
        doc
          .font(cIdx === 5 ? fontBold : fontRegular)
          .fontSize(7.8)
          .fillColor('#0F172A')
          .text(cells[cIdx], x + 4, y + 4.5, {
            width: col.width - 8,
            align: col.align,
            ellipsis: true,
            lineBreak: false,
          });
        x += col.width;
      });
      y += rowH;
    });

    // Total Row
    if (y + 22 > bottomLimit) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: 24 });
      drawHeader();
      y = 62;
    }
    const leftSpanW = colSpecs.slice(0, 5).reduce((s, c) => s + c.width, 0);
    doc.rect(startX, y, leftSpanW, 21).fillAndStroke('#DCE6F1', '#94A3B8');
    doc.font(fontTitle).fontSize(8.5).fillColor('#0F172A').text(loc.totalAmountBanner, startX + 4, y + 5, { width: leftSpanW - 10, align: 'right' });
    doc.rect(startX + leftSpanW, y, colSpecs[5].width, 21).fillAndStroke('#DCE6F1', '#94A3B8');
    doc.font(fontBold).fontSize(8.8).fillColor('#0B3D91').text(`$${summary.totalAmount.toFixed(2)}`, startX + leftSpanW + 4, y + 5, { width: colSpecs[5].width - 8, align: 'right' });
    const rightSpanW = colSpecs[6].width + colSpecs[7].width;
    doc.rect(startX + leftSpanW + colSpecs[5].width, y, rightSpanW, 21).fillAndStroke('#DCE6F1', '#94A3B8');
    doc.font(fontBold).fontSize(8).fillColor('#0F172A').text(`${summary.totalOrders} ${loc.ordersUnit} · ${ops.closedCount} ${loc.closedUnit}`, startX + leftSpanW + colSpecs[5].width + 4, y + 5, { width: rightSpanW - 8, align: 'center' });
    y += 30;

    // Part 3: Monthly Summary Report
    const neededMonthlyH = 44 + (monthly.rows.length + 1) * 19;
    if (y + neededMonthlyH > bottomLimit) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: 24 });
      drawHeader();
      y = 62;
    }

    doc.rect(startX, y, pageWidth, 20).fillAndStroke('#1F4E78', '#1E3A5F');
    doc.font(fontTitle).fontSize(9).fillColor('#FFFFFF').text(loc.monthlyBanner, startX + 4, y + 4.5, { width: pageWidth - 8, align: 'center' });
    y += 20;

    const mHeaders = [
      loc.monthlyColMonth,
      loc.monthlyColTotalOrders,
      loc.monthlyColDeliveredQty,
      loc.monthlyColDeliveredAmt,
      loc.monthlyColWarehouseQty,
      loc.monthlyColWarehouseAmt,
      loc.monthlyColReturnedQty,
      loc.monthlyColTotalAmt,
    ];
    const mW = pageWidth / 8;
    mHeaders.forEach((mh, idx) => {
      const x = startX + idx * mW;
      doc.rect(x, y, mW, 20).fillAndStroke('#E2E8F0', '#94A3B8');
      doc.font(fontBold).fontSize(7.6).fillColor('#0F172A').text(mh, x + 3, y + 5, { width: mW - 6, align: 'center' });
    });
    y += 20;

    monthly.rows.forEach((mr, idx) => {
      const rowBg = idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      const vals = [
        mr.month,
        String(mr.totalOrders),
        String(mr.deliveredQty),
        `$${mr.deliveredAmount.toFixed(2)}`,
        String(mr.pendingQty),
        `$${mr.pendingAmount.toFixed(2)}`,
        String(mr.returnedQty),
        `$${mr.totalAmount.toFixed(2)}`,
      ];
      vals.forEach((v, cIdx) => {
        const x = startX + cIdx * mW;
        doc.rect(x, y, mW, 19).fillAndStroke(rowBg, '#CBD5E1');
        doc.font(fontRegular).fontSize(8).fillColor('#0F172A').text(v, x + 4, y + 4.5, { width: mW - 8, align: cIdx === 3 || cIdx === 5 || cIdx === 7 ? 'right' : 'center' });
      });
      y += 19;
    });

    const totalVals = [
      loc.monthlyTotalLabel,
      String(monthly.totals.totalOrders),
      String(monthly.totals.deliveredQty),
      `$${monthly.totals.deliveredAmount.toFixed(2)}`,
      String(monthly.totals.pendingQty),
      `$${monthly.totals.pendingAmount.toFixed(2)}`,
      String(monthly.totals.returnedQty),
      `$${monthly.totals.totalAmount.toFixed(2)}`,
    ];
    totalVals.forEach((v, cIdx) => {
      const x = startX + cIdx * mW;
      doc.rect(x, y, mW, 20).fillAndStroke('#DCE6F1', '#1F4E78');
      doc.font(fontBold).fontSize(8.2).fillColor('#0B3D91').text(v, x + 4, y + 5, { width: mW - 8, align: cIdx === 3 || cIdx === 5 || cIdx === 7 ? 'right' : 'center' });
    });

    doc.end();
  });
}

/**
 * Generates a 100% vector text/table PDF in A4 Landscape with embedded KX Express logo
 * and Khmer OS Battambang / Khmer OS Muol Light / Arial typography.
 */
export async function generateVectorPdfBuffer(payload: ExportPayload): Promise<Buffer> {
  const chromiumBin = findChromiumBinary();
  if (!chromiumBin) {
    return generatePdfViaPdfKit(payload);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kx-pdf-'));
  const htmlPath = path.join(tmpDir, 'report.html');
  const pdfPath = path.join(tmpDir, 'report.pdf');

  try {
    const html = buildPrintableReportHtml(payload);
    fs.writeFileSync(htmlPath, html, 'utf8');

    await execFileAsync(
      chromiumBin,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--no-pdf-header-footer',
        `--print-to-pdf=${pdfPath}`,
        pathToFileURL(htmlPath).href,
      ],
      { timeout: 25000 },
    );

    if (fs.existsSync(pdfPath)) {
      const buf = fs.readFileSync(pdfPath);
      if (buf.length > 500) {
        return buf;
      }
    }
    return generatePdfViaPdfKit(payload);
  } catch (err) {
    console.warn('Chromium vector PDF fallback to PDFKit:', err instanceof Error ? err.message : err);
    return generatePdfViaPdfKit(payload);
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup error
    }
  }
}
