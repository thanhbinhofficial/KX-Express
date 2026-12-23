import { ClipboardList, Eye, Pencil, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { CustomerSummary } from '../types/logistics';
import { computeCustomerSummaries, formatUsd, normalizePhone } from '../utils/logisticsMath';
import { StatusBadge } from './StatusBadge';

export function CustomersView() {
  const {
    customers,
    orders,
    customerPayments,
    permissions,
    t,
    setActiveNav,
    addCustomer,
    updateCustomer,
  } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerSummary | null>(null);

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const summaries = useMemo(
    () => computeCustomerSummaries(customers, orders, customerPayments),
    [customers, orders, customerPayments],
  );

  const selectedCustomer = useMemo(
    () => (selectedCustomerId ? summaries.find((c) => c.id === selectedCustomerId) || null : null),
    [summaries, selectedCustomerId],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summaries.filter((c) => {
      if (!q) return true;
      const matchesTracking = c.trackingNumbers.some((tr) => tr.toLowerCase().includes(q));
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.phoneNumber.toLowerCase().includes(q) ||
        c.customerCode.toLowerCase().includes(q) ||
        matchesTracking
      );
    });
  }, [summaries, searchQuery]);

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    const normPhone = normalizePhone(selectedCustomer.phoneNumber);
    return orders
      .filter(
        (o) =>
          o.customerId === selectedCustomer.id ||
          (normPhone && normalizePhone(o.phoneNumber) === normPhone),
      )
      .sort((a, b) => b.no - a.no);
  }, [orders, selectedCustomer]);

  const openEditModal = (cust: CustomerSummary) => {
    setEditingCustomer(cust);
    setEditName(cust.fullName);
    setEditPhone(cust.phoneNumber);
    setEditNotes(cust.notes || '');
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    try {
      await addCustomer(fullName, phoneNumber, notes);
      setFullName('');
      setPhoneNumber('');
      setNotes('');
      setAddOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editName.trim()) return;
    setEditSaving(true);
    try {
      await updateCustomer(editingCustomer.id, editName, editPhone, editNotes);
      setEditingCustomer(null);
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.customers.title}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {customers.length} {t.customers.title.toLowerCase()} · {t.customers.syncOrdersHint}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveNav('customerOrders')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>{t.nav.customerOrders}</span>
          </button>
          {permissions.canCreateOrder && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.customers.addCustomer}</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative max-w-lg">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`${t.common.search} ${t.customers.fullName} / ${t.common.phoneNumber} / ${t.common.trackingNumber}...`}
            aria-label={t.common.search}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-[#0B192C] text-[11px] text-white">
              <tr>
                <th className="py-3 px-2.5 font-semibold whitespace-nowrap">{t.customers.customerId}</th>
                <th className="py-3 px-2.5 font-semibold">{t.customers.fullName}</th>
                <th className="py-3 px-2.5 font-semibold whitespace-nowrap">{t.common.phoneNumber}</th>
                <th className="py-3 px-2.5 font-semibold">{t.customers.trackingNumbers}</th>
                <th className="py-3 px-2 font-semibold text-right whitespace-nowrap">{t.customers.totalOrders}</th>
                <th className="py-3 px-2 font-semibold text-right whitespace-nowrap">{t.customers.deliveredOrders}</th>
                <th className="py-3 px-2 font-semibold text-right whitespace-nowrap">{t.customers.pendingOrders}</th>
                <th className="py-3 px-2 font-semibold text-right whitespace-nowrap">{t.customers.returnedOrders}</th>
                <th className="py-3 px-2.5 font-semibold text-right whitespace-nowrap">{t.customers.totalAmount}</th>
                <th className="py-3 px-2.5 font-semibold text-right whitespace-nowrap">{t.customers.outstandingBalance}</th>
                <th className="py-3 px-2.5 font-semibold text-right whitespace-nowrap">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-2.5 font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                      {cust.customerCode}
                    </td>
                    <td className="py-2.5 px-2.5 font-medium text-[#0F172A] max-w-[165px]">
                      <div className="truncate" title={cust.fullName}>
                        {cust.fullName}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                      {cust.phoneNumber || '-'}
                    </td>
                    <td className="py-2.5 px-2.5">
                      {cust.trackingNumbers.length === 0 ? (
                        <span className="text-xs text-slate-400">-</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1 max-w-[165px]">
                          {cust.trackingNumbers.slice(0, 1).map((tr) => (
                            <span
                              key={tr}
                              className="inline-block px-1.5 py-0.5 text-[11px] font-mono-tabular bg-slate-100 text-slate-700 rounded border border-slate-200 truncate max-w-[125px]"
                              title={tr}
                            >
                              {tr}
                            </span>
                          ))}
                          {cust.trackingNumbers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setSelectedCustomerId(cust.id)}
                              className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                            >
                              +{cust.trackingNumbers.length - 1}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2 font-mono-tabular text-right font-semibold">
                      {cust.totalOrders}
                    </td>
                    <td className="py-2.5 px-2 font-mono-tabular text-right text-[#16A34A]">
                      {cust.deliveredOrders}
                    </td>
                    <td className="py-2.5 px-2 font-mono-tabular text-right text-[#D97706]">
                      {cust.pendingOrders}
                    </td>
                    <td className="py-2.5 px-2 font-mono-tabular text-right text-[#DC2626]">
                      {cust.returnedOrders}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold whitespace-nowrap">
                      {formatUsd(cust.totalAmount)}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-right font-semibold text-[#D97706] whitespace-nowrap">
                      {formatUsd(cust.outstandingBalance)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {permissions.canEditFullOrder && (
                          <button
                            type="button"
                            onClick={() => openEditModal(cust)}
                            aria-label={`${t.customers.editCustomer} ${cust.fullName}`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#2563EB] rounded-md"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.common.edit}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedCustomerId(cust.id)}
                          aria-label={`${t.customers.shipmentHistory} ${cust.fullName}`}
                          title={t.common.viewDetails}
                          className="p-1.5 text-[#2563EB] hover:bg-blue-50 rounded-md"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F172A]">{t.customers.addCustomer}</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddCustomer(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.customers.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.common.phoneNumber}
                </label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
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
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
                >
                  {saving ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customer Modal (Auto-syncs linked orders) */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">{t.customers.editCustomer}</h3>
                <p className="text-xs font-mono-tabular text-slate-500 mt-0.5">
                  {editingCustomer.customerCode} · {editingCustomer.totalOrders}{' '}
                  {t.orders.title.toLowerCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-[#EFF6FF] border border-blue-200 text-xs text-[#1D4ED8]">
              {t.customers.syncOrdersHint}
            </div>

            <form onSubmit={(e) => void handleEditCustomer(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.customers.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.common.phoneNumber}
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.common.notes}
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg"
                >
                  {editSaving ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer History Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="bg-white w-full max-w-2xl h-full overflow-y-auto p-6 border-l border-slate-200 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono-tabular text-slate-500">
                  {selectedCustomer.customerCode}
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                  {selectedCustomer.fullName}
                </h3>
                <div className="text-xs font-mono-tabular text-slate-500 mt-1">
                  {selectedCustomer.phoneNumber}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {permissions.canEditFullOrder && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedCustomer)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2563EB] bg-blue-50 hover:bg-blue-100 rounded-lg"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.customers.editCustomer}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCustomerId(null)}
                  aria-label={t.common.close}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">{t.customers.totalOrders}</div>
                <div className="text-base font-bold font-mono-tabular mt-1">
                  {selectedCustomer.totalOrders}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">{t.customers.totalAmount}</div>
                <div className="text-base font-bold font-mono-tabular mt-1">
                  {formatUsd(selectedCustomer.totalAmount)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">{t.customers.totalPaid}</div>
                <div className="text-base font-bold font-mono-tabular text-[#16A34A] mt-1">
                  {formatUsd(selectedCustomer.totalPaid)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">{t.customers.outstandingBalance}</div>
                <div className="text-base font-bold font-mono-tabular text-[#D97706] mt-1">
                  {formatUsd(selectedCustomer.outstandingBalance)}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#0F172A] mb-3">
                {t.customers.shipmentHistory} ({customerOrders.length})
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">{t.common.no}</th>
                      <th className="py-2.5 px-3 font-semibold">{t.common.date}</th>
                      <th className="py-2.5 px-3 font-semibold">{t.common.trackingNumber}</th>
                      <th className="py-2.5 px-3 font-semibold text-right">{t.common.amountUsd}</th>
                      <th className="py-2.5 px-3 font-semibold">{t.common.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customerOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-2 px-3 font-mono-tabular">{ord.no}</td>
                        <td className="py-2 px-3 font-mono-tabular whitespace-nowrap">{ord.date}</td>
                        <td className="py-2 px-3 font-mono-tabular">{ord.trackingNumber}</td>
                        <td className="py-2 px-3 font-mono-tabular text-right font-semibold">
                          {formatUsd(ord.amountUsd)}
                        </td>
                        <td className="py-2 px-3">
                          <StatusBadge status={ord.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
