import { Calendar, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import type { MonthFilterState, Order, ReportDatePreset } from '../types/logistics';
import {
  computePeriodSummary,
  createDefaultMonthFilter,
  formatUsd,
  getAvailableYears,
} from '../utils/logisticsMath';

interface MonthFilterBarProps {
  orders: Order[];
  filteredOrders?: Order[];
  value: MonthFilterState;
  onChange: (next: MonthFilterState) => void;
  showQuickPresets?: boolean;
  showSummaryStrip?: boolean;
}

const QUICK_PRESETS: ReportDatePreset[] = [
  'all_time',
  'today',
  'this_month',
  'last_month',
  'custom',
];

const MONTH_CODES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

export function getMonthFilterLabel(
  filter: MonthFilterState,
  monthNames: string[],
  allMonthsLabel: string,
  allYearsLabel: string,
  presetLabels: Record<ReportDatePreset, string>,
): string {
  if (filter.mode === 'preset') {
    if (filter.preset === 'custom') {
      return `${presetLabels.custom} (${filter.customStart || '...'} → ${filter.customEnd || '...'})`;
    }
    return presetLabels[filter.preset];
  }
  if (filter.month === 'ALL' && filter.year === 'ALL') {
    return `${allMonthsLabel} · ${allYearsLabel}`;
  }
  const monthIdx = Number(filter.month) - 1;
  const monthText =
    filter.month === 'ALL' ? allMonthsLabel : monthNames[monthIdx] || filter.month;
  const yearText = filter.year === 'ALL' ? allYearsLabel : filter.year;
  return `${monthText} ${yearText}`;
}

export function MonthFilterBar({
  orders,
  filteredOrders,
  value,
  onChange,
  showQuickPresets = true,
  showSummaryStrip = false,
}: MonthFilterBarProps) {
  const { t } = useApp();

  const availableYears = useMemo(() => getAvailableYears(orders), [orders]);

  const summary = useMemo(
    () => (showSummaryStrip && filteredOrders ? computePeriodSummary(filteredOrders) : null),
    [showSummaryStrip, filteredOrders],
  );

  const isDefault =
    value.mode === 'month_year' && value.month === 'ALL' && value.year === 'ALL';

  const handleMonthChange = (month: string) => {
    const nextYear =
      month !== 'ALL' && value.year === 'ALL'
        ? availableYears.includes('2026')
          ? '2026'
          : availableYears[0] || String(new Date().getFullYear())
        : value.year;
    onChange({
      ...value,
      mode: 'month_year',
      month,
      year: nextYear,
    });
  };

  const handleYearChange = (year: string) => {
    onChange({
      ...value,
      mode: 'month_year',
      year,
    });
  };

  const handlePresetClick = (preset: ReportDatePreset) => {
    if (preset === 'all_time') {
      onChange(createDefaultMonthFilter());
      return;
    }
    onChange({
      ...value,
      mode: 'preset',
      preset,
      customStart: value.customStart || new Date().toISOString().slice(0, 8) + '01',
      customEnd: value.customEnd || new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C]">
          <Calendar className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <span>{t.common.month} / {t.months.year}</span>
        </div>

        {/* Month Selector */}
        <select
          aria-label={t.orders.filterByMonth}
          value={value.mode === 'month_year' ? value.month : 'ALL'}
          onChange={(e) => handleMonthChange(e.target.value)}
          className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F172A] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        >
          <option value="ALL">{t.months.all}</option>
          {MONTH_CODES.map((code, idx) => (
            <option key={code} value={code}>
              {code} — {t.months.names[idx] || code}
            </option>
          ))}
        </select>

        {/* Year Selector */}
        <select
          aria-label={t.months.year}
          value={value.mode === 'month_year' ? value.year : 'ALL'}
          onChange={(e) => handleYearChange(e.target.value)}
          className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F172A] font-medium font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        >
          <option value="ALL">{t.months.allYears}</option>
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>

        {showQuickPresets && (
          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
            {QUICK_PRESETS.map((preset) => {
              const active =
                (preset === 'all_time' && isDefault) ||
                (value.mode === 'preset' && value.preset === preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0B192C] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.presets[preset]}
                </button>
              );
            })}

            {!isDefault && (
              <button
                type="button"
                onClick={() => onChange(createDefaultMonthFilter())}
                title={t.orders.clearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.orders.clearFilters}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Custom Date Range inputs */}
      {value.mode === 'preset' && value.preset === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md pt-1 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.reports.startDate}
            </label>
            <input
              type="date"
              value={value.customStart}
              onChange={(e) => onChange({ ...value, customStart: e.target.value })}
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.reports.endDate}
            </label>
            <input
              type="date"
              value={value.customEnd}
              onChange={(e) => onChange({ ...value, customEnd: e.target.value })}
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      )}

      {/* Optional compact monthly stats strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2.5 border-t border-slate-100">
          <div className="px-3 py-2 rounded-lg bg-[#F1F5F9] border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">{t.dashboard.totalOrders}</div>
            <div className="text-base font-bold font-mono-tabular text-[#0B192C]">
              {summary.totalOrders.toLocaleString()}
            </div>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[#EFF6FF] border border-blue-200">
            <div className="text-[11px] font-semibold text-[#1D4ED8]">{t.dashboard.totalAmount}</div>
            <div className="text-base font-bold font-mono-tabular text-[#1D4ED8]">
              {formatUsd(summary.totalAmount)}
            </div>
          </div>
          <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200">
            <div className="text-[11px] font-semibold text-[#15803D]">{t.dashboard.delivered}</div>
            <div className="text-sm font-bold font-mono-tabular text-[#16A34A]">
              {summary.deliveredQty} · {formatUsd(summary.deliveredAmount)}
            </div>
          </div>
          <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
            <div className="text-[11px] font-semibold text-[#B45309]">{t.dashboard.pending}</div>
            <div className="text-sm font-bold font-mono-tabular text-[#D97706]">
              {summary.pendingQty} · {formatUsd(summary.pendingAmount)}
            </div>
          </div>
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 col-span-2 sm:col-span-1">
            <div className="text-[11px] font-semibold text-[#B91C1C]">{t.dashboard.returned}</div>
            <div className="text-sm font-bold font-mono-tabular text-[#DC2626]">
              {summary.returnedQty} · {formatUsd(summary.returnedAmount)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
