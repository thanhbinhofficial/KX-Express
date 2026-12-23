import type {
  CompanyPayment,
  Customer,
  CustomerOrderGroup,
  CustomerPayment,
  CustomerSummary,
  ImportAnalysisResult,
  ImportReviewItem,
  MonthFilterState,
  MonthOrderBucket,
  MonthlySummaryReport,
  MonthlySummaryRow,
  Order,
  OrderOperationFilter,
  OrderPaymentSummary,
  OrderStatus,
  ParsedPdfRow,
  PeriodSummaryMetrics,
  ReportDatePreset,
  ReportMetrics,
  SelectedOrdersSum,
  WarehouseOperationsSummary,
  YearOrderGroup,
} from '../types/logistics';

const VALID_STATUSES: OrderStatus[] = [
  'Pending',
  'Arrived',
  'Ready for Pickup',
  'Delivered',
  'Returned',
  'Cancelled',
];

export function safeNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function roundUsd(value: number): number {
  const clean = safeNumber(value);
  return Math.round((clean + Number.EPSILON) * 100) / 100;
}

export function calculateShippingFee(weightKg: number, pricePerKg: number): number {
  const w = Math.max(0, safeNumber(weightKg));
  const p = Math.max(0, safeNumber(pricePerKg));
  return roundUsd(w * p);
}

export function formatUsd(value: number): string {
  return `$${roundUsd(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function isValidForTotals(status: OrderStatus): boolean {
  return status !== 'Cancelled';
}

export function isPendingGroup(status: OrderStatus): boolean {
  return status === 'Pending' || status === 'Arrived' || status === 'Ready for Pickup';
}

export function formatOrderCode(no: number): string {
  return `ORD-${String(no).padStart(6, '0')}`;
}

export function formatCustomerCode(index: number): string {
  return `CUS-${String(index).padStart(5, '0')}`;
}

export function formatPaymentCode(prefix: 'PAY' | 'CMP', index: number): string {
  return `${prefix}-${String(index).padStart(6, '0')}`;
}

export function getNextOrderNo(orders: Order[], configuredNextNo = 1): number {
  const maxExisting = orders.reduce((max, order) => (order.no > max ? order.no : max), 0);
  return Math.max(configuredNextNo, maxExisting + 1);
}

export function normalizeTracking(tracking: string): string {
  return tracking.trim().toUpperCase();
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-().]/g, '').trim();
}

export function computeOrderPaymentSummary(
  order: Order,
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
): OrderPaymentSummary {
  const customerPaid = roundUsd(
    customerPayments
      .filter((p) => p.orderId === order.id)
      .reduce((sum, p) => sum + p.amountUsd, 0),
  );
  const customerRemaining = roundUsd(Math.max(0, order.amountUsd - customerPaid));

  // Include both explicit companyPayments records and any historical paymentToCompanyAmount on imported orders if no separate records exist
  const recordedCompanyPaid = roundUsd(
    companyPayments
      .filter((p) => p.orderId === order.id)
      .reduce((sum, p) => sum + p.amountUsd, 0),
  );
  const companyPaid =
    recordedCompanyPaid > 0
      ? recordedCompanyPaid
      : roundUsd(order.paymentToCompanyAmount ?? 0);
  const companyRemaining = roundUsd(Math.max(0, order.amountUsd - companyPaid));

  // Delivery status (Delivered) NEVER automatically marks an order as Paid.
  // A $0.00 order is considered settled/paid once explicitly closed (`isClosed`) or paid.
  const isCustomerPaid =
    order.amountUsd === 0 ? Boolean(order.isClosed) || customerPaid > 0 : customerRemaining <= 0.005;

  return {
    totalAmount: roundUsd(order.amountUsd),
    customerPaid,
    customerRemaining,
    isCustomerPaid,
    companyPaid,
    companyRemaining,
  };
}

export interface DashboardMetrics {
  totalOrders: number;
  totalAmountUsd: number;
  deliveredCount: number;
  deliveredAmount: number;
  pendingCount: number;
  pendingAmount: number;
  returnedCount: number;
  returnedAmount: number;
  unpaidCount: number;
  unpaidAmount: number;
  paidCount: number;
  paidAmount: number;
  totalCustomers: number;
  totalCompanyPaid: number;
  dailySeries: { date: string; orders: number; amount: number }[];
  monthlySeries: { month: string; orders: number; amount: number; customerPaid: number; companyPaid: number }[];
  statusBreakdown: { status: string; count: number; amount: number }[];
}

export function computeDashboardMetrics(
  orders: Order[],
  customers: Customer[],
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
): DashboardMetrics {
  let totalOrders = 0;
  let totalAmountUsd = 0;
  let deliveredCount = 0;
  let deliveredAmount = 0;
  let pendingCount = 0;
  let pendingAmount = 0;
  let returnedCount = 0;
  let returnedAmount = 0;
  let unpaidCount = 0;
  let unpaidAmount = 0;
  let paidCount = 0;
  let paidAmount = 0;
  let totalCompanyPaid = 0;

  const dailyMap = new Map<string, { orders: number; amount: number }>();
  const monthlyMap = new Map<
    string,
    { orders: number; amount: number; customerPaid: number; companyPaid: number }
  >();

  for (const order of orders) {
    const amt = safeNumber(order.amountUsd);
    const valid = isValidForTotals(order.status);

    if (valid) {
      totalOrders += 1;
      totalAmountUsd += amt;
    }

    if (order.status === 'Delivered') {
      deliveredCount += 1;
      deliveredAmount += amt;
    } else if (isPendingGroup(order.status)) {
      pendingCount += 1;
      pendingAmount += amt;
    } else if (order.status === 'Returned') {
      returnedCount += 1;
      returnedAmount += amt;
    }

    const summary = computeOrderPaymentSummary(order, customerPayments, companyPayments);
    if (valid) {
      if (summary.isCustomerPaid) {
        paidCount += 1;
      } else {
        unpaidCount += 1;
      }
      paidAmount += summary.customerPaid;
      unpaidAmount += summary.customerRemaining;
    }

    totalCompanyPaid += summary.companyPaid;

    if (valid) {
      const dateKey = (order.date || '').slice(0, 10) || 'Unknown';
      const dayEntry = dailyMap.get(dateKey) ?? { orders: 0, amount: 0 };
      dayEntry.orders += 1;
      dayEntry.amount = roundUsd(dayEntry.amount + amt);
      dailyMap.set(dateKey, dayEntry);

      const monthKey = dateKey.length >= 7 ? dateKey.slice(0, 7) : 'Unknown';
      const monthEntry = monthlyMap.get(monthKey) ?? {
        orders: 0,
        amount: 0,
        customerPaid: 0,
        companyPaid: 0,
      };
      monthEntry.orders += 1;
      monthEntry.amount = roundUsd(monthEntry.amount + amt);
      monthEntry.customerPaid = roundUsd(monthEntry.customerPaid + summary.customerPaid);
      monthEntry.companyPaid = roundUsd(monthEntry.companyPaid + summary.companyPaid);
      monthlyMap.set(monthKey, monthEntry);
    }
  }

  const dailySeries = Array.from(dailyMap.entries())
    .filter(([d]) => d !== 'Unknown')
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, val]) => ({ date, orders: val.orders, amount: val.amount }));

  const monthlySeries = Array.from(monthlyMap.entries())
    .filter(([m]) => m !== 'Unknown')
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([month, val]) => ({
      month,
      orders: val.orders,
      amount: val.amount,
      customerPaid: val.customerPaid,
      companyPaid: val.companyPaid,
    }));

  const statusBreakdown = [
    { status: 'Delivered', count: deliveredCount, amount: roundUsd(deliveredAmount) },
    { status: 'Pending', count: pendingCount, amount: roundUsd(pendingAmount) },
    { status: 'Returned', count: returnedCount, amount: roundUsd(returnedAmount) },
  ];

  return {
    totalOrders,
    totalAmountUsd: roundUsd(totalAmountUsd),
    deliveredCount,
    deliveredAmount: roundUsd(deliveredAmount),
    pendingCount,
    pendingAmount: roundUsd(pendingAmount),
    returnedCount,
    returnedAmount: roundUsd(returnedAmount),
    unpaidCount,
    unpaidAmount: roundUsd(unpaidAmount),
    paidCount,
    paidAmount: roundUsd(paidAmount),
    totalCustomers: customers.length,
    totalCompanyPaid: roundUsd(totalCompanyPaid),
    dailySeries,
    monthlySeries,
    statusBreakdown,
  };
}

export function computePeriodSummary(orders: Order[]): PeriodSummaryMetrics {
  let totalOrders = 0;
  let totalAmount = 0;
  let deliveredQty = 0;
  let deliveredAmount = 0;
  let pendingQty = 0;
  let pendingAmount = 0;
  let returnedQty = 0;
  let returnedAmount = 0;
  let cancelledQty = 0;

  for (const order of orders) {
    const amt = safeNumber(order.amountUsd);
    if (!isValidForTotals(order.status)) {
      cancelledQty += 1;
      continue;
    }
    totalOrders += 1;
    totalAmount += amt;

    if (order.status === 'Delivered') {
      deliveredQty += 1;
      deliveredAmount += amt;
    } else if (isPendingGroup(order.status)) {
      pendingQty += 1;
      pendingAmount += amt;
    } else if (order.status === 'Returned') {
      returnedQty += 1;
      returnedAmount += amt;
    }
  }

  return {
    totalOrders,
    totalAmount: roundUsd(totalAmount),
    deliveredQty,
    deliveredAmount: roundUsd(deliveredAmount),
    pendingQty,
    pendingAmount: roundUsd(pendingAmount),
    returnedQty,
    returnedAmount: roundUsd(returnedAmount),
    cancelledQty,
  };
}

export function computeMonthlySummaryReport(orders: Order[]): MonthlySummaryReport {
  const monthMap = new Map<string, MonthlySummaryRow>();

  for (const order of orders) {
    if (!isValidForTotals(order.status)) continue;
    const rawDate = (order.date || '').trim();
    const monthKey = /^\d{4}-\d{2}/.test(rawDate) ? rawDate.slice(0, 7) : 'Unknown';
    const amt = safeNumber(order.amountUsd);

    const row = monthMap.get(monthKey) ?? {
      month: monthKey,
      totalOrders: 0,
      deliveredQty: 0,
      deliveredAmount: 0,
      pendingQty: 0,
      pendingAmount: 0,
      returnedQty: 0,
      returnedAmount: 0,
      totalAmount: 0,
    };

    row.totalOrders += 1;
    row.totalAmount = roundUsd(row.totalAmount + amt);

    if (order.status === 'Delivered') {
      row.deliveredQty += 1;
      row.deliveredAmount = roundUsd(row.deliveredAmount + amt);
    } else if (isPendingGroup(order.status)) {
      row.pendingQty += 1;
      row.pendingAmount = roundUsd(row.pendingAmount + amt);
    } else if (order.status === 'Returned') {
      row.returnedQty += 1;
      row.returnedAmount = roundUsd(row.returnedAmount + amt);
    }

    monthMap.set(monthKey, row);
  }

  const rows = Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  const totals = rows.reduce(
    (acc, r) => ({
      totalOrders: acc.totalOrders + r.totalOrders,
      deliveredQty: acc.deliveredQty + r.deliveredQty,
      deliveredAmount: roundUsd(acc.deliveredAmount + r.deliveredAmount),
      pendingQty: acc.pendingQty + r.pendingQty,
      pendingAmount: roundUsd(acc.pendingAmount + r.pendingAmount),
      returnedQty: acc.returnedQty + r.returnedQty,
      returnedAmount: roundUsd(acc.returnedAmount + r.returnedAmount),
      totalAmount: roundUsd(acc.totalAmount + r.totalAmount),
    }),
    {
      totalOrders: 0,
      deliveredQty: 0,
      deliveredAmount: 0,
      pendingQty: 0,
      pendingAmount: 0,
      returnedQty: 0,
      returnedAmount: 0,
      totalAmount: 0,
    },
  );

  return { rows, totals };
}

export function getAvailableYears(orders: Order[], referenceDate = new Date()): string[] {
  const yearSet = new Set<string>(['2026', '2027']);
  const currentYear = referenceDate.getFullYear();
  yearSet.add(String(currentYear));
  yearSet.add(String(currentYear + 1));

  for (const order of orders) {
    if (order.date && /^\d{4}/.test(order.date)) {
      yearSet.add(order.date.slice(0, 4));
    }
  }

  return Array.from(yearSet).sort((a, b) => a.localeCompare(b));
}

export function createDefaultMonthFilter(): MonthFilterState {
  return {
    mode: 'month_year',
    month: 'ALL',
    year: 'ALL',
    preset: 'all_time',
    customStart: '',
    customEnd: '',
  };
}

export function filterOrdersByMonthFilter(
  orders: Order[],
  filter: MonthFilterState,
  referenceDate = new Date(),
): Order[] {
  if (filter.mode === 'preset') {
    if (filter.preset === 'all_time') return orders;
    return filterOrdersByDatePreset(
      orders,
      filter.preset,
      filter.customStart,
      filter.customEnd,
      referenceDate,
    );
  }

  const { month, year } = filter;
  if (month === 'ALL' && year === 'ALL') return orders;

  return orders.filter((order) => {
    const d = (order.date || '').trim();
    if (!/^\d{4}-\d{2}/.test(d)) return false;
    const orderYear = d.slice(0, 4);
    const orderMonth = d.slice(5, 7);
    if (year !== 'ALL' && orderYear !== year) return false;
    if (month !== 'ALL' && orderMonth !== month) return false;
    return true;
  });
}

export function computeCustomerSummaries(
  customers: Customer[],
  orders: Order[],
  customerPayments: CustomerPayment[],
): CustomerSummary[] {
  return customers.map((customer) => {
    const custOrders = orders.filter(
      (o) =>
        o.customerId === customer.id ||
        (normalizePhone(o.phoneNumber) &&
          normalizePhone(o.phoneNumber) === normalizePhone(customer.phoneNumber)),
    );

    let totalOrders = 0;
    let totalAmount = 0;
    let deliveredOrders = 0;
    let pendingOrders = 0;
    let returnedOrders = 0;
    let totalPaid = 0;
    const trackingSet = new Set<string>();

    for (const o of custOrders) {
      if (o.trackingNumber && o.trackingNumber.trim()) {
        trackingSet.add(o.trackingNumber.trim());
      }
      const amt = safeNumber(o.amountUsd);
      if (isValidForTotals(o.status)) {
        totalOrders += 1;
        totalAmount += amt;
      }
      if (o.status === 'Delivered') deliveredOrders += 1;
      else if (isPendingGroup(o.status)) {
        pendingOrders += 1;
      } else if (o.status === 'Returned') {
        returnedOrders += 1;
      }

      const paidForOrder = customerPayments
        .filter((p) => p.orderId === o.id)
        .reduce((sum, p) => sum + safeNumber(p.amountUsd), 0);
      totalPaid += paidForOrder;
    }

    return {
      ...customer,
      totalOrders,
      totalAmount: roundUsd(totalAmount),
      deliveredOrders,
      pendingOrders,
      returnedOrders,
      totalPaid: roundUsd(totalPaid),
      outstandingBalance: roundUsd(Math.max(0, totalAmount - totalPaid)),
      trackingNumbers: Array.from(trackingSet),
    };
  });
}

export function getDateRangeForPreset(
  preset: ReportDatePreset,
  customStart = '',
  customEnd = '',
  referenceDate = new Date(),
): { start: string; end: string } {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();

  const toYmd = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  };

  switch (preset) {
    case 'all_time': {
      return { start: '1900-01-01', end: '2999-12-31' };
    }
    case 'today': {
      const today = toYmd(referenceDate);
      return { start: today, end: today };
    }
    case 'this_week': {
      const dow = referenceDate.getDay();
      const diffToMonday = dow === 0 ? -6 : 1 - dow;
      const monday = new Date(year, month, day + diffToMonday);
      const sunday = new Date(year, month, day + diffToMonday + 6);
      return { start: toYmd(monday), end: toYmd(sunday) };
    }
    case 'this_month': {
      return {
        start: toYmd(new Date(year, month, 1)),
        end: toYmd(new Date(year, month + 1, 0)),
      };
    }
    case 'last_month': {
      return {
        start: toYmd(new Date(year, month - 1, 1)),
        end: toYmd(new Date(year, month, 0)),
      };
    }
    case 'this_year': {
      return { start: `${year}-01-01`, end: `${year}-12-31` };
    }
    case 'last_year': {
      return { start: `${year - 1}-01-01`, end: `${year - 1}-12-31` };
    }
    case 'custom': {
      return {
        start: customStart || '1900-01-01',
        end: customEnd || '2999-12-31',
      };
    }
  }
}

export function filterOrdersByDatePreset(
  orders: Order[],
  preset: ReportDatePreset,
  customStart = '',
  customEnd = '',
  referenceDate = new Date(),
): Order[] {
  if (preset === 'all_time') return orders;
  const { start, end } = getDateRangeForPreset(preset, customStart, customEnd, referenceDate);
  return orders.filter((order) => {
    const d = (order.date || '').slice(0, 10);
    if (!d) return false;
    return d >= start && d <= end;
  });
}

export function computeReportMetricsFromOrders(
  filteredOrders: Order[],
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
  start = '1900-01-01',
  end = '2999-12-31',
): ReportMetrics {
  let validOrdersCount = 0;
  let deliveredQuantity = 0;
  let deliveredAmount = 0;
  let pendingQuantity = 0;
  let pendingAmount = 0;
  let returnedQuantity = 0;
  let returnedAmount = 0;
  let totalShipmentAmount = 0;

  const filteredOrderIds = new Set(filteredOrders.map((o) => o.id));

  for (const order of filteredOrders) {
    if (!isValidForTotals(order.status)) continue;
    const amt = safeNumber(order.amountUsd);
    validOrdersCount += 1;
    totalShipmentAmount += amt;

    if (order.status === 'Delivered') {
      deliveredQuantity += 1;
      deliveredAmount += amt;
    } else if (isPendingGroup(order.status)) {
      pendingQuantity += 1;
      pendingAmount += amt;
    } else if (order.status === 'Returned') {
      returnedQuantity += 1;
      returnedAmount += amt;
    }
  }

  const totalCustomerPayments = roundUsd(
    customerPayments
      .filter((p) => {
        const d = (p.paymentDate || '').slice(0, 10);
        return filteredOrderIds.has(p.orderId) || (d >= start && d <= end);
      })
      .reduce((sum, p) => sum + safeNumber(p.amountUsd), 0),
  );

  const explicitCompanyPayments = roundUsd(
    companyPayments
      .filter((p) => {
        const d = (p.paymentDate || '').slice(0, 10);
        return filteredOrderIds.has(p.orderId) || (d >= start && d <= end);
      })
      .reduce((sum, p) => sum + safeNumber(p.amountUsd), 0),
  );

  const orderIdsWithExplicitCompanyPay = new Set(companyPayments.map((p) => p.orderId));
  const historicalCompanyPayments = roundUsd(
    filteredOrders
      .filter((o) => isValidForTotals(o.status) && !orderIdsWithExplicitCompanyPay.has(o.id))
      .reduce((sum, o) => sum + safeNumber(o.paymentToCompanyAmount ?? 0), 0),
  );

  const totalCompanyPayments = roundUsd(explicitCompanyPayments + historicalCompanyPayments);

  const paidAgainstFilteredOrders = roundUsd(
    customerPayments
      .filter((p) => filteredOrderIds.has(p.orderId))
      .reduce((sum, p) => sum + safeNumber(p.amountUsd), 0),
  );

  const outstandingBalance = roundUsd(Math.max(0, totalShipmentAmount - paidAgainstFilteredOrders));

  return {
    totalOrders: validOrdersCount,
    deliveredQuantity,
    deliveredAmount: roundUsd(deliveredAmount),
    pendingQuantity,
    pendingAmount: roundUsd(pendingAmount),
    returnedQuantity,
    returnedAmount: roundUsd(returnedAmount),
    totalShipmentAmount: roundUsd(totalShipmentAmount),
    totalCustomerPayments,
    totalCompanyPayments,
    outstandingBalance,
  };
}

export function computeReportMetrics(
  orders: Order[],
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
  preset: ReportDatePreset,
  customStart = '',
  customEnd = '',
  referenceDate = new Date(),
): ReportMetrics {
  const filteredOrders = filterOrdersByDatePreset(
    orders,
    preset,
    customStart,
    customEnd,
    referenceDate,
  );
  const { start, end } = getDateRangeForPreset(preset, customStart, customEnd, referenceDate);
  return computeReportMetricsFromOrders(filteredOrders, customerPayments, companyPayments, start, end);
}

export function parseMultiTrackingInput(rawInput: string): string[] {
  const parts = rawInput
    .split(/[\n,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts.map(normalizeTracking)));
}

export function searchOrdersByTrackingList(orders: Order[], queries: string[]): {
  matched: Order[];
  notFound: string[];
} {
  if (queries.length === 0) {
    return { matched: [], notFound: [] };
  }
  const normalizedQueries = queries.map(normalizeTracking);
  const matched = orders.filter((order) => {
    const t = normalizeTracking(order.trackingNumber);
    return normalizedQueries.some((q) => t === q || t.includes(q));
  });
  const notFound = normalizedQueries.filter(
    (q) => !orders.some((o) => normalizeTracking(o.trackingNumber) === q || normalizeTracking(o.trackingNumber).includes(q)),
  );
  return { matched, notFound };
}

export function findMatchingCustomer(
  customers: Customer[],
  name: string,
  phone: string,
): Customer | undefined {
  const normPhone = normalizePhone(phone);
  const normName = name.trim().toLowerCase();

  if (normPhone) {
    const byPhone = customers.find((c) => normalizePhone(c.phoneNumber) === normPhone);
    if (byPhone) return byPhone;
  }

  if (normName) {
    const byName = customers.find((c) => c.fullName.trim().toLowerCase() === normName);
    if (byName) return byName;
  }

  return undefined;
}

export function normalizeImportedStatus(rawStatus: string): OrderStatus | '' {
  const s = rawStatus.trim().toLowerCase();
  if (!s) return '';
  if (
    s === 'delivered' ||
    s.includes('delivered') ||
    s.includes('បានចេញ') ||
    s.includes('បានប្រគល់') ||
    s.includes('đã giao') ||
    s.includes('đã xuất')
  ) {
    return 'Delivered';
  }
  if (
    s === 'returned' ||
    s.includes('returned') ||
    s.includes('បង្វិលសងវិញ') ||
    s.includes('ត្រឡប់') ||
    s.includes('trả lại') ||
    s.includes('hoàn trả') ||
    s.includes('gửi về')
  ) {
    return 'Returned';
  }
  if (
    s === 'cancelled' ||
    s === 'canceled' ||
    s.includes('cancelled') ||
    s.includes('canceled') ||
    s.includes('លុបចោល') ||
    s.includes('đã hủy')
  ) {
    return 'Cancelled';
  }
  if (
    s === 'ready for pickup' ||
    s === 'ready' ||
    s.includes('ready for pickup') ||
    s.includes('chờ khách nhận')
  ) {
    return 'Ready for Pickup';
  }
  if (s === 'arrived' || s.includes('đã về kho') || s.includes('មកដល់ឃ្លាំង')) {
    return 'Arrived';
  }
  if (
    s === 'pending' ||
    s.includes('pending') ||
    s.includes('នៅសល់') ||
    s.includes('កំពុងរង់ចាំ') ||
    s.includes('đang chờ') ||
    s.includes('giữ trong kho')
  ) {
    return 'Pending';
  }
  const exact = VALID_STATUSES.find((st) => st.toLowerCase() === s);
  return exact ?? '';
}

export function analyzeImportRows(
  rawRows: ParsedPdfRow[],
  existingOrders: Order[],
  configuredNextNo = 1,
): ImportAnalysisResult {
  const existingTrackings = new Set(
    existingOrders.map((o) => normalizeTracking(o.trackingNumber)).filter(Boolean),
  );
  const existingNos = new Set(existingOrders.map((o) => o.no));
  const existingExactFingerprints = new Set(
    existingOrders.map(
      (o) =>
        `${o.no}|${o.date}|${o.customerName.trim().toLowerCase()}|${roundUsd(o.amountUsd)}`,
    ),
  );
  const existingNoTrackFingerprints = new Set(
    existingOrders
      .filter((o) => !normalizeTracking(o.trackingNumber))
      .map(
        (o) =>
          `${o.date}|${o.customerName.trim().toLowerCase()}|${normalizePhone(o.phoneNumber)}|${roundUsd(o.amountUsd)}`,
      ),
  );
  const seenBatchTrackings = new Set<string>();
  const seenBatchNoTrackFingerprints = new Set<string>();

  const maxExistingNo = existingOrders.reduce((m, o) => (o.no > m ? o.no : m), 0);
  let fallbackNoCursor = Math.max(configuredNextNo, maxExistingNo + 1);

  const items: ImportReviewItem[] = rawRows.map((row, idx) => {
    const issues: string[] = [];
    const tracking = (row.trackingNumber || '').trim();
    const normTracking = normalizeTracking(tracking);
    const customerName = (row.customerName || '').trim();
    const phoneNumber = (row.phoneNumber || '').trim();
    const dateStr = (row.date || '').trim();
    const statusNorm = normalizeImportedStatus(row.status || '');
    const amountVal =
      typeof row.amountUsd === 'number' && Number.isFinite(row.amountUsd) && row.amountUsd >= 0
        ? roundUsd(row.amountUsd)
        : null;

    let preservedNo =
      typeof row.no === 'number' && Number.isFinite(row.no) && row.no >= 1
        ? Math.floor(row.no)
        : null;

    let isDuplicate = false;
    if (normTracking) {
      if (existingTrackings.has(normTracking)) {
        isDuplicate = true;
        issues.push('Duplicate Tracking Number already exists in database');
      } else if (seenBatchTrackings.has(normTracking)) {
        isDuplicate = true;
        issues.push('Duplicate Tracking Number within uploaded file');
      } else {
        seenBatchTrackings.add(normTracking);
      }
    } else if (dateStr && customerName && amountVal !== null) {
      // Blank tracking number is valid in KX Express sheets — still detect exact duplicate rows
      const exactKey =
        preservedNo !== null
          ? `${preservedNo}|${dateStr}|${customerName.toLowerCase()}|${amountVal}`
          : '';
      const noTrackKey = `${dateStr}|${customerName.toLowerCase()}|${normalizePhone(phoneNumber)}|${amountVal}`;
      if (
        (exactKey && existingExactFingerprints.has(exactKey)) ||
        existingNoTrackFingerprints.has(noTrackKey)
      ) {
        isDuplicate = true;
        issues.push('Duplicate order already exists in database');
      } else if (seenBatchNoTrackFingerprints.has(noTrackKey)) {
        isDuplicate = true;
        issues.push('Duplicate order within uploaded file');
      } else {
        seenBatchNoTrackFingerprints.add(noTrackKey);
      }
    }

    if (!customerName) {
      issues.push('Missing Customer Name');
    }
    if (amountVal === null) {
      issues.push('Unclear or missing USD Amount');
    }
    if (!dateStr) {
      issues.push('Missing Receiving Date');
    }
    if (!statusNorm) {
      issues.push(`Unclear status "${row.status || ''}" — requires manual confirmation`);
    }
    if (row.needsReviewReason && row.needsReviewReason.trim()) {
      issues.push(row.needsReviewReason.trim());
    }

    // If a new Excel sheet starts numbering at #1..#N and that number already exists in DB,
    // auto-assign the next sequential number so staff never overwrite old order numbers.
    if (!isDuplicate && preservedNo !== null && existingNos.has(preservedNo)) {
      const exactKey =
        amountVal !== null
          ? `${preservedNo}|${dateStr}|${customerName.toLowerCase()}|${amountVal}`
          : '';
      if (exactKey && existingExactFingerprints.has(exactKey)) {
        isDuplicate = true;
        issues.push(`Order #${preservedNo} already exists in database`);
      } else {
        preservedNo = null;
      }
    }

    let classification: ImportReviewItem['classification'] = 'ready';
    if (isDuplicate) {
      classification = 'duplicate';
    } else if (issues.length > 0) {
      classification = 'needs_review';
    }

    if (preservedNo === null && classification === 'ready') {
      preservedNo = fallbackNoCursor++;
    }

    return {
      rowId: `import-row-${idx + 1}`,
      sourceIndex: idx + 1,
      no: preservedNo,
      date: dateStr,
      customerName,
      phoneNumber,
      trackingNumber: tracking,
      amountUsd: amountVal,
      status: statusNorm,
      notes: (row.notes || '').trim(),
      paymentToCompany: (row.paymentToCompany || '').trim(),
      paymentToCompanyAmount:
        typeof row.paymentToCompanyAmount === 'number' && Number.isFinite(row.paymentToCompanyAmount)
          ? roundUsd(row.paymentToCompanyAmount)
          : 0,
      classification,
      issues,
    };
  });

  return summarizeImportItems(items, existingOrders);
}

export function summarizeImportItems(
  items: ImportReviewItem[],
  existingOrders: Order[],
): ImportAnalysisResult {
  const readyItems = items.filter((i) => i.classification === 'ready');
  const duplicateCount = items.filter((i) => i.classification === 'duplicate').length;
  const reviewCount = items.filter((i) => i.classification === 'needs_review').length;

  const readyTotalAmountUsd = roundUsd(
    readyItems.reduce((sum, i) => sum + (i.amountUsd ?? 0), 0),
  );

  const beforeOrderCount = existingOrders.length;
  const beforeTotalAmount = roundUsd(
    existingOrders.reduce((sum, o) => sum + o.amountUsd, 0),
  );
  const beforeMaxNo = existingOrders.reduce((m, o) => (o.no > m ? o.no : m), 0);

  const readyMaxNo = readyItems.reduce((m, i) => ((i.no ?? 0) > m ? (i.no ?? 0) : m), 0);

  return {
    items,
    totalRowsRead: items.length,
    readyCount: readyItems.length,
    duplicateCount,
    reviewCount,
    readyTotalAmountUsd,
    beforeStats: {
      orderCount: beforeOrderCount,
      totalAmountUsd: beforeTotalAmount,
      maxOrderNo: beforeMaxNo,
    },
    afterStats: {
      orderCount: beforeOrderCount + readyItems.length,
      totalAmountUsd: roundUsd(beforeTotalAmount + readyTotalAmountUsd),
      maxOrderNo: Math.max(beforeMaxNo, readyMaxNo),
    },
  };
}

/**
 * Parses an addition expression or itemized list of USD amounts such as
 * "1.80 + 3.60 + 4.50", "$1,80 + $2,40", or newline/semicolon separated numbers.
 * Never returns NaN.
 */
export function parseAndSumAmountExpression(rawInput: string): {
  items: number[];
  total: number;
  valid: boolean;
} {
  const cleaned = (rawInput || '').trim();
  if (!cleaned) {
    return { items: [], total: 0, valid: false };
  }

  // Split by +, newline, semicolon, or whitespace (preserve decimal commas like 1,80 before converting)
  const rawTokens = cleaned
    .replace(/\$/g, '')
    .split(/[+\n;\s]+/)
    .flatMap((chunk) => {
      // If a chunk looks like a comma-separated list of decimals (e.g. "1.8,3.6,5"), split on comma.
      // If it looks like a single European decimal like "1,80", convert comma to dot.
      if (/^\d+,\d{1,2}$/.test(chunk)) {
        return [chunk.replace(',', '.')];
      }
      return chunk.split(',');
    })
    .map((token) => token.trim())
    .filter(Boolean);

  if (rawTokens.length === 0) {
    return { items: [], total: 0, valid: false };
  }

  const items: number[] = [];
  for (const token of rawTokens) {
    const normalized = /^\d+,\d{1,2}$/.test(token) ? token.replace(',', '.') : token;
    const val = Number(normalized);
    if (!Number.isFinite(val) || val < 0) {
      return { items: [], total: 0, valid: false };
    }
    items.push(roundUsd(val));
  }

  const total = roundUsd(items.reduce((sum, n) => sum + n, 0));
  return { items, total, valid: items.length > 0 };
}

/**
 * Computes explicit operational buckets for warehouse management:
 * In Warehouse (Pending / Arrived / Ready for Pickup), Dispatched (Delivered),
 * Returned (sent back), Closed (locked/finalized), and Open (unclosed).
 */
export function computeWarehouseOperationsSummary(orders: Order[]): WarehouseOperationsSummary {
  let totalValidCount = 0;
  let totalValidAmount = 0;
  let inWarehouseCount = 0;
  let inWarehouseAmount = 0;
  let dispatchedCount = 0;
  let dispatchedAmount = 0;
  let returnedCount = 0;
  let returnedAmount = 0;
  let closedCount = 0;
  let closedAmount = 0;
  let openCount = 0;
  let openAmount = 0;

  for (const order of orders) {
    if (!isValidForTotals(order.status)) continue;
    const amt = safeNumber(order.amountUsd);
    totalValidCount += 1;
    totalValidAmount += amt;

    if (isPendingGroup(order.status)) {
      inWarehouseCount += 1;
      inWarehouseAmount += amt;
    } else if (order.status === 'Delivered') {
      dispatchedCount += 1;
      dispatchedAmount += amt;
    } else if (order.status === 'Returned') {
      returnedCount += 1;
      returnedAmount += amt;
    }

    if (order.isClosed) {
      closedCount += 1;
      closedAmount += amt;
    } else {
      openCount += 1;
      openAmount += amt;
    }
  }

  return {
    totalValidCount,
    totalValidAmount: roundUsd(totalValidAmount),
    inWarehouseCount,
    inWarehouseAmount: roundUsd(inWarehouseAmount),
    dispatchedCount,
    dispatchedAmount: roundUsd(dispatchedAmount),
    returnedCount,
    returnedAmount: roundUsd(returnedAmount),
    closedCount,
    closedAmount: roundUsd(closedAmount),
    openCount,
    openAmount: roundUsd(openAmount),
  };
}

export function matchesOperationFilter(order: Order, filter: OrderOperationFilter): boolean {
  switch (filter) {
    case 'ALL':
      return true;
    case 'IN_WAREHOUSE':
      return isPendingGroup(order.status);
    case 'DISPATCHED':
      return order.status === 'Delivered';
    case 'RETURNED':
      return order.status === 'Returned';
    case 'CLOSED':
      return Boolean(order.isClosed);
    case 'OPEN':
      return !order.isClosed && isValidForTotals(order.status);
  }
}

/**
 * Sums total USD, customer paid, remaining balance, and operational counts
 * for a selected subset of orders.
 */
export function sumSelectedOrders(
  orders: Order[],
  selectedIds: Set<string>,
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
): SelectedOrdersSum {
  let selectedCount = 0;
  let validCount = 0;
  let totalAmountUsd = 0;
  let customerPaidUsd = 0;
  let customerRemainingUsd = 0;
  let inWarehouseCount = 0;
  let dispatchedCount = 0;
  let returnedCount = 0;
  let closedCount = 0;

  for (const order of orders) {
    if (!selectedIds.has(order.id)) continue;
    selectedCount += 1;
    const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);

    if (isValidForTotals(order.status)) {
      validCount += 1;
      totalAmountUsd += safeNumber(order.amountUsd);
      customerPaidUsd += pay.customerPaid;
      customerRemainingUsd += pay.customerRemaining;
    }

    if (isPendingGroup(order.status)) inWarehouseCount += 1;
    else if (order.status === 'Delivered') dispatchedCount += 1;
    else if (order.status === 'Returned') returnedCount += 1;

    if (order.isClosed) closedCount += 1;
  }

  return {
    selectedCount,
    validCount,
    totalAmountUsd: roundUsd(totalAmountUsd),
    customerPaidUsd: roundUsd(customerPaidUsd),
    customerRemainingUsd: roundUsd(customerRemainingUsd),
    inWarehouseCount,
    dispatchedCount,
    returnedCount,
    closedCount,
  };
}

/**
 * Separates orders into Year -> Month buckets sorted newest first,
 * computing per-month subtotals for Warehouse, Dispatched, Returned, and Closed orders.
 */
export function groupOrdersByYearMonth(orders: Order[]): YearOrderGroup[] {
  const bucketMap = new Map<string, MonthOrderBucket>();

  for (const order of orders) {
    const d = (order.date || '').trim();
    const validDate = /^\d{4}-\d{2}/.test(d);
    const year = validDate ? d.slice(0, 4) : 'Unknown';
    const month = validDate ? d.slice(5, 7) : 'Unknown';
    const yearMonth = validDate ? `${year}-${month}` : 'Unknown';

    const bucket = bucketMap.get(yearMonth) ?? {
      yearMonth,
      year,
      month,
      orders: [],
      totalOrders: 0,
      totalAmount: 0,
      inWarehouseCount: 0,
      inWarehouseAmount: 0,
      dispatchedCount: 0,
      dispatchedAmount: 0,
      returnedCount: 0,
      returnedAmount: 0,
      closedCount: 0,
      closedAmount: 0,
    };

    bucket.orders.push(order);

    if (isValidForTotals(order.status)) {
      const amt = safeNumber(order.amountUsd);
      bucket.totalOrders += 1;
      bucket.totalAmount = roundUsd(bucket.totalAmount + amt);

      if (isPendingGroup(order.status)) {
        bucket.inWarehouseCount += 1;
        bucket.inWarehouseAmount = roundUsd(bucket.inWarehouseAmount + amt);
      } else if (order.status === 'Delivered') {
        bucket.dispatchedCount += 1;
        bucket.dispatchedAmount = roundUsd(bucket.dispatchedAmount + amt);
      } else if (order.status === 'Returned') {
        bucket.returnedCount += 1;
        bucket.returnedAmount = roundUsd(bucket.returnedAmount + amt);
      }

      if (order.isClosed) {
        bucket.closedCount += 1;
        bucket.closedAmount = roundUsd(bucket.closedAmount + amt);
      }
    }

    bucketMap.set(yearMonth, bucket);
  }

  const yearMap = new Map<string, YearOrderGroup>();
  for (const bucket of bucketMap.values()) {
    bucket.orders.sort((a, b) => b.no - a.no);
    const yGroup = yearMap.get(bucket.year) ?? {
      year: bucket.year,
      totalOrders: 0,
      totalAmount: 0,
      months: [],
    };
    yGroup.months.push(bucket);
    yGroup.totalOrders += bucket.totalOrders;
    yGroup.totalAmount = roundUsd(yGroup.totalAmount + bucket.totalAmount);
    yearMap.set(bucket.year, yGroup);
  }

  const result = Array.from(yearMap.values()).sort((a, b) => {
    if (a.year === 'Unknown') return 1;
    if (b.year === 'Unknown') return -1;
    return b.year.localeCompare(a.year);
  });

  for (const yg of result) {
    yg.months.sort((a, b) => {
      if (a.month === 'Unknown') return 1;
      if (b.month === 'Unknown') return -1;
      return b.month.localeCompare(a.month);
    });
  }

  return result;
}

/**
 * Returns official tracker rows that are not yet present in `existingOrders`,
 * deduplicating by sequence `no` OR non-empty normalized `trackingNumber`.
 * Never marks existing rows for deletion or overwrite.
 */
export function findMissingOfficialRows<T extends { no: number; trackingNumber: string }>(
  existingOrders: Order[],
  officialRows: T[],
): T[] {
  const existingNos = new Set(existingOrders.map((o) => o.no));
  const existingTrackings = new Set(
    existingOrders.map((o) => normalizeTracking(o.trackingNumber)).filter(Boolean),
  );

  return officialRows.filter((row) => {
    if (existingNos.has(row.no)) return false;
    const normTrack = normalizeTracking(row.trackingNumber);
    if (normTrack && existingTrackings.has(normTrack)) return false;
    return true;
  });
}

/**
 * Groups every order in `orders` under its corresponding customer (matching by customerId,
 * normalized phoneNumber, or normalized customerName) so zero orders are ever dropped.
 */
export function groupOrdersByCustomer(
  orders: Order[],
  customers: Customer[],
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
): CustomerOrderGroup[] {
  const customerById = new Map<string, Customer>();
  const customerByPhone = new Map<string, Customer>();
  const customerByName = new Map<string, Customer>();

  for (const c of customers) {
    customerById.set(c.id, c);
    const normPhone = normalizePhone(c.phoneNumber);
    if (normPhone && !customerByPhone.has(normPhone)) {
      customerByPhone.set(normPhone, c);
    }
    const normName = c.fullName.trim().toLowerCase();
    if (normName && !customerByName.has(normName)) {
      customerByName.set(normName, c);
    }
  }

  const groupMap = new Map<string, CustomerOrderGroup>();

  for (const order of orders) {
    const normPhone = normalizePhone(order.phoneNumber);
    const normName = order.customerName.trim().toLowerCase();
    const matchedCustomer =
      (order.customerId ? customerById.get(order.customerId) : undefined) ??
      (normPhone ? customerByPhone.get(normPhone) : undefined) ??
      (normName ? customerByName.get(normName) : undefined);

    const key = matchedCustomer
      ? `cus:${matchedCustomer.id}`
      : normPhone
        ? `phone:${normPhone}`
        : `name:${normName || 'unknown'}`;

    let group = groupMap.get(key);
    if (!group) {
      group = {
        key,
        customerId: matchedCustomer?.id || order.customerId || '',
        customerCode: matchedCustomer?.customerCode || '',
        customerName: matchedCustomer?.fullName || order.customerName.trim() || 'Unknown',
        phoneNumber: matchedCustomer?.phoneNumber || order.phoneNumber.trim() || '',
        orders: [],
        totalOrders: 0,
        totalAmount: 0,
        deliveredCount: 0,
        deliveredAmount: 0,
        pendingCount: 0,
        pendingAmount: 0,
        returnedCount: 0,
        returnedAmount: 0,
        closedCount: 0,
        customerPaid: 0,
        customerRemaining: 0,
        latestDate: '',
        latestOrderNo: 0,
      };
      groupMap.set(key, group);
    }

    group.orders.push(order);

    if (order.date > group.latestDate) {
      group.latestDate = order.date;
    }
    if (order.no > group.latestOrderNo) {
      group.latestOrderNo = order.no;
    }

    const amt = safeNumber(order.amountUsd);
    if (isValidForTotals(order.status)) {
      group.totalOrders += 1;
      group.totalAmount = roundUsd(group.totalAmount + amt);

      if (order.status === 'Delivered') {
        group.deliveredCount += 1;
        group.deliveredAmount = roundUsd(group.deliveredAmount + amt);
      } else if (isPendingGroup(order.status)) {
        group.pendingCount += 1;
        group.pendingAmount = roundUsd(group.pendingAmount + amt);
      } else if (order.status === 'Returned') {
        group.returnedCount += 1;
        group.returnedAmount = roundUsd(group.returnedAmount + amt);
      }

      if (order.isClosed) {
        group.closedCount += 1;
      }

      const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);
      group.customerPaid = roundUsd(group.customerPaid + pay.customerPaid);
      group.customerRemaining = roundUsd(group.customerRemaining + pay.customerRemaining);
    }
  }

  const groups = Array.from(groupMap.values());
  for (const g of groups) {
    g.orders.sort((a, b) => b.no - a.no);
  }

  return groups.sort(
    (a, b) =>
      b.totalOrders - a.totalOrders ||
      b.totalAmount - a.totalAmount ||
      b.latestOrderNo - a.latestOrderNo,
  );
}

