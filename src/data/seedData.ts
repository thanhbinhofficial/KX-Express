import type {
  AuditLog,
  BranchSettings,
  CompanyPayment,
  Customer,
  CustomerPayment,
  ImportBatch,
  Order,
  OrderStatus,
  ParsedPdfRow,
  UserProfile,
} from '../types/logistics';
import { formatCustomerCode, formatOrderCode, normalizePhone } from '../utils/logisticsMath';
import { applySettlementPlan, planSettleRemainingOrdersAsPaid } from '../utils/orderSettlement';

export const DEMO_ADMIN_USER: UserProfile = {
  id: 'demo-admin',
  uid: 'demo-admin',
  email: 'danhthanhbinh@gmail.com',
  displayName: 'Branch Admin (Krong AreyKsat)',
  role: 'Admin',
  active: true,
  createdAt: '2026-08-20T08:00:00.000Z',
  updatedAt: '2026-12-14T08:00:00.000Z',
};

/**
 * Exact 53 shipment records extracted verbatim from the official
 * "KX_Express.xlsx - Delivery Tracker.pdf" (Aug 2026 – Dec 2026).
 * Delivered: 51 ($167.90), Pending: 1 ($5.40), Returned: 1 ($1.80).
 * Grand Total: 53 orders = $175.10.
 */
export interface RawTrackerRow {
  no: number;
  date: string;
  customerName: string;
  phoneNumber: string;
  trackingNumber: string;
  amountUsd: number;
  status: OrderStatus;
  notes?: string;
  warehouseNote?: string;
  returnReason?: string;
  isClosed?: boolean;
  closedAt?: string;
  closedBy?: string;
  weightKg?: number;
  pricePerKg?: number;
  shippingFee?: number;
}

export const OFFICIAL_TRACKER_53_ROWS: RawTrackerRow[] = [
  // August 2026 (30 orders, all Delivered, $60.80 — Closed August cycle)
  { no: 1, date: '2026-08-21', customerName: 'Kung SeyHa', phoneNumber: '0968687438', trackingNumber: '435313447509536', amountUsd: 0.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 2, date: '2026-08-21', customerName: 'Linh', phoneNumber: '061834588', trackingNumber: 'YT7638541834646', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 3, date: '2026-08-24', customerName: 'Ah Nee', phoneNumber: '070838420', trackingNumber: 'P0486359', amountUsd: 4.5, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 4, date: '2026-08-24', customerName: 'Srey Pich', phoneNumber: '0973093635', trackingNumber: '435313068033671', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 5, date: '2026-08-24', customerName: 'Neeng', phoneNumber: '0888222416', trackingNumber: '435314751248371', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 6, date: '2026-08-24', customerName: 'Srey Pich', phoneNumber: '08836435377', trackingNumber: 'YT76385080975772', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 7, date: '2026-08-24', customerName: 'Sreylin', phoneNumber: '0967888858', trackingNumber: '435313782824161', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 8, date: '2026-08-24', customerName: 'Lina', phoneNumber: '0969009714', trackingNumber: '435313669403389', amountUsd: 4.5, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 9, date: '2026-08-24', customerName: 'Borey', phoneNumber: '086592383', trackingNumber: 'JT5515853126000', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 10, date: '2026-08-24', customerName: 'Srey Lin', phoneNumber: '070946004', trackingNumber: '435313927016637', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 11, date: '2026-08-24', customerName: 'Sreyneth', phoneNumber: '015407832', trackingNumber: '435315303199579', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 12, date: '2026-08-24', customerName: 'Mengly', phoneNumber: '016820369', trackingNumber: 'YT7638646100721', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 13, date: '2026-08-24', customerName: 'Pisey', phoneNumber: '087655221', trackingNumber: 'P0486169', amountUsd: 3.6, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 14, date: '2026-08-24', customerName: 'Srey Na', phoneNumber: '098939625', trackingNumber: '79026286333371', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 15, date: '2026-08-24', customerName: 'Len', phoneNumber: '0962877888', trackingNumber: 'P0486333', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 16, date: '2026-08-24', customerName: 'Sophea', phoneNumber: '0968728697', trackingNumber: 'YT7638659862834', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 17, date: '2026-08-24', customerName: 'ស្រី ណុច', phoneNumber: '016953526', trackingNumber: '773436742616878', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 18, date: '2026-08-24', customerName: 'Chantha', phoneNumber: '0717449944', trackingNumber: '9822994235306', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 19, date: '2026-08-24', customerName: 'Liza', phoneNumber: '0969569744', trackingNumber: '773436908133196', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 20, date: '2026-08-24', customerName: 'Ya', phoneNumber: '093935434', trackingNumber: 'YT7638752189214', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 21, date: '2026-08-24', customerName: 'Sokha', phoneNumber: '010533442', trackingNumber: 'P0486212', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 22, date: '2026-08-24', customerName: 'Sreyka', phoneNumber: '0962478570', trackingNumber: '435313924716148', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 23, date: '2026-08-24', customerName: 'Sina', phoneNumber: '0968235234', trackingNumber: 'JT3173989756183', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 24, date: '2026-08-24', customerName: 'Dilen', phoneNumber: '089645691', trackingNumber: '773436891682232', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 25, date: '2026-08-28', customerName: 'Mak Nora', phoneNumber: '015445542', trackingNumber: 'YT7638791696557', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 26, date: '2026-08-28', customerName: 'Niza', phoneNumber: '070367847', trackingNumber: '79026234711651', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 27, date: '2026-08-28', customerName: 'Ah Met', phoneNumber: '092383984', trackingNumber: 'P0486792', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 28, date: '2026-08-28', customerName: 'Srey Neang', phoneNumber: '0968959586', trackingNumber: '9822994600404', amountUsd: 2.4, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 29, date: '2026-08-30', customerName: 'Srey Leak', phoneNumber: '315666222', trackingNumber: '', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 30, date: '2026-08-30', customerName: 'Thona', phoneNumber: '81732398', trackingNumber: '', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-09-01T10:00:00.000Z', closedBy: 'Branch Admin' },

  // September 2026 (9 orders: 8 Delivered $27.60, 1 Returned $1.80 — Closed September cycle)
  { no: 31, date: '2026-09-03', customerName: 'Ches PHorn', phoneNumber: '968519941', trackingNumber: '', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 32, date: '2026-09-04', customerName: 'Mak Nora', phoneNumber: '015445542', trackingNumber: '', amountUsd: 4.5, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 33, date: '2026-09-05', customerName: 'Ah Nee', phoneNumber: '070838420', trackingNumber: 'P0488274', amountUsd: 3.6, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 34, date: '2026-09-05', customerName: 'Sina', phoneNumber: '0968235234', trackingNumber: '', amountUsd: 1.8, status: 'Returned', returnReason: 'Customer cancelled / sent back to hub' },
  { no: 35, date: '2026-09-15', customerName: 'Dilen', phoneNumber: '089645691', trackingNumber: 'P0489518', amountUsd: 0.0, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 36, date: '2026-09-17', customerName: 'Dilen', phoneNumber: '089645691', trackingNumber: '9823120004038', amountUsd: 1.3, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 37, date: '2026-09-20', customerName: 'HONG MOUYHONG', phoneNumber: '093592555', trackingNumber: '79031383391816', amountUsd: 1.8, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 38, date: '2026-09-29', customerName: 'HONG MOUYHONG', phoneNumber: '093592555', trackingNumber: 'YT764456530464', amountUsd: 6.8, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },
  { no: 39, date: '2026-09-29', customerName: 'HONG MOUYHONG', phoneNumber: '093592555', trackingNumber: 'YT7645466445392', amountUsd: 7.8, status: 'Delivered', isClosed: true, closedAt: '2026-10-01T10:00:00.000Z', closedBy: 'Branch Admin' },

  // October 2026 (4 orders: 4 Delivered $3.60)
  { no: 40, date: '2026-10-04', customerName: 'Srey Na', phoneNumber: '098939625', trackingNumber: 'YT7646901175441', amountUsd: 1.8, status: 'Delivered' },
  { no: 41, date: '2026-10-04', customerName: 'Srey Na', phoneNumber: '098939625', trackingNumber: '79036162425453', amountUsd: 1.8, status: 'Delivered' },
  { no: 42, date: '2026-10-24', customerName: 'Xiao Mei', phoneNumber: '096559445', trackingNumber: '', amountUsd: 0.0, status: 'Delivered' },
  { no: 43, date: '2026-10-24', customerName: 'Xiao Mei', phoneNumber: '096559445', trackingNumber: '', amountUsd: 0.0, status: 'Delivered' },

  // November 2026 (6 orders: 6 Delivered $46.90)
  { no: 44, date: '2026-11-03', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: '', amountUsd: 4.7, status: 'Delivered' },
  { no: 45, date: '2026-11-03', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: '', amountUsd: 3.2, status: 'Delivered' },
  { no: 46, date: '2026-11-07', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: '435419389707014', amountUsd: 3.0, status: 'Delivered' },
  { no: 47, date: '2026-11-13', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: '3183291200077', amountUsd: 22.5, status: 'Delivered', weightKg: 12.5, pricePerKg: 1.8, shippingFee: 22.5 },
  { no: 48, date: '2026-11-15', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: 'P0502265', amountUsd: 11.7, status: 'Delivered', weightKg: 6.5, pricePerKg: 1.8, shippingFee: 11.7 },
  { no: 49, date: '2026-11-27', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: '79049150839117', amountUsd: 1.8, status: 'Delivered', weightKg: 1.0, pricePerKg: 1.8, shippingFee: 1.8 },

  // December 2026 (4 exact orders from KX_Express.xlsx - Delivery Tracker.pdf: 3 Delivered $29.00, 1 Pending $5.40)
  { no: 50, date: '2026-12-09', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: 'P0507709', amountUsd: 15.3, status: 'Delivered' },
  { no: 51, date: '2026-12-09', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: 'P0507891', amountUsd: 6.3, status: 'Delivered' },
  { no: 52, date: '2026-12-09', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: 'YT7659835448130', amountUsd: 7.4, status: 'Delivered' },
  { no: 53, date: '2026-12-12', customerName: 'SOTHEA RITH', phoneNumber: '0968586999', trackingNumber: '435469588429016', amountUsd: 5.4, status: 'Pending', warehouseNote: 'Giữ trong kho AreyKsat chờ giao' },
];

function buildSeedEntities(rows: RawTrackerRow[]): {
  customers: Customer[];
  orders: Order[];
} {
  const customerByKey = new Map<string, Customer>();
  const customers: Customer[] = [];
  const orders: Order[] = [];

  for (const r of rows) {
    const phoneKey = normalizePhone(r.phoneNumber);
    const key = phoneKey || r.customerName.trim().toLowerCase();
    let customer = customerByKey.get(key);
    if (!customer) {
      const idx = customers.length + 1;
      customer = {
        id: `cus-kx-${String(idx).padStart(3, '0')}`,
        customerCode: formatCustomerCode(idx),
        fullName: r.customerName,
        phoneNumber: r.phoneNumber,
        createdBy: 'demo-admin',
        createdAt: `${r.date}T08:00:00.000Z`,
        updatedAt: `${r.date}T08:00:00.000Z`,
      };
      customerByKey.set(key, customer);
      customers.push(customer);
    }

    orders.push({
      id: `ord-kx-${String(r.no).padStart(4, '0')}`,
      orderCode: formatOrderCode(r.no),
      no: r.no,
      date: r.date,
      customerId: customer.id,
      customerName: r.customerName,
      phoneNumber: r.phoneNumber,
      trackingNumber: r.trackingNumber,
      amountUsd: r.amountUsd,
      status: r.status,
      ...(r.weightKg !== undefined ? { weightKg: r.weightKg } : {}),
      ...(r.pricePerKg !== undefined ? { pricePerKg: r.pricePerKg } : {}),
      ...(r.shippingFee !== undefined ? { shippingFee: r.shippingFee } : {}),
      ...(r.notes ? { notes: r.notes } : {}),
      ...(r.warehouseNote ? { warehouseNote: r.warehouseNote } : {}),
      ...(r.returnReason ? { returnReason: r.returnReason } : {}),
      ...(r.isClosed ? { isClosed: true, closedAt: r.closedAt, closedBy: r.closedBy } : {}),
      createdBy: 'demo-admin',
      createdAt: `${r.date}T08:30:00.000Z`,
      updatedAt: `${r.date}T10:00:00.000Z`,
    });
  }

  return { customers, orders };
}

const BUILT_DEMO = buildSeedEntities(OFFICIAL_TRACKER_53_ROWS);

const sotheaOrder47 = BUILT_DEMO.orders.find((o) => o.no === 47)!;
const sotheaOrder48 = BUILT_DEMO.orders.find((o) => o.no === 48)!;
const hongOrder38 = BUILT_DEMO.orders.find((o) => o.no === 38)!;
const hongOrder39 = BUILT_DEMO.orders.find((o) => o.no === 39)!;

const BASE_DEMO_CUSTOMER_PAYMENTS: CustomerPayment[] = [
  {
    id: 'pay-kx-001',
    paymentCode: 'PAY-000001',
    orderId: hongOrder38.id,
    orderCode: hongOrder38.orderCode,
    customerId: hongOrder38.customerId,
    customerName: hongOrder38.customerName,
    paymentDate: '2026-09-29',
    amountUsd: 6.8,
    paymentMethod: 'ABA',
    transactionRef: 'ABA-20260929-8831',
    createdBy: 'demo-admin',
    createdAt: '2026-09-29T14:00:00.000Z',
  },
  {
    id: 'pay-kx-002',
    paymentCode: 'PAY-000002',
    orderId: hongOrder39.id,
    orderCode: hongOrder39.orderCode,
    customerId: hongOrder39.customerId,
    customerName: hongOrder39.customerName,
    paymentDate: '2026-09-30',
    amountUsd: 7.8,
    paymentMethod: 'ABA',
    transactionRef: 'ABA-20260930-1042',
    createdBy: 'demo-admin',
    createdAt: '2026-09-30T09:15:00.000Z',
  },
  {
    id: 'pay-kx-003',
    paymentCode: 'PAY-000003',
    orderId: sotheaOrder47.id,
    orderCode: sotheaOrder47.orderCode,
    customerId: sotheaOrder47.customerId,
    customerName: sotheaOrder47.customerName,
    paymentDate: '2026-11-14',
    amountUsd: 15.0,
    paymentMethod: 'ABA',
    transactionRef: 'ABA-20261114-5520',
    notes: 'Partial ABA transfer',
    createdBy: 'demo-admin',
    createdAt: '2026-11-14T11:30:00.000Z',
  },
  {
    id: 'pay-kx-004',
    paymentCode: 'PAY-000004',
    orderId: sotheaOrder48.id,
    orderCode: sotheaOrder48.orderCode,
    customerId: sotheaOrder48.customerId,
    customerName: sotheaOrder48.customerName,
    paymentDate: '2026-11-16',
    amountUsd: 11.7,
    paymentMethod: 'Cash',
    createdBy: 'demo-admin',
    createdAt: '2026-11-16T15:00:00.000Z',
  },
];

// Settle all 51 Delivered orders as Closed + Paid (Đã thanh toán),
// while keeping Returned (#34) and Pending (#53) untouched (open & unpaid).
const INITIAL_SETTLEMENT_PLAN = planSettleRemainingOrdersAsPaid({
  orders: BUILT_DEMO.orders,
  customerPayments: BASE_DEMO_CUSTOMER_PAYMENTS,
  actorName: 'Branch Admin (Krong AreyKsat)',
  actorUid: 'demo-admin',
  nowIso: '2026-12-14T08:00:00.000Z',
  paymentMethod: 'ABA',
  paymentNote: 'Chốt đơn - Đã thanh toán',
  reopenClosedKeptOrders: true,
});

const SETTLED_DEMO = applySettlementPlan(
  BUILT_DEMO.orders,
  BASE_DEMO_CUSTOMER_PAYMENTS,
  INITIAL_SETTLEMENT_PLAN,
  'Branch Admin (Krong AreyKsat)',
  '2026-12-14T08:00:00.000Z',
);

export const DEMO_CUSTOMERS: Customer[] = BUILT_DEMO.customers;
export const DEMO_ORDERS: Order[] = SETTLED_DEMO.orders;
export const DEMO_CUSTOMER_PAYMENTS: CustomerPayment[] = SETTLED_DEMO.customerPayments;

export const DEMO_COMPANY_PAYMENTS: CompanyPayment[] = [
  {
    id: 'cmp-kx-001',
    paymentCode: 'CMP-000001',
    orderId: sotheaOrder47.id,
    orderCode: sotheaOrder47.orderCode,
    customerName: sotheaOrder47.customerName,
    paymentDate: '2026-11-15',
    amountUsd: 22.5,
    paymentMethod: 'Bank Transfer',
    transactionRef: 'KX-HQ-202611-01',
    notes: 'Settled November China freight',
    createdBy: 'demo-admin',
    createdAt: '2026-11-15T16:00:00.000Z',
  },
];

export const DEMO_IMPORT_BATCHES: ImportBatch[] = [
  {
    id: 'batch-kx-001',
    fileName: 'KX_Express.xlsx - Delivery Tracker.pdf',
    totalRowsRead: 53,
    importedCount: 53,
    duplicateCount: 0,
    reviewCount: 0,
    totalAmountUsd: 175.1,
    confirmedBy: 'demo-admin',
    confirmedAt: '2026-12-12T10:00:00.000Z',
  },
];

export const DEMO_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-kx-001',
    action: 'IMPORT_PDF_BATCH',
    entityType: 'ImportBatch',
    entityId: 'batch-kx-001',
    summary: 'Imported 53 official KX Express tracker orders (Aug–Dec 2026, $175.10)',
    actorUid: 'demo-admin',
    actorEmail: 'danhthanhbinh@gmail.com',
    actorName: 'Branch Admin (Krong AreyKsat)',
    createdAt: '2026-12-12T10:00:00.000Z',
  },
];

export const DEMO_SETTINGS: BranchSettings = {
  id: 'branch',
  branchName: 'KX Express – Krong AreyKsat Branch',
  subtitle: 'China Shipment Receiving to Cambodia',
  currency: 'USD',
  nextOrderNo: 54,
  defaultPricePerKg: 1.8,
  updatedBy: 'demo-admin',
  updatedAt: '2026-12-14T08:00:00.000Z',
};

/**
 * Exact 53 official rows ready to review & safely import into live Firestore
 * via ImportDataView without overwriting existing records.
 */
export const OFFICIAL_PDF_IMPORT_ROWS: ParsedPdfRow[] = OFFICIAL_TRACKER_53_ROWS.map((r) => ({
  no: r.no,
  date: r.date,
  customerName: r.customerName,
  phoneNumber: r.phoneNumber,
  trackingNumber: r.trackingNumber || `KX-NO-${String(r.no).padStart(4, '0')}`,
  amountUsd: r.amountUsd,
  status: r.status,
  notes: r.trackingNumber ? '' : 'Original tracker row had blank tracking number',
}));

export const SAMPLE_PDF_REVIEW_ROWS: ParsedPdfRow[] = [
  {
    no: 54,
    date: '2026-12-14',
    customerName: 'Sokha Chan',
    phoneNumber: '010533442',
    trackingNumber: 'YT7655001122334',
    amountUsd: 3.6,
    status: 'Arrived',
    notes: '2kg box arrived at AreyKsat warehouse',
  },
  {
    no: 55,
    date: '2026-12-14',
    customerName: 'SOTHEA RITH',
    phoneNumber: '0968586999',
    trackingNumber: '435469588429016', // duplicate of order #53
    amountUsd: 5.4,
    status: 'Pending',
    notes: 'Duplicate tracking check test',
  },
  {
    no: 56,
    date: '2026-12-14',
    customerName: 'Vannak Meas',
    phoneNumber: '095222333',
    trackingNumber: 'JT559988776655',
    amountUsd: null, // unclear -> needs manual review
    status: 'Pending',
    needsReviewReason: 'Amount USD unreadable in source manifest',
  },
];
