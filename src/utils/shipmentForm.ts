import type { Order, OrderStatus, PaymentMethod } from '../types/logistics';
import { normalizeTracking, parseAndSumAmountExpression, roundUsd } from './logisticsMath';

export interface ShipmentFormDraft {
  date: string;
  customerName: string;
  phoneNumber: string;
  trackingNumber: string;
  amountRaw: string;
  status: OrderStatus;
  notes: string;
  companyPaymentDate: string;
  paymentMethod: PaymentMethod;
  paymentToCompanyRaw: string;
  attachmentName: string;
}

export type ShipmentValidationErrorCode =
  | 'date_required'
  | 'customer_required'
  | 'phone_required'
  | 'tracking_required'
  | 'duplicate_tracking'
  | 'invalid_amount'
  | 'invalid_company_payment';

export interface ShipmentValidationResult {
  valid: boolean;
  errors: ShipmentValidationErrorCode[];
  duplicateOrderNo: number | null;
  parsedAmountUsd: number;
  parsedCompanyPaymentUsd: number;
}

const ALLOWED_ATTACHMENT_EXTS = ['.pdf', '.jpg', '.jpeg', '.png'];
const ALLOWED_ATTACHMENT_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10MB

export function findDuplicateTrackingOrder(
  trackingNumber: string,
  existingOrders: Order[],
): Order | null {
  const norm = normalizeTracking(trackingNumber);
  if (!norm) return null;
  return existingOrders.find((o) => normalizeTracking(o.trackingNumber) === norm) ?? null;
}

export function validateShipmentDraft(
  draft: ShipmentFormDraft,
  existingOrders: Order[],
): ShipmentValidationResult {
  const errors: ShipmentValidationErrorCode[] = [];

  if (!draft.date.trim()) {
    errors.push('date_required');
  }
  if (!draft.customerName.trim()) {
    errors.push('customer_required');
  }
  if (!draft.phoneNumber.trim()) {
    errors.push('phone_required');
  }
  if (!draft.trackingNumber.trim()) {
    errors.push('tracking_required');
  }

  const dupOrder = findDuplicateTrackingOrder(draft.trackingNumber, existingOrders);
  if (dupOrder) {
    errors.push('duplicate_tracking');
  }

  const amountTrimmed = draft.amountRaw.trim();
  const parsedAmt = parseAndSumAmountExpression(amountTrimmed);
  let parsedAmountUsd = 0;
  if (!amountTrimmed) {
    errors.push('invalid_amount');
  } else if (!parsedAmt.valid || parsedAmt.total < 0) {
    errors.push('invalid_amount');
  } else {
    parsedAmountUsd = roundUsd(parsedAmt.total);
  }

  const companyTrimmed = draft.paymentToCompanyRaw.trim();
  let parsedCompanyPaymentUsd = 0;
  if (companyTrimmed) {
    const parsedComp = parseAndSumAmountExpression(companyTrimmed);
    if (!parsedComp.valid || parsedComp.total < 0) {
      errors.push('invalid_company_payment');
    } else {
      parsedCompanyPaymentUsd = roundUsd(parsedComp.total);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    duplicateOrderNo: dupOrder ? dupOrder.no : null,
    parsedAmountUsd,
    parsedCompanyPaymentUsd,
  };
}

export function validateAttachmentFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: boolean; reason?: 'invalid_type' | 'too_large' } {
  const lowerName = (file.name || '').toLowerCase();
  const extAllowed = ALLOWED_ATTACHMENT_EXTS.some((ext) => lowerName.endsWith(ext));
  const mimeAllowed = !file.type || ALLOWED_ATTACHMENT_MIMES.has(file.type.toLowerCase());

  if (!extAllowed || !mimeAllowed) {
    return { valid: false, reason: 'invalid_type' };
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return { valid: false, reason: 'too_large' };
  }
  return { valid: true };
}

export function buildOrderNotesWithAttachment(notes: string, attachmentName?: string): string {
  const cleanNotes = notes.trim();
  const cleanFile = (attachmentName || '').trim();
  if (!cleanFile) return cleanNotes;
  const tag = `[Attachment: ${cleanFile}]`;
  if (!cleanNotes) return tag;
  if (cleanNotes.includes(tag)) return cleanNotes;
  return `${cleanNotes} ${tag}`;
}

export function formatCompanyPaymentSummary(
  method: PaymentMethod,
  paymentDate: string,
  amountUsd: number,
): string {
  const parts: string[] = [method];
  if (paymentDate.trim()) {
    parts.push(paymentDate.trim());
  }
  if (amountUsd > 0) {
    parts.push(`$${roundUsd(amountUsd).toFixed(2)}`);
  }
  return parts.join(' · ');
}
