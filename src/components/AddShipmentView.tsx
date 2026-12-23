import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  Landmark,
  Package,
  Paperclip,
  Phone,
  Plus,
  PlusCircle,
  RotateCcw,
  Save,
  ScanBarcode,
  Truck,
  User,
  Warehouse,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { OrderStatus, PaymentMethod } from '../types/logistics';
import { normalizePhone, parseAndSumAmountExpression } from '../utils/logisticsMath';
import {
  buildOrderNotesWithAttachment,
  findDuplicateTrackingOrder,
  formatCompanyPaymentSummary,
  validateAttachmentFile,
  validateShipmentDraft,
  type ShipmentValidationErrorCode,
} from '../utils/shipmentForm';

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ATTACHMENTS_STORAGE_KEY = 'kx_express_attachments_v1';

interface SavedAttachmentMeta {
  orderId: string;
  fileName: string;
  mimeType: string;
  size: number;
  previewDataUrl?: string;
  savedAt: string;
}

function persistLocalAttachment(entry: SavedAttachmentMeta): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(ATTACHMENTS_STORAGE_KEY);
    const parsed: Record<string, SavedAttachmentMeta> = raw ? JSON.parse(raw) : {};
    parsed[entry.orderId] = entry;
    window.localStorage.setItem(ATTACHMENTS_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore localStorage quota failures gracefully; filename is already preserved in order notes
  }
}

const STATUS_CARDS: {
  status: OrderStatus;
  icon: React.ComponentType<{ className?: string }>;
  cardBg: string;
  cardBorder: string;
  activeRing: string;
  iconColor: string;
  labelColor: string;
  radioColor: string;
  selectClass: string;
}[] = [
  {
    status: 'Delivered',
    icon: Truck,
    cardBg: 'bg-[#DCFCE7]',
    cardBorder: 'border-[#86EFAC]',
    activeRing: 'ring-2 ring-[#16A34A] border-[#16A34A]',
    iconColor: 'text-[#15803D]',
    labelColor: 'text-[#14532D]',
    radioColor: 'border-[#16A34A] bg-[#16A34A]',
    selectClass: 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]',
  },
  {
    status: 'Pending',
    icon: Package,
    cardBg: 'bg-[#FEF3C7]',
    cardBorder: 'border-[#FCD34D]',
    activeRing: 'ring-2 ring-[#2563EB] border-[#2563EB]',
    iconColor: 'text-[#B45309]',
    labelColor: 'text-[#78350F]',
    radioColor: 'border-[#2563EB] bg-[#2563EB]',
    selectClass: 'bg-[#FEF3C7] border-[#FCD34D] text-[#78350F]',
  },
  {
    status: 'Arrived',
    icon: Warehouse,
    cardBg: 'bg-[#DBEAFE]',
    cardBorder: 'border-[#93C5FD]',
    activeRing: 'ring-2 ring-[#1D4ED8] border-[#1D4ED8]',
    iconColor: 'text-[#1D4ED8]',
    labelColor: 'text-[#1E3A8A]',
    radioColor: 'border-[#1D4ED8] bg-[#1D4ED8]',
    selectClass: 'bg-[#DBEAFE] border-[#93C5FD] text-[#1E3A8A]',
  },
  {
    status: 'Returned',
    icon: RotateCcw,
    cardBg: 'bg-[#FEE2E2]',
    cardBorder: 'border-[#FCA5A5]',
    activeRing: 'ring-2 ring-[#DC2626] border-[#DC2626]',
    iconColor: 'text-[#DC2626]',
    labelColor: 'text-[#7F1D1D]',
    radioColor: 'border-[#DC2626] bg-[#DC2626]',
    selectClass: 'bg-[#FEE2E2] border-[#FCA5A5] text-[#7F1D1D]',
  },
];

const PAYMENT_METHODS: PaymentMethod[] = ['ABA', 'Cash', 'Bank Transfer', 'Other'];

interface RecentSavedSummary {
  no: number;
  customerName: string;
  trackingNumber: string;
  amountUsd: number;
  status: OrderStatus;
}

export function AddShipmentView() {
  const {
    orders,
    customers,
    nextOrderNo,
    addOrder,
    recordCompanyPayment,
    setActiveNav,
    permissions,
    t,
    showToast,
  } = useApp();

  const [date, setDate] = useState(todayIso());
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [status, setStatus] = useState<OrderStatus>('Pending');
  const [notes, setNotes] = useState('');

  const [companyPaymentDate, setCompanyPaymentDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ABA');
  const [paymentToCompanyRaw, setPaymentToCompanyRaw] = useState('');

  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreviewUrl, setAttachmentPreviewUrl] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const [validationErrors, setValidationErrors] = useState<ShipmentValidationErrorCode[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [lastSaved, setLastSaved] = useState<RecentSavedSummary | null>(null);

  const customerInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const duplicateOrder = useMemo(
    () => findDuplicateTrackingOrder(trackingNumber, orders),
    [trackingNumber, orders],
  );

  const liveAmountPreview = useMemo(() => {
    const trimmed = amountRaw.trim();
    if (!trimmed || !/[+,;\s]/.test(trimmed)) return null;
    const res = parseAndSumAmountExpression(trimmed);
    return res.valid && res.items.length > 1 ? res.total : null;
  }, [amountRaw]);

  const activeStatusStyle = useMemo(() => {
    const card = STATUS_CARDS.find((c) => c.status === status);
    return (
      card ?? {
        selectClass: 'bg-slate-50 border-slate-300 text-slate-800',
        iconColor: 'text-slate-600',
        icon: Package,
      }
    );
  }, [status]);

  const handleCustomerNameChange = (value: string) => {
    setCustomerName(value);
    if (validationErrors.includes('customer_required')) {
      setValidationErrors((prev) => prev.filter((e) => e !== 'customer_required'));
    }
    const clean = value.trim().toLowerCase();
    if (!clean) return;
    const match = customers.find((c) => c.fullName.trim().toLowerCase() === clean);
    if (match && match.phoneNumber && !phoneNumber.trim()) {
      setPhoneNumber(match.phoneNumber);
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhoneNumber(value);
    if (validationErrors.includes('phone_required')) {
      setValidationErrors((prev) => prev.filter((e) => e !== 'phone_required'));
    }
    const norm = normalizePhone(value);
    if (norm.length < 7) return;
    const match = customers.find((c) => normalizePhone(c.phoneNumber) === norm);
    if (match && match.fullName && !customerName.trim()) {
      setCustomerName(match.fullName);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAttachmentError(null);
    if (!file) {
      setAttachmentFile(null);
      setAttachmentPreviewUrl(null);
      return;
    }

    const check = validateAttachmentFile(file);
    if (!check.valid) {
      setAttachmentFile(null);
      setAttachmentPreviewUrl(null);
      setAttachmentError(
        check.reason === 'too_large'
          ? t.addShipment.attachmentTooLarge
          : t.addShipment.attachmentInvalidType,
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setAttachmentFile(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachmentPreviewUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setAttachmentPreviewUrl(null);
    }
  };

  const clearAttachment = () => {
    setAttachmentFile(null);
    setAttachmentPreviewUrl(null);
    setAttachmentError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = (keepDate = true) => {
    if (!keepDate) setDate(todayIso());
    setCustomerName('');
    setPhoneNumber('');
    setTrackingNumber('');
    setAmountRaw('');
    setStatus('Pending');
    setNotes('');
    setCompanyPaymentDate('');
    setPaymentMethod('ABA');
    setPaymentToCompanyRaw('');
    clearAttachment();
    setValidationErrors([]);
  };

  const errorTextForCode = (code: ShipmentValidationErrorCode): string => {
    switch (code) {
      case 'date_required':
        return t.addShipment.errDateRequired;
      case 'customer_required':
        return t.addShipment.errCustomerRequired;
      case 'phone_required':
        return t.addShipment.errPhoneRequired;
      case 'tracking_required':
        return t.addShipment.errTrackingRequired;
      case 'duplicate_tracking':
        return duplicateOrder
          ? `${t.addShipment.errDuplicateTracking} (#${duplicateOrder.no} · ${duplicateOrder.customerName})`
          : t.addShipment.errDuplicateTracking;
      case 'invalid_amount':
        return t.addShipment.errInvalidAmount;
      case 'invalid_company_payment':
        return t.addShipment.errInvalidCompanyPayment;
    }
  };

  const submitShipment = async (mode: 'save' | 'saveAndNew') => {
    if (!permissions.canCreateOrder) return;

    const validation = validateShipmentDraft(
      {
        date,
        customerName,
        phoneNumber,
        trackingNumber,
        amountRaw,
        status,
        notes,
        companyPaymentDate,
        paymentMethod,
        paymentToCompanyRaw,
        attachmentName: attachmentFile?.name ?? '',
      },
      orders,
    );

    if (!validation.valid) {
      setValidationErrors(validation.errors);
      return;
    }

    setValidationErrors([]);
    setSubmitting(true);

    try {
      const mergedNotes = buildOrderNotesWithAttachment(notes, attachmentFile?.name);
      const companySummary =
        validation.parsedCompanyPaymentUsd > 0 || companyPaymentDate.trim()
          ? formatCompanyPaymentSummary(
              paymentMethod,
              companyPaymentDate.trim() || date,
              validation.parsedCompanyPaymentUsd,
            )
          : paymentMethod;

      const created = await addOrder({
        date,
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim(),
        trackingNumber: trackingNumber.trim(),
        amountUsd: validation.parsedAmountUsd,
        status,
        notes: mergedNotes,
        paymentToCompany: companySummary,
        paymentToCompanyAmount: validation.parsedCompanyPaymentUsd,
      });

      if (attachmentFile) {
        persistLocalAttachment({
          orderId: created.id,
          fileName: attachmentFile.name,
          mimeType: attachmentFile.type || 'application/octet-stream',
          size: attachmentFile.size,
          previewDataUrl:
            attachmentPreviewUrl && attachmentPreviewUrl.length < 350_000
              ? attachmentPreviewUrl
              : undefined,
          savedAt: new Date().toISOString(),
        });
      }

      if (validation.parsedCompanyPaymentUsd > 0 && permissions.canManagePayments) {
        await recordCompanyPayment({
          orderId: created.id,
          paymentDate: companyPaymentDate.trim() || date,
          amountUsd: validation.parsedCompanyPaymentUsd,
          paymentMethod,
          notes: mergedNotes || undefined,
        });
      }

      showToast(
        `${t.addShipment.savedToast} #${created.no} · ${created.customerName} ($${created.amountUsd.toFixed(2)})`,
      );

      if (mode === 'save') {
        resetForm(false);
        setActiveNav('orders');
      } else {
        setLastSaved({
          no: created.no,
          customerName: created.customerName,
          trackingNumber: created.trackingNumber,
          amountUsd: created.amountUsd,
          status: created.status,
        });
        resetForm(true);
        setTimeout(() => customerInputRef.current?.focus(), 40);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasError = (code: ShipmentValidationErrorCode) => validationErrors.includes(code);
  const ActiveStatusIcon = activeStatusStyle.icon;

  return (
    <div className="space-y-4">
      {/* Page Title Row matching reference mockup */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#1677FF] text-white flex items-center justify-center shadow-xs shrink-0">
            <Plus className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2252] tracking-tight truncate">
            {t.addShipment.pageTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveNav('orders')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#C7DCF5] bg-white hover:bg-[#EDF4FC] text-[#0B2252] text-xs font-bold transition-colors whitespace-nowrap"
        >
          <Package className="w-4 h-4 text-[#1677FF]" aria-hidden="true" />
          <span>
            {t.addShipment.viewOrdersBtn} ({orders.length})
          </span>
        </button>
      </div>

      {/* Inline confirmation banner after Save & Add New */}
      {lastSaved && (
        <div
          role="status"
          className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#14532D]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span className="font-semibold truncate">
              {t.addShipment.savedBannerPrefix} #{lastSaved.no} · {lastSaved.customerName} ·{' '}
              <span className="font-mono-tabular">{lastSaved.trackingNumber}</span> ·{' '}
              <span className="font-mono-tabular font-bold">${lastSaved.amountUsd.toFixed(2)}</span> (
              {t.statuses[lastSaved.status]})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastSaved(null)}
            aria-label={t.common.close}
            className="p-1 rounded hover:bg-[#DCFCE7] text-[#15803D] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Validation summary alert if user clicks Save with invalid inputs */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#B91C1C] flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
          <ul className="space-y-0.5 font-medium">
            {validationErrors.map((code) => (
              <li key={code}>{errorTextForCode(code)}</li>
            ))}
          </ul>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submitShipment('save');
        }}
        className="space-y-5"
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: Shipment Information */}
          <section className="xl:col-span-7 rounded-2xl border border-[#C7DCF5] bg-white shadow-xs overflow-hidden">
            <div className="px-5 py-3 bg-[#EDF4FC] border-b border-[#D5E6FA] flex items-center gap-2.5">
              <ClipboardList className="w-5 h-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
              <h2 className="text-[15px] font-bold text-[#0B2252]">
                {t.addShipment.shipmentInfoTitle}
              </h2>
            </div>

            <div className="p-5 space-y-4">
              {/* Row 1: No. + Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ship-no"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.noLabel} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ship-no"
                    type="text"
                    readOnly
                    value={nextOrderNo}
                    aria-label={t.addShipment.noLabel}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] bg-[#EDF2F7] text-[#0F172A] font-mono-tabular font-bold text-sm focus:outline-none cursor-default"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ship-date"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.dateLabel} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar
                      className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="ship-date"
                      type="date"
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        if (hasError('date_required')) {
                          setValidationErrors((prev) => prev.filter((c) => c !== 'date_required'));
                        }
                      }}
                      className={`w-full h-11 pl-10 pr-3.5 rounded-lg border text-sm font-medium text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] ${
                        hasError('date_required') ? 'border-red-400 bg-red-50/40' : 'border-[#CBD5E1]'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Customer Name + Phone Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ship-customer"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.customerNameLabel} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={customerInputRef}
                      id="ship-customer"
                      type="text"
                      list="kx-customer-suggestions"
                      value={customerName}
                      onChange={(e) => handleCustomerNameChange(e.target.value)}
                      placeholder={t.addShipment.customerPlaceholder}
                      className={`w-full h-11 pl-10 pr-3.5 rounded-lg border text-sm text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] ${
                        hasError('customer_required')
                          ? 'border-red-400 bg-red-50/40'
                          : 'border-[#CBD5E1]'
                      }`}
                    />
                    <datalist id="kx-customer-suggestions">
                      {customers.map((c) => (
                        <option key={c.id} value={c.fullName}>
                          {c.phoneNumber}
                        </option>
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ship-phone"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.phoneLabel} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="ship-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder={t.addShipment.phonePlaceholder}
                      className={`w-full h-11 pl-10 pr-3.5 rounded-lg border text-sm font-mono-tabular text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] ${
                        hasError('phone_required')
                          ? 'border-red-400 bg-red-50/40'
                          : 'border-[#CBD5E1]'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Tracking Number (Full Width) */}
              <div>
                <label
                  htmlFor="ship-tracking"
                  className="block text-xs font-bold text-[#0F2952] mb-1.5"
                >
                  {t.addShipment.trackingLabel} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <ScanBarcode
                    className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="ship-tracking"
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => {
                      setTrackingNumber(e.target.value);
                      if (hasError('tracking_required') || hasError('duplicate_tracking')) {
                        setValidationErrors((prev) =>
                          prev.filter((c) => c !== 'tracking_required' && c !== 'duplicate_tracking'),
                        );
                      }
                    }}
                    placeholder={t.addShipment.trackingPlaceholder}
                    className={`w-full h-11 pl-10 pr-3.5 rounded-lg border text-sm font-mono-tabular text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] ${
                      duplicateOrder || hasError('tracking_required') || hasError('duplicate_tracking')
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-[#CBD5E1]'
                    }`}
                  />
                </div>
                {duplicateOrder && (
                  <p className="mt-1.5 text-xs font-semibold text-[#DC2626] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {t.addShipment.errDuplicateTracking} (#{duplicateOrder.no} ·{' '}
                      {duplicateOrder.customerName})
                    </span>
                  </p>
                )}
              </div>

              {/* Row 4: Amount (USD) + Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="ship-amount"
                      className="block text-xs font-bold text-[#0F2952]"
                    >
                      {t.addShipment.amountLabel} <span className="text-red-500">*</span>
                    </label>
                    {liveAmountPreview !== null && (
                      <span className="text-[11px] font-mono-tabular font-bold text-[#15803D] bg-[#DCFCE7] px-1.5 py-0.5 rounded">
                        = ${liveAmountPreview.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <span
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#1D4ED8] pointer-events-none"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="ship-amount"
                      type="text"
                      inputMode="decimal"
                      value={amountRaw}
                      onChange={(e) => {
                        setAmountRaw(e.target.value);
                        if (hasError('invalid_amount')) {
                          setValidationErrors((prev) => prev.filter((c) => c !== 'invalid_amount'));
                        }
                      }}
                      placeholder="0.00"
                      className={`w-full h-11 pl-8 pr-3.5 rounded-lg border text-sm font-mono-tabular font-semibold text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] ${
                        hasError('invalid_amount') ? 'border-red-400 bg-red-50/40' : 'border-[#CBD5E1]'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ship-status"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.statusLabel} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <ActiveStatusIcon
                      className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${activeStatusStyle.iconColor}`}
                      aria-hidden="true"
                    />
                    <select
                      id="ship-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as OrderStatus)}
                      className={`w-full h-11 pl-10 pr-9 appearance-none rounded-lg border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 transition-colors cursor-pointer ${activeStatusStyle.selectClass}`}
                    >
                      <option value="Delivered">{t.statuses.Delivered}</option>
                      <option value="Pending">{t.statuses.Pending}</option>
                      <option value="Arrived">{t.statuses.Arrived}</option>
                      <option value="Returned">{t.statuses.Returned}</option>
                      <option value="Ready for Pickup">{t.statuses['Ready for Pickup']}</option>
                      <option value="Cancelled">{t.statuses.Cancelled}</option>
                    </select>
                    <ChevronDown
                      className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${activeStatusStyle.iconColor}`}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              {/* Row 5: Notes + Payment to Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label
                    htmlFor="ship-notes"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.notesLabel}
                  </label>
                  <div className="relative">
                    <FileText
                      className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <textarea
                      id="ship-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t.addShipment.notesPlaceholder}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] resize-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ship-company-amount"
                    className="block text-xs font-bold text-[#0F2952] mb-1.5"
                  >
                    {t.addShipment.paymentToCompanyLabel}
                  </label>
                  <div className="relative">
                    <Building2
                      className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="ship-company-amount"
                      type="text"
                      inputMode="decimal"
                      value={paymentToCompanyRaw}
                      onChange={(e) => {
                        setPaymentToCompanyRaw(e.target.value);
                        if (hasError('invalid_company_payment')) {
                          setValidationErrors((prev) =>
                            prev.filter((c) => c !== 'invalid_company_payment'),
                          );
                        }
                      }}
                      placeholder={t.addShipment.paymentToCompanyPlaceholder}
                      className={`w-full h-11 pl-10 pr-3.5 rounded-lg border text-sm font-mono-tabular text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] ${
                        hasError('invalid_company_payment')
                          ? 'border-red-400 bg-red-50/40'
                          : 'border-[#CBD5E1]'
                      }`}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 leading-snug">
                    {t.addShipment.paymentToCompanyHint}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Shipment Status + Additional Information */}
          <div className="xl:col-span-5 space-y-5">
            {/* TOP-RIGHT PANEL: Shipment Status (4 Colored Cards) */}
            <section className="rounded-2xl border border-[#C7DCF5] bg-white shadow-xs overflow-hidden">
              <div className="px-5 py-3 bg-[#EDF4FC] border-b border-[#D5E6FA] flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <h2 className="text-[15px] font-bold text-[#0B2252]">
                  {t.addShipment.shipmentStatusTitle}
                </h2>
              </div>

              <div
                className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                role="radiogroup"
                aria-label={t.addShipment.shipmentStatusTitle}
              >
                {STATUS_CARDS.map((card) => {
                  const Icon = card.icon;
                  const isSelected = status === card.status;
                  return (
                    <button
                      key={card.status}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setStatus(card.status)}
                      className={`relative flex flex-col items-center justify-between text-center rounded-xl border p-3 min-h-[118px] transition-all ${
                        card.cardBg
                      } ${isSelected ? `${card.activeRing} shadow-sm` : `${card.cardBorder} hover:brightness-97`}`}
                    >
                      <Icon className={`w-6 h-6 mt-1 ${card.iconColor}`} aria-hidden="true" />
                      <span
                        className={`text-xs font-extrabold leading-tight mt-2 ${card.labelColor}`}
                      >
                        {t.statuses[card.status]}
                      </span>
                      <span
                        className={`mt-2.5 w-4 h-4 rounded-full border-2 flex items-center justify-center bg-white ${
                          isSelected ? card.radioColor : 'border-slate-400'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* BOTTOM-RIGHT PANEL: Additional Information */}
            <section className="rounded-2xl border border-[#C7DCF5] bg-white shadow-xs overflow-hidden">
              <div className="px-5 py-3 bg-[#EDF4FC] border-b border-[#D5E6FA] flex items-center gap-2.5">
                <ClipboardList className="w-5 h-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <h2 className="text-[15px] font-bold text-[#0B2252]">
                  {t.addShipment.additionalInfoTitle}
                </h2>
              </div>

              <div className="p-5 space-y-4">
                {/* Company Payment Date */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:items-center">
                  <label
                    htmlFor="ship-company-date"
                    className="sm:col-span-5 flex items-center gap-2 text-xs font-bold text-[#0F2952]"
                  >
                    <Calendar className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    <span>{t.addShipment.companyPaymentDateLabel}</span>
                  </label>
                  <div className="sm:col-span-7">
                    <input
                      id="ship-company-date"
                      type="date"
                      value={companyPaymentDate}
                      onChange={(e) => setCompanyPaymentDate(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                {/* Payment Method */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:items-center">
                  <label
                    htmlFor="ship-payment-method"
                    className="sm:col-span-5 flex items-center gap-2 text-xs font-bold text-[#0F2952]"
                  >
                    <Landmark className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    <span>{t.addShipment.paymentMethodLabel}</span>
                  </label>
                  <div className="sm:col-span-7 relative">
                    <select
                      id="ship-payment-method"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full h-11 pl-3.5 pr-9 appearance-none rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] cursor-pointer"
                    >
                      {PAYMENT_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {t.paymentMethods[method]}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Attachment */}
                <div className="space-y-2 pt-1">
                  <label
                    htmlFor="ship-attachment"
                    className="flex items-center gap-2 text-xs font-bold text-[#0F2952]"
                  >
                    <Paperclip className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    <span>{t.addShipment.attachmentLabel}</span>
                  </label>

                  <input
                    ref={fileInputRef}
                    id="ship-attachment"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="sr-only"
                  />

                  <div className="flex items-center rounded-lg border border-[#CBD5E1] bg-white overflow-hidden h-11">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-full px-3.5 bg-[#E8F1FD] hover:bg-[#D7E8FC] text-[#0B2252] text-xs font-bold border-r border-[#CBD5E1] transition-colors whitespace-nowrap shrink-0"
                    >
                      {t.addShipment.chooseFileBtn}
                    </button>
                    <span className="flex-1 px-3 text-xs text-slate-600 truncate">
                      {attachmentFile ? attachmentFile.name : t.addShipment.noFileChosen}
                    </span>
                    {attachmentFile && (
                      <button
                        type="button"
                        onClick={clearAttachment}
                        aria-label={t.addShipment.removeFileBtn}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500">{t.addShipment.attachmentHint}</p>

                  {attachmentError && (
                    <p className="text-xs font-semibold text-[#DC2626]">{attachmentError}</p>
                  )}

                  {attachmentPreviewUrl && (
                    <div className="mt-2 rounded-lg border border-[#D5E6FA] p-2 bg-[#F8FBFF] flex items-center gap-3">
                      <img
                        src={attachmentPreviewUrl}
                        alt={attachmentFile?.name ?? 'Attachment preview'}
                        className="w-12 h-12 rounded object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 text-xs">
                        <p className="font-semibold text-[#0F2952] truncate">
                          {attachmentFile?.name}
                        </p>
                        <p className="text-slate-500 font-mono-tabular">
                          {attachmentFile ? `${(attachmentFile.size / 1024).toFixed(1)} KB` : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* BOTTOM ACTION BUTTONS matching reference mockup */}
        <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              resetForm(false);
              setLastSaved(null);
            }}
            className="h-12 px-5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#0B2252] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs disabled:opacity-60"
          >
            <X className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t.addShipment.cancelBtn}</span>
          </button>

          <button
            type="submit"
            disabled={submitting || !permissions.canCreateOrder}
            className="h-12 px-5 rounded-xl bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? t.common.loading : t.addShipment.saveBtn}</span>
          </button>

          <button
            type="button"
            disabled={submitting || !permissions.canCreateOrder}
            onClick={() => void submitShipment('saveAndNew')}
            className="h-12 px-5 rounded-xl bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#166534] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? t.common.loading : t.addShipment.saveAndNewBtn}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
