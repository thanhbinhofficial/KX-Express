import type {
  AuditLog,
  BranchSettings,
  CompanyPayment,
  Customer,
  CustomerPayment,
  ImportBatch,
  Order,
} from '../types/logistics';
import { normalizePhone, normalizeTracking } from './logisticsMath';
import { applySettlementPlan, planSettleRemainingOrdersAsPaid } from './orderSettlement';

export const WORKSPACE_STORAGE_KEY = 'kx_express_persistent_workspace_v1';
export const CLOUD_BACKUP_STORAGE_KEY = 'kx_express_cloud_backup_v1';

export interface WorkspaceSnapshot {
  version: 1;
  savedAt: string;
  settlementV1Applied?: boolean;
  orders: Order[];
  customers: Customer[];
  customerPayments: CustomerPayment[];
  companyPayments: CompanyPayment[];
  importBatches: ImportBatch[];
  auditLogs: AuditLog[];
  settings: BranchSettings;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidOrderRecord(item: unknown): item is Order {
  if (!item || typeof item !== 'object') return false;
  const o = item as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.no === 'number' &&
    typeof o.customerName === 'string' &&
    typeof o.amountUsd === 'number' &&
    typeof o.status === 'string'
  );
}

function isValidCustomerRecord(item: unknown): item is Customer {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  return typeof c.id === 'string' && typeof c.fullName === 'string';
}

/**
 * Loads the persisted workspace snapshot safely from storage.
 * Preserves all user-created orders, customers, payments, and edits across reloads and app updates.
 * Falls back to `seedDefaults` only when no persisted snapshot exists or storage is unreadable.
 */
export function loadPersistedWorkspace(
  seedDefaults: Omit<WorkspaceSnapshot, 'version' | 'savedAt'>,
  storage: StorageLike | null = getBrowserStorage(),
  key: string = WORKSPACE_STORAGE_KEY,
): WorkspaceSnapshot {
  const fallback: WorkspaceSnapshot = {
    version: 1,
    savedAt: new Date().toISOString(),
    ...seedDefaults,
  };

  if (!storage) return fallback;

  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.filter(isValidOrderRecord)
      : seedDefaults.orders;
    const customers = Array.isArray(parsed.customers)
      ? parsed.customers.filter(isValidCustomerRecord)
      : seedDefaults.customers;
    const customerPayments = Array.isArray(parsed.customerPayments)
      ? parsed.customerPayments
      : seedDefaults.customerPayments;
    const companyPayments = Array.isArray(parsed.companyPayments)
      ? parsed.companyPayments
      : seedDefaults.companyPayments;
    const importBatches = Array.isArray(parsed.importBatches)
      ? parsed.importBatches
      : seedDefaults.importBatches;
    const auditLogs = Array.isArray(parsed.auditLogs)
      ? parsed.auditLogs
      : seedDefaults.auditLogs;
    const settings =
      parsed.settings && typeof parsed.settings === 'object' && parsed.settings.branchName
        ? { ...seedDefaults.settings, ...parsed.settings }
        : seedDefaults.settings;

    let finalOrders = orders;
    let finalCustomerPayments = customerPayments;
    let settlementV1Applied = parsed.settlementV1Applied === true;

    // One-time non-destructive migration for existing saved workspaces:
    // Closes & settles all remaining Delivered orders as Paid while keeping Returned & Pending open.
    if (!settlementV1Applied && finalOrders.length > 0) {
      const nowIso = new Date().toISOString();
      const plan = planSettleRemainingOrdersAsPaid({
        orders: finalOrders,
        customerPayments: finalCustomerPayments,
        actorName: 'Branch Admin (Krong AreyKsat)',
        actorUid: 'demo-admin',
        nowIso,
        paymentMethod: 'ABA',
        paymentNote: 'Chốt đơn - Đã thanh toán',
        reopenClosedKeptOrders: true,
      });
      if (
        plan.ordersToClose.length > 0 ||
        plan.ordersToReopenKept.length > 0 ||
        plan.paymentsToCreate.length > 0
      ) {
        const applied = applySettlementPlan(
          finalOrders,
          finalCustomerPayments,
          plan,
          'Branch Admin (Krong AreyKsat)',
          nowIso,
        );
        finalOrders = applied.orders;
        finalCustomerPayments = applied.customerPayments;
      }
      settlementV1Applied = true;
      try {
        storage.setItem(
          key,
          JSON.stringify({
            version: 1,
            savedAt: nowIso,
            settlementV1Applied: true,
            orders: finalOrders,
            customers,
            customerPayments: finalCustomerPayments,
            companyPayments,
            importBatches,
            auditLogs,
            settings,
          } satisfies WorkspaceSnapshot),
        );
      } catch {
        // Ignore quota errors on auto-upgrade write
      }
    }

    return {
      version: 1,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      settlementV1Applied,
      orders: finalOrders,
      customers,
      customerPayments: finalCustomerPayments,
      companyPayments,
      importBatches,
      auditLogs,
      settings,
    };
  } catch {
    return fallback;
  }
}

/**
 * Persists the complete workspace snapshot to storage atomically.
 * Returns true if saved successfully, false if storage is unavailable or quota-limited.
 */
export function savePersistedWorkspace(
  data: Omit<WorkspaceSnapshot, 'version' | 'savedAt'>,
  storage: StorageLike | null = getBrowserStorage(),
  key: string = WORKSPACE_STORAGE_KEY,
): boolean {
  if (!storage) return false;
  try {
    const payload: WorkspaceSnapshot = {
      version: 1,
      savedAt: new Date().toISOString(),
      settlementV1Applied: true,
      ...data,
    };
    storage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks whether a persisted workspace snapshot already exists in storage.
 */
export function hasPersistedWorkspace(
  storage: StorageLike | null = getBrowserStorage(),
  key: string = WORKSPACE_STORAGE_KEY,
): boolean {
  if (!storage) return false;
  try {
    return Boolean(storage.getItem(key));
  } catch {
    return false;
  }
}

/**
 * Identifies orders saved locally (e.g., before signing in with Google) that do not yet exist in Cloud Firestore.
 * Matches by exact order ID, normalized non-empty tracking number, or (no + customerName + date + amountUsd).
 */
export function findUnsyncedLocalOrders(localOrders: Order[], cloudOrders: Order[]): Order[] {
  const cloudIds = new Set(cloudOrders.map((o) => o.id));
  const cloudTrackings = new Set(
    cloudOrders.map((o) => normalizeTracking(o.trackingNumber)).filter(Boolean),
  );
  const cloudSignatures = new Set(
    cloudOrders.map(
      (o) =>
        `${o.no}|${o.date}|${o.customerName.trim().toLowerCase()}|${normalizePhone(o.phoneNumber)}|${o.amountUsd.toFixed(2)}`,
    ),
  );

  return localOrders
    .filter((ord) => {
      if (cloudIds.has(ord.id)) return false;
      const normTrack = normalizeTracking(ord.trackingNumber);
      if (normTrack && cloudTrackings.has(normTrack)) return false;
      const sig = `${ord.no}|${ord.date}|${ord.customerName.trim().toLowerCase()}|${normalizePhone(ord.phoneNumber)}|${ord.amountUsd.toFixed(2)}`;
      if (cloudSignatures.has(sig)) return false;
      return true;
    })
    .sort((a, b) => a.no - b.no);
}
