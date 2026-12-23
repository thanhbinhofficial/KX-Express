import type {
  CustomerPayment,
  Order,
  OrderStatus,
  PaymentMethod,
} from '../types/logistics';
import {
  computeOrderPaymentSummary,
  formatPaymentCode,
  roundUsd,
} from './logisticsMath';

/**
 * Statuses that must remain untouched (open & not auto-settled as Paid):
 * - Returned (Trả hàng)
 * - Pending / Arrived / Ready for Pickup (Đang chờ / Giữ trong kho)
 * - Cancelled (Đã hủy)
 */
export function isKeptUnsettledStatus(status: OrderStatus): boolean {
  return (
    status === 'Returned' ||
    status === 'Pending' ||
    status === 'Arrived' ||
    status === 'Ready for Pickup' ||
    status === 'Cancelled'
  );
}

/**
 * Remaining completed orders eligible to be closed & settled as Paid (Đã thanh toán).
 */
export function isEligibleForPaidSettlement(status: OrderStatus): boolean {
  return !isKeptUnsettledStatus(status);
}

export interface SettlementPlan {
  ordersToClose: Order[];
  ordersToReopenKept: Order[];
  paymentsToCreate: CustomerPayment[];
  alreadySettledCount: number;
  keptReturnedCount: number;
  keptPendingCount: number;
  totalNewPaidUsd: number;
}

export interface PlanSettlementInput {
  orders: Order[];
  customerPayments: CustomerPayment[];
  actorName: string;
  actorUid: string;
  nowIso?: string;
  paymentMethod?: PaymentMethod;
  paymentNote?: string;
  reopenClosedKeptOrders?: boolean;
}

/**
 * Plans a non-destructive settlement across all orders:
 * - Keeps all Returned (Trả hàng) and Pending/Warehouse (Đang chờ) orders intact & unpaid.
 * - Closes (`isClosed: true`) and settles as Paid (`Đã thanh toán`) all remaining orders
 *   by generating exact remaining CustomerPayment entries (only when remaining > 0, satisfying Firestore rules).
 */
export function planSettleRemainingOrdersAsPaid(input: PlanSettlementInput): SettlementPlan {
  const {
    orders,
    customerPayments,
    actorName,
    actorUid,
    nowIso = new Date().toISOString(),
    paymentMethod = 'ABA',
    paymentNote = 'Chốt đơn - Đã thanh toán',
    reopenClosedKeptOrders = true,
  } = input;

  const ordersToClose: Order[] = [];
  const ordersToReopenKept: Order[] = [];
  const paymentsToCreate: CustomerPayment[] = [];

  let alreadySettledCount = 0;
  let keptReturnedCount = 0;
  let keptPendingCount = 0;
  let totalNewPaidUsd = 0;

  let nextPaymentSeq = customerPayments.length + 1;
  const sortedOrders = [...orders].sort((a, b) => a.no - b.no);

  for (const order of sortedOrders) {
    if (order.status === 'Returned') {
      keptReturnedCount += 1;
      if (reopenClosedKeptOrders && order.isClosed) {
        ordersToReopenKept.push(order);
      }
      continue;
    }

    if (
      order.status === 'Pending' ||
      order.status === 'Arrived' ||
      order.status === 'Ready for Pickup'
    ) {
      keptPendingCount += 1;
      if (reopenClosedKeptOrders && order.isClosed) {
        ordersToReopenKept.push(order);
      }
      continue;
    }

    if (order.status === 'Cancelled') {
      continue;
    }

    const summary = computeOrderPaymentSummary(order, customerPayments, []);
    const needsClose = !order.isClosed;
    const needsPayment = summary.customerRemaining > 0;

    if (!needsClose && !needsPayment) {
      alreadySettledCount += 1;
      continue;
    }

    if (needsClose) {
      ordersToClose.push(order);
    }

    if (needsPayment) {
      const payAmount = roundUsd(summary.customerRemaining);
      if (payAmount > 0) {
        const paySeq = nextPaymentSeq++;
        paymentsToCreate.push({
          id: `pay-settle-${order.no}-${paySeq}`,
          paymentCode: formatPaymentCode('PAY', paySeq),
          orderId: order.id,
          orderCode: order.orderCode,
          customerId: order.customerId,
          customerName: order.customerName,
          paymentDate: order.date || nowIso.slice(0, 10),
          amountUsd: payAmount,
          paymentMethod,
          notes: paymentNote,
          createdBy: actorUid,
          createdAt: nowIso,
        });
        totalNewPaidUsd = roundUsd(totalNewPaidUsd + payAmount);
      }
    }
  }

  return {
    ordersToClose,
    ordersToReopenKept,
    paymentsToCreate,
    alreadySettledCount,
    keptReturnedCount,
    keptPendingCount,
    totalNewPaidUsd,
  };
}

/**
 * Applies a settlement plan immutably to in-memory orders and customerPayments arrays.
 */
export function applySettlementPlan(
  orders: Order[],
  customerPayments: CustomerPayment[],
  plan: SettlementPlan,
  actorName: string,
  nowIso: string = new Date().toISOString(),
): { orders: Order[]; customerPayments: CustomerPayment[] } {
  const closeIds = new Set(plan.ordersToClose.map((o) => o.id));
  const reopenIds = new Set(plan.ordersToReopenKept.map((o) => o.id));

  const nextOrders = orders.map((order) => {
    if (closeIds.has(order.id)) {
      return {
        ...order,
        isClosed: true,
        closedAt: order.closedAt || nowIso,
        closedBy: order.closedBy || actorName,
        updatedAt: nowIso,
      };
    }
    if (reopenIds.has(order.id)) {
      return {
        ...order,
        isClosed: false,
        closedAt: '',
        closedBy: '',
        updatedAt: nowIso,
      };
    }
    return order;
  });

  const nextPayments =
    plan.paymentsToCreate.length > 0
      ? [...customerPayments, ...plan.paymentsToCreate]
      : customerPayments;

  return {
    orders: nextOrders,
    customerPayments: nextPayments,
  };
}

/**
 * Builds a single CustomerPayment payload to fully settle an order when closing it,
 * or returns null if the order is already paid, zero-amount, Returned, or Cancelled.
 */
export function createSettlementPaymentForOrder(
  order: Order,
  existingPayments: CustomerPayment[],
  nextPaymentSeq: number,
  actorUid: string,
  nowIso: string = new Date().toISOString(),
  paymentMethod: PaymentMethod = 'ABA',
  paymentNote = 'Chốt đơn - Đã thanh toán',
): CustomerPayment | null {
  if (order.status === 'Returned' || order.status === 'Cancelled') {
    return null;
  }
  const summary = computeOrderPaymentSummary(order, existingPayments, []);
  const remaining = roundUsd(summary.customerRemaining);
  if (remaining <= 0) {
    return null;
  }
  return {
    id: `pay-close-${order.no}-${Date.now()}-${nextPaymentSeq}`,
    paymentCode: formatPaymentCode('PAY', nextPaymentSeq),
    orderId: order.id,
    orderCode: order.orderCode,
    customerId: order.customerId,
    customerName: order.customerName,
    paymentDate: nowIso.slice(0, 10),
    amountUsd: remaining,
    paymentMethod,
    notes: paymentNote,
    createdBy: actorUid,
    createdAt: nowIso,
  };
}
