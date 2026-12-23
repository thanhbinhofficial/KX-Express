import test from 'node:test';
import assert from 'node:assert/strict';
import type { CustomerPayment, Order } from '../types/logistics';
import { computeOrderPaymentSummary } from './logisticsMath';
import {
  applySettlementPlan,
  createSettlementPaymentForOrder,
  isEligibleForPaidSettlement,
  isKeptUnsettledStatus,
  planSettleRemainingOrdersAsPaid,
} from './orderSettlement';

const baseOrder: Order = {
  id: 'ord-1',
  orderCode: 'ORD-000001',
  no: 1,
  date: '2026-11-10',
  customerId: 'cus-1',
  customerName: 'Sothea Rith',
  phoneNumber: '0968586999',
  trackingNumber: 'P0507709',
  amountUsd: 15.3,
  status: 'Delivered',
  createdBy: 'demo-admin',
  createdAt: '2026-11-10T08:00:00.000Z',
  updatedAt: '2026-11-10T08:00:00.000Z',
};

test('isKeptUnsettledStatus keeps Returned, Pending/Warehouse, and Cancelled untouched while Delivered is eligible', () => {
  assert.equal(isKeptUnsettledStatus('Returned'), true);
  assert.equal(isKeptUnsettledStatus('Pending'), true);
  assert.equal(isKeptUnsettledStatus('Arrived'), true);
  assert.equal(isKeptUnsettledStatus('Ready for Pickup'), true);
  assert.equal(isKeptUnsettledStatus('Cancelled'), true);
  assert.equal(isKeptUnsettledStatus('Delivered'), false);
  assert.equal(isEligibleForPaidSettlement('Delivered'), true);
});

test('planSettleRemainingOrdersAsPaid closes and pays Delivered orders while keeping Returned and Pending open/unpaid', () => {
  const orders: Order[] = [
    { ...baseOrder, id: 'ord-1', no: 1, amountUsd: 10.0, status: 'Delivered', isClosed: false },
    { ...baseOrder, id: 'ord-2', no: 2, amountUsd: 22.5, status: 'Delivered', isClosed: true },
    { ...baseOrder, id: 'ord-3', no: 3, amountUsd: 0.0, status: 'Delivered', isClosed: false },
    { ...baseOrder, id: 'ord-4', no: 4, amountUsd: 1.8, status: 'Returned', isClosed: true },
    { ...baseOrder, id: 'ord-5', no: 5, amountUsd: 5.4, status: 'Pending', isClosed: false },
  ];

  const existingPayments: CustomerPayment[] = [
    {
      id: 'pay-existing',
      paymentCode: 'PAY-000001',
      orderId: 'ord-2',
      orderCode: 'ORD-000001',
      customerId: 'cus-1',
      customerName: 'Sothea Rith',
      paymentDate: '2026-11-11',
      amountUsd: 15.0,
      paymentMethod: 'ABA',
      createdBy: 'demo-admin',
      createdAt: '2026-11-11T08:00:00.000Z',
    },
  ];

  const plan = planSettleRemainingOrdersAsPaid({
    orders,
    customerPayments: existingPayments,
    actorName: 'Admin',
    actorUid: 'demo-admin',
    nowIso: '2026-12-23T00:00:00.000Z',
  });

  // ord-1 and ord-3 need closing; ord-2 already closed
  assert.deepEqual(
    plan.ordersToClose.map((o) => o.id),
    ['ord-1', 'ord-3'],
  );
  // ord-4 (Returned) was previously closed -> reopened so Returned remains open
  assert.deepEqual(
    plan.ordersToReopenKept.map((o) => o.id),
    ['ord-4'],
  );
  // Payments created ONLY for remaining > 0 (ord-1: $10, ord-2: $7.50); never for $0 ord-3, Returned ord-4, or Pending ord-5
  assert.equal(plan.paymentsToCreate.length, 2);
  assert.equal(plan.paymentsToCreate[0].orderId, 'ord-1');
  assert.equal(plan.paymentsToCreate[0].amountUsd, 10);
  assert.equal(plan.paymentsToCreate[1].orderId, 'ord-2');
  assert.equal(plan.paymentsToCreate[1].amountUsd, 7.5);
  assert.equal(plan.totalNewPaidUsd, 17.5);
  assert.equal(plan.keptReturnedCount, 1);
  assert.equal(plan.keptPendingCount, 1);

  const applied = applySettlementPlan(
    orders,
    existingPayments,
    plan,
    'Admin',
    '2026-12-23T00:00:00.000Z',
  );

  // Delivered orders are all closed and 100% paid
  for (const id of ['ord-1', 'ord-2', 'ord-3']) {
    const o = applied.orders.find((x) => x.id === id)!;
    assert.equal(o.isClosed, true);
    const pay = computeOrderPaymentSummary(o, applied.customerPayments, []);
    assert.equal(pay.isCustomerPaid, true);
    assert.equal(pay.customerRemaining, 0);
  }

  // Returned & Pending orders are kept open & unpaid
  const returnedOrd = applied.orders.find((x) => x.id === 'ord-4')!;
  assert.equal(returnedOrd.status, 'Returned');
  assert.equal(returnedOrd.isClosed, false);
  assert.equal(
    computeOrderPaymentSummary(returnedOrd, applied.customerPayments, []).isCustomerPaid,
    false,
  );

  const pendingOrd = applied.orders.find((x) => x.id === 'ord-5')!;
  assert.equal(pendingOrd.status, 'Pending');
  assert.equal(pendingOrd.isClosed, false);
  assert.equal(
    computeOrderPaymentSummary(pendingOrd, applied.customerPayments, []).isCustomerPaid,
    false,
  );
});

test('createSettlementPaymentForOrder creates remaining balance payment for active orders and skips Returned/paid', () => {
  const pay = createSettlementPaymentForOrder(baseOrder, [], 1, 'demo-admin', '2026-12-23T00:00:00.000Z');
  assert.ok(pay);
  assert.equal(pay.amountUsd, 15.3);

  const returnedPay = createSettlementPaymentForOrder(
    { ...baseOrder, status: 'Returned' },
    [],
    2,
    'demo-admin',
  );
  assert.equal(returnedPay, null);

  const alreadyPaid = createSettlementPaymentForOrder(baseOrder, [pay], 3, 'demo-admin');
  assert.equal(alreadyPaid, null);
});

test('Official 53-row seed data has all 51 Delivered orders Closed & Paid while Returned (#34) and Pending (#53) stay open & unpaid', async () => {
  const { DEMO_ORDERS, DEMO_CUSTOMER_PAYMENTS } = await import('../data/seedData');
  assert.equal(DEMO_ORDERS.length, 53);

  const delivered = DEMO_ORDERS.filter((o) => o.status === 'Delivered');
  const returned = DEMO_ORDERS.filter((o) => o.status === 'Returned');
  const pending = DEMO_ORDERS.filter((o) => o.status === 'Pending');

  assert.equal(delivered.length, 51);
  assert.equal(returned.length, 1);
  assert.equal(pending.length, 1);

  for (const ord of delivered) {
    assert.equal(ord.isClosed, true, `Delivered order #${ord.no} must be closed`);
    const pay = computeOrderPaymentSummary(ord, DEMO_CUSTOMER_PAYMENTS, []);
    assert.equal(pay.isCustomerPaid, true, `Delivered order #${ord.no} must be Paid`);
    assert.equal(pay.customerRemaining, 0, `Delivered order #${ord.no} must have $0 remaining`);
  }

  // #34 Sina (Returned $1.80) stays open & unpaid
  assert.equal(returned[0].no, 34);
  assert.equal(Boolean(returned[0].isClosed), false);
  assert.equal(
    computeOrderPaymentSummary(returned[0], DEMO_CUSTOMER_PAYMENTS, []).isCustomerPaid,
    false,
  );

  // #53 SOTHEA RITH (Pending $5.40) stays open & unpaid
  assert.equal(pending[0].no, 53);
  assert.equal(Boolean(pending[0].isClosed), false);
  assert.equal(
    computeOrderPaymentSummary(pending[0], DEMO_CUSTOMER_PAYMENTS, []).isCustomerPaid,
    false,
  );
  assert.equal(
    computeOrderPaymentSummary(pending[0], DEMO_CUSTOMER_PAYMENTS, []).customerRemaining,
    5.4,
  );

  // All generated CustomerPayment records satisfy Firestore rule amountUsd > 0
  for (const p of DEMO_CUSTOMER_PAYMENTS) {
    assert.ok(p.amountUsd > 0, `Payment ${p.id} must have amountUsd > 0`);
  }
});

test('loadPersistedWorkspace applies one-time non-destructive settlement upgrade preserving custom orders', async () => {
  const { loadPersistedWorkspace } = await import('./workspaceStorage');
  const { DEMO_SETTINGS } = await import('../data/seedData');

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const legacySnapshot = {
    version: 1,
    savedAt: '2026-12-20T00:00:00.000Z',
    orders: [
      { ...baseOrder, id: 'custom-deliv', no: 60, amountUsd: 12.5, status: 'Delivered', isClosed: false },
      { ...baseOrder, id: 'custom-ret', no: 61, amountUsd: 2.0, status: 'Returned', isClosed: true },
      { ...baseOrder, id: 'custom-pend', no: 62, amountUsd: 8.0, status: 'Pending', isClosed: false },
    ],
    customers: [],
    customerPayments: [],
    companyPayments: [],
    importBatches: [],
    auditLogs: [],
    settings: DEMO_SETTINGS,
  };
  store.set('test_ws', JSON.stringify(legacySnapshot));

  const loaded = loadPersistedWorkspace(
    {
      orders: [],
      customers: [],
      customerPayments: [],
      companyPayments: [],
      importBatches: [],
      auditLogs: [],
      settings: DEMO_SETTINGS,
    },
    mockStorage,
    'test_ws',
  );

  assert.equal(loaded.settlementV1Applied, true);
  assert.equal(loaded.orders.length, 3);
  const d = loaded.orders.find((o) => o.id === 'custom-deliv')!;
  const r = loaded.orders.find((o) => o.id === 'custom-ret')!;
  const p = loaded.orders.find((o) => o.id === 'custom-pend')!;

  assert.equal(d.isClosed, true);
  assert.equal(computeOrderPaymentSummary(d, loaded.customerPayments, []).isCustomerPaid, true);
  assert.equal(r.isClosed, false);
  assert.equal(computeOrderPaymentSummary(r, loaded.customerPayments, []).isCustomerPaid, false);
  assert.equal(p.isClosed, false);
  assert.equal(computeOrderPaymentSummary(p, loaded.customerPayments, []).isCustomerPaid, false);
});

