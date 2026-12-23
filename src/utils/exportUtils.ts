import type { CompanyPayment, CustomerPayment, Language, Order } from '../types/logistics';
import { computeOrderPaymentSummary, roundUsd } from './logisticsMath';

export interface TemplateExportOptions {
  orders: Order[];
  language?: Language;
  branchName?: string;
  subtitle?: string;
  periodLabel?: string;
  fileName?: string;
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports formatted .xlsx matching the KX Express Krong AreyKsat original template
 * with live Excel formulas, Khmer/Vietnamese fonts, Dashboard Summary, Order Details,
 * and Monthly Summary Report.
 */
export async function exportTemplateExcel(options: TemplateExportOptions): Promise<void> {
  const exportDate = new Date().toISOString().slice(0, 10);
  const fileName = options.fileName || `KX-Express-Krong-AreyKsat-${exportDate}.xlsx`;

  const response = await fetch('/api/export/excel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orders: options.orders,
      language: options.language || 'km',
      branchName: options.branchName,
      subtitle: options.subtitle,
      periodLabel: options.periodLabel,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'Excel export failed');
    throw new Error(errText || 'Excel export failed');
  }

  const blob = await response.blob();
  triggerBlobDownload(blob, fileName);
}

/**
 * Exports a real vector-text, auto-paginated A4 Landscape PDF with repeating headers
 * and embedded Khmer OS Battambang / Khmer OS Muol Light / Arial fonts.
 */
export async function exportTemplatePdf(options: TemplateExportOptions): Promise<void> {
  const exportDate = new Date().toISOString().slice(0, 10);
  const fileName = options.fileName || `KX-Express-Krong-AreyKsat-${exportDate}.pdf`;

  const response = await fetch('/api/export/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orders: options.orders,
      language: options.language || 'km',
      branchName: options.branchName,
      subtitle: options.subtitle,
      periodLabel: options.periodLabel,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'PDF export failed');
    throw new Error(errText || 'PDF export failed');
  }

  const blob = await response.blob();
  triggerBlobDownload(blob, fileName);
}

export function exportOrdersToCsv(
  orders: Order[],
  customerPayments: CustomerPayment[],
  companyPayments: CompanyPayment[],
  fileName = 'kx-express-shipments.csv',
): void {
  const headers = [
    'No',
    'Order ID',
    'Date',
    'Customer Name',
    'Phone Number',
    'Tracking Number',
    'Weight (kg)',
    'Price/kg ($)',
    'Amount ($)',
    'Status',
    'Customer Paid ($)',
    'Remaining Balance ($)',
    'Notes',
    'Payment to Company',
  ];

  const escapeCsv = (value: string | number) => {
    const str = String(value ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCsv).join(',')];

  for (const order of orders) {
    const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);
    const companyText =
      order.paymentToCompany || (pay.companyPaid > 0 ? `$${pay.companyPaid.toFixed(2)}` : '');
    lines.push(
      [
        order.no,
        order.orderCode,
        order.date,
        order.customerName,
        order.phoneNumber,
        order.trackingNumber,
        order.weightKg ?? '',
        order.pricePerKg ?? '',
        roundUsd(order.amountUsd).toFixed(2),
        order.status,
        pay.customerPaid.toFixed(2),
        pay.customerRemaining.toFixed(2),
        order.notes || '',
        companyText,
      ]
        .map(escapeCsv)
        .join(','),
    );
  }

  // UTF-8 BOM guarantees Excel preserves Khmer and Vietnamese characters without mojibake
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, fileName);
}
