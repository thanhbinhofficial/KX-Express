import * as XLSX from 'xlsx';
import type { ParsedPdfRow } from '../types/logistics';
import { roundUsd } from './logisticsMath';

export interface ParsedExcelSheetResult {
  sheetName: string;
  headerRowIndex: number;
  rows: ParsedPdfRow[];
  skippedRows: number;
}

export interface ParsedExcelWorkbookResult {
  sheetNames: string[];
  selectedSheet: string;
  headerRowIndex: number;
  rows: ParsedPdfRow[];
  skippedRows: number;
}

interface ColumnMap {
  no: number;
  date: number;
  customerName: number;
  phoneNumber: number;
  trackingNumber: number;
  amountUsd: number;
  status: number;
  notes: number;
  paymentToCompany: number;
}

function normalizeHeaderCell(val: unknown): string {
  return String(val ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function detectColumns(headerRow: unknown[]): ColumnMap | null {
  const map: ColumnMap = {
    no: -1,
    date: -1,
    customerName: -1,
    phoneNumber: -1,
    trackingNumber: -1,
    amountUsd: -1,
    status: -1,
    notes: -1,
    paymentToCompany: -1,
  };

  headerRow.forEach((cell, idx) => {
    const h = normalizeHeaderCell(cell);
    if (!h) return;

    if (
      map.no === -1 &&
      (h === 'no' ||
        h === 'no.' ||
        h === 'stt' ||
        h === '#' ||
        h.includes('លេខរៀង') ||
        h.includes('េលខេរ') ||
        /\bno\.?\b/.test(h))
    ) {
      map.no = idx;
      return;
    }

    if (
      map.date === -1 &&
      (h.includes('date') ||
        h.includes('ngày') ||
        h.includes('ngay') ||
        h.includes('កាលបរិច្ឆេទ') ||
        h.includes('កាលបរ'))
    ) {
      map.date = idx;
      return;
    }

    if (
      map.customerName === -1 &&
      (h.includes('customer') ||
        h.includes('khách') ||
        h.includes('khach') ||
        h.includes('tên') ||
        h.includes('name') ||
        h.includes('ឈ្មោះ'))
    ) {
      map.customerName = idx;
      return;
    }

    if (
      map.phoneNumber === -1 &&
      (h.includes('phone') ||
        h.includes('sđt') ||
        h.includes('sdt') ||
        h.includes('điện thoại') ||
        h.includes('dien thoai') ||
        h.includes('tel') ||
        h.includes('ទូរស័ព្ទ'))
    ) {
      map.phoneNumber = idx;
      return;
    }

    if (
      map.trackingNumber === -1 &&
      (h.includes('tracking') ||
        h.includes('vận đơn') ||
        h.includes('van don') ||
        h.includes('bញ្ញើ') ||
        h.includes('បញ្ញើ') ||
        h.includes('កូដ'))
    ) {
      map.trackingNumber = idx;
      return;
    }

    if (
      map.amountUsd === -1 &&
      (h.includes('amount') ||
        h.includes('số tiền') ||
        h.includes('so tien') ||
        h.includes('tiền') ||
        h.includes('usd') ||
        h.includes('($)') ||
        h.includes('price') ||
        h.includes('fee') ||
        h.includes('ទឹកប្រាក់'))
    ) {
      map.amountUsd = idx;
      return;
    }

    if (
      map.status === -1 &&
      (h.includes('status') ||
        h.includes('trạng thái') ||
        h.includes('trang thai') ||
        h.includes('tình trạng') ||
        h.includes('ស្ថានភាព'))
    ) {
      map.status = idx;
      return;
    }

    if (
      map.paymentToCompany === -1 &&
      (h.includes('company') || h.includes('công ty') || h.includes('cong ty') || h.includes('ក្រុមហ៊ុន'))
    ) {
      map.paymentToCompany = idx;
      return;
    }

    if (
      map.notes === -1 &&
      (h.includes('note') ||
        h.includes('ghi chú') ||
        h.includes('ghi chu') ||
        h.includes('remark') ||
        h.includes('កំណត់ចំណាំ'))
    ) {
      map.notes = idx;
    }
  });

  // Require at least customerName + (amountUsd or trackingNumber or date) to confirm real header row
  const score = [
    map.customerName !== -1,
    map.date !== -1,
    map.trackingNumber !== -1,
    map.amountUsd !== -1,
    map.phoneNumber !== -1,
    map.status !== -1,
  ].filter(Boolean).length;

  if (map.customerName !== -1 && score >= 3) {
    return map;
  }
  return null;
}

export function parseExcelDateCell(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 90000) {
    // Excel 1900 date serial epoch (25569 = 1970-01-01 UTC)
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    const dt = new Date(utcMs);
    if (!Number.isNaN(dt.getTime())) {
      const y = String(dt.getUTCFullYear()).padStart(4, '0');
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  const s = String(raw).trim();
  if (!s) return '';

  // ISO YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY (standard Cambodia / Vietnam / KX Express tracker format)
  const dmyMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmyMatch) {
    const p1 = Number(dmyMatch[1]);
    const p2 = Number(dmyMatch[2]);
    let year = Number(dmyMatch[3]);
    if (year < 100) year += 2000;

    // Default DD/MM/YYYY; if p2 > 12 and p1 <= 12, swap as MM/DD/YYYY
    let day = p1;
    let month = p2;
    if (p2 > 12 && p1 <= 12) {
      month = p1;
      day = p2;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return '';
}

export function parseExcelAmountCell(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? roundUsd(raw) : null;
  }

  let s = String(raw)
    .replace(/\$/g, '')
    .replace(/usd/gi, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s === '-' || s === '#REF!' || s === '#VALUE!') return null;

  // Handle European decimal comma like "1,80" or "154,20" vs thousand separator "1,250.50"
  if (s.includes(',') && !s.includes('.')) {
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      s = `${parts[0]}.${parts[1]}`;
    } else {
      s = s.replace(/,/g, '');
    }
  } else {
    s = s.replace(/,/g, '');
  }

  const num = Number(s);
  if (!Number.isFinite(num) || num < 0) return null;
  return roundUsd(num);
}

function formatCellAsText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return '';
    // Avoid scientific notation for long tracking numbers
    if (Math.abs(raw) >= 1e12 && Number.isInteger(raw)) {
      return raw.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 0 });
    }
    return String(raw).trim();
  }
  return String(raw).replace(/\r?\n/g, ' ').trim();
}

function isSummaryOrStopRow(row: unknown[]): boolean {
  const joined = row
    .map((c) => normalizeHeaderCell(c))
    .filter(Boolean)
    .join(' ');
  if (!joined) return false;
  return (
    joined.includes('total amount') ||
    joined.includes('monthly summary') ||
    joined.includes('សរុបទាំងអស់') ||
    joined.includes('របាយការណ៍សរុប') ||
    joined.includes('tổng cộng') ||
    joined.includes('báo cáo tổng hợp')
  );
}

/**
 * Pure deterministic grid parser: detects the shipment table header row and extracts
 * every valid order row verbatim while skipping banners, blank lines, and summary footers.
 */
export function parseExcelRowsFromGrid(grid: unknown[][]): Omit<ParsedExcelSheetResult, 'sheetName'> {
  let headerRowIndex = -1;
  let colMap: ColumnMap | null = null;

  const scanLimit = Math.min(grid.length, 30);
  for (let i = 0; i < scanLimit; i++) {
    const row = grid[i];
    if (!Array.isArray(row) || row.length === 0) continue;
    const detected = detectColumns(row);
    if (detected) {
      headerRowIndex = i;
      colMap = detected;
      break;
    }
  }

  if (!colMap || headerRowIndex === -1) {
    return { headerRowIndex: -1, rows: [], skippedRows: grid.length };
  }

  const rows: ParsedPdfRow[] = [];
  let skippedRows = 0;

  for (let i = headerRowIndex + 1; i < grid.length; i++) {
    const row = grid[i];
    if (!Array.isArray(row)) {
      skippedRows += 1;
      continue;
    }

    const nonEmptyCount = row.filter((c) => c !== null && c !== undefined && String(c).trim() !== '').length;
    if (nonEmptyCount === 0) {
      skippedRows += 1;
      continue;
    }

    // Stop when reaching the Monthly Summary Report or Grand Total section at the bottom
    if (isSummaryOrStopRow(row)) {
      const joined = row.map((c) => normalizeHeaderCell(c)).join(' ');
      if (joined.includes('monthly summary') || joined.includes('របាយការណ៍សរុប')) {
        break;
      }
      skippedRows += 1;
      continue;
    }

    // Skip repeated headers (common when Excel sheets were pasted from multi-page PDFs)
    if (detectColumns(row)) {
      skippedRows += 1;
      continue;
    }

    const rawNo = colMap.no !== -1 ? row[colMap.no] : null;
    const rawDate = colMap.date !== -1 ? row[colMap.date] : null;
    const rawCustomer = colMap.customerName !== -1 ? row[colMap.customerName] : null;
    const rawPhone = colMap.phoneNumber !== -1 ? row[colMap.phoneNumber] : null;
    const rawTracking = colMap.trackingNumber !== -1 ? row[colMap.trackingNumber] : null;
    const rawAmount = colMap.amountUsd !== -1 ? row[colMap.amountUsd] : null;
    const rawStatus = colMap.status !== -1 ? row[colMap.status] : null;
    const rawNotes = colMap.notes !== -1 ? row[colMap.notes] : null;
    const rawCompany = colMap.paymentToCompany !== -1 ? row[colMap.paymentToCompany] : null;

    const customerName = formatCellAsText(rawCustomer);
    const trackingNumber = formatCellAsText(rawTracking);
    const date = parseExcelDateCell(rawDate);
    const amountUsd = parseExcelAmountCell(rawAmount);
    const phoneNumber = formatCellAsText(rawPhone);
    const rawStatusStr = formatCellAsText(rawStatus);
    const notes = formatCellAsText(rawNotes);
    const paymentToCompany = formatCellAsText(rawCompany);

    // Ignore trailing rows that only have a sequence number or summary formula with no customer/tracking/date
    if (!customerName && !trackingNumber && !date) {
      skippedRows += 1;
      continue;
    }

    let parsedNo: number | null = null;
    if (rawNo !== null && rawNo !== undefined && String(rawNo).trim() !== '') {
      const cleanedNo = Number(String(rawNo).replace(/[#\s]/g, ''));
      if (Number.isInteger(cleanedNo) && cleanedNo >= 1) {
        parsedNo = cleanedNo;
      }
    }

    rows.push({
      no: parsedNo,
      date,
      customerName,
      phoneNumber,
      trackingNumber,
      amountUsd,
      status: rawStatusStr || 'Pending',
      ...(notes ? { notes } : {}),
      ...(paymentToCompany ? { paymentToCompany } : {}),
    });
  }

  return {
    headerRowIndex,
    rows,
    skippedRows,
  };
}

/**
 * Parses an uploaded Excel (.xlsx / .xls / .csv) ArrayBuffer on the client.
 * Auto-selects the first worksheet that matches a shipment tracker table, or parses `preferredSheet`.
 */
export function parseExcelWorkbookBuffer(
  buffer: ArrayBuffer | Uint8Array,
  preferredSheet?: string,
): ParsedExcelWorkbookResult {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetNames = workbook.SheetNames;

  if (sheetNames.length === 0) {
    return {
      sheetNames: [],
      selectedSheet: '',
      headerRowIndex: -1,
      rows: [],
      skippedRows: 0,
    };
  }

  const parseSheet = (name: string): ParsedExcelSheetResult => {
    const ws = workbook.Sheets[name];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: '',
      raw: true,
    });
    const parsed = parseExcelRowsFromGrid(grid);
    return { sheetName: name, ...parsed };
  };

  if (preferredSheet && sheetNames.includes(preferredSheet)) {
    const chosen = parseSheet(preferredSheet);
    return {
      sheetNames,
      selectedSheet: chosen.sheetName,
      headerRowIndex: chosen.headerRowIndex,
      rows: chosen.rows,
      skippedRows: chosen.skippedRows,
    };
  }

  // Try all sheets to pick the first one with parsed shipment rows
  let fallbackResult: ParsedExcelSheetResult | null = null;
  for (const name of sheetNames) {
    const result = parseSheet(name);
    if (!fallbackResult) fallbackResult = result;
    if (result.rows.length > 0) {
      return {
        sheetNames,
        selectedSheet: result.sheetName,
        headerRowIndex: result.headerRowIndex,
        rows: result.rows,
        skippedRows: result.skippedRows,
      };
    }
  }

  const final = fallbackResult!;
  return {
    sheetNames,
    selectedSheet: final.sheetName,
    headerRowIndex: final.headerRowIndex,
    rows: final.rows,
    skippedRows: final.skippedRows,
  };
}

/**
 * Downloads a ready-to-fill KX Express Excel import template (.xlsx).
 */
export function downloadExcelImportTemplate(): void {
  const rows = [
    ['KX Express KRONG AREYKSAT BRANCH'],
    ['CHINA SHIPMENT RECEIVING TO CAMPUCHEA'],
    [],
    [
      'No.',
      'Date',
      'Customer Name',
      'Phone Number',
      'Tracking No.',
      'Amount ($)',
      'Status',
      'Notes',
    ],
    [1, '16/12/2026', 'SOTHEA RITH', '0968586999', 'YT7659835449001', 4.5, 'Pending', 'Hold at shelf A1'],
    [2, '16/12/2026', 'HONG MOUYHONG', '093592555', 'P0509912', 6.8, 'Delivered', ''],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 14 },
    { wch: 22 },
    { wch: 15 },
    { wch: 22 },
    { wch: 13 },
    { wch: 18 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Delivery Tracker');
  XLSX.writeFile(wb, 'KX-Express-Import-Template.xlsx');
}
