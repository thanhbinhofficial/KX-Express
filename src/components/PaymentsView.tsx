import { Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { PaymentMethod } from '../types/logistics';
import { computeOrderPaymentSummary, formatUsd, roundUsd } from '../utils/logisticsMath';
import { StatusBadge } from './StatusBadge';

const PAYMENT_METHODS: PaymentMethod[] = ['ABA', 'Cash', 'Bank Transfer', 'Other'];

export function PaymentsView({ mode }: { mode: 'customer' | 'company' }) {
  const {
    orders,
    customerPayments,
    companyPayments,
    permissions,
    t,
    recordCustomerPayment,
    recordCompanyPayment,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amountUsd, setAmountUsd] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ABA');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isCustomerMode = mode === 'customer';
  const title = isCustomerMode ? t.payments.customerTitle : t.payments.companyTitle;
  const activeLedger = isCustomerMode ? customerPayments : companyPayments;

  const orderLedgers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => b.no - a.no)
      .filter((o) => {
        if (!q) return true;
        return (
          o.trackingNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.orderCode.toLowerCase().includes(q)
        );
      })
      .map((order) => ({
        order,
        summary: computeOrderPaymentSummary(order, customerPayments, companyPayments),
      }));
  }, [orders, customerPayments, companyPayments, searchQuery]);

  const totals = useMemo(() => {
    const activeRows = orderLedgers.filter((r) => r.order.status !== 'Cancelled');
    const totalOrderAmount = roundUsd(
      activeRows.reduce((s, r) => s + r.summary.totalAmount, 0),
    );
    const totalPaid = roundUsd(
      activeRows.reduce(
        (s, r) => s + (isCustomerMode ? r.summary.customerPaid : r.summary.companyPaid),
        0,
      ),
    );
    const totalRemaining = roundUsd(
      activeRows.reduce(
        (s, r) => s + (isCustomerMode ? r.summary.customerRemaining : r.summary.companyRemaining),
        0,
      ),
    );
    return { totalOrderAmount, totalPaid, totalRemaining };
  }, [orderLedgers, isCustomerMode]);

  const openModalForOrder = (orderId?: string) => {
    const firstOrder = orders[0];
    setSelectedOrderId(orderId || firstOrder?.id || '');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setAmountUsd('');
    setPaymentMethod('ABA');
    setTransactionRef('');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedAmount = Number(amountUsd);
    if (!selectedOrderId) {
      setFormError('Please select an order.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Payment amount must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        orderId: selectedOrderId,
        paymentDate,
        amountUsd: parsedAmount,
        paymentMethod,
        transactionRef,
        notes,
      };
      if (isCustomerMode) {
        await recordCustomerPayment(payload);
      } else {
        await recordCompanyPayment(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-1">{t.payments.independenceRule}</p>
        </div>
        {permissions.canManagePayments && orders.length > 0 && (
          <button
            type="button"
            onClick={() => openModalForOrder()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.payments.recordPayment}</span>
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{t.payments.totalOrderAmount}</div>
          <div className="text-xl font-bold font-mono-tabular text-[#0F172A] mt-1">
            {formatUsd(totals.totalOrderAmount)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{t.payments.totalPaid}</div>
          <div className="text-xl font-bold font-mono-tabular text-[#16A34A] mt-1">
            {formatUsd(totals.totalPaid)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{t.payments.unpaidAmount}</div>
          <div className="text-xl font-bold font-mono-tabular text-[#D97706] mt-1">
            {formatUsd(totals.totalRemaining)}
          </div>
        </div>
      </div>

      {/* Order Balance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="relative max-w-sm w-full">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.orders.searchPlaceholder}
              aria-label={t.common.search}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">{t.common.orderId}</th>
                <th className="py-3 px-4 font-semibold">{t.common.customerName}</th>
                <th className="py-3 px-4 font-semibold">{t.common.trackingNumber}</th>
                <th className="py-3 px-4 font-semibold">{t.common.status}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.payments.totalOrderAmount}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.payments.totalPaid}</th>
                <th className="py-3 px-4 font-semibold text-right">{t.payments.remainingBalance}</th>
                {permissions.canManagePayments && (
                  <th className="py-3 px-4 font-semibold text-right">{t.common.actions}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orderLedgers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                orderLedgers.map(({ order, summary }) => {
                  const paid = isCustomerMode ? summary.customerPaid : summary.companyPaid;
                  const remaining = isCustomerMode
                    ? summary.customerRemaining
                    : summary.companyRemaining;
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-tabular text-xs">
                        <span className="font-semibold text-[#0F172A]">#{order.no}</span>{' '}
                        <span className="text-slate-400">{order.orderCode}</span>
                      </td>
                      <td className="py-2.5 px-4 font-medium">{order.customerName}</td>
                      <td className="py-2.5 px-4 font-mono-tabular">{order.trackingNumber}</td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold">
                        {formatUsd(summary.totalAmount)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right text-[#16A34A] font-semibold">
                        {formatUsd(paid)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold text-[#D97706]">
                        {remaining <= 0.005 ? (
                          <span className="text-[#16A34A]">{t.common.paid}</span>
                        ) : (
                          formatUsd(remaining)
                        )}
                      </td>
                      {permissions.canManagePayments && (
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openModalForOrder(order.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-50 rounded-md whitespace-nowrap"
                          >
                            + {t.payments.recordPayment}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Ledger History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.payments.paymentHistory} ({activeLedger.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{t.payments.paymentId}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.orderId}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.customerName}</th>
                <th className="py-2.5 px-4 font-semibold">{t.payments.paymentDate}</th>
                <th className="py-2.5 px-4 font-semibold">{t.payments.method}</th>
                <th className="py-2.5 px-4 font-semibold">{t.payments.transactionRef}</th>
                <th className="py-2.5 px-4 font-semibold text-right">{t.common.amountUsd}</th>
                <th className="py-2.5 px-4 font-semibold">{t.common.notes}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeLedger.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                activeLedger.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      {pay.paymentCode}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs">{pay.orderCode}</td>
                    <td className="py-2.5 px-4 font-medium">{pay.customerName}</td>
                    <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap">
                      {pay.paymentDate}
                    </td>
                    <td className="py-2.5 px-4">{t.paymentMethods[pay.paymentMethod]}</td>
                    <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                      {pay.transactionRef || '-'}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold text-[#16A34A]">
                      {formatUsd(pay.amountUsd)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{pay.notes || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F172A]">
                {title} · {t.payments.recordPayment}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.payments.selectOrder} *
                </label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.no} · {o.trackingNumber} · {o.customerName} ({formatUsd(o.amountUsd)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.payments.paymentDate} *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.amountUsd} *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amountUsd}
                    onChange={(e) => setAmountUsd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.payments.method} *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {t.paymentMethods[m]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.payments.transactionRef}
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="ABA-..."
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.common.notes}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
                >
                  {submitting ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
