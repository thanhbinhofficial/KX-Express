import { AlertCircle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { OrderStatus } from '../types/logistics';
import {
  formatUsd,
  parseMultiTrackingInput,
  searchOrdersByTrackingList,
} from '../utils/logisticsMath';
import { StatusBadge } from './StatusBadge';

const STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Arrived',
  'Ready for Pickup',
  'Delivered',
  'Returned',
  'Cancelled',
];

export function TrackingSearchView() {
  const { orders, permissions, t, updateOrderStatusQuick } = useApp();
  const [rawInput, setRawInput] = useState('');
  const [submittedQueries, setSubmittedQueries] = useState<string[]>([]);

  const activeQueries = useMemo(() => {
    if (submittedQueries.length > 0) return submittedQueries;
    return parseMultiTrackingInput(rawInput);
  }, [rawInput, submittedQueries]);

  const results = useMemo(
    () => searchOrdersByTrackingList(orders, activeQueries),
    [orders, activeQueries],
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQueries(parseMultiTrackingInput(rawInput));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.tracking.title}</h2>
        <p className="text-sm text-slate-500 mt-1">{t.tracking.subtitle}</p>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
      >
        <textarea
          rows={4}
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            setSubmittedQueries([]);
          }}
          placeholder={t.tracking.placeholder}
          aria-label={t.tracking.title}
          className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 font-mono-tabular">
            {activeQueries.length > 0
              ? `${activeQueries.length} tracking code(s)`
              : `${orders.length} total shipments indexed`}
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{t.tracking.searchBtn}</span>
          </button>
        </div>
      </form>

      {activeQueries.length > 0 && (
        <div className="space-y-4">
          {results.notFound.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold">{t.tracking.notFoundTitle}:</div>
                <div className="font-mono-tabular mt-1">{results.notFound.join(', ')}</div>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {t.tracking.matchedCount}:{' '}
                <span className="font-mono-tabular text-[#2563EB]">{results.matched.length}</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">{t.common.trackingNumber}</th>
                    <th className="py-3 px-4 font-semibold">{t.common.customerName}</th>
                    <th className="py-3 px-4 font-semibold">{t.common.phoneNumber}</th>
                    <th className="py-3 px-4 font-semibold">{t.common.date}</th>
                    <th className="py-3 px-4 font-semibold text-right">{t.common.amountUsd}</th>
                    <th className="py-3 px-4 font-semibold">{t.tracking.currentStatus}</th>
                    <th className="py-3 px-4 font-semibold">{t.common.notes}</th>
                    {permissions.canUpdateStatus && (
                      <th className="py-3 px-4 font-semibold">{t.tracking.quickStatusUpdate}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.matched.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        {t.common.noData}
                      </td>
                    </tr>
                  ) : (
                    results.matched.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono-tabular font-semibold text-[#0F172A]">
                          <div>{order.trackingNumber}</div>
                          <div className="text-[11px] text-slate-400">#{order.no}</div>
                        </td>
                        <td className="py-2.5 px-4 font-medium">{order.customerName}</td>
                        <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap">
                          {order.phoneNumber || '-'}
                        </td>
                        <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap">
                          {order.date}
                        </td>
                        <td className="py-2.5 px-4 font-mono-tabular text-right font-semibold">
                          {formatUsd(order.amountUsd)}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{order.notes || '-'}</td>
                        {permissions.canUpdateStatus && (
                          <td className="py-2.5 px-4">
                            <select
                              value={order.status}
                              aria-label={`${t.tracking.quickStatusUpdate} ${order.trackingNumber}`}
                              onChange={(e) =>
                                void updateOrderStatusQuick(
                                  order.id,
                                  e.target.value as OrderStatus,
                                )
                              }
                              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                            >
                              {STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {t.statuses[st]}
                                </option>
                              ))}
                            </select>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
