import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_AUDIT_LOGS,
  DEMO_COMPANY_PAYMENTS,
  DEMO_CUSTOMER_PAYMENTS,
  DEMO_CUSTOMERS,
  DEMO_IMPORT_BATCHES,
  DEMO_ORDERS,
  DEMO_SETTINGS,
} from '../data/seedData';
import type { Order } from '../types/logistics';
import {
  computeTrackerFolderStats,
  filterOrdersByTrackerFolder,
  formatTrackerDateDmy,
  getBilingualTrackerStatus,
} from './trackerFolders';
import {
  findUnsyncedLocalOrders,
  loadPersistedWorkspace,
  savePersistedWorkspace,
  type StorageLike,
} from './workspaceStorage';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('computeTrackerFolderStats matches 53 official KX Express orders without NaN or errors', () => {
  const stats = computeTrackerFolderStats(DEMO_ORDERS);
  assert.equal(stats.totalCount, 53);
  assert.equal(stats.totalAmount, 175.1);
  assert.equal(stats.deliveredCount, 51);
  assert.equal(stats.deliveredAmount, 167.9);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.pendingAmount, 5.4);
  assert.equal(stats.returnedCount, 1);
  assert.equal(stats.returnedAmount, 1.8);
});

test('filterOrdersByTrackerFolder separates total, delivered, pending, and returned folders cleanly', () => {
  assert.equal(filterOrdersByTrackerFolder(DEMO_ORDERS, 'total').length, 53);
  assert.equal(filterOrdersByTrackerFolder(DEMO_ORDERS, 'delivered').length, 51);
  assert.equal(filterOrdersByTrackerFolder(DEMO_ORDERS, 'pending').length, 1);
  assert.equal(filterOrdersByTrackerFolder(DEMO_ORDERS, 'returned').length, 1);
  assert.equal(filterOrdersByTrackerFolder(DEMO_ORDERS, 'pending')[0].no, 53);
  assert.equal(filterOrdersByTrackerFolder(DEMO_ORDERS, 'returned')[0].no, 34);
});

test('getBilingualTrackerStatus and formatTrackerDateDmy match KX Express sheet conventions', () => {
  assert.equal(getBilingualTrackerStatus('Delivered').label, 'បានចេញ / Delivered');
  assert.equal(getBilingualTrackerStatus('Pending').label, 'នៅសល់ / Pending');
  assert.equal(getBilingualTrackerStatus('Arrived').label, 'នៅសល់ / Pending');
  assert.equal(getBilingualTrackerStatus('Returned').label, 'បង្វិលសងវិញ / Returned');
  assert.equal(formatTrackerDateDmy('2026-11-27'), '27/11/2026');
  assert.equal(formatTrackerDateDmy('2026-12-09'), '09/12/2026');
});

test('savePersistedWorkspace and loadPersistedWorkspace retain newly added customer orders across reloads', () => {
  const storage = createMemoryStorage();
  const defaults = {
    orders: DEMO_ORDERS,
    customers: DEMO_CUSTOMERS,
    customerPayments: DEMO_CUSTOMER_PAYMENTS,
    companyPayments: DEMO_COMPANY_PAYMENTS,
    importBatches: DEMO_IMPORT_BATCHES,
    auditLogs: DEMO_AUDIT_LOGS,
    settings: DEMO_SETTINGS,
  };

  // First boot without saved data returns defaults
  const initial = loadPersistedWorkspace(defaults, storage);
  assert.equal(initial.orders.length, 53);

  // Add a brand-new customer order and persist
  const newOrder: Order = {
    id: 'ord-new-54',
    orderCode: 'ORD-000054',
    no: 54,
    date: '2026-12-22',
    customerId: 'cus-new-1',
    customerName: 'Dara Kem',
    phoneNumber: '096555888',
    trackingNumber: 'YT8899112233',
    amountUsd: 6.5,
    status: 'Pending',
    createdBy: 'demo-admin',
    createdAt: '2026-12-22T10:00:00.000Z',
    updatedAt: '2026-12-22T10:00:00.000Z',
  };

  const saved = savePersistedWorkspace(
    {
      ...initial,
      orders: [newOrder, ...initial.orders],
      settings: { ...initial.settings, nextOrderNo: 55 },
    },
    storage,
  );
  assert.equal(saved, true);

  // Simulate full reload / app update: persisted order #54 MUST still exist
  const reloaded = loadPersistedWorkspace(defaults, storage);
  assert.equal(reloaded.orders.length, 54);
  assert.equal(reloaded.orders[0].customerName, 'Dara Kem');
  assert.equal(reloaded.settings.nextOrderNo, 55);
});

test('findUnsyncedLocalOrders detects new local orders missing from Cloud Firestore without duplicating existing ones', () => {
  const newOrder: Order = {
    id: 'ord-local-54',
    orderCode: 'ORD-000054',
    no: 54,
    date: '2026-12-22',
    customerId: 'cus-local-1',
    customerName: 'Dara Kem',
    phoneNumber: '096555888',
    trackingNumber: 'YT8899112233',
    amountUsd: 6.5,
    status: 'Pending',
    createdBy: 'demo-admin',
    createdAt: '2026-12-22T10:00:00.000Z',
    updatedAt: '2026-12-22T10:00:00.000Z',
  };

  const unsynced = findUnsyncedLocalOrders([newOrder, ...DEMO_ORDERS], DEMO_ORDERS);
  assert.equal(unsynced.length, 1);
  assert.equal(unsynced[0].trackingNumber, 'YT8899112233');
});
