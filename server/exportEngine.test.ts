import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { TRANSLATIONS } from '../src/i18n/translations';
import type { Language, Order } from '../src/types/logistics';
import {
  buildPrintableReportHtml,
  generateExcelWorkbookBuffer,
  generateVectorPdfBuffer,
  getExportLocale,
} from './exportEngine';

const SAMPLE_ORDERS: Order[] = [
  {
    id: 'ord-1',
    orderCode: 'ORD-0001',
    no: 1,
    date: '2026-08-21',
    customerId: 'cus-1',
    customerName: 'Kung SeyHa',
    phoneNumber: '0968687438',
    trackingNumber: '435313447509536',
    amountUsd: 1.8,
    status: 'Delivered',
    isClosed: true,
    createdBy: 'admin',
    createdAt: '2026-08-21T00:00:00.000Z',
    updatedAt: '2026-08-21T00:00:00.000Z',
  },
  {
    id: 'ord-2',
    orderCode: 'ORD-0002',
    no: 2,
    date: '2026-08-24',
    customerId: 'cus-2',
    customerName: 'ស្រី ណុច',
    phoneNumber: '016953526',
    trackingNumber: '773436742616878',
    amountUsd: 4.5,
    status: 'Delivered',
    isClosed: true,
    createdBy: 'admin',
    createdAt: '2026-08-24T00:00:00.000Z',
    updatedAt: '2026-08-24T00:00:00.000Z',
  },
  {
    id: 'ord-3',
    orderCode: 'ORD-0003',
    no: 3,
    date: '2026-09-05',
    customerId: 'cus-3',
    customerName: 'HONG MOUYHONG',
    phoneNumber: '093592555',
    trackingNumber: 'YT764456530464',
    amountUsd: 6.8,
    status: 'Returned',
    isClosed: false,
    createdBy: 'admin',
    createdAt: '2026-09-05T00:00:00.000Z',
    updatedAt: '2026-09-05T00:00:00.000Z',
  },
  {
    id: 'ord-4',
    orderCode: 'ORD-0004',
    no: 4,
    date: '2026-12-12',
    customerId: 'cus-4',
    customerName: 'SOTHEA RITH',
    phoneNumber: '0968586999',
    trackingNumber: '435469588429016',
    amountUsd: 5.4,
    status: 'Pending',
    isClosed: false,
    createdBy: 'admin',
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
  },
];

function collectLeafPaths(obj: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (Array.isArray(obj)) {
    obj.forEach((v, idx) => {
      out.set(`${prefix}[${idx}]`, String(v));
    });
    return out;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const next = prefix ? `${prefix}.${k}` : k;
      const nested = collectLeafPaths(v, next);
      for (const [nk, nv] of nested) out.set(nk, nv);
    }
    return out;
  }
  out.set(prefix, String(obj ?? ''));
  return out;
}

test('TRANSLATIONS has identical non-empty keys across en, vi, and km', () => {
  const enLeaves = collectLeafPaths(TRANSLATIONS.en);
  const viLeaves = collectLeafPaths(TRANSLATIONS.vi);
  const kmLeaves = collectLeafPaths(TRANSLATIONS.km);

  assert.equal(viLeaves.size, enLeaves.size, 'Vietnamese key count matches English');
  assert.equal(kmLeaves.size, enLeaves.size, 'Khmer key count matches English');

  for (const [key] of enLeaves) {
    assert.ok((enLeaves.get(key) || '').trim().length > 0, `en.${key} must be non-empty`);
    assert.ok((viLeaves.get(key) || '').trim().length > 0, `vi.${key} must be non-empty`);
    assert.ok((kmLeaves.get(key) || '').trim().length > 0, `km.${key} must be non-empty`);
  }
});

test('Excel export applies requested Khmer & Vietnamese fonts, matching formulas, and landscape fit-to-width setup', async () => {
  const languages: Language[] = ['km', 'vi', 'en'];

  for (const lang of languages) {
    const loc = getExportLocale(lang);
    const buf = await generateExcelWorkbookBuffer({
      orders: SAMPLE_ORDERS,
      language: lang,
      periodLabel: '2026',
    });

    assert.ok(buf.length > 5000, `${lang} workbook buffer should be non-empty`);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as Parameters<ExcelJS.Workbook['xlsx']['load']>[0]);
    const sheet = wb.getWorksheet(loc.sheetTrackerName);
    assert.ok(sheet, `Expected worksheet "${loc.sheetTrackerName}"`);

    // Check print page setup prevents column squishing / split pages
    assert.equal(sheet.pageSetup.paperSize, 9);
    assert.equal(sheet.pageSetup.orientation, 'landscape');
    assert.equal(sheet.pageSetup.fitToPage, true);
    assert.equal(sheet.pageSetup.fitToWidth, 1);
    assert.equal(sheet.pageSetup.printTitlesRow, '1:7');

    // Check fonts requested by user
    const titleFont = sheet.getCell('A1').font?.name;
    const headerFont = sheet.getCell('A7').font?.name;
    const statusCellFont = sheet.getCell('H8').font?.name;
    const khmerCustomerCellFont = sheet.getCell('D9').font?.name; // 'ស្រី ណុច'

    if (lang === 'km') {
      assert.equal(titleFont, 'Khmer OS Muol Light');
      assert.equal(headerFont, 'Khmer OS Muol Light');
      assert.equal(statusCellFont, 'Khmer OS Battambang');
      assert.equal(khmerCustomerCellFont, 'Khmer OS Battambang');
    } else {
      assert.equal(titleFont, 'Arial');
      assert.equal(headerFont, 'Arial');
      assert.equal(statusCellFont, 'Arial');
      // Khmer customer names inside VI/EN reports automatically use Khmer OS Battambang!
      assert.equal(khmerCustomerCellFont, 'Khmer OS Battambang');
    }

    // Check formulas match the EXACT localized status & closing keywords (zero broken criteria)
    const deliveredFormula = (sheet.getCell('E5').value as ExcelJS.CellFormulaValue).formula;
    const returnedFormula = (sheet.getCell('H5').value as ExcelJS.CellFormulaValue).formula;
    const closedFormula = (sheet.getCell('I5').value as ExcelJS.CellFormulaValue).formula;

    assert.ok(
      deliveredFormula.includes(loc.statuses.Delivered),
      `Delivered formula in ${lang} should match "${loc.statuses.Delivered}"`,
    );
    assert.ok(
      returnedFormula.includes(loc.statuses.Returned),
      `Returned formula in ${lang} should match "${loc.statuses.Returned}"`,
    );
    assert.ok(
      closedFormula.includes(loc.closedMatchToken),
      `Closed formula in ${lang} should match "${loc.closedMatchToken}"`,
    );
    assert.equal((sheet.getCell('A5').value as ExcelJS.CellFormulaValue).result, 4);
    assert.equal((sheet.getCell('E5').value as ExcelJS.CellFormulaValue).result, 2);
    assert.equal((sheet.getCell('G5').value as ExcelJS.CellFormulaValue).result, 1);
    assert.equal((sheet.getCell('H5').value as ExcelJS.CellFormulaValue).result, 1);
    assert.equal((sheet.getCell('I5').value as ExcelJS.CellFormulaValue).result, 2);
  }
});

test('PDF HTML embeds Battambang/Moul/Arial fonts and balanced 100% column widths across km, vi, en', () => {
  const kmHtml = buildPrintableReportHtml({ orders: SAMPLE_ORDERS, language: 'km' });
  assert.ok(kmHtml.includes('Battambang-Regular.ttf'));
  assert.ok(kmHtml.includes('Moul-Regular.ttf'));
  assert.ok(kmHtml.includes("'Khmer OS Muol Light'"));
  assert.ok(kmHtml.includes("'Khmer OS Battambang'"));
  assert.ok(kmHtml.includes('សរុបការកុម្ម៉ង់'));

  const viHtml = buildPrintableReportHtml({ orders: SAMPLE_ORDERS, language: 'vi' });
  assert.ok(viHtml.includes("Arial, 'Times New Roman'"));
  assert.ok(viHtml.includes('Tên khách hàng'));
  assert.ok(viHtml.includes('Đã chốt · Đã thanh toán'));

  const enHtml = buildPrintableReportHtml({ orders: SAMPLE_ORDERS, language: 'en' });
  assert.ok(enHtml.includes('Customer Name'));
  assert.ok(enHtml.includes('Closed · Paid'));

  // Verify Order Details colgroup sums to 100%
  const dataTableMatch = kmHtml.match(/<table class="data-table">[\s\S]*?<colgroup>([\s\S]*?)<\/colgroup>/);
  assert.ok(dataTableMatch, 'data-table colgroup exists');
  const widths = [...dataTableMatch[1].matchAll(/width:([0-9.]+)%/g)].map((m) => Number(m[1]));
  const totalPct = widths.reduce((sum, w) => sum + w, 0);
  assert.equal(totalPct, 100, `Order Details colgroup widths must sum to 100%, got ${totalPct}`);
});

test('PDF generator produces valid vector PDF files for km, vi, and en', async () => {
  for (const lang of ['km', 'vi', 'en'] as Language[]) {
    const pdfBuf = await generateVectorPdfBuffer({
      orders: SAMPLE_ORDERS,
      language: lang,
      periodLabel: '2026',
    });
    assert.ok(pdfBuf.length > 8000, `${lang} PDF buffer should be substantial`);
    assert.equal(pdfBuf.subarray(0, 5).toString('ascii'), '%PDF-', `${lang} buffer must be a valid PDF`);
  }
});
