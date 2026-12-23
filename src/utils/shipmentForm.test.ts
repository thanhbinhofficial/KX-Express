import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_ORDERS } from '../data/seedData';
import {
  buildOrderNotesWithAttachment,
  formatCompanyPaymentSummary,
  validateAttachmentFile,
  validateShipmentDraft,
  type ShipmentFormDraft,
} from './shipmentForm';

function makeValidDraft(overrides: Partial<ShipmentFormDraft> = {}): ShipmentFormDraft {
  return {
    date: '2026-12-23',
    customerName: 'Sokha Meas',
    phoneNumber: '096888777',
    trackingNumber: 'YT9988776655',
    amountRaw: '5.40',
    status: 'Pending',
    notes: 'Fragile box',
    companyPaymentDate: '2026-12-23',
    paymentMethod: 'ABA',
    paymentToCompanyRaw: '2.50',
    attachmentName: 'receipt.pdf',
    ...overrides,
  };
}

test('validateShipmentDraft accepts a complete unique shipment and parses expression amounts', () => {
  const res = validateShipmentDraft(
    makeValidDraft({ amountRaw: '1.80 + 3.60', paymentToCompanyRaw: '2.00' }),
    DEMO_ORDERS,
  );
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);
  assert.equal(res.parsedAmountUsd, 5.4);
  assert.equal(res.parsedCompanyPaymentUsd, 2);
});

test('validateShipmentDraft blocks duplicate tracking numbers and reports existing order No', () => {
  const existing = DEMO_ORDERS.find((o) => o.trackingNumber.trim().length > 0);
  assert.ok(existing);
  const res = validateShipmentDraft(
    makeValidDraft({ trackingNumber: `  ${existing.trackingNumber.toLowerCase()}  ` }),
    DEMO_ORDERS,
  );
  assert.equal(res.valid, false);
  assert.ok(res.errors.includes('duplicate_tracking'));
  assert.equal(res.duplicateOrderNo, existing.no);
});

test('validateShipmentDraft catches missing required fields and invalid amounts', () => {
  const res = validateShipmentDraft(
    makeValidDraft({
      customerName: '   ',
      phoneNumber: '',
      trackingNumber: '',
      amountRaw: 'abc',
      paymentToCompanyRaw: '-5',
    }),
    DEMO_ORDERS,
  );
  assert.equal(res.valid, false);
  assert.ok(res.errors.includes('customer_required'));
  assert.ok(res.errors.includes('phone_required'));
  assert.ok(res.errors.includes('tracking_required'));
  assert.ok(res.errors.includes('invalid_amount'));
  assert.ok(res.errors.includes('invalid_company_payment'));
});

test('validateAttachmentFile permits PDF/JPG/PNG under 10MB and blocks unsupported or oversized files', () => {
  assert.equal(
    validateAttachmentFile({ name: 'invoice.pdf', type: 'application/pdf', size: 1024 }).valid,
    true,
  );
  assert.equal(
    validateAttachmentFile({ name: 'parcel.PNG', type: 'image/png', size: 500_000 }).valid,
    true,
  );
  assert.equal(
    validateAttachmentFile({ name: 'photo.jpg', type: 'image/jpeg', size: 2_000_000 }).valid,
    true,
  );
  assert.deepEqual(
    validateAttachmentFile({ name: 'script.exe', type: 'application/octet-stream', size: 100 }),
    { valid: false, reason: 'invalid_type' },
  );
  assert.deepEqual(
    validateAttachmentFile({ name: 'huge.pdf', type: 'application/pdf', size: 12 * 1024 * 1024 }),
    { valid: false, reason: 'too_large' },
  );
});

test('buildOrderNotesWithAttachment and formatCompanyPaymentSummary format metadata cleanly', () => {
  assert.equal(
    buildOrderNotesWithAttachment('Call before delivery', 'slip.jpg'),
    'Call before delivery [Attachment: slip.jpg]',
  );
  assert.equal(buildOrderNotesWithAttachment('', 'receipt.pdf'), '[Attachment: receipt.pdf]');
  assert.equal(
    formatCompanyPaymentSummary('ABA', '2026-12-23', 4.5),
    'ABA · 2026-12-23 · $4.50',
  );
});
