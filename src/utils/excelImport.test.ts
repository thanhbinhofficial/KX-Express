import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  parseExcelAmountCell,
  parseExcelDateCell,
  parseExcelRowsFromGrid,
  parseExcelWorkbookBuffer,
} from './excelImport';
import { analyzeImportRows } from './logisticsMath';
import { DEMO_ORDERS } from '../data/seedData';

test('parseExcelDateCell handles Excel serial numbers, DD/MM/YYYY, and ISO dates', () => {
  assert.equal(parseExcelDateCell('21/08/2026'), '2026-08-21');
  assert.equal(parseExcelDateCell('3/11/2026'), '2026-11-03');
  assert.equal(parseExcelDateCell('2026-12-16'), '2026-12-16');
  // Excel serial date for 2026-08-21 is 46255
  assert.equal(parseExcelDateCell(46255), '2026-08-21');
  assert.equal(parseExcelDateCell(''), '');
});

test('parseExcelAmountCell parses numeric, US dollar, and European comma currency cleanly', () => {
  assert.equal(parseExcelAmountCell(15.3), 15.3);
  assert.equal(parseExcelAmountCell('$1,80'), 1.8);
  assert.equal(parseExcelAmountCell('$154,20'), 154.2);
  assert.equal(parseExcelAmountCell('$0,00'), 0);
  assert.equal(parseExcelAmountCell('7.40 USD'), 7.4);
  assert.equal(parseExcelAmountCell('#REF!'), null);
  assert.equal(parseExcelAmountCell(''), null);
});

test('parseExcelWorkbookBuffer parses KX Express bilingual Excel sheets, skips banners/totals, and integrates with analyzeImportRows', () => {
  const sheetData: unknown[][] = [
    ['KX Express KRONG AREYKSAT BRANCH'],
    ['CHINA SHIPMENT RECEIVING TO CAMPUCHEA'],
    ['Total Orders', 'Total Amount', 'Delivered', 'Pending'],
    [4, '$37.60', 2, 1],
    [
      'លេខរៀង / No.',
      'កាលបរិច្ឆេទ / Date',
      'ឈ្មោះអតិថិជន / Customer Name',
      'លេខទូរស័ព្ទ / Phone Number',
      'លេខកូដបញ្ញើ / Tracking No.',
      'ចំនួនទឹកប្រាក់ ($) / Amount ($)',
      'ស្ថានភាព / Status',
      'Notes',
    ],
    // Row 1: Brand new order with Khmer/English bilingual status and comma currency
    [1, '16/12/2026', 'Sok Dara', '0961234567', 'YT999000111222', '$4,50', 'បានចេញ / Delivered', 'Express'],
    // Row 2: Duplicate tracking of existing #50 (P0507709)
    [2, '9/12/2026', 'SOTHEA RITH', '0968586999', 'P0507709', '$15,30', 'បានចេញ / Delivered', ''],
    // Row 3: Valid order with blank tracking number (common in KX Express tracker) + Vietnamese status
    [3, '16/12/2026', 'Nika Meas', '012889900', '', '$8.20', 'Đang chờ', 'Hold shelf B1'],
    // Row 4: Returned order with Khmer status
    [4, '16/12/2026', 'Vicheka', '070556677', 'P0599887', 9.6, 'បង្វិលសងវិញ / Returned', ''],
    // Summary footer rows that MUST be skipped
    ['', '', '', '', 'សរុបទាំងអស់ / TOTAL AMOUNT', '$37,60', '', ''],
    ['របាយការណ៍សរុបប្រចាំខែ / MONTHLY SUMMARY REPORT'],
    ['2026-12', 4, 2, '$19,80', 1, '$8,20', 1],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  XLSX.utils.book_append_sheet(wb, ws, 'Delivery Tracker');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  const parsed = parseExcelWorkbookBuffer(buf);
  assert.equal(parsed.selectedSheet, 'Delivery Tracker');
  assert.equal(parsed.headerRowIndex, 4);
  assert.equal(parsed.rows.length, 4);

  assert.equal(parsed.rows[0].customerName, 'Sok Dara');
  assert.equal(parsed.rows[0].date, '2026-12-16');
  assert.equal(parsed.rows[0].amountUsd, 4.5);
  assert.equal(parsed.rows[2].trackingNumber, '');
  assert.equal(parsed.rows[2].amountUsd, 8.2);

  // Feed directly into analyzeImportRows against existing 53 DEMO_ORDERS
  const analysis = analyzeImportRows(parsed.rows, DEMO_ORDERS, 54);
  assert.equal(analysis.totalRowsRead, 4);
  assert.equal(analysis.readyCount, 3);
  assert.equal(analysis.duplicateCount, 1);
  assert.equal(analysis.reviewCount, 0);
  assert.equal(analysis.readyTotalAmountUsd, 22.3); // 4.50 + 8.20 + 9.60
  // Existing #1..#53 collide with Excel's 1..4, so new orders auto-number #54, #55, #56
  const readyNos = analysis.items.filter((i) => i.classification === 'ready').map((i) => i.no);
  assert.deepEqual(readyNos, [54, 55, 56]);
  assert.equal(analysis.afterStats.orderCount, 56);
});

test('parseExcelRowsFromGrid skips blank sheets gracefully', () => {
  const empty = parseExcelRowsFromGrid([[], ['Just a title']]);
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.headerRowIndex, -1);
});
