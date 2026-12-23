export type Language = 'en' | 'vi' | 'km';

export type UserRole = 'Admin' | 'Manager' | 'Staff' | 'Viewer';

export type OrderStatus =
  | 'Pending'
  | 'Arrived'
  | 'Ready for Pickup'
  | 'Delivered'
  | 'Returned'
  | 'Cancelled';

export type PaymentMethod = 'ABA' | 'Cash' | 'Bank Transfer' | 'Other';

export type NavSection =
  | 'dashboard'
  | 'addShipment'
  | 'trackerFolders'
  | 'orders'
  | 'customerOrders'
  | 'customers'
  | 'reports'
  | 'exportReports'
  | 'settings'
  | 'tracking'
  | 'payments'
  | 'companyPayments'
  | 'import'
  | 'users';

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoleInvite {
  id: string;
  email: string;
  role: UserRole;
  invitedBy: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  customerCode: string;
  fullName: string;
  phoneNumber: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderCode: string;
  no: number;
  date: string;
  customerId: string;
  customerName: string;
  phoneNumber: string;
  trackingNumber: string;
  amountUsd: number;
  weightKg?: number;
  pricePerKg?: number;
  shippingFee?: number;
  status: OrderStatus;
  notes?: string;
  warehouseNote?: string;
  returnReason?: string;
  isClosed?: boolean;
  closedAt?: string;
  closedBy?: string;
  paymentToCompany?: string;
  paymentToCompanyAmount?: number;
  importBatchId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderOperationFilter =
  | 'ALL'
  | 'IN_WAREHOUSE'
  | 'DISPATCHED'
  | 'RETURNED'
  | 'CLOSED'
  | 'OPEN';

export interface WarehouseOperationsSummary {
  totalValidCount: number;
  totalValidAmount: number;
  inWarehouseCount: number;
  inWarehouseAmount: number;
  dispatchedCount: number;
  dispatchedAmount: number;
  returnedCount: number;
  returnedAmount: number;
  closedCount: number;
  closedAmount: number;
  openCount: number;
  openAmount: number;
}

export interface MonthOrderBucket {
  yearMonth: string; // YYYY-MM or Unknown
  year: string;
  month: string; // '01'..'12' or 'Unknown'
  orders: Order[];
  totalOrders: number;
  totalAmount: number;
  inWarehouseCount: number;
  inWarehouseAmount: number;
  dispatchedCount: number;
  dispatchedAmount: number;
  returnedCount: number;
  returnedAmount: number;
  closedCount: number;
  closedAmount: number;
}

export interface YearOrderGroup {
  year: string;
  totalOrders: number;
  totalAmount: number;
  months: MonthOrderBucket[];
}

export interface SelectedOrdersSum {
  selectedCount: number;
  validCount: number;
  totalAmountUsd: number;
  customerPaidUsd: number;
  customerRemainingUsd: number;
  inWarehouseCount: number;
  dispatchedCount: number;
  returnedCount: number;
  closedCount: number;
}

export interface CustomerPayment {
  id: string;
  paymentCode: string;
  orderId: string;
  orderCode: string;
  customerId?: string;
  customerName: string;
  paymentDate: string;
  amountUsd: number;
  paymentMethod: PaymentMethod;
  transactionRef?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface CompanyPayment {
  id: string;
  paymentCode: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  paymentDate: string;
  amountUsd: number;
  paymentMethod: PaymentMethod;
  transactionRef?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  totalRowsRead: number;
  importedCount: number;
  duplicateCount: number;
  reviewCount: number;
  totalAmountUsd: number;
  confirmedBy: string;
  confirmedAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  createdAt: string;
}

export interface BranchSettings {
  id: string;
  branchName: string;
  subtitle: string;
  currency: string;
  nextOrderNo: number;
  defaultPricePerKg?: number;
  updatedBy: string;
  updatedAt: string;
}

export interface OrderPaymentSummary {
  totalAmount: number;
  customerPaid: number;
  customerRemaining: number;
  isCustomerPaid: boolean;
  companyPaid: number;
  companyRemaining: number;
}

export interface CustomerSummary extends Customer {
  totalOrders: number;
  totalAmount: number;
  deliveredOrders: number;
  pendingOrders: number;
  returnedOrders: number;
  totalPaid: number;
  outstandingBalance: number;
  trackingNumbers: string[];
}

export interface CustomerOrderGroup {
  key: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  phoneNumber: string;
  orders: Order[];
  totalOrders: number;
  totalAmount: number;
  deliveredCount: number;
  deliveredAmount: number;
  pendingCount: number;
  pendingAmount: number;
  returnedCount: number;
  returnedAmount: number;
  closedCount: number;
  customerPaid: number;
  customerRemaining: number;
  latestDate: string;
  latestOrderNo: number;
}

export type ReportDatePreset =
  | 'all_time'
  | 'today'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'last_year'
  | 'custom';

export interface MonthFilterState {
  mode: 'month_year' | 'preset';
  month: string; // 'ALL' or '01'..'12'
  year: string; // 'ALL' or '2026', '2027', ...
  preset: ReportDatePreset;
  customStart: string;
  customEnd: string;
}

export interface PeriodSummaryMetrics {
  totalOrders: number;
  totalAmount: number;
  deliveredQty: number;
  deliveredAmount: number;
  pendingQty: number;
  pendingAmount: number;
  returnedQty: number;
  returnedAmount: number;
  cancelledQty: number;
}

export interface MonthlySummaryRow {
  month: string;
  totalOrders: number;
  deliveredQty: number;
  deliveredAmount: number;
  pendingQty: number;
  pendingAmount: number;
  returnedQty: number;
  returnedAmount: number;
  totalAmount: number;
}

export interface MonthlySummaryReport {
  rows: MonthlySummaryRow[];
  totals: Omit<MonthlySummaryRow, 'month'>;
}

export interface ReportMetrics {
  totalOrders: number;
  deliveredQuantity: number;
  deliveredAmount: number;
  pendingQuantity: number;
  pendingAmount: number;
  returnedQuantity: number;
  returnedAmount: number;
  totalShipmentAmount: number;
  totalCustomerPayments: number;
  totalCompanyPayments: number;
  outstandingBalance: number;
}

export interface ParsedPdfRow {
  no: number | null;
  date: string;
  customerName: string;
  phoneNumber: string;
  trackingNumber: string;
  amountUsd: number | null;
  status: string;
  notes?: string;
  paymentToCompany?: string;
  paymentToCompanyAmount?: number | null;
  needsReviewReason?: string;
}

export interface ImportReviewItem {
  rowId: string;
  sourceIndex: number;
  no: number | null;
  date: string;
  customerName: string;
  phoneNumber: string;
  trackingNumber: string;
  amountUsd: number | null;
  status: OrderStatus | '';
  notes: string;
  paymentToCompany: string;
  paymentToCompanyAmount: number;
  classification: 'ready' | 'duplicate' | 'needs_review' | 'excluded';
  issues: string[];
}

export interface ImportAnalysisResult {
  items: ImportReviewItem[];
  totalRowsRead: number;
  readyCount: number;
  duplicateCount: number;
  reviewCount: number;
  readyTotalAmountUsd: number;
  beforeStats: {
    orderCount: number;
    totalAmountUsd: number;
    maxOrderNo: number;
  };
  afterStats: {
    orderCount: number;
    totalAmountUsd: number;
    maxOrderNo: number;
  };
}
