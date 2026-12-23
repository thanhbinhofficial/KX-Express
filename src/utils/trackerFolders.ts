import type { Order, OrderStatus } from '../types/logistics';
import { isValidForTotals, roundUsd } from './logisticsMath';

export type TrackerFolderId = 'total' | 'delivered' | 'pending' | 'returned';

export interface TrackerFolderStats {
  totalCount: number;
  totalAmount: number;
  deliveredCount: number;
  deliveredAmount: number;
  pendingCount: number;
  pendingAmount: number;
  returnedCount: number;
  returnedAmount: number;
}

export function isTrackerPendingStatus(status: OrderStatus): boolean {
  return status === 'Pending' || status === 'Arrived' || status === 'Ready for Pickup';
}

/**
 * Maps any internal OrderStatus into the 3 primary bilingual KX Express tracker categories:
 * - 'Delivered' -> 'បានចេញ / Delivered'
 * - 'Returned'  -> 'បង្វិលសងវិញ / Returned'
 * - 'Pending' | 'Arrived' | 'Ready for Pickup' -> 'នៅសល់ / Pending'
 */
export function getBilingualTrackerStatus(status: OrderStatus): {
  category: 'delivered' | 'pending' | 'returned' | 'cancelled';
  label: string;
} {
  if (status === 'Delivered') {
    return { category: 'delivered', label: 'បានចេញ / Delivered' };
  }
  if (status === 'Returned') {
    return { category: 'returned', label: 'បង្វិលសងវិញ / Returned' };
  }
  if (status === 'Cancelled') {
    return { category: 'cancelled', label: 'បានលុបចោល / Cancelled' };
  }
  return { category: 'pending', label: 'នៅសល់ / Pending' };
}

/**
 * Computes exact live folder counts & USD totals matching the KX Express Delivery Tracker sheet.
 * Excludes Cancelled orders from valid totals; never produces NaN or #REF!.
 */
export function computeTrackerFolderStats(orders: Order[]): TrackerFolderStats {
  let totalCount = 0;
  let totalAmount = 0;
  let deliveredCount = 0;
  let deliveredAmount = 0;
  let pendingCount = 0;
  let pendingAmount = 0;
  let returnedCount = 0;
  let returnedAmount = 0;

  for (const order of orders) {
    if (!isValidForTotals(order.status)) continue;
    totalCount += 1;
    totalAmount += order.amountUsd;

    if (order.status === 'Delivered') {
      deliveredCount += 1;
      deliveredAmount += order.amountUsd;
    } else if (isTrackerPendingStatus(order.status)) {
      pendingCount += 1;
      pendingAmount += order.amountUsd;
    } else if (order.status === 'Returned') {
      returnedCount += 1;
      returnedAmount += order.amountUsd;
    }
  }

  return {
    totalCount,
    totalAmount: roundUsd(totalAmount),
    deliveredCount,
    deliveredAmount: roundUsd(deliveredAmount),
    pendingCount,
    pendingAmount: roundUsd(pendingAmount),
    returnedCount,
    returnedAmount: roundUsd(returnedAmount),
  };
}

/**
 * Filters orders for each dedicated KX Express folder.
 */
export function filterOrdersByTrackerFolder(orders: Order[], folder: TrackerFolderId): Order[] {
  const valid = orders.filter((o) => isValidForTotals(o.status));
  if (folder === 'total') return valid;
  if (folder === 'delivered') return valid.filter((o) => o.status === 'Delivered');
  if (folder === 'pending') return valid.filter((o) => isTrackerPendingStatus(o.status));
  if (folder === 'returned') return valid.filter((o) => o.status === 'Returned');
  return valid;
}

/**
 * Formats ISO YYYY-MM-DD dates into D/MM/YYYY or DD/MM/YYYY matching the KX Express Excel sheet.
 */
export function formatTrackerDateDmy(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate || '-';
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/**
 * Formats USD amount using comma decimal like "$175,10" when `commaDecimal` is true, or "$175.10" standard.
 */
export function formatTrackerUsd(amount: number, commaDecimal = false): string {
  const safe = Number.isFinite(amount) ? roundUsd(amount) : 0;
  const fixed = safe.toFixed(2);
  return commaDecimal ? `$${fixed.replace('.', ',')}` : `$${fixed}`;
}
