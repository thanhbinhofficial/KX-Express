import {
  AlertTriangle,
  Archive,
  ArrowUpDown,
  Calculator,
  CalendarRange,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  FileDown,
  FileSpreadsheet,
  List,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  Truck,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_TRACKER_53_ROWS } from '../data/seedData';
import type {
  MonthFilterState,
  Order,
  OrderOperationFilter,
  OrderStatus,
} from '../types/logistics';
import {
  calculateShippingFee,
  computeOrderPaymentSummary,
  computeWarehouseOperationsSummary,
  createDefaultMonthFilter,
  filterOrdersByMonthFilter,
  findMissingOfficialRows,
  formatUsd,
  groupOrdersByYearMonth,
  isValidForTotals,
  matchesOperationFilter,
  normalizePhone,
  normalizeTracking,
  parseAndSumAmountExpression,
  roundUsd,
  sumSelectedOrders,
} from '../utils/logisticsMath';
import { planSettleRemainingOrdersAsPaid } from '../utils/orderSettlement';
import { ExportPreviewModal } from './ExportPreviewModal';
import { getMonthFilterLabel, MonthFilterBar } from './MonthFilterBar';
import { StatusBadge } from './StatusBadge';

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Arrived',
  'Ready for Pickup',
  'Delivered',
  'Returned',
  'Cancelled',
];

type PageSizeOption = 'ALL' | 25 | 50 | 100;

type OrdersViewMode = 'flat' | 'grouped_month_year';

export function OrdersView() {
  const {
    orders,
    customers,
    customerPayments,
    companyPayments,
    settings,
    nextOrderNo,
    permissions,
    t,
    setActiveNav,
    addOrder,
    updateOrder,
    updateOrderStatusQuick,
    toggleOrderClosed,
    batchUpdateOrdersStatus,
    batchCloseOrders,
    settleRemainingOrdersAsPaid,
    deleteOrder,
    syncOfficialTrackerOrders,
  } = useApp();

  const [monthFilter, setMonthFilter] = useState<MonthFilterState>(createDefaultMonthFilter);
  const [operationFilter, setOperationFilter] = useState<OrderOperationFilter>('ALL');
  const [viewMode, setViewMode] = useState<OrdersViewMode>('flat');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<PageSizeOption>('ALL');
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  // Multi-select for summation & batch actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(() => new Set());
  const [batchBusy, setBatchBusy] = useState(false);

  // Official 53-row sync state, settlement state & recent highlight
  const [syncingOfficial, setSyncingOfficial] = useState(false);
  const [settlingAll, setSettlingAll] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  // Compact inline quick-entry bar state
  const [quickOpen, setQuickOpen] = useState(true);
  const [quickDate, setQuickDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [quickCustomerName, setQuickCustomerName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickTracking, setQuickTracking] = useState('');
  const [quickAmountInput, setQuickAmountInput] = useState('');
  const [quickStatus, setQuickStatus] = useState<OrderStatus>('Pending');
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const quickCustomerRef = useRef<HTMLInputElement>(null);

  // Modals & Drawers
  const [modalOpen, setModalOpen] = useState(false);
  const [showAdvancedModal, setShowAdvancedModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [pendingEditConfirm, setPendingEditConfirm] = useState(false);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportSelectedOnly, setExportSelectedOnly] = useState(false);

  // Form state
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formCustomerName, setFormCustomerName] = useState('');
  const [formPhoneNumber, setFormPhoneNumber] = useState('');
  const [formTracking, setFormTracking] = useState('');
  const [formAmountUsd, setFormAmountUsd] = useState('');
  const [formAmountExpr, setFormAmountExpr] = useState('');
  const [formStatus, setFormStatus] = useState<OrderStatus>('Pending');
  const [formNotes, setFormNotes] = useState('');
  const [formWarehouseNote, setFormWarehouseNote] = useState('');
  const [formReturnReason, setFormReturnReason] = useState('');
  const [formIsClosed, setFormIsClosed] = useState(false);
  const [formCompanyPayment, setFormCompanyPayment] = useState('');
  const [formCompanyPayAmount, setFormCompanyPayAmount] = useState('');
  const [formWeightKg, setFormWeightKg] = useState('');
  const [formPricePerKg, setFormPricePerKg] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!recentlyAddedId) return;
    const timer = window.setTimeout(() => setRecentlyAddedId(null), 4500);
    return () => window.clearTimeout(timer);
  }, [recentlyAddedId]);

  const missingOfficialRows = useMemo(
    () => findMissingOfficialRows(orders, OFFICIAL_TRACKER_53_ROWS),
    [orders],
  );

  const missingOfficialTotalUsd = useMemo(
    () => roundUsd(missingOfficialRows.reduce((sum, r) => sum + r.amountUsd, 0)),
    [missingOfficialRows],
  );

  const settlementPlan = useMemo(
    () =>
      planSettleRemainingOrdersAsPaid({
        orders,
        customerPayments,
        actorName: 'Admin',
        actorUid: 'ui-preview',
        reopenClosedKeptOrders: permissions.isAdmin,
      }),
    [orders, customerPayments, permissions.isAdmin],
  );

  const pendingSettlementCount =
    settlementPlan.ordersToClose.length +
    (permissions.canManagePayments ? settlementPlan.paymentsToCreate.length : 0) +
    (permissions.isAdmin ? settlementPlan.ordersToReopenKept.length : 0);

  const handleSettleAllPaid = async () => {
    setSettlingAll(true);
    try {
      await settleRemainingOrdersAsPaid();
    } finally {
      setSettlingAll(false);
    }
  };

  const quickParsedAmount = useMemo(
    () => parseAndSumAmountExpression(quickAmountInput),
    [quickAmountInput],
  );

  const quickDuplicateTracking = useMemo(() => {
    const norm = normalizeTracking(quickTracking);
    if (!norm) return null;
    return orders.find((o) => normalizeTracking(o.trackingNumber) === norm) || null;
  }, [orders, quickTracking]);

  const quickSuggestedCustomers = useMemo(() => {
    const nameQ = quickCustomerName.trim().toLowerCase();
    const phoneQ = normalizePhone(quickPhone);
    if (nameQ.length < 2 && phoneQ.length < 3) return [];
    return customers
      .filter((c) => {
        const exactName = nameQ && c.fullName.toLowerCase() === nameQ;
        const exactPhone = phoneQ && normalizePhone(c.phoneNumber) === phoneQ;
        if (exactName && exactPhone) return false;
        const matchPhone = phoneQ.length >= 3 && normalizePhone(c.phoneNumber).includes(phoneQ);
        const matchName = nameQ.length >= 2 && c.fullName.toLowerCase().includes(nameQ);
        return matchPhone || matchName;
      })
      .slice(0, 4);
  }, [customers, quickCustomerName, quickPhone]);

  const revealCreatedOrder = (created: Order) => {
    setCurrentPage(1);
    setRecentlyAddedId(created.id);
    if (searchQuery) setSearchQuery('');
    if (filterDate && filterDate !== created.date) setFilterDate('');
    if (filterStatus !== 'ALL' && filterStatus !== created.status) setFilterStatus('ALL');
    if (operationFilter !== 'ALL' && !matchesOperationFilter(created, operationFilter)) {
      setOperationFilter('ALL');
    }
    if (filterOrdersByMonthFilter([created], monthFilter).length === 0) {
      setMonthFilter(createDefaultMonthFilter());
    }
  };

  const handleQuickPhoneChange = (rawPhone: string) => {
    setQuickPhone(rawPhone);
    const norm = normalizePhone(rawPhone);
    if (norm.length >= 7 && !quickCustomerName.trim()) {
      const exactMatch = customers.find((c) => normalizePhone(c.phoneNumber) === norm);
      if (exactMatch) {
        setQuickCustomerName(exactMatch.fullName);
      }
    }
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);

    if (!quickDate.trim() || !quickCustomerName.trim()) {
      setQuickError(`${t.common.date} & ${t.common.customerName} *`);
      return;
    }

    if (quickDuplicateTracking) {
      setQuickError(t.orders.duplicateTrackingWarn);
      return;
    }

    let resolvedAmount = 0;
    const rawAmt = quickAmountInput.trim();
    if (rawAmt !== '') {
      if (quickParsedAmount.valid) {
        resolvedAmount = quickParsedAmount.total;
      } else {
        const direct = Number(rawAmt.replace(/,/g, '.'));
        if (!Number.isFinite(direct) || direct < 0) {
          setQuickError(`${t.common.amountUsd} ?`);
          return;
        }
        resolvedAmount = roundUsd(direct);
      }
    }

    setQuickSubmitting(true);
    try {
      const created = await addOrder({
        date: quickDate,
        customerName: quickCustomerName,
        phoneNumber: quickPhone,
        trackingNumber: quickTracking,
        amountUsd: resolvedAmount,
        status: quickStatus,
      });
      revealCreatedOrder(created);
      setQuickCustomerName('');
      setQuickPhone('');
      setQuickTracking('');
      setQuickAmountInput('');
      window.setTimeout(() => quickCustomerRef.current?.focus(), 40);
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Failed to save shipment.');
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleSyncOfficialTracker = async () => {
    setSyncingOfficial(true);
    try {
      await syncOfficialTrackerOrders();
      setCurrentPage(1);
    } finally {
      setSyncingOfficial(false);
    }
  };

  const detailOrder = useMemo(
    () => (detailOrderId ? orders.find((o) => o.id === detailOrderId) || null : null),
    [orders, detailOrderId],
  );

  const monthFilteredOrders = useMemo(
    () => filterOrdersByMonthFilter(orders, monthFilter),
    [orders, monthFilter],
  );

  const opsSummary = useMemo(
    () => computeWarehouseOperationsSummary(monthFilteredOrders),
    [monthFilteredOrders],
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...monthFilteredOrders]
      .sort((a, b) => (sortDirection === 'desc' ? b.no - a.no : a.no - b.no))
      .filter((o) => {
        if (!matchesOperationFilter(o, operationFilter)) return false;
        if (q) {
          const matchesTracking = o.trackingNumber.toLowerCase().includes(q);
          const matchesName = o.customerName.toLowerCase().includes(q);
          const matchesPhone = o.phoneNumber.toLowerCase().includes(q);
          const matchesCode = o.orderCode.toLowerCase().includes(q);
          const matchesWarehouse = (o.warehouseNote || '').toLowerCase().includes(q);
          if (
            !matchesTracking &&
            !matchesName &&
            !matchesPhone &&
            !matchesCode &&
            !matchesWarehouse
          ) {
            return false;
          }
        }
        if (filterDate && o.date !== filterDate) return false;
        if (filterStatus !== 'ALL' && o.status !== filterStatus) return false;
        return true;
      });
  }, [monthFilteredOrders, operationFilter, searchQuery, filterDate, filterStatus, sortDirection]);

  const groupedByYearMonth = useMemo(
    () => groupOrdersByYearMonth(filteredOrders),
    [filteredOrders],
  );

  const filteredTotals = useMemo(() => {
    let validCount = 0;
    let totalAmountUsd = 0;
    let totalRemainingUsd = 0;
    for (const order of filteredOrders) {
      if (!isValidForTotals(order.status)) continue;
      validCount += 1;
      totalAmountUsd += order.amountUsd;
      const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);
      totalRemainingUsd += pay.customerRemaining;
    }
    return {
      validCount,
      totalAmountUsd: roundUsd(totalAmountUsd),
      totalRemainingUsd: roundUsd(totalRemainingUsd),
    };
  }, [filteredOrders, customerPayments, companyPayments]);

  const totalPages =
    pageSize === 'ALL' ? 1 : Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    if (pageSize === 'ALL') return filteredOrders;
    const start = (safePage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, pageSize, safePage]);

  // Clean selectedIds against current orders list when computing sums
  const activeSelectedIds = useMemo(() => {
    const orderIdSet = new Set(orders.map((o) => o.id));
    const next = new Set<string>();
    for (const id of selectedIds) {
      if (orderIdSet.has(id)) next.add(id);
    }
    return next;
  }, [orders, selectedIds]);

  const selectedSum = useMemo(
    () => sumSelectedOrders(orders, activeSelectedIds, customerPayments, companyPayments),
    [orders, activeSelectedIds, customerPayments, companyPayments],
  );

  const selectedOrdersList = useMemo(
    () => orders.filter((o) => activeSelectedIds.has(o.id)).sort((a, b) => a.no - b.no),
    [orders, activeSelectedIds],
  );

  const parsedAmountExpr = useMemo(
    () => parseAndSumAmountExpression(formAmountExpr),
    [formAmountExpr],
  );

  const computedShippingFee = useMemo(() => {
    const w = Number(formWeightKg);
    const p = Number(formPricePerKg);
    if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(p) || p < 0) return null;
    return calculateShippingFee(w, p);
  }, [formWeightKg, formPricePerKg]);

  const handleMonthFilterChange = (next: MonthFilterState) => {
    setMonthFilter(next);
    setCurrentPage(1);
  };

  const toggleSelectOrder = (orderId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const toggleSelectOrdersList = (targetOrders: Order[]) => {
    if (targetOrders.length === 0) return;
    setSelectedIds((prev) => {
      const allSelected = targetOrders.every((o) => prev.has(o.id));
      const next = new Set(prev);
      if (allSelected) {
        for (const o of targetOrders) next.delete(o.id);
      } else {
        for (const o of targetOrders) next.add(o.id);
      }
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleBatchStatus = async (status: OrderStatus) => {
    const ids = Array.from(activeSelectedIds);
    if (ids.length === 0) return;
    setBatchBusy(true);
    try {
      await batchUpdateOrdersStatus(ids, status);
    } finally {
      setBatchBusy(false);
    }
  };

  const handleBatchClose = async (closed: boolean, overrideIds?: string[]) => {
    const ids = overrideIds ?? Array.from(activeSelectedIds);
    if (ids.length === 0) return;
    setBatchBusy(true);
    try {
      await batchCloseOrders(ids, closed);
    } finally {
      setBatchBusy(false);
    }
  };

  const toggleMonthCollapsed = (yearMonth: string) => {
    setCollapsedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(yearMonth)) next.delete(yearMonth);
      else next.add(yearMonth);
      return next;
    });
  };

  // Customer auto-suggest when creating or editing
  const suggestedCustomers = useMemo(() => {
    const nameQ = formCustomerName.trim().toLowerCase();
    const phoneQ = normalizePhone(formPhoneNumber);
    if (!nameQ && !phoneQ) return [];
    return customers
      .filter((c) => {
        const matchPhone = phoneQ.length >= 3 && normalizePhone(c.phoneNumber).includes(phoneQ);
        const matchName = nameQ.length >= 2 && c.fullName.toLowerCase().includes(nameQ);
        return matchPhone || matchName;
      })
      .slice(0, 4);
  }, [customers, formCustomerName, formPhoneNumber]);

  const duplicateTrackingMatch = useMemo(() => {
    const norm = normalizeTracking(formTracking);
    if (!norm) return null;
    return (
      orders.find(
        (o) => normalizeTracking(o.trackingNumber) === norm && o.id !== editingOrder?.id,
      ) || null
    );
  }, [orders, formTracking, editingOrder]);

  const openAddModal = () => {
    setEditingOrder(null);
    setPendingEditConfirm(false);
    setShowAdvancedModal(false);
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormCustomerName('');
    setFormPhoneNumber('');
    setFormTracking('');
    setFormAmountUsd('');
    setFormAmountExpr('');
    setFormStatus('Pending');
    setFormNotes('');
    setFormWarehouseNote('');
    setFormReturnReason('');
    setFormIsClosed(false);
    setFormCompanyPayment('');
    setFormCompanyPayAmount('');
    setFormWeightKg('');
    setFormPricePerKg(
      settings.defaultPricePerKg !== undefined ? String(settings.defaultPricePerKg) : '1.80',
    );
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (order: Order) => {
    if (order.isClosed && !permissions.isAdmin) return;
    setEditingOrder(order);
    setPendingEditConfirm(false);
    setShowAdvancedModal(
      Boolean(
        order.notes ||
          order.warehouseNote ||
          order.returnReason ||
          order.isClosed ||
          order.paymentToCompany ||
          order.paymentToCompanyAmount ||
          order.weightKg,
      ),
    );
    setFormDate(order.date);
    setFormCustomerName(order.customerName);
    setFormPhoneNumber(order.phoneNumber);
    setFormTracking(order.trackingNumber);
    setFormAmountUsd(String(order.amountUsd));
    setFormAmountExpr('');
    setFormStatus(order.status);
    setFormNotes(order.notes || '');
    setFormWarehouseNote(order.warehouseNote || '');
    setFormReturnReason(order.returnReason || '');
    setFormIsClosed(Boolean(order.isClosed));
    setFormCompanyPayment(order.paymentToCompany || '');
    setFormCompanyPayAmount(
      order.paymentToCompanyAmount ? String(order.paymentToCompanyAmount) : '',
    );
    setFormWeightKg(order.weightKg !== undefined ? String(order.weightKg) : '');
    setFormPricePerKg(
      order.pricePerKg !== undefined
        ? String(order.pricePerKg)
        : settings.defaultPricePerKg !== undefined
          ? String(settings.defaultPricePerKg)
          : '1.80',
    );
    setFormError(null);
    setModalOpen(true);
  };

  const validateForm = (): number | null => {
    setFormError(null);

    if (!formCustomerName.trim() || !formDate.trim()) {
      setFormError(t.orders.errNameDateRequired);
      return null;
    }

    // Allow blank tracking if needed while still warning on duplicate tracking codes
    const rawAmt = formAmountUsd.trim();
    const exprResult = parseAndSumAmountExpression(rawAmt);
    let parsedAmount = 0;
    if (rawAmt !== '') {
      if (exprResult.valid) {
        parsedAmount = exprResult.total;
      } else {
        const direct = Number(rawAmt.replace(/,/g, '.'));
        if (!Number.isFinite(direct) || direct < 0) {
          setFormError('Amount USD must be a valid non-negative number.');
          return null;
        }
        parsedAmount = roundUsd(direct);
      }
    }

    if (duplicateTrackingMatch) {
      setFormError(t.orders.duplicateTrackingWarn);
      return null;
    }

    return parsedAmount;
  };

  const commitOrderSave = async (parsedAmount: number) => {
    setSubmitting(true);
    try {
      const compAmt = formCompanyPayAmount ? Number(formCompanyPayAmount) : 0;
      const wVal = formWeightKg ? Number(formWeightKg) : undefined;
      const pVal = formPricePerKg ? Number(formPricePerKg) : undefined;
      const hasValidWeight = wVal !== undefined && Number.isFinite(wVal) && wVal > 0;
      const hasValidPrice = pVal !== undefined && Number.isFinite(pVal) && pVal >= 0;
      const feeVal =
        hasValidWeight && hasValidPrice ? calculateShippingFee(wVal, pVal) : undefined;

      if (editingOrder) {
        if (permissions.canEditFullOrder) {
          await updateOrder(editingOrder.id, {
            date: formDate,
            customerName: formCustomerName,
            phoneNumber: formPhoneNumber,
            trackingNumber: formTracking,
            amountUsd: parsedAmount,
            status: formStatus,
            notes: formNotes,
            warehouseNote: formWarehouseNote,
            returnReason: formReturnReason,
            isClosed: formIsClosed,
            paymentToCompany: formCompanyPayment,
            paymentToCompanyAmount: Number.isFinite(compAmt) ? compAmt : 0,
            ...(hasValidWeight ? { weightKg: wVal } : {}),
            ...(hasValidWeight && hasValidPrice ? { pricePerKg: pVal, shippingFee: feeVal } : {}),
          });
        } else {
          await updateOrderStatusQuick(editingOrder.id, formStatus, formNotes);
        }
      } else {
        const created = await addOrder({
          date: formDate,
          customerName: formCustomerName,
          phoneNumber: formPhoneNumber,
          trackingNumber: formTracking,
          amountUsd: parsedAmount,
          status: formStatus,
          notes: formNotes,
          warehouseNote: formWarehouseNote,
          returnReason: formReturnReason,
          isClosed: formIsClosed,
          paymentToCompany: formCompanyPayment,
          paymentToCompanyAmount: Number.isFinite(compAmt) ? compAmt : 0,
          ...(hasValidWeight ? { weightKg: wVal } : {}),
          ...(hasValidWeight && hasValidPrice ? { pricePerKg: pVal, shippingFee: feeVal } : {}),
        });
        revealCreatedOrder(created);
      }
      setPendingEditConfirm(false);
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save shipment.');
      setPendingEditConfirm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = validateForm();
    if (parsedAmount === null) return;

    if (editingOrder && !pendingEditConfirm) {
      setPendingEditConfirm(true);
      return;
    }

    await commitOrderSave(parsedAmount);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteOrder(deleteTarget.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(deleteTarget.id);
      return next;
    });
    setDeleteTarget(null);
    if (detailOrderId === deleteTarget.id) {
      setDetailOrderId(null);
    }
  };

  const periodLabel = getMonthFilterLabel(
    monthFilter,
    t.months.names,
    t.months.all,
    t.months.allYears,
    t.presets,
  );

  const rangeStart =
    filteredOrders.length === 0 ? 0 : pageSize === 'ALL' ? 1 : (safePage - 1) * pageSize + 1;
  const rangeEnd =
    pageSize === 'ALL'
      ? filteredOrders.length
      : Math.min(safePage * pageSize, filteredOrders.length);
  const hasAnyActiveFilter =
    Boolean(searchQuery) ||
    Boolean(filterDate) ||
    filterStatus !== 'ALL' ||
    operationFilter !== 'ALL' ||
    filteredOrders.length < orders.length;

  const resetAllFilters = () => {
    setSearchQuery('');
    setFilterDate('');
    setFilterStatus('ALL');
    setOperationFilter('ALL');
    setMonthFilter(createDefaultMonthFilter());
    setPageSize('ALL');
    setCurrentPage(1);
  };

  const operationTabs: {
    id: OrderOperationFilter;
    label: string;
    count: number;
    amount: number;
    accentClass: string;
  }[] = [
    {
      id: 'ALL',
      label: t.orders.tabAll,
      count: opsSummary.totalValidCount,
      amount: opsSummary.totalValidAmount,
      accentClass: 'text-[#0B192C]',
    },
    {
      id: 'IN_WAREHOUSE',
      label: t.orders.tabInWarehouse,
      count: opsSummary.inWarehouseCount,
      amount: opsSummary.inWarehouseAmount,
      accentClass: 'text-[#D97706]',
    },
    {
      id: 'DISPATCHED',
      label: t.orders.tabDispatched,
      count: opsSummary.dispatchedCount,
      amount: opsSummary.dispatchedAmount,
      accentClass: 'text-[#16A34A]',
    },
    {
      id: 'RETURNED',
      label: t.orders.tabReturned,
      count: opsSummary.returnedCount,
      amount: opsSummary.returnedAmount,
      accentClass: 'text-[#DC2626]',
    },
    {
      id: 'CLOSED',
      label: t.orders.tabClosed,
      count: opsSummary.closedCount,
      amount: opsSummary.closedAmount,
      accentClass: 'text-[#0B192C]',
    },
    {
      id: 'OPEN',
      label: t.orders.tabOpen,
      count: opsSummary.openCount,
      amount: opsSummary.openAmount,
      accentClass: 'text-[#2563EB]',
    },
  ];

  const allPageSelected =
    paginatedOrders.length > 0 && paginatedOrders.every((o) => activeSelectedIds.has(o.id));

  const formatMonthHeading = (monthNum: string, yearStr: string) => {
    const idx = Number(monthNum) - 1;
    if (Number.isInteger(idx) && idx >= 0 && idx < 12) {
      return `${t.months.names[idx]} / ${yearStr}`;
    }
    return `${monthNum} / ${yearStr}`;
  };

  const renderOrderRow = (order: Order) => {
    const pay = computeOrderPaymentSummary(order, customerPayments, companyPayments);
    const isSelected = activeSelectedIds.has(order.id);
    const isLockedForUser = Boolean(order.isClosed && !permissions.isAdmin);
    const canToggleLock = order.isClosed ? permissions.isAdmin : permissions.canEditFullOrder;

    const isRecent = recentlyAddedId === order.id;

    return (
      <tr
        key={order.id}
        className={`transition-colors ${
          isRecent
            ? 'bg-emerald-50/90'
            : isSelected
              ? 'bg-blue-50/70'
              : order.isClosed
                ? 'bg-slate-50/40 hover:bg-slate-50'
                : 'hover:bg-slate-50/70'
        }`}
      >
        <td className="py-2.5 pl-3 pr-1.5 w-9">
          <button
            type="button"
            onClick={() => toggleSelectOrder(order.id)}
            aria-label={`Select #${order.no}`}
            className="text-slate-400 hover:text-[#2563EB] flex items-center justify-center"
          >
            {isSelected ? (
              <CheckSquare className="w-4 h-4 text-[#2563EB]" />
            ) : (
              <Square className="w-4 h-4" />
            )}
          </button>
        </td>
        <td className="py-2.5 px-2 font-mono-tabular font-semibold text-[#0F172A] whitespace-nowrap">
          {order.no}
        </td>
        <td className="py-2.5 px-2 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
          {order.date}
        </td>
        <td className="py-2.5 px-2.5 font-medium text-[#0F172A]">
          <div className="truncate max-w-[150px]" title={order.customerName}>
            {order.customerName}
          </div>
          <div
            className="text-[11px] text-slate-400 font-mono-tabular truncate max-w-[150px]"
            title={order.warehouseNote ? `${order.orderCode} · ${order.warehouseNote}` : order.orderCode}
          >
            {order.orderCode}
            {order.warehouseNote ? ` · ${order.warehouseNote}` : ''}
          </div>
        </td>
        <td className="py-2.5 px-2 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
          {order.phoneNumber || '-'}
        </td>
        <td className="py-2.5 px-2 font-mono-tabular text-xs text-slate-800 whitespace-nowrap">
          {order.trackingNumber || <span className="text-slate-400">—</span>}
        </td>
        <td className="py-2.5 px-2 font-mono-tabular text-right font-semibold text-[#0F172A] whitespace-nowrap">
          <div>{formatUsd(order.amountUsd)}</div>
          {typeof order.weightKg === 'number' && order.weightKg > 0 && (
            <div className="text-[10px] font-normal text-slate-500">{order.weightKg} kg</div>
          )}
        </td>
        <td className="py-2.5 px-2 whitespace-nowrap">
          <StatusBadge status={order.status} />
        </td>
        <td className="py-2.5 px-2 whitespace-nowrap">
          {order.isClosed && pay.isCustomerPaid ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{t.orders.closedPaidLabel}</span>
            </span>
          ) : order.isClosed ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B192C]">
              <Lock className="w-3.5 h-3.5 text-[#F97316]" aria-hidden="true" />
              <span>{t.orders.closedLabel}</span>
            </span>
          ) : order.status === 'Returned' ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626]">
              <RotateCcw className="w-3.5 h-3.5 text-[#DC2626]" aria-hidden="true" />
              <span>{t.statuses.Returned}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
              <Unlock className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>{t.orders.openLabel}</span>
            </span>
          )}
        </td>
        <td className="py-2.5 px-2 font-mono-tabular text-right whitespace-nowrap">
          {pay.isCustomerPaid ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-xs font-semibold text-[#15803D]">
              {t.common.paid}
            </span>
          ) : order.status === 'Returned' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-xs font-semibold text-[#DC2626]">
              {t.statuses.Returned}
            </span>
          ) : (
            <span className="text-xs font-semibold text-[#D97706]">
              {formatUsd(pay.customerRemaining)}
            </span>
          )}
        </td>
        <td className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setDetailOrderId(order.id)}
              aria-label={`${t.common.viewDetails} #${order.no}`}
              title={t.common.viewDetails}
              className="p-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>

            {canToggleLock && (
              <button
                type="button"
                onClick={() => void toggleOrderClosed(order.id, !order.isClosed)}
                aria-label={`${order.isClosed ? t.orders.actionReopenOrder : t.orders.actionCloseOrder} #${order.no}`}
                title={order.isClosed ? t.orders.actionReopenOrder : t.orders.actionCloseOrder}
                className={`p-1 rounded-md transition-colors ${
                  order.isClosed
                    ? 'text-[#F97316] hover:bg-orange-50'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-[#0B192C]'
                }`}
              >
                {order.isClosed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              </button>
            )}

            {permissions.canUpdateStatus && (
              <button
                type="button"
                disabled={isLockedForUser}
                onClick={() => openEditModal(order)}
                aria-label={`${t.common.edit} #${order.no}`}
                title={isLockedForUser ? t.orders.lockedHint : t.common.edit}
                className="p-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#2563EB] disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}

            {permissions.canDeleteOrder && (
              <button
                type="button"
                onClick={() => setDeleteTarget(order)}
                aria-label={`${t.common.delete} #${order.no}`}
                title={t.common.delete}
                className="p-1 rounded-md text-slate-600 hover:bg-red-50 hover:text-[#DC2626]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-3">
      {/* Page Title & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.orders.title}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {t.orders.nextSeqHint}:{' '}
            <span className="font-mono-tabular font-semibold text-[#0B192C]">#{nextOrderNo}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{t.orders.paymentIndependenceNote}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* View Mode Toggle: Flat Table vs Split by Month / Year */}
          <div
            className="inline-flex items-center bg-white border border-slate-300 rounded-lg p-0.5"
            role="group"
            aria-label="Orders view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('flat')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'flat'
                  ? 'bg-[#0B192C] text-white'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.orders.viewFlat}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grouped_month_year')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'grouped_month_year'
                  ? 'bg-[#0B192C] text-white'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.orders.viewByMonthYear}</span>
            </button>
          </div>

          {permissions.canConfirmImport && (
            <button
              type="button"
              onClick={() => setActiveNav('import')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              <span>{t.orders.importExcelBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setExportSelectedOnly(false);
              setExportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>{t.common.previewExport}</span>
          </button>

          {permissions.canCreateOrder && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.orders.addNew}</span>
            </button>
          )}
        </div>
      </div>

      {/* 1-Click Sync Official 53-Row Tracker Banner (shown when live DB is missing official rows) */}
      {permissions.canConfirmImport && missingOfficialRows.length > 0 && (
        <div className="bg-orange-50/90 border border-orange-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#9A3412]">
            <Download className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">{t.orders.syncOfficialBanner}</span>
              <span className="ml-2 font-mono-tabular text-xs font-bold text-[#0B192C]">
                (+{missingOfficialRows.length} · {formatUsd(missingOfficialTotalUsd)})
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={syncingOfficial}
            onClick={() => void handleSyncOfficialTracker()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{syncingOfficial ? t.common.loading : t.orders.syncOfficialBtn}</span>
          </button>
        </div>
      )}

      {/* 1-Click Settle Remaining Delivered Orders as Paid (keeps Returned & Pending open) */}
      {permissions.canEditFullOrder && permissions.canManagePayments && pendingSettlementCount > 0 && (
        <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-sm text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">{t.orders.settleAllBanner}</span>
              <span className="ml-2 font-mono-tabular text-xs font-bold text-[#0B192C]">
                ({settlementPlan.ordersToClose.length > 0 ? `${settlementPlan.ordersToClose.length} ${t.orders.tabDispatched}` : ''}
                {settlementPlan.ordersToClose.length > 0 && settlementPlan.totalNewPaidUsd > 0 ? ' · ' : ''}
                {settlementPlan.totalNewPaidUsd > 0 ? formatUsd(settlementPlan.totalNewPaidUsd) : ''})
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={settlingAll}
            onClick={() => void handleSettleAllPaid()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{settlingAll ? t.common.loading : t.orders.settleAllBtn}</span>
          </button>
        </div>
      )}

      {/* Compact Inline Quick Entry Bar (Auto-updates table, totals & reports immediately) */}
      {permissions.canCreateOrder && (
        <section
          aria-label={t.orders.quickEntryTitle}
          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Zap className="w-4 h-4 text-[#F97316] shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[#0B192C]">
                {t.orders.quickEntryTitle}{' '}
                <span className="font-mono-tabular text-[#2563EB]">#{nextOrderNo}</span>
              </h3>
              <span className="text-xs text-slate-500 hidden sm:inline">
                · {t.orders.quickEntryAutoHint}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setQuickOpen((v) => !v)}
              aria-expanded={quickOpen}
              className="p-1 rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-[#0B192C]"
            >
              {quickOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {quickOpen && (
            <form onSubmit={(e) => void handleQuickSubmit(e)} className="p-3.5 space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-6 xl:grid-cols-[138px_minmax(120px,1.15fr)_124px_minmax(130px,1.25fr)_148px_132px_auto] gap-2.5 items-end">
                <div className="col-span-1 sm:col-span-2 xl:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.common.date} *
                  </label>
                  <input
                    type="date"
                    required
                    value={quickDate}
                    onChange={(e) => setQuickDate(e.target.value)}
                    aria-label={`Quick ${t.common.date}`}
                    className="w-full px-2.5 py-1.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="col-span-1 sm:col-span-2 xl:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.common.customerName} *
                  </label>
                  <input
                    ref={quickCustomerRef}
                    type="text"
                    required
                    value={quickCustomerName}
                    onChange={(e) => setQuickCustomerName(e.target.value)}
                    placeholder={t.common.customerName}
                    aria-label={`Quick ${t.common.customerName}`}
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="col-span-1 sm:col-span-2 xl:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.common.phoneNumber}
                  </label>
                  <input
                    type="text"
                    value={quickPhone}
                    onChange={(e) => handleQuickPhoneChange(e.target.value)}
                    placeholder="096..."
                    aria-label={`Quick ${t.common.phoneNumber}`}
                    className="w-full px-2.5 py-1.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="col-span-1 sm:col-span-2 xl:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.common.trackingNumber}
                  </label>
                  <input
                    type="text"
                    value={quickTracking}
                    onChange={(e) => setQuickTracking(e.target.value)}
                    placeholder="YT / JT / P..."
                    aria-label={`Quick ${t.common.trackingNumber}`}
                    className={`w-full px-2.5 py-1.5 text-sm font-mono-tabular border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                      quickDuplicateTracking ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  />
                </div>

                <div className="col-span-1 sm:col-span-2 xl:col-span-1">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      {t.common.amountUsd}
                    </label>
                    {quickParsedAmount.valid && quickParsedAmount.items.length > 1 && (
                      <span className="text-[11px] font-mono-tabular font-bold text-[#16A34A]">
                        = {formatUsd(quickParsedAmount.total)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={quickAmountInput}
                    onChange={(e) => setQuickAmountInput(e.target.value)}
                    placeholder={t.orders.amountSmartPlaceholder}
                    aria-label={`Quick ${t.common.amountUsd}`}
                    className="w-full px-2.5 py-1.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div className="col-span-1 sm:col-span-1 xl:col-span-1">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.common.status}
                  </label>
                  <select
                    value={quickStatus}
                    onChange={(e) => setQuickStatus(e.target.value as OrderStatus)}
                    aria-label={`Quick ${t.common.status}`}
                    className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.statuses[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1 xl:col-span-1">
                  <button
                    type="submit"
                    disabled={quickSubmitting}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-1.5 h-[36px] bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{quickSubmitting ? '...' : t.orders.quickAddBtn}</span>
                  </button>
                </div>
              </div>

              {(quickError || quickDuplicateTracking) && (
                <div className="text-xs text-[#DC2626] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{quickError || t.orders.duplicateTrackingWarn}</span>
                </div>
              )}

              {quickSuggestedCustomers.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-slate-500">{t.orders.customerSuggestFound}</span>
                  {quickSuggestedCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setQuickCustomerName(c.fullName);
                        setQuickPhone(c.phoneNumber);
                      }}
                      className="px-2 py-0.5 text-xs bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-[#2563EB] rounded-md text-[#0F172A] font-medium"
                    >
                      {c.fullName} · {c.phoneNumber}
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}
        </section>
      )}

      {/* Month & Year Filter Bar */}
      <MonthFilterBar
        orders={orders}
        filteredOrders={filteredOrders}
        value={monthFilter}
        onChange={handleMonthFilterChange}
      />

      {/* Operational Stage Filter Tabs (All, In Warehouse, Dispatched, Returned, Closed, Open) */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {operationTabs.map((tab) => {
          const active = operationFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setOperationFilter(tab.id);
                setCurrentPage(1);
              }}
              className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                active
                  ? 'bg-[#0B192C] border-[#0B192C] text-white'
                  : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100 text-[#0F172A]'
              }`}
            >
              <div
                className={`text-[11px] font-semibold truncate ${
                  active ? 'text-slate-200' : 'text-slate-600'
                }`}
              >
                {tab.label}
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2 font-mono-tabular">
                <span
                  className={`text-base font-bold ${active ? 'text-white' : tab.accentClass}`}
                >
                  {tab.count}
                </span>
                <span
                  className={`text-xs font-semibold ${active ? 'text-[#FDBA74]' : 'text-slate-600'}`}
                >
                  {formatUsd(tab.amount)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search, Exact Date & Status Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="lg:col-span-2 relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={t.orders.searchPlaceholder}
            aria-label={t.orders.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => {
              setFilterDate(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t.orders.filterByDate}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            aria-label={t.orders.filterByStatus}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="ALL">
              {t.orders.filterByStatus}: {t.common.all}
            </option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t.statuses[st]}
              </option>
            ))}
          </select>

          {(searchQuery || filterDate || filterStatus !== 'ALL' || operationFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterDate('');
                setFilterStatus('ALL');
                setOperationFilter('ALL');
                setCurrentPage(1);
              }}
              className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg whitespace-nowrap"
            >
              {t.orders.clearFilters}
            </button>
          )}
        </div>
      </div>

      {/* Live Multi-Select Amount Summation & Batch Operations Bar */}
      {selectedSum.selectedCount > 0 && (
        <div className="bg-[#0B192C] text-white rounded-xl p-4 border border-slate-800 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#FDBA74] font-semibold">
                  {t.orders.selectedSumTitle}
                </div>
                <div className="text-sm font-semibold font-mono-tabular">
                  {selectedSum.selectedCount} {t.orders.selectedOrdersCount}
                </div>
              </div>

              <div className="h-8 w-px bg-white/15 hidden sm:block" aria-hidden="true" />

              <div>
                <div className="text-[11px] text-slate-400">{t.orders.sumAmount}</div>
                <div className="text-lg font-bold font-mono-tabular text-[#FB923C]">
                  {formatUsd(selectedSum.totalAmountUsd)}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">{t.orders.sumPaid}</div>
                <div className="text-base font-bold font-mono-tabular text-[#4ADE80]">
                  {formatUsd(selectedSum.customerPaidUsd)}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">{t.orders.sumRemaining}</div>
                <div className="text-base font-bold font-mono-tabular text-amber-300">
                  {formatUsd(selectedSum.customerRemainingUsd)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={clearSelection}
              className="px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 rounded-lg whitespace-nowrap"
            >
              {t.orders.clearSelection}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {permissions.canUpdateStatus && (
              <>
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => void handleBatchStatus('Arrived')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 rounded-lg disabled:opacity-50"
                >
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.orders.batchWarehouse}</span>
                </button>
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => void handleBatchStatus('Delivered')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 rounded-lg disabled:opacity-50"
                >
                  <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.orders.batchDispatch}</span>
                </button>
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => void handleBatchStatus('Returned')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 rounded-lg disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.orders.batchReturn}</span>
                </button>
              </>
            )}

            {permissions.canEditFullOrder && (
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void handleBatchClose(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F97316] hover:bg-[#EA580C] text-white rounded-lg disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.orders.batchClose}</span>
              </button>
            )}

            {permissions.isAdmin && selectedSum.closedCount > 0 && (
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void handleBatchClose(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg disabled:opacity-50"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.orders.batchReopen}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setExportSelectedOnly(true);
                setExportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg ml-auto"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.orders.exportSelected}</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW MODE 1: FLAT TABLE */}
      {viewMode === 'flat' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Compact Table List Header Bar: Count, Reset to All, Sort, Display Mode */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-tabular font-semibold text-[#0B192C]">
                {t.orders.showingRange}: {rangeStart}–{rangeEnd} / {filteredOrders.length}
                {filteredOrders.length < orders.length && (
                  <span className="text-slate-500 font-normal">
                    {' '}
                    ({t.common.all}: {orders.length})
                  </span>
                )}
              </span>

              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold rounded-md transition-colors whitespace-nowrap"
                >
                  {t.orders.viewAllReset} ({orders.length})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-[#0F172A] font-medium rounded-md transition-colors whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>
                  {sortDirection === 'desc' ? t.orders.sortNewest : t.orders.sortOriginal}
                </span>
              </button>

              <div
                className="inline-flex items-center bg-white border border-slate-300 rounded-md p-0.5"
                role="group"
                aria-label={t.orders.rowsPerPage}
              >
                {(['ALL', 25, 50, 100] as PageSizeOption[]).map((opt) => {
                  const active = pageSize === opt;
                  return (
                    <button
                      key={String(opt)}
                      type="button"
                      onClick={() => {
                        setPageSize(opt);
                        setCurrentPage(1);
                      }}
                      className={`px-2 py-0.5 rounded font-mono-tabular font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {opt === 'ALL'
                        ? `${t.orders.showAllOrders} (${filteredOrders.length})`
                        : opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            className={`overflow-x-auto ${
              pageSize === 'ALL' && paginatedOrders.length > 18
                ? 'max-h-[72vh] overflow-y-auto'
                : ''
            }`}
          >
            <table className="w-full text-sm text-left" data-testid="orders-table">
              <thead className="bg-[#0B192C] text-xs text-white sticky top-0 z-10">
                <tr>
                  <th className="py-3 pl-3 pr-1.5 w-9">
                    <button
                      type="button"
                      onClick={() => toggleSelectOrdersList(paginatedOrders)}
                      aria-label="Select all orders on page"
                      className="text-slate-300 hover:text-white flex items-center justify-center"
                    >
                      {allPageSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#FB923C]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-2 font-semibold">{t.common.no}</th>
                  <th className="py-3 px-2 font-semibold">{t.common.date}</th>
                  <th className="py-3 px-2.5 font-semibold">{t.common.customerName}</th>
                  <th className="py-3 px-2 font-semibold">{t.common.phoneNumber}</th>
                  <th className="py-3 px-2 font-semibold">{t.common.trackingNumber}</th>
                  <th className="py-3 px-2 font-semibold text-right">{t.common.amountUsd}</th>
                  <th className="py-3 px-2 font-semibold">{t.common.status}</th>
                  <th className="py-3 px-2 font-semibold">{t.orders.closingColumn}</th>
                  <th className="py-3 px-2 font-semibold text-right">
                    {t.payments.remainingBalance}
                  </th>
                  <th className="py-3 pl-1.5 pr-3 font-semibold text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-500">
                      {t.common.noData}
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => renderOrderRow(order))
                )}
              </tbody>
              {filteredOrders.length > 0 && (
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-semibold text-xs sticky bottom-0 z-10">
                  <tr>
                    <td colSpan={6} className="py-3 px-3 text-[#0B192C]">
                      {t.orders.tableTotalRow}{' '}
                      <span className="font-mono-tabular text-slate-500 font-normal">
                        ({filteredTotals.validCount})
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-mono-tabular text-sm font-bold text-[#0B192C]">
                      {formatUsd(filteredTotals.totalAmountUsd)}
                    </td>
                    <td colSpan={2} className="py-3 px-2 text-xs text-slate-500 font-normal">
                      {opsSummary.closedCount} {t.orders.closedLabel} · {opsSummary.openCount}{' '}
                      {t.orders.openLabel}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-tabular text-sm font-bold text-[#D97706]">
                      {formatUsd(filteredTotals.totalRemainingUsd)}
                    </td>
                    <td className="py-3 px-2" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-tabular">
                {t.orders.showingRange}: {rangeStart}–{rangeEnd} / {filteredOrders.length}
              </span>
              {filteredOrders.length > paginatedOrders.length && (
                <button
                  type="button"
                  onClick={() => toggleSelectOrdersList(filteredOrders)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  {filteredOrders.every((o) => activeSelectedIds.has(o.id))
                    ? t.orders.clearSelection
                    : `${t.common.all} (${filteredOrders.length})`}
                </button>
              )}
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="font-mono-tabular font-semibold text-[#0F172A]">
                  {safePage} {t.orders.pageOf} {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* VIEW MODE 2: SPLIT BY MONTH & YEAR */
        <div className="space-y-6">
          {groupedByYearMonth.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500 text-sm">
              {t.common.noData}
            </div>
          ) : (
            groupedByYearMonth.map((yearGroup) => (
              <section key={yearGroup.year} className="space-y-3">
                {/* Year Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0B192C] text-white rounded-xl">
                  <div className="flex items-center gap-2.5">
                    <CalendarRange className="w-4 h-4 text-[#FB923C]" aria-hidden="true" />
                    <h3 className="text-sm font-bold tracking-tight">
                      {t.orders.yearLabel} {yearGroup.year}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono-tabular">
                    <span className="text-slate-300">
                      {t.dashboard.totalOrders}: {yearGroup.totalOrders}
                    </span>
                    <span className="font-bold text-[#FDBA74] text-sm">
                      {formatUsd(yearGroup.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Month Buckets inside Year */}
                <div className="space-y-3">
                  {yearGroup.months.map((bucket) => {
                    const isCollapsed = collapsedMonths.has(bucket.yearMonth);
                    const allBucketSelected =
                      bucket.orders.length > 0 &&
                      bucket.orders.every((o) => activeSelectedIds.has(o.id));
                    const openOrderIdsInMonth = bucket.orders
                      .filter((o) => !o.isClosed && isValidForTotals(o.status))
                      .map((o) => o.id);

                    return (
                      <div
                        key={bucket.yearMonth}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                      >
                        {/* Month Header & Subtotals */}
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggleMonthCollapsed(bucket.yearMonth)}
                              className="inline-flex items-center gap-2 text-left font-bold text-sm text-[#0B192C] hover:text-[#2563EB]"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="w-4 h-4 text-slate-500" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                              )}
                              <span>{formatMonthHeading(bucket.month, bucket.year)}</span>
                            </button>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular">
                              <span className="font-bold text-[#0F172A]">
                                {bucket.totalOrders} · {formatUsd(bucket.totalAmount)}
                              </span>
                              <span className="text-[#D97706]">
                                {t.orders.tabInWarehouse}: {bucket.inWarehouseCount} (
                                {formatUsd(bucket.inWarehouseAmount)})
                              </span>
                              <span className="text-[#16A34A]">
                                {t.orders.tabDispatched}: {bucket.dispatchedCount} (
                                {formatUsd(bucket.dispatchedAmount)})
                              </span>
                              {bucket.returnedCount > 0 && (
                                <span className="text-[#DC2626]">
                                  {t.orders.tabReturned}: {bucket.returnedCount} (
                                  {formatUsd(bucket.returnedAmount)})
                                </span>
                              )}
                              <span className="text-[#0B192C] inline-flex items-center gap-1">
                                <Lock className="w-3 h-3 text-[#F97316]" aria-hidden="true" />
                                {bucket.closedCount}/{bucket.totalOrders}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleSelectOrdersList(bucket.orders)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-100 text-[#0F172A] rounded-lg"
                            >
                              {allBucketSelected ? (
                                <CheckSquare className="w-3.5 h-3.5 text-[#2563EB]" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span>{allBucketSelected ? t.orders.clearSelection : t.common.all}</span>
                            </button>

                            {permissions.canEditFullOrder && openOrderIdsInMonth.length > 0 && (
                              <button
                                type="button"
                                disabled={batchBusy}
                                onClick={() => void handleBatchClose(true, openOrderIdsInMonth)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg disabled:opacity-50"
                              >
                                <Lock className="w-3.5 h-3.5 text-[#FB923C]" aria-hidden="true" />
                                <span>
                                  {t.orders.actionCloseOrder} ({openOrderIdsInMonth.length})
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                              <thead className="bg-slate-50/70 text-xs text-slate-500 border-b border-slate-200">
                                <tr>
                                  <th className="py-2.5 pl-3 pr-1.5 w-9" />
                                  <th className="py-2.5 px-2 font-semibold">{t.common.no}</th>
                                  <th className="py-2.5 px-2 font-semibold">{t.common.date}</th>
                                  <th className="py-2.5 px-2.5 font-semibold">
                                    {t.common.customerName}
                                  </th>
                                  <th className="py-2.5 px-2 font-semibold">
                                    {t.common.phoneNumber}
                                  </th>
                                  <th className="py-2.5 px-2 font-semibold">
                                    {t.common.trackingNumber}
                                  </th>
                                  <th className="py-2.5 px-2 font-semibold text-right">
                                    {t.common.amountUsd}
                                  </th>
                                  <th className="py-2.5 px-2 font-semibold">{t.common.status}</th>
                                  <th className="py-2.5 px-2 font-semibold">
                                    {t.orders.closingColumn}
                                  </th>
                                  <th className="py-2.5 px-2 font-semibold text-right">
                                    {t.payments.remainingBalance}
                                  </th>
                                  <th className="py-2.5 pl-1.5 pr-3 font-semibold text-right">
                                    {t.common.actions}
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {bucket.orders.map((order) => renderOrderRow(order))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* Add / Edit Shipment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">
                  {editingOrder ? `${t.orders.editOrder} #${editingOrder.no}` : t.orders.addNew}
                </h3>
                {!editingOrder && (
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                    No: #{nextOrderNo} · {`ORD-${String(nextOrderNo).padStart(6, '0')}`}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setPendingEditConfirm(false);
                }}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.date} *
                  </label>
                  <input
                    type="date"
                    required
                    disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.status} *
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.statuses[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.customerName} *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                    value={formCustomerName}
                    onChange={(e) => setFormCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.phoneNumber}
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                    value={formPhoneNumber}
                    onChange={(e) => setFormPhoneNumber(e.target.value)}
                    placeholder="012 345 678"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                  />
                </div>
              </div>

              {!editingOrder && suggestedCustomers.length > 0 && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-600 mb-1.5">
                    {t.orders.customerSuggestFound}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setFormCustomerName(c.fullName);
                          setFormPhoneNumber(c.phoneNumber);
                        }}
                        className="px-2.5 py-1 text-xs bg-white border border-slate-300 hover:border-[#2563EB] rounded-md text-[#0F172A]"
                      >
                        {c.fullName} · {c.phoneNumber}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.common.trackingNumber}
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                    value={formTracking}
                    onChange={(e) => setFormTracking(e.target.value)}
                    placeholder="YT / JT / P..."
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                  />
                  {duplicateTrackingMatch && (
                    <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.orders.duplicateTrackingWarn}</span>
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.common.amountUsd} *
                    </label>
                    {(() => {
                      const parsed = parseAndSumAmountExpression(formAmountUsd);
                      if (parsed.valid && parsed.items.length > 1) {
                        return (
                          <span className="text-xs font-mono-tabular font-bold text-[#16A34A]">
                            = {formatUsd(parsed.total)}
                          </span>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                    value={formAmountUsd}
                    onChange={(e) => setFormAmountUsd(e.target.value)}
                    placeholder={t.orders.amountSmartPlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Collapsible Advanced Options Toggle (Keeps New Order form short & clean) */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdvancedModal((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {showAdvancedModal ? t.orders.advancedOptionsHide : t.orders.advancedOptionsShow}
                  </span>
                  {showAdvancedModal ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {showAdvancedModal && (
                <div className="space-y-3.5 pt-2 border-t border-slate-200">
                  {/* Quick Multi-Parcel Amount Adder */}
                  {(!editingOrder || permissions.canEditFullOrder) && (
                    <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A3412]">
                          <Calculator className="w-3.5 h-3.5 text-[#F97316]" aria-hidden="true" />
                          <span>{t.orders.amountAdderTitle}</span>
                        </div>
                        {parsedAmountExpr.valid && (
                          <button
                            type="button"
                            onClick={() => setFormAmountUsd(parsedAmountExpr.total.toFixed(2))}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-md font-mono-tabular"
                          >
                            {t.orders.applySum}: {formatUsd(parsedAmountExpr.total)}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={formAmountExpr}
                          onChange={(e) => setFormAmountExpr(e.target.value)}
                          placeholder={t.orders.amountAdderPlaceholder}
                          aria-label={t.orders.amountAdderTitle}
                          className="flex-1 px-3 py-1.5 text-xs font-mono-tabular bg-white border border-orange-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                        />
                        <div className="px-3 py-1.5 text-xs font-mono-tabular font-bold bg-white border border-orange-200 rounded-lg text-[#0B192C] shrink-0">
                          {parsedAmountExpr.valid
                            ? `${parsedAmountExpr.items.length} = ${formatUsd(parsedAmountExpr.total)}`
                            : '$0.00'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Optional Weight Calculator */}
                  {(!editingOrder || permissions.canEditFullOrder) && (
                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C]">
                          <Calculator className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>
                            {t.orders.weightKg} × {t.orders.pricePerKg} → {t.orders.shippingFee}
                          </span>
                        </div>
                        {computedShippingFee !== null && (
                          <button
                            type="button"
                            onClick={() => setFormAmountUsd(computedShippingFee.toFixed(2))}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] bg-blue-50 hover:bg-blue-100 rounded-md"
                          >
                            {t.orders.applyCalculatedFee}: {formatUsd(computedShippingFee)}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            {t.orders.weightKg}
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={formWeightKg}
                            onChange={(e) => setFormWeightKg(e.target.value)}
                            placeholder="0.00"
                            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            {t.orders.pricePerKg}
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={formPricePerKg}
                            onChange={(e) => setFormPricePerKg(e.target.value)}
                            placeholder="1.80"
                            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            {t.orders.shippingFee}
                          </label>
                          <div className="px-2.5 py-1.5 text-xs font-mono-tabular font-bold text-[#0B192C] bg-slate-100 border border-slate-200 rounded-lg">
                            {computedShippingFee !== null ? formatUsd(computedShippingFee) : '$0.00'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Warehouse Shelf Note & Return Reason */}
                  {(!editingOrder || permissions.canEditFullOrder) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t.orders.warehouseNoteLabel}
                        </label>
                        <input
                          type="text"
                          value={formWarehouseNote}
                          onChange={(e) => setFormWarehouseNote(e.target.value)}
                          placeholder={t.orders.warehouseNotePlaceholder}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t.orders.returnReasonLabel}
                        </label>
                        <input
                          type="text"
                          value={formReturnReason}
                          onChange={(e) => setFormReturnReason(e.target.value)}
                          placeholder={t.orders.returnReasonPlaceholder}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t.common.paymentToCompany}
                      </label>
                      <input
                        type="text"
                        disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                        value={formCompanyPayment}
                        onChange={(e) => setFormCompanyPayment(e.target.value)}
                        placeholder="ABA / Reference / Note"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {t.dashboard.companyPaidLabel} ($)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={Boolean(editingOrder && !permissions.canEditFullOrder)}
                        value={formCompanyPayAmount}
                        onChange={(e) => setFormCompanyPayAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.common.notes}
                    </label>
                    <textarea
                      rows={2}
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>

                  {/* Order Closing Lock Toggle */}
                  {permissions.canEditFullOrder && (
                    <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formIsClosed}
                        disabled={Boolean(editingOrder?.isClosed && !permissions.isAdmin)}
                        onChange={(e) => setFormIsClosed(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#0B192C] focus:ring-[#2563EB]"
                      />
                      <span className="text-xs font-semibold text-[#0B192C]">
                        {t.orders.actionCloseOrder} ({t.orders.closedLabel})
                      </span>
                      <span className="text-[11px] text-slate-500">— {t.orders.lockedHint}</span>
                    </label>
                  )}
                </div>
              )}

              {/* Explicit Confirmation Step before Saving Edits */}
              {pendingEditConfirm && editingOrder && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 space-y-2">
                  <div className="text-xs font-bold text-[#92400E]">
                    {t.orders.confirmEditTitle}
                  </div>
                  <p className="text-xs text-[#92400E]">{t.orders.confirmEditBody}</p>
                  <div className="text-xs font-mono-tabular text-[#0F172A] bg-white/80 rounded p-2 border border-amber-200">
                    #{editingOrder.no} · {formCustomerName} · {formTracking || '—'} ·{' '}
                    {formatUsd(Number(formAmountUsd) || 0)} · {t.statuses[formStatus]}
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (pendingEditConfirm) {
                      setPendingEditConfirm(false);
                    } else {
                      setModalOpen(false);
                    }
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 rounded-lg ${
                    pendingEditConfirm
                      ? 'bg-[#16A34A] hover:bg-[#15803D]'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                  }`}
                >
                  {submitting
                    ? t.common.loading
                    : pendingEditConfirm
                      ? t.common.confirm
                      : editingOrder
                        ? t.common.save
                        : t.orders.saveOrder}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Drawer */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 border-l border-slate-200 shadow-2xl space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono-tabular text-slate-500">
                  {detailOrder.orderCode} · #{detailOrder.no}
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                  {detailOrder.customerName}
                </h3>
                <div className="text-xs text-slate-500 font-mono-tabular mt-1">
                  {detailOrder.phoneNumber || '-'} · {detailOrder.trackingNumber || '—'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrderId(null)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const pay = computeOrderPaymentSummary(
                detailOrder,
                customerPayments,
                companyPayments,
              );
              const orderCustPays = customerPayments.filter((p) => p.orderId === detailOrder.id);
              const orderCompPays = companyPayments.filter((p) => p.orderId === detailOrder.id);
              const isLockedForUser = Boolean(detailOrder.isClosed && !permissions.isAdmin);
              const canToggleLock = detailOrder.isClosed
                ? permissions.isAdmin
                : permissions.canEditFullOrder;

              return (
                <>
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">{t.common.status}</div>
                      <div className="mt-1.5">
                        <StatusBadge status={detailOrder.status} />
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">{t.orders.closingColumn}</div>
                      <div className="mt-1.5">
                        {detailOrder.isClosed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B192C]">
                            <Lock className="w-3.5 h-3.5 text-[#F97316]" />
                            {t.orders.closedLabel}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                            <Unlock className="w-3.5 h-3.5 text-slate-400" />
                            {t.orders.openLabel}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">{t.common.date}</div>
                      <div className="mt-1.5 font-mono-tabular font-semibold text-xs text-[#0F172A]">
                        {detailOrder.date}
                      </div>
                    </div>
                  </div>

                  {/* Quick Operational Stage & Closing Controls */}
                  {permissions.canUpdateStatus && (
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                      <div className="text-xs font-semibold text-[#0B192C]">
                        {t.common.actions}
                      </div>
                      {isLockedForUser ? (
                        <div className="text-xs text-slate-600 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-[#F97316]" />
                          <span>{t.orders.lockedHint}</span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => void updateOrderStatusQuick(detailOrder.id, 'Arrived')}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#92400E]"
                          >
                            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.orders.actionHoldWarehouse}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateOrderStatusQuick(detailOrder.id, 'Delivered')}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-[#166534]"
                          >
                            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.orders.actionDispatch}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateOrderStatusQuick(detailOrder.id, 'Returned')}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-[#991B1B]"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.orders.actionReturn}</span>
                          </button>
                          {canToggleLock && (
                            <button
                              type="button"
                              onClick={() =>
                                void toggleOrderClosed(detailOrder.id, !detailOrder.isClosed)
                              }
                              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg ${
                                detailOrder.isClosed
                                  ? 'bg-slate-200 hover:bg-slate-300 text-[#0B192C]'
                                  : 'bg-[#0B192C] hover:bg-slate-800 text-white'
                              }`}
                            >
                              {detailOrder.isClosed ? (
                                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-[#FB923C]" aria-hidden="true" />
                              )}
                              <span>
                                {detailOrder.isClosed
                                  ? t.orders.actionReopenOrder
                                  : t.orders.actionCloseOrder}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {typeof detailOrder.weightKg === 'number' && detailOrder.weightKg > 0 && (
                    <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-blue-200 grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-slate-500">{t.orders.weightKg}</div>
                        <div className="font-mono-tabular font-bold text-[#0B192C] mt-0.5">
                          {detailOrder.weightKg} kg
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">{t.orders.pricePerKg}</div>
                        <div className="font-mono-tabular font-bold text-[#0B192C] mt-0.5">
                          {formatUsd(detailOrder.pricePerKg ?? 0)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">{t.orders.shippingFee}</div>
                        <div className="font-mono-tabular font-bold text-[#1D4ED8] mt-0.5">
                          {formatUsd(detailOrder.shippingFee ?? 0)}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <h4 className="text-xs font-semibold text-slate-500">
                      {t.orders.deliveryVsPayment}
                    </h4>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-slate-500">{t.common.amountUsd}</div>
                        <div className="font-mono-tabular font-bold text-[#0F172A]">
                          {formatUsd(pay.totalAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">{t.payments.totalPaid}</div>
                        <div className="font-mono-tabular font-bold text-[#16A34A]">
                          {formatUsd(pay.customerPaid)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">{t.payments.remainingBalance}</div>
                        <div className="font-mono-tabular font-bold text-[#D97706]">
                          {formatUsd(pay.customerRemaining)}
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                      {t.orders.paymentIndependenceNote}
                    </div>
                  </div>

                  {(detailOrder.warehouseNote || detailOrder.returnReason) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {detailOrder.warehouseNote && (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                          <div className="font-semibold text-[#92400E]">
                            {t.orders.warehouseNoteLabel}
                          </div>
                          <div className="text-slate-800 mt-1">{detailOrder.warehouseNote}</div>
                        </div>
                      )}
                      {detailOrder.returnReason && (
                        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                          <div className="font-semibold text-[#991B1B]">
                            {t.orders.returnReasonLabel}
                          </div>
                          <div className="text-slate-800 mt-1">{detailOrder.returnReason}</div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-2 text-sm">
                    <div className="text-xs font-semibold text-slate-500">{t.common.notes}</div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                      {detailOrder.notes || '-'}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500">
                      {t.payments.customerTitle} ({orderCustPays.length})
                    </div>
                    {orderCustPays.length === 0 ? (
                      <div className="text-xs text-slate-400">{t.common.noData}</div>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                        {orderCustPays.map((p) => (
                          <div
                            key={p.id}
                            className="px-3 py-2 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-mono-tabular font-medium">{p.paymentDate}</span>
                              <span className="mx-1.5">·</span>
                              <span>{p.paymentMethod}</span>
                            </div>
                            <span className="font-mono-tabular font-semibold text-[#16A34A]">
                              {formatUsd(p.amountUsd)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500">
                      {t.payments.companyTitle} ({orderCompPays.length})
                    </div>
                    <div className="text-xs text-slate-600">
                      {detailOrder.paymentToCompany || '-'}{' '}
                      {pay.companyPaid > 0 && `(${formatUsd(pay.companyPaid)})`}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 text-xs text-slate-400 space-y-1 font-mono-tabular">
                    {detailOrder.isClosed && detailOrder.closedAt && (
                      <div className="text-slate-600">
                        {t.orders.closedLabel}: {detailOrder.closedAt.slice(0, 19).replace('T', ' ')}
                        {detailOrder.closedBy ? ` (${detailOrder.closedBy})` : ''}
                      </div>
                    )}
                    <div>
                      {t.common.createdAt}: {detailOrder.createdAt.slice(0, 19).replace('T', ' ')}
                    </div>
                    <div>
                      {t.common.updatedAt}: {detailOrder.updatedAt.slice(0, 19).replace('T', ' ')}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#0F172A]">{t.orders.deleteConfirmTitle}</h3>
            <p className="text-sm text-slate-600">{t.orders.deleteConfirmBody}</p>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono-tabular text-slate-700">
              #{deleteTarget.no} · {deleteTarget.trackingNumber || '—'} ·{' '}
              {deleteTarget.customerName} ({formatUsd(deleteTarget.amountUsd)})
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg"
              >
                {t.common.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      <ExportPreviewModal
        open={exportOpen}
        onClose={() => {
          setExportOpen(false);
          setExportSelectedOnly(false);
        }}
        orders={exportSelectedOnly ? selectedOrdersList : filteredOrders}
        reportPeriodLabel={
          exportSelectedOnly
            ? `${t.orders.selectedSumTitle} (${selectedOrdersList.length})`
            : periodLabel
        }
      />
    </div>
  );
}
