import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeImportRows,
  calculateShippingFee,
  computeCustomerSummaries,
  computeDashboardMetrics,
  computeMonthlySummaryReport,
  computeOrderPaymentSummary,
  computePeriodSummary,
  computeReportMetrics,
  computeWarehouseOperationsSummary,
  filterOrdersByMonthFilter,
  findMissingOfficialRows,
  getNextOrderNo,
  groupOrdersByCustomer,
  groupOrdersByYearMonth,
  matchesOperationFilter,
  parseAndSumAmountExpression,
  parseMultiTrackingInput,
  searchOrdersByTrackingList,
  sumSelectedOrders,
} from './logisticsMath';
import {
  DEMO_COMPANY_PAYMENTS,
  DEMO_CUSTOMER_PAYMENTS,
  DEMO_CUSTOMERS,
  DEMO_ORDERS,
  OFFICIAL_TRACKER_53_ROWS,
} from '../data/seedData';
import type { CompanyPayment, Customer, CustomerPayment, Order } from '../types/logistics';

const sampleCustomers: Customer[] = [
  {
    id: 'cus-1',
    customerCode: 'CUS-00001',
    fullName: 'Sokha Chan',
    phoneNumber: '012 345 678',
    createdBy: 'uid-1',
    createdAt: '2026-11-01T08:00:00Z',
    updatedAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 'cus-2',
    customerCode: 'CUS-00002',
    fullName: 'Nguyen Van Minh',
    phoneNumber: '096 888 999',
    createdBy: 'uid-1',
    createdAt: '2026-11-02T08:00:00Z',
    updatedAt: '2026-11-02T08:00:00Z',
  },
];

const sampleOrders: Order[] = [
  {
    id: 'ord-1',
    orderCode: 'ORD-000010',
    no: 10,
    date: '2026-11-10',
    customerId: 'cus-1',
    customerName: 'Sokha Chan',
    phoneNumber: '012 345 678',
    trackingNumber: 'YT100001',
    amountUsd: 45.5,
    status: 'Delivered',
    notes: 'Box 2kg',
    paymentToCompany: 'Paid 20',
    paymentToCompanyAmount: 20,
    createdBy: 'uid-1',
    createdAt: '2026-11-10T08:00:00Z',
    updatedAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 'ord-2',
    orderCode: 'ORD-000011',
    no: 11,
    date: '2026-11-15',
    customerId: 'cus-1',
    customerName: 'Sokha Chan',
    phoneNumber: '012 345 678',
    trackingNumber: 'JT200002',
    amountUsd: 30,
    status: 'Pending',
    createdBy: 'uid-1',
    createdAt: '2026-11-15T08:00:00Z',
    updatedAt: '2026-11-15T08:00:00Z',
  },
  {
    id: 'ord-3',
    orderCode: 'ORD-000012',
    no: 12,
    date: '2026-10-20',
    customerId: 'cus-2',
    customerName: 'Nguyen Van Minh',
    phoneNumber: '096 888 999',
    trackingNumber: 'SF300003',
    amountUsd: 25,
    status: 'Returned',
    createdBy: 'uid-1',
    createdAt: '2026-10-20T08:00:00Z',
    updatedAt: '2026-10-20T08:00:00Z',
  },
];

const sampleCustomerPayments: CustomerPayment[] = [
  {
    id: 'pay-1',
    paymentCode: 'PAY-000001',
    orderId: 'ord-1',
    orderCode: 'ORD-000010',
    customerId: 'cus-1',
    customerName: 'Sokha Chan',
    paymentDate: '2026-11-11',
    amountUsd: 20,
    paymentMethod: 'ABA',
    createdBy: 'uid-1',
    createdAt: '2026-11-11T08:00:00Z',
  },
  {
    id: 'pay-2',
    paymentCode: 'PAY-000002',
    orderId: 'ord-1',
    orderCode: 'ORD-000010',
    customerId: 'cus-1',
    customerName: 'Sokha Chan',
    paymentDate: '2026-11-12',
    amountUsd: 10,
    paymentMethod: 'Cash',
    createdBy: 'uid-1',
    createdAt: '2026-11-12T08:00:00Z',
  },
];

const sampleCompanyPayments: CompanyPayment[] = [
  {
    id: 'cmp-1',
    paymentCode: 'CMP-000001',
    orderId: 'ord-1',
    orderCode: 'ORD-000010',
    customerName: 'Sokha Chan',
    paymentDate: '2026-11-11',
    amountUsd: 22,
    paymentMethod: 'Bank Transfer',
    createdBy: 'uid-1',
    createdAt: '2026-11-11T09:00:00Z',
  },
];

test('getNextOrderNo preserves old highest sequence and increments cleanly', () => {
  assert.equal(getNextOrderNo(sampleOrders, 1), 13);
  assert.equal(getNextOrderNo(sampleOrders, 20), 20);
  assert.equal(getNextOrderNo([], 1), 1);
});

test('Delivered status does NOT automatically mark an order as paid', () => {
  const summary = computeOrderPaymentSummary(
    sampleOrders[0],
    sampleCustomerPayments,
    sampleCompanyPayments,
  );
  assert.equal(summary.totalAmount, 45.5);
  assert.equal(summary.customerPaid, 30);
  assert.equal(summary.customerRemaining, 15.5);
  assert.equal(summary.isCustomerPaid, false);
  assert.equal(summary.companyPaid, 22);
});

test('Dashboard metrics aggregate counts, amounts, paid, and unpaid accurately', () => {
  const metrics = computeDashboardMetrics(
    sampleOrders,
    sampleCustomers,
    sampleCustomerPayments,
    sampleCompanyPayments,
  );
  assert.equal(metrics.totalOrders, 3);
  assert.equal(metrics.totalAmountUsd, 100.5);
  assert.equal(metrics.deliveredCount, 1);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.returnedCount, 1);
  assert.equal(metrics.paidAmount, 30);
  assert.equal(metrics.unpaidAmount, 70.5);
  assert.equal(metrics.unpaidCount, 3);
  assert.equal(metrics.totalCustomers, 2);
  assert.equal(metrics.totalCompanyPaid, 22);
});

test('Customer summaries keep separate orders unmerged while summing totals', () => {
  const summaries = computeCustomerSummaries(
    sampleCustomers,
    sampleOrders,
    sampleCustomerPayments,
  );
  const sokha = summaries.find((c) => c.id === 'cus-1');
  assert.ok(sokha);
  assert.equal(sokha.totalOrders, 2);
  assert.equal(sokha.totalAmount, 75.5);
  assert.equal(sokha.deliveredOrders, 1);
  assert.equal(sokha.pendingOrders, 1);
  assert.equal(sokha.totalPaid, 30);
  assert.equal(sokha.outstandingBalance, 45.5);
});

test('Report metrics filter correctly by this_month and last_month', () => {
  const refDate = new Date('2026-11-16T10:00:00Z');
  const novReport = computeReportMetrics(
    sampleOrders,
    sampleCustomerPayments,
    sampleCompanyPayments,
    'this_month',
    '',
    '',
    refDate,
  );
  assert.equal(novReport.totalOrders, 2);
  assert.equal(novReport.totalShipmentAmount, 75.5);
  assert.equal(novReport.deliveredQuantity, 1);
  assert.equal(novReport.pendingQuantity, 1);
  assert.equal(novReport.totalCustomerPayments, 30);
  assert.equal(novReport.outstandingBalance, 45.5);

  const octReport = computeReportMetrics(
    sampleOrders,
    sampleCustomerPayments,
    sampleCompanyPayments,
    'last_month',
    '',
    '',
    refDate,
  );
  assert.equal(octReport.totalOrders, 1);
  assert.equal(octReport.returnedQuantity, 1);
  assert.equal(octReport.returnedAmount, 25);
});

test('PDF import analysis catches duplicate tracking, flags unclear rows, and computes before/after comparison', () => {
  const analysis = analyzeImportRows(
    [
      {
        no: 13,
        date: '2026-11-16',
        customerName: 'Dara Kem',
        phoneNumber: '017 111 222',
        trackingNumber: 'ZTO999888',
        amountUsd: 18.25,
        status: 'Delivered',
        notes: 'Fragile',
      },
      {
        no: 14,
        date: '2026-11-16',
        customerName: 'Sokha Chan',
        phoneNumber: '012 345 678',
        trackingNumber: 'YT100001', // duplicate of existing
        amountUsd: 45.5,
        status: 'Delivered',
      },
      {
        no: 15,
        date: '2026-11-16',
        customerName: 'Vannak',
        phoneNumber: '095 222 333',
        trackingNumber: 'JT777666',
        amountUsd: null, // unclear amount -> needs review
        status: 'Pending',
        needsReviewReason: 'Amount column smudged',
      },
    ],
    sampleOrders,
    13,
  );

  assert.equal(analysis.totalRowsRead, 3);
  assert.equal(analysis.readyCount, 1);
  assert.equal(analysis.duplicateCount, 1);
  assert.equal(analysis.reviewCount, 1);
  assert.equal(analysis.readyTotalAmountUsd, 18.25);
  assert.equal(analysis.beforeStats.orderCount, 3);
  assert.equal(analysis.afterStats.orderCount, 4);
  assert.equal(analysis.afterStats.totalAmountUsd, 118.75);
});

test('Multi-tracking search matches multiple codes and reports missing codes', () => {
  const queries = parseMultiTrackingInput('YT100001, sf300003\nUNKNOWN999');
  const result = searchOrdersByTrackingList(sampleOrders, queries);
  assert.equal(result.matched.length, 2);
  assert.deepEqual(result.notFound, ['UNKNOWN999']);
});

test('Cancelled orders are excluded from valid Total Orders and Total Amount, and Returned is kept separate from Delivered', () => {
  const mixedOrders: Order[] = [
    ...sampleOrders,
    {
      id: 'ord-cancel',
      orderCode: 'ORD-000013',
      no: 13,
      date: '2026-11-18',
      customerId: 'cus-2',
      customerName: 'Nguyen Van Minh',
      phoneNumber: '096 888 999',
      trackingNumber: 'CNX0001',
      amountUsd: 999.99,
      status: 'Cancelled',
      createdBy: 'uid-1',
      createdAt: '2026-11-18T08:00:00Z',
      updatedAt: '2026-11-18T08:00:00Z',
    },
  ];

  const period = computePeriodSummary(mixedOrders);
  assert.equal(period.totalOrders, 3);
  assert.equal(period.totalAmount, 100.5);
  assert.equal(period.deliveredQty, 1);
  assert.equal(period.deliveredAmount, 45.5);
  assert.equal(period.pendingQty, 1);
  assert.equal(period.pendingAmount, 30);
  assert.equal(period.returnedQty, 1);
  assert.equal(period.returnedAmount, 25);
  assert.equal(period.cancelledQty, 1);

  const dash = computeDashboardMetrics(
    mixedOrders,
    sampleCustomers,
    sampleCustomerPayments,
    sampleCompanyPayments,
  );
  assert.equal(dash.totalOrders, 3);
  assert.equal(dash.totalAmountUsd, 100.5);
});

test('Monthly Summary Report auto-generates month rows chronologically and excludes Cancelled orders', () => {
  const multiMonthOrders: Order[] = [
    { ...sampleOrders[0], id: 'm1', no: 1, date: '2026-08-21', amountUsd: 10, status: 'Delivered' },
    { ...sampleOrders[0], id: 'm2', no: 2, date: '2026-08-24', amountUsd: 5.5, status: 'Pending' },
    { ...sampleOrders[0], id: 'm3', no: 3, date: '2026-09-05', amountUsd: 12, status: 'Returned' },
    { ...sampleOrders[0], id: 'm4', no: 4, date: '2026-10-04', amountUsd: 20, status: 'Delivered' },
    { ...sampleOrders[0], id: 'm5', no: 5, date: '2026-11-13', amountUsd: 22.5, status: 'Delivered' },
    { ...sampleOrders[0], id: 'm6', no: 6, date: '2026-12-01', amountUsd: 8, status: 'Pending' },
    { ...sampleOrders[0], id: 'm7', no: 7, date: '2026-12-02', amountUsd: 100, status: 'Cancelled' },
  ];

  const report = computeMonthlySummaryReport(multiMonthOrders);
  assert.deepEqual(
    report.rows.map((r) => r.month),
    ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
  );
  assert.equal(report.rows[0].totalOrders, 2);
  assert.equal(report.rows[0].deliveredQty, 1);
  assert.equal(report.rows[0].deliveredAmount, 10);
  assert.equal(report.rows[0].pendingQty, 1);
  assert.equal(report.rows[0].pendingAmount, 5.5);

  assert.equal(report.rows[1].returnedQty, 1);
  assert.equal(report.rows[1].returnedAmount, 12);
  assert.equal(report.rows[1].deliveredAmount, 0);

  assert.equal(report.rows[4].totalOrders, 1); // Cancelled order in Dec excluded
  assert.equal(report.totals.totalOrders, 6);
  assert.equal(report.totals.totalAmount, 78);
  assert.equal(report.totals.deliveredAmount, 52.5);
  assert.equal(report.totals.pendingAmount, 13.5);
  assert.equal(report.totals.returnedQty, 1);
});

test('Month and Year filter filters August, September, October, and November accurately', () => {
  const multiMonthOrders: Order[] = [
    { ...sampleOrders[0], id: 'a1', date: '2026-08-21', amountUsd: 1.8 },
    { ...sampleOrders[0], id: 's1', date: '2026-09-05', amountUsd: 3.6 },
    { ...sampleOrders[0], id: 'o1', date: '2026-10-04', amountUsd: 1.8 },
    { ...sampleOrders[0], id: 'n1', date: '2026-11-15', amountUsd: 11.7 },
  ];

  const aug = filterOrdersByMonthFilter(multiMonthOrders, {
    mode: 'month_year',
    month: '08',
    year: '2026',
    preset: 'all_time',
    customStart: '',
    customEnd: '',
  });
  assert.equal(aug.length, 1);
  assert.equal(aug[0].id, 'a1');

  const nov = filterOrdersByMonthFilter(multiMonthOrders, {
    mode: 'month_year',
    month: '11',
    year: '2026',
    preset: 'all_time',
    customStart: '',
    customEnd: '',
  });
  assert.equal(nov.length, 1);
  assert.equal(nov[0].id, 'n1');

  const all = filterOrdersByMonthFilter(multiMonthOrders, {
    mode: 'preset',
    month: 'ALL',
    year: 'ALL',
    preset: 'all_time',
    customStart: '',
    customEnd: '',
  });
  assert.equal(all.length, 4);
});

test('Weight shipping fee calculation rounds USD accurately without NaN', () => {
  assert.equal(calculateShippingFee(2.5, 1.8), 4.5);
  assert.equal(calculateShippingFee(0, 1.8), 0);
  assert.equal(calculateShippingFee(-3, 2), 0);
  assert.equal(calculateShippingFee(Number.NaN, 2), 0);
});

test('parseAndSumAmountExpression adds multiple parcel amounts accurately and rejects invalid input', () => {
  const res1 = parseAndSumAmountExpression('1.80 + 3.60 + 4.60');
  assert.equal(res1.valid, true);
  assert.deepEqual(res1.items, [1.8, 3.6, 4.6]);
  assert.equal(res1.total, 10);

  const res2 = parseAndSumAmountExpression('$1,80 + $2,40');
  assert.equal(res2.valid, true);
  assert.deepEqual(res2.items, [1.8, 2.4]);
  assert.equal(res2.total, 4.2);

  const res3 = parseAndSumAmountExpression('4.70\n3.20\n3.00');
  assert.equal(res3.valid, true);
  assert.equal(res3.total, 10.9);

  const invalid = parseAndSumAmountExpression('1.80 + abc');
  assert.equal(invalid.valid, false);
  assert.equal(invalid.total, 0);
});

test('computeWarehouseOperationsSummary separates In Warehouse, Dispatched, Returned, Closed, and Open orders', () => {
  const opsOrders: Order[] = [
    { ...sampleOrders[0], id: 'o1', status: 'Delivered', amountUsd: 10, isClosed: true },
    { ...sampleOrders[1], id: 'o2', status: 'Arrived', amountUsd: 5.5, isClosed: false },
    { ...sampleOrders[1], id: 'o3', status: 'Ready for Pickup', amountUsd: 4.5, isClosed: false },
    { ...sampleOrders[2], id: 'o4', status: 'Returned', amountUsd: 1.8, isClosed: true },
    { ...sampleOrders[2], id: 'o5', status: 'Cancelled', amountUsd: 99, isClosed: false },
  ];

  const ops = computeWarehouseOperationsSummary(opsOrders);
  assert.equal(ops.totalValidCount, 4);
  assert.equal(ops.totalValidAmount, 21.8);
  assert.equal(ops.inWarehouseCount, 2);
  assert.equal(ops.inWarehouseAmount, 10);
  assert.equal(ops.dispatchedCount, 1);
  assert.equal(ops.dispatchedAmount, 10);
  assert.equal(ops.returnedCount, 1);
  assert.equal(ops.returnedAmount, 1.8);
  assert.equal(ops.closedCount, 2);
  assert.equal(ops.closedAmount, 11.8);
  assert.equal(ops.openCount, 2);
  assert.equal(ops.openAmount, 10);

  assert.equal(matchesOperationFilter(opsOrders[0], 'CLOSED'), true);
  assert.equal(matchesOperationFilter(opsOrders[1], 'IN_WAREHOUSE'), true);
  assert.equal(matchesOperationFilter(opsOrders[3], 'RETURNED'), true);
});

test('sumSelectedOrders sums selected orders amounts, customer paid, and remaining balances', () => {
  const selected = new Set(['ord-1', 'ord-2']);
  const sum = sumSelectedOrders(
    sampleOrders,
    selected,
    sampleCustomerPayments,
    sampleCompanyPayments,
  );
  assert.equal(sum.selectedCount, 2);
  assert.equal(sum.validCount, 2);
  assert.equal(sum.totalAmountUsd, 75.5);
  assert.equal(sum.customerPaidUsd, 30);
  assert.equal(sum.customerRemainingUsd, 45.5);
  assert.equal(sum.dispatchedCount, 1);
  assert.equal(sum.inWarehouseCount, 1);
});

test('groupOrdersByYearMonth splits orders into Year -> Month sections newest first with accurate subtotals', () => {
  const multiYear: Order[] = [
    { ...sampleOrders[0], id: 'y1', no: 1, date: '2026-08-21', amountUsd: 1.8, status: 'Delivered', isClosed: true },
    { ...sampleOrders[0], id: 'y2', no: 2, date: '2026-11-15', amountUsd: 11.7, status: 'Delivered', isClosed: false },
    { ...sampleOrders[0], id: 'y3', no: 3, date: '2027-01-05', amountUsd: 6.4, status: 'Arrived', isClosed: false },
  ];

  const grouped = groupOrdersByYearMonth(multiYear);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].year, '2027');
  assert.equal(grouped[0].totalAmount, 6.4);
  assert.equal(grouped[0].months[0].yearMonth, '2027-01');
  assert.equal(grouped[0].months[0].inWarehouseCount, 1);

  assert.equal(grouped[1].year, '2026');
  assert.equal(grouped[1].totalOrders, 2);
  assert.equal(grouped[1].totalAmount, 13.5);
  assert.equal(grouped[1].months[0].yearMonth, '2026-11');
  assert.equal(grouped[1].months[1].yearMonth, '2026-08');
  assert.equal(grouped[1].months[1].closedCount, 1);
});

test('Official 53-row KX Express dataset matches PDF grand total $175.10 and exact status counts', () => {
  assert.equal(OFFICIAL_TRACKER_53_ROWS.length, 53);
  assert.equal(DEMO_ORDERS.length, 53);

  const summary = computePeriodSummary(DEMO_ORDERS);
  assert.equal(summary.totalOrders, 53);
  assert.equal(summary.totalAmount, 175.1);
  assert.equal(summary.deliveredQty, 51);
  assert.equal(summary.deliveredAmount, 167.9);
  assert.equal(summary.pendingQty, 1);
  assert.equal(summary.pendingAmount, 5.4);
  assert.equal(summary.returnedQty, 1);
  assert.equal(summary.returnedAmount, 1.8);
});

test('findMissingOfficialRows skips existing order numbers and tracking numbers without duplicating', () => {
  const existingFirst49 = DEMO_ORDERS.filter((o) => o.no <= 49);
  const missing = findMissingOfficialRows(existingFirst49, OFFICIAL_TRACKER_53_ROWS);
  assert.deepEqual(
    missing.map((r) => r.no),
    [50, 51, 52, 53],
  );

  // When all 53 already exist, zero rows are missing
  assert.equal(findMissingOfficialRows(DEMO_ORDERS, OFFICIAL_TRACKER_53_ROWS).length, 0);
});

test('groupOrdersByCustomer groups all 53 official orders under customers with zero dropped rows', () => {
  const groups = groupOrdersByCustomer(
    DEMO_ORDERS,
    DEMO_CUSTOMERS,
    DEMO_CUSTOMER_PAYMENTS,
    DEMO_COMPANY_PAYMENTS,
  );

  const summedOrders = groups.reduce((s, g) => s + g.totalOrders, 0);
  const summedAmount = Math.round(groups.reduce((s, g) => s + g.totalAmount, 0) * 100) / 100;

  assert.equal(summedOrders, 53);
  assert.equal(summedAmount, 175.1);

  // Top repeat customer SOTHEA RITH should be first with 10 orders ($81.30)
  assert.equal(groups[0].customerName, 'SOTHEA RITH');
  assert.equal(groups[0].totalOrders, 10);
  assert.equal(groups[0].totalAmount, 81.3);
  assert.equal(groups[0].deliveredCount, 9);
  assert.equal(groups[0].pendingCount, 1);
  assert.equal(groups[0].orders[0].no, 53);
});

