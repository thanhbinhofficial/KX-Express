import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  DEMO_ADMIN_USER,
  DEMO_AUDIT_LOGS,
  DEMO_COMPANY_PAYMENTS,
  DEMO_CUSTOMER_PAYMENTS,
  DEMO_CUSTOMERS,
  DEMO_IMPORT_BATCHES,
  DEMO_ORDERS,
  DEMO_SETTINGS,
  OFFICIAL_TRACKER_53_ROWS,
} from '../data/seedData';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import type {
  AuditLog,
  BranchSettings,
  CompanyPayment,
  Customer,
  CustomerPayment,
  ImportBatch,
  ImportReviewItem,
  Language,
  NavSection,
  Order,
  OrderStatus,
  PaymentMethod,
  RoleInvite,
  UserProfile,
  UserRole,
} from '../types/logistics';
import {
  findMatchingCustomer,
  findMissingOfficialRows,
  formatCustomerCode,
  formatOrderCode,
  formatPaymentCode,
  getNextOrderNo,
  normalizePhone,
  roundUsd,
} from '../utils/logisticsMath';
import {
  applySettlementPlan,
  createSettlementPaymentForOrder,
  planSettleRemainingOrdersAsPaid,
} from '../utils/orderSettlement';
import type { TrackerFolderId } from '../utils/trackerFolders';
import {
  CLOUD_BACKUP_STORAGE_KEY,
  findUnsyncedLocalOrders,
  hasPersistedWorkspace,
  loadPersistedWorkspace,
  savePersistedWorkspace,
} from '../utils/workspaceStorage';

const BOOTSTRAP_ADMIN_EMAIL = 'danhthanhbinh@gmail.com';

const SEED_WORKSPACE_DEFAULTS = {
  orders: DEMO_ORDERS,
  customers: DEMO_CUSTOMERS,
  customerPayments: DEMO_CUSTOMER_PAYMENTS,
  companyPayments: DEMO_COMPANY_PAYMENTS,
  importBatches: DEMO_IMPORT_BATCHES,
  auditLogs: DEMO_AUDIT_LOGS,
  settings: DEMO_SETTINGS,
};

function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export interface AddOrderInput {
  date: string;
  customerName: string;
  phoneNumber: string;
  trackingNumber: string;
  amountUsd: number;
  status: OrderStatus;
  notes?: string;
  warehouseNote?: string;
  returnReason?: string;
  isClosed?: boolean;
  paymentToCompany?: string;
  paymentToCompanyAmount?: number;
  weightKg?: number;
  pricePerKg?: number;
  shippingFee?: number;
}

export interface RecordPaymentInput {
  orderId: string;
  paymentDate: string;
  amountUsd: number;
  paymentMethod: PaymentMethod;
  transactionRef?: string;
  notes?: string;
}

export interface SettleOrdersResult {
  closedCount: number;
  paidCount: number;
  reopenedKeptCount: number;
  keptReturnedCount: number;
  keptPendingCount: number;
  totalNewPaidUsd: number;
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isDemoMode: boolean;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  activeTrackerFolder: TrackerFolderId;
  setActiveTrackerFolder: (folder: TrackerFolderId) => void;
  openTrackerFolder: (folder: TrackerFolderId) => void;
  lastSavedAt: string | null;
  unsyncedLocalCount: number;
  syncLocalRecordsToCloud: () => Promise<number>;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  errorBanner: string | null;
  clearError: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  clearToast: () => void;
  orders: Order[];
  customers: Customer[];
  customerPayments: CustomerPayment[];
  companyPayments: CompanyPayment[];
  importBatches: ImportBatch[];
  auditLogs: AuditLog[];
  settings: BranchSettings;
  users: UserProfile[];
  roleInvites: RoleInvite[];
  nextOrderNo: number;
  permissions: {
    isAdmin: boolean;
    canEditFullOrder: boolean;
    canCreateOrder: boolean;
    canUpdateStatus: boolean;
    canDeleteOrder: boolean;
    canManagePayments: boolean;
    canConfirmImport: boolean;
    canManageUsers: boolean;
  };
  loginWithGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
  addOrder: (input: AddOrderInput) => Promise<Order>;
  updateOrder: (orderId: string, updates: Partial<AddOrderInput>) => Promise<void>;
  updateOrderStatusQuick: (orderId: string, status: OrderStatus, notes?: string) => Promise<void>;
  toggleOrderClosed: (orderId: string, closed: boolean) => Promise<void>;
  batchUpdateOrdersStatus: (orderIds: string[], status: OrderStatus) => Promise<number>;
  batchCloseOrders: (orderIds: string[], closed: boolean) => Promise<number>;
  settleRemainingOrdersAsPaid: () => Promise<SettleOrdersResult>;
  deleteOrder: (orderId: string) => Promise<void>;
  addCustomer: (fullName: string, phoneNumber: string, notes?: string) => Promise<Customer>;
  updateCustomer: (customerId: string, fullName: string, phoneNumber: string, notes?: string) => Promise<number>;
  recordCustomerPayment: (input: RecordPaymentInput) => Promise<void>;
  recordCompanyPayment: (input: RecordPaymentInput) => Promise<void>;
  commitImportBatch: (
    fileName: string,
    items: ImportReviewItem[],
    totalRowsRead: number,
    duplicateCount: number,
    reviewCount: number,
  ) => Promise<ImportBatch>;
  syncOfficialTrackerOrders: () => Promise<number>;
  updateBranchSettings: (
    branchName: string,
    subtitle: string,
    defaultPricePerKg?: number,
  ) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole, active: boolean) => Promise<void>;
  createRoleInvite: (email: string, role: UserRole) => Promise<void>;
  deleteRoleInvite: (inviteId: string) => Promise<void>;
  exportBackupJson: () => string;
  restoreBackupJson: (jsonText: string) => Promise<number>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const initialPersisted = useMemo(
    () => (initialAutostart ? loadPersistedWorkspace(SEED_WORKSPACE_DEFAULTS) : null),
    [initialAutostart],
  );

  const [authReady, setAuthReady] = useState(initialAutostart);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(
    initialAutostart ? DEMO_ADMIN_USER : null,
  );
  const [isDemoMode, setIsDemoMode] = useState(initialAutostart);

  const [activeNav, setActiveNav] = useState<NavSection>('addShipment');
  const [activeTrackerFolder, setActiveTrackerFolder] = useState<TrackerFolderId>('total');
  const openTrackerFolder = useCallback((folder: TrackerFolderId) => {
    setActiveTrackerFolder(folder);
    setActiveNav('trackerFolders');
  }, []);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(
    initialPersisted?.savedAt ?? null,
  );
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('kx_lang');
      if (saved === 'vi' || saved === 'km' || saved === 'en') return saved;
    }
    return 'km';
  });
  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kx_lang', lang);
    }
  }, []);
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dataset.lang = language;
    }
  }, [language]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>(initialPersisted ? initialPersisted.orders : []);
  const [customers, setCustomers] = useState<Customer[]>(
    initialPersisted ? initialPersisted.customers : [],
  );
  const [customerPayments, setCustomerPayments] = useState<CustomerPayment[]>(
    initialPersisted ? initialPersisted.customerPayments : [],
  );
  const [companyPayments, setCompanyPayments] = useState<CompanyPayment[]>(
    initialPersisted ? initialPersisted.companyPayments : [],
  );
  const [importBatches, setImportBatches] = useState<ImportBatch[]>(
    initialPersisted ? initialPersisted.importBatches : [],
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(
    initialPersisted ? initialPersisted.auditLogs : [],
  );
  const [settings, setSettings] = useState<BranchSettings>(
    initialPersisted ? initialPersisted.settings : DEMO_SETTINGS,
  );
  const [users, setUsers] = useState<UserProfile[]>(initialAutostart ? [DEMO_ADMIN_USER] : []);
  const [roleInvites, setRoleInvites] = useState<RoleInvite[]>([]);
  const [localSyncRevision, setLocalSyncRevision] = useState(0);

  const t = TRANSLATIONS[language];

  // Auto-save every change to durable browser storage so reloads & app updates never lose data
  useEffect(() => {
    if (!userProfile) return;
    if (isDemoMode) {
      const ok = savePersistedWorkspace({
        orders,
        customers,
        customerPayments,
        companyPayments,
        importBatches,
        auditLogs,
        settings,
      });
      if (ok) {
        setLastSavedAt(new Date().toISOString());
      }
    } else if (orders.length > 0 || customers.length > 0) {
      // Keep an automatic read-only local safety backup of Cloud Firestore data
      const ok = savePersistedWorkspace(
        {
          orders,
          customers,
          customerPayments,
          companyPayments,
          importBatches,
          auditLogs,
          settings,
        },
        undefined,
        CLOUD_BACKUP_STORAGE_KEY,
      );
      if (ok) {
        setLastSavedAt(new Date().toISOString());
      }
    }
  }, [
    auditLogs,
    companyPayments,
    customerPayments,
    customers,
    importBatches,
    isDemoMode,
    orders,
    settings,
    userProfile,
  ]);

  const clearError = useCallback(() => setErrorBanner(null), []);
  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);
  const clearToast = useCallback(() => setToastMessage(null), []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Auth listener
  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 1500);

    const unsub = onAuthStateChanged(auth, async (user) => {
      window.clearTimeout(fallbackTimer);
      setFirebaseUser(user);
      if (!user) {
        if (!initialAutostart) {
          setUserProfile(null);
        }
        setAuthReady(true);
        return;
      }

      setIsDemoMode(false);
      const now = new Date().toISOString();
      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as Omit<UserProfile, 'id'>;
          setUserProfile({ id: snap.id, ...data });
        } else {
          const isOwnerEmail =
            (user.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
            user.emailVerified;
          const profilePayload: Omit<UserProfile, 'id'> = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email || 'KX Staff',
            role: isOwnerEmail ? 'Admin' : 'Viewer',
            active: true,
            createdAt: now,
            updatedAt: now,
          };
          await setDoc(userRef, profilePayload);
          setUserProfile({ id: user.uid, ...profilePayload });
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        } catch (wrapped) {
          setErrorBanner(wrapped instanceof Error ? wrapped.message : String(wrapped));
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, [initialAutostart]);

  // Firestore real-time listeners (only when authenticated with Firebase Auth)
  useEffect(() => {
    if (isDemoMode || !firebaseUser || !userProfile || !userProfile.active) {
      return;
    }

    const unsubscribers: (() => void)[] = [];

    const listenCollection = <T,>(
      colName: string,
      orderField: string | null,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
    ) => {
      const colRef = collection(db, colName);
      const q = orderField ? query(colRef, orderBy(orderField, 'desc')) : colRef;
      const unsub = onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
          setter(rows);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, colName);
          } catch (wrapped) {
            setErrorBanner(wrapped instanceof Error ? wrapped.message : String(wrapped));
          }
        },
      );
      unsubscribers.push(unsub);
    };

    listenCollection<Order>('orders', 'no', setOrders);
    listenCollection<Customer>('customers', 'createdAt', setCustomers);
    listenCollection<CustomerPayment>('customerPayments', 'createdAt', setCustomerPayments);
    listenCollection<CompanyPayment>('companyPayments', 'createdAt', setCompanyPayments);
    listenCollection<ImportBatch>('importBatches', 'confirmedAt', setImportBatches);
    listenCollection<AuditLog>('auditLogs', 'createdAt', setAuditLogs);

    const settingsUnsub = onSnapshot(
      doc(db, 'settings', 'branch'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ id: snap.id, ...(snap.data() as Omit<BranchSettings, 'id'>) });
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'settings/branch');
        } catch (wrapped) {
          setErrorBanner(wrapped instanceof Error ? wrapped.message : String(wrapped));
        }
      },
    );
    unsubscribers.push(settingsUnsub);

    if (userProfile.role === 'Admin') {
      listenCollection<UserProfile>('users', 'createdAt', setUsers);
      listenCollection<RoleInvite>('roleInvites', 'createdAt', setRoleInvites);
    }

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [firebaseUser, isDemoMode, userProfile]);

  const activeRole: UserRole = userProfile?.role ?? 'Viewer';

  const permissions = useMemo(
    () => ({
      isAdmin: activeRole === 'Admin',
      canEditFullOrder: activeRole === 'Admin' || activeRole === 'Manager',
      canCreateOrder: activeRole === 'Admin' || activeRole === 'Manager' || activeRole === 'Staff',
      canUpdateStatus: activeRole === 'Admin' || activeRole === 'Manager' || activeRole === 'Staff',
      canDeleteOrder: activeRole === 'Admin',
      canManagePayments: activeRole === 'Admin' || activeRole === 'Manager',
      canConfirmImport: activeRole === 'Admin',
      canManageUsers: activeRole === 'Admin',
    }),
    [activeRole],
  );

  const nextOrderNo = useMemo(
    () => getNextOrderNo(orders, settings.nextOrderNo),
    [orders, settings.nextOrderNo],
  );

  const appendAudit = useCallback(
    async (action: string, entityType: string, entityId: string, summary: string) => {
      const now = new Date().toISOString();
      const logId = createId('log');
      const payload: Omit<AuditLog, 'id'> = {
        action,
        entityType,
        entityId,
        summary,
        actorUid: userProfile?.uid || 'system',
        actorEmail: userProfile?.email || '',
        actorName: userProfile?.displayName || 'User',
        createdAt: now,
      };
      if (isDemoMode) {
        setAuditLogs((prev) => [{ id: logId, ...payload }, ...prev]);
        return;
      }
      try {
        await setDoc(doc(db, 'auditLogs', logId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
      }
    },
    [isDemoMode, userProfile],
  );

  const loginWithGoogle = useCallback(async () => {
    setErrorBanner(null);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const enterDemoMode = useCallback(() => {
    const persisted = loadPersistedWorkspace(SEED_WORKSPACE_DEFAULTS);
    setIsDemoMode(true);
    setUserProfile(DEMO_ADMIN_USER);
    setOrders(persisted.orders);
    setCustomers(persisted.customers);
    setCustomerPayments(persisted.customerPayments);
    setCompanyPayments(persisted.companyPayments);
    setImportBatches(persisted.importBatches);
    setAuditLogs(persisted.auditLogs);
    setSettings(persisted.settings);
    setLastSavedAt(persisted.savedAt);
    setUsers([DEMO_ADMIN_USER]);
    setAuthReady(true);
  }, []);

  const logout = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setUserProfile(null);
      return;
    }
    await signOut(auth);
  }, [isDemoMode]);

  const ensureCustomer = useCallback(
    async (fullName: string, phoneNumber: string, notes?: string): Promise<Customer> => {
      const existing = findMatchingCustomer(customers, fullName, phoneNumber);
      if (existing) {
        return existing;
      }
      const now = new Date().toISOString();
      const customerId = createId('cus');
      const customerCode = formatCustomerCode(customers.length + 1);
      const payload: Omit<Customer, 'id'> = {
        customerCode,
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        ...(notes ? { notes: notes.trim() } : {}),
        createdBy: userProfile?.uid || 'demo-admin',
        createdAt: now,
        updatedAt: now,
      };
      const created: Customer = { id: customerId, ...payload };
      if (isDemoMode) {
        setCustomers((prev) => [created, ...prev]);
      } else {
        try {
          await setDoc(doc(db, 'customers', customerId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `customers/${customerId}`);
        }
      }
      return created;
    },
    [customers, isDemoMode, userProfile],
  );

  const addOrder = useCallback(
    async (input: AddOrderInput): Promise<Order> => {
      const customer = await ensureCustomer(input.customerName, input.phoneNumber);
      const seqNo = getNextOrderNo(orders, settings.nextOrderNo);
      const orderId = createId('ord');
      const orderCode = formatOrderCode(seqNo);
      const now = new Date().toISOString();

      const payload: Omit<Order, 'id'> = {
        orderCode,
        no: seqNo,
        date: input.date,
        customerId: customer.id,
        customerName: input.customerName.trim(),
        phoneNumber: input.phoneNumber.trim(),
        trackingNumber: input.trackingNumber.trim(),
        amountUsd: roundUsd(input.amountUsd),
        status: input.status,
        ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
        ...(input.warehouseNote?.trim() ? { warehouseNote: input.warehouseNote.trim() } : {}),
        ...(input.returnReason?.trim() ? { returnReason: input.returnReason.trim() } : {}),
        ...(input.isClosed
          ? {
              isClosed: true,
              closedAt: now,
              closedBy: userProfile?.displayName || userProfile?.email || 'Admin',
            }
          : {}),
        ...(input.paymentToCompany?.trim() ? { paymentToCompany: input.paymentToCompany.trim() } : {}),
        ...(typeof input.paymentToCompanyAmount === 'number' && input.paymentToCompanyAmount > 0
          ? { paymentToCompanyAmount: roundUsd(input.paymentToCompanyAmount) }
          : {}),
        ...(typeof input.weightKg === 'number' && Number.isFinite(input.weightKg) && input.weightKg > 0
          ? { weightKg: roundUsd(input.weightKg) }
          : {}),
        ...(typeof input.pricePerKg === 'number' && Number.isFinite(input.pricePerKg) && input.pricePerKg > 0
          ? { pricePerKg: roundUsd(input.pricePerKg) }
          : {}),
        ...(typeof input.shippingFee === 'number' && Number.isFinite(input.shippingFee) && input.shippingFee > 0
          ? { shippingFee: roundUsd(input.shippingFee) }
          : {}),
        createdBy: userProfile?.uid || 'demo-admin',
        createdAt: now,
        updatedAt: now,
      };

      const created: Order = { id: orderId, ...payload };

      if (isDemoMode) {
        setOrders((prev) => [created, ...prev]);
        setSettings((prev) => ({ ...prev, nextOrderNo: seqNo + 1, updatedAt: now }));
      } else {
        try {
          await setDoc(doc(db, 'orders', orderId), payload);
          if (permissions.isAdmin) {
            try {
              await setDoc(
                doc(db, 'settings', 'branch'),
                {
                  branchName: settings.branchName,
                  subtitle: settings.subtitle,
                  currency: 'USD',
                  nextOrderNo: seqNo + 1,
                  ...(typeof settings.defaultPricePerKg === 'number'
                    ? { defaultPricePerKg: settings.defaultPricePerKg }
                    : {}),
                  updatedBy: userProfile?.uid || 'admin',
                  updatedAt: now,
                },
                { merge: true },
              );
            } catch {
              // Non-fatal: nextOrderNo is also dynamically derived via getNextOrderNo(orders, settings.nextOrderNo)
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
        }
      }

      await appendAudit(
        'CREATE_ORDER',
        'Order',
        orderId,
        `Added #${seqNo} (${created.trackingNumber || 'no-tracking'}) for ${created.customerName} — $${created.amountUsd.toFixed(2)}`,
      );
      showToast(`${t.orders.autoUpdatedToast} (#${seqNo})`);
      return created;
    },
    [
      appendAudit,
      ensureCustomer,
      isDemoMode,
      orders,
      permissions.isAdmin,
      settings.branchName,
      settings.defaultPricePerKg,
      settings.nextOrderNo,
      settings.subtitle,
      showToast,
      t.orders.autoUpdatedToast,
      userProfile,
    ],
  );

  const updateOrder = useCallback(
    async (orderId: string, updates: Partial<AddOrderInput>) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = new Date().toISOString();

      const patch: Record<string, unknown> = {
        updatedAt: now,
      };
      if (updates.date !== undefined) patch.date = updates.date;
      if (updates.customerName !== undefined) patch.customerName = updates.customerName.trim();
      if (updates.phoneNumber !== undefined) patch.phoneNumber = updates.phoneNumber.trim();
      if (updates.trackingNumber !== undefined) patch.trackingNumber = updates.trackingNumber.trim();
      if (updates.amountUsd !== undefined) patch.amountUsd = roundUsd(updates.amountUsd);
      if (updates.status !== undefined) patch.status = updates.status;
      if (updates.notes !== undefined) patch.notes = updates.notes.trim();
      if (updates.warehouseNote !== undefined) patch.warehouseNote = updates.warehouseNote.trim();
      if (updates.returnReason !== undefined) patch.returnReason = updates.returnReason.trim();
      if (updates.isClosed !== undefined) {
        patch.isClosed = updates.isClosed;
        patch.closedAt = updates.isClosed ? now : '';
        patch.closedBy = updates.isClosed
          ? userProfile?.displayName || userProfile?.email || 'Admin'
          : '';
      }
      if (updates.paymentToCompany !== undefined) {
        patch.paymentToCompany = updates.paymentToCompany.trim();
      }
      if (updates.paymentToCompanyAmount !== undefined) {
        patch.paymentToCompanyAmount = roundUsd(updates.paymentToCompanyAmount);
      }
      if (updates.weightKg !== undefined && Number.isFinite(updates.weightKg) && updates.weightKg >= 0) {
        patch.weightKg = roundUsd(updates.weightKg);
      }
      if (updates.pricePerKg !== undefined && Number.isFinite(updates.pricePerKg) && updates.pricePerKg >= 0) {
        patch.pricePerKg = roundUsd(updates.pricePerKg);
      }
      if (updates.shippingFee !== undefined && Number.isFinite(updates.shippingFee) && updates.shippingFee >= 0) {
        patch.shippingFee = roundUsd(updates.shippingFee);
      }

      if (isDemoMode) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? ({ ...o, ...patch } as Order) : o)),
        );
      } else {
        try {
          await updateDoc(doc(db, 'orders', orderId), patch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }

      await appendAudit(
        'UPDATE_ORDER',
        'Order',
        orderId,
        `Updated #${target.no} (${target.trackingNumber})`,
      );
      showToast(`${t.orders.updatedSuccess} (#${target.no})`);
    },
    [appendAudit, isDemoMode, orders, showToast, t.orders.updatedSuccess],
  );

  const updateOrderStatusQuick = useCallback(
    async (orderId: string, status: OrderStatus, notes?: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = new Date().toISOString();
      const patch: Record<string, unknown> = {
        status,
        updatedAt: now,
      };
      if (notes !== undefined) {
        patch.notes = notes;
      }

      if (isDemoMode) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status, ...(notes !== undefined ? { notes } : {}), updatedAt: now } : o)),
        );
      } else {
        try {
          await updateDoc(doc(db, 'orders', orderId), patch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }

      await appendAudit(
        'UPDATE_STATUS',
        'Order',
        orderId,
        `Status #${target.no} (${target.trackingNumber}): ${target.status} -> ${status}`,
      );
      showToast(`${t.orders.updatedSuccess} (#${target.no})`);
    },
    [appendAudit, isDemoMode, orders, showToast, t.orders.updatedSuccess],
  );

  const toggleOrderClosed = useCallback(
    async (orderId: string, closed: boolean) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = new Date().toISOString();
      const actor = userProfile?.displayName || userProfile?.email || 'Admin';
      const uid = userProfile?.uid || 'demo-admin';
      const patch = {
        isClosed: closed,
        closedAt: closed ? now : '',
        closedBy: closed ? actor : '',
        updatedAt: now,
      };

      const settlementPayment =
        closed && permissions.canManagePayments
          ? createSettlementPaymentForOrder(
              target,
              customerPayments,
              customerPayments.length + 1,
              uid,
              now,
              'ABA',
              'Chốt đơn - Đã thanh toán',
            )
          : null;

      if (isDemoMode) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
        if (settlementPayment) {
          setCustomerPayments((prev) => [settlementPayment, ...prev]);
        }
      } else {
        try {
          if (settlementPayment) {
            const batch = writeBatch(db);
            batch.update(doc(db, 'orders', orderId), patch);
            const { id: payId, ...payRest } = settlementPayment;
            batch.set(doc(db, 'customerPayments', payId), payRest);
            await batch.commit();
          } else {
            await updateDoc(doc(db, 'orders', orderId), patch);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }

      await appendAudit(
        closed ? 'CLOSE_ORDER' : 'REOPEN_ORDER',
        'Order',
        orderId,
        `${closed ? 'Closed & Paid' : 'Reopened'} #${target.no} (${target.trackingNumber || target.customerName})${
          settlementPayment ? ` · +$${settlementPayment.amountUsd.toFixed(2)}` : ''
        }`,
      );
      showToast(
        `${closed ? t.orders.closedPaidLabel : t.orders.reopenedSuccess} (#${target.no})`,
      );
    },
    [
      appendAudit,
      customerPayments,
      isDemoMode,
      orders,
      permissions.canManagePayments,
      showToast,
      t.orders.closedPaidLabel,
      t.orders.reopenedSuccess,
      userProfile,
    ],
  );

  const batchUpdateOrdersStatus = useCallback(
    async (orderIds: string[], status: OrderStatus): Promise<number> => {
      const targetOrders = orders.filter(
        (o) => orderIds.includes(o.id) && (!o.isClosed || permissions.isAdmin),
      );
      if (targetOrders.length === 0) return 0;
      const now = new Date().toISOString();
      const idSet = new Set(targetOrders.map((o) => o.id));

      if (isDemoMode) {
        setOrders((prev) =>
          prev.map((o) => (idSet.has(o.id) ? { ...o, status, updatedAt: now } : o)),
        );
      } else {
        try {
          const CHUNK_SIZE = 400;
          for (let i = 0; i < targetOrders.length; i += CHUNK_SIZE) {
            const batch = writeBatch(db);
            for (const ord of targetOrders.slice(i, i + CHUNK_SIZE)) {
              batch.update(doc(db, 'orders', ord.id), { status, updatedAt: now });
            }
            await batch.commit();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'orders/batch-status');
        }
      }

      await appendAudit(
        'BATCH_UPDATE_STATUS',
        'Order',
        'batch',
        `Updated ${targetOrders.length} order(s) to status "${status}"`,
      );
      showToast(`${t.orders.batchUpdatedSuccess} (${targetOrders.length})`);
      return targetOrders.length;
    },
    [appendAudit, isDemoMode, orders, permissions.isAdmin, showToast, t.orders.batchUpdatedSuccess],
  );

  const batchCloseOrders = useCallback(
    async (orderIds: string[], closed: boolean): Promise<number> => {
      const targetOrders = orders.filter(
        (o) =>
          orderIds.includes(o.id) &&
          (closed ? !o.isClosed : Boolean(o.isClosed) && permissions.isAdmin),
      );
      if (targetOrders.length === 0) return 0;
      const now = new Date().toISOString();
      const actor = userProfile?.displayName || userProfile?.email || 'Admin';
      const uid = userProfile?.uid || 'demo-admin';
      const patch = {
        isClosed: closed,
        closedAt: closed ? now : '',
        closedBy: closed ? actor : '',
        updatedAt: now,
      };
      const idSet = new Set(targetOrders.map((o) => o.id));

      const newPayments: CustomerPayment[] = [];
      if (closed && permissions.canManagePayments) {
        let nextSeq = customerPayments.length + 1;
        for (const ord of targetOrders) {
          const pay = createSettlementPaymentForOrder(
            ord,
            [...customerPayments, ...newPayments],
            nextSeq,
            uid,
            now,
            'ABA',
            'Chốt đơn - Đã thanh toán',
          );
          if (pay) {
            newPayments.push(pay);
            nextSeq += 1;
          }
        }
      }

      if (isDemoMode) {
        setOrders((prev) => prev.map((o) => (idSet.has(o.id) ? { ...o, ...patch } : o)));
        if (newPayments.length > 0) {
          setCustomerPayments((prev) => [...newPayments, ...prev]);
        }
      } else {
        try {
          type BatchOp =
            | { kind: 'updateOrder'; id: string; data: Record<string, unknown> }
            | { kind: 'setPayment'; id: string; data: Record<string, unknown> };

          const ops: BatchOp[] = [];
          for (const ord of targetOrders) {
            ops.push({ kind: 'updateOrder', id: ord.id, data: patch });
          }
          for (const pay of newPayments) {
            const { id: payId, ...payRest } = pay;
            ops.push({ kind: 'setPayment', id: payId, data: payRest });
          }

          const CHUNK_SIZE = 400;
          for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
            const batch = writeBatch(db);
            for (const op of ops.slice(i, i + CHUNK_SIZE)) {
              if (op.kind === 'updateOrder') {
                batch.update(doc(db, 'orders', op.id), op.data);
              } else {
                batch.set(doc(db, 'customerPayments', op.id), op.data);
              }
            }
            await batch.commit();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'orders/batch-close');
        }
      }

      await appendAudit(
        closed ? 'BATCH_CLOSE_ORDERS' : 'BATCH_REOPEN_ORDERS',
        'Order',
        'batch',
        `${closed ? 'Closed & Paid' : 'Reopened'} ${targetOrders.length} order(s) (${newPayments.length} payment(s) recorded)`,
      );
      showToast(
        `${closed ? t.orders.closedPaidLabel : t.orders.reopenedSuccess} (${targetOrders.length})`,
      );
      return targetOrders.length;
    },
    [
      appendAudit,
      customerPayments,
      isDemoMode,
      orders,
      permissions.canManagePayments,
      permissions.isAdmin,
      showToast,
      t.orders.closedPaidLabel,
      t.orders.reopenedSuccess,
      userProfile,
    ],
  );

  const settleRemainingOrdersAsPaid = useCallback(async (): Promise<SettleOrdersResult> => {
    const now = new Date().toISOString();
    const actor = userProfile?.displayName || userProfile?.email || 'Admin';
    const uid = userProfile?.uid || 'demo-admin';

    const plan = planSettleRemainingOrdersAsPaid({
      orders,
      customerPayments,
      actorName: actor,
      actorUid: uid,
      nowIso: now,
      paymentMethod: 'ABA',
      paymentNote: 'Chốt đơn - Đã thanh toán',
      reopenClosedKeptOrders: isDemoMode || permissions.isAdmin,
    });

    const allowedPayments = permissions.canManagePayments ? plan.paymentsToCreate : [];
    const allowedReopens = isDemoMode || permissions.isAdmin ? plan.ordersToReopenKept : [];

    if (
      plan.ordersToClose.length === 0 &&
      allowedPayments.length === 0 &&
      allowedReopens.length === 0
    ) {
      showToast(t.orders.allSettledBadge);
      return {
        closedCount: 0,
        paidCount: 0,
        reopenedKeptCount: 0,
        keptReturnedCount: plan.keptReturnedCount,
        keptPendingCount: plan.keptPendingCount,
        totalNewPaidUsd: 0,
      };
    }

    if (isDemoMode) {
      const applied = applySettlementPlan(orders, customerPayments, plan, actor, now);
      setOrders(applied.orders);
      setCustomerPayments(applied.customerPayments);
    } else {
      try {
        type SettleOp =
          | { kind: 'updateOrder'; id: string; data: Record<string, unknown> }
          | { kind: 'setPayment'; id: string; data: Record<string, unknown> };

        const ops: SettleOp[] = [];
        for (const ord of plan.ordersToClose) {
          ops.push({
            kind: 'updateOrder',
            id: ord.id,
            data: {
              isClosed: true,
              closedAt: now,
              closedBy: actor,
              updatedAt: now,
            },
          });
        }
        for (const ord of allowedReopens) {
          ops.push({
            kind: 'updateOrder',
            id: ord.id,
            data: {
              isClosed: false,
              closedAt: '',
              closedBy: '',
              updatedAt: now,
            },
          });
        }
        for (const pay of allowedPayments) {
          const { id: payId, ...payRest } = pay;
          ops.push({ kind: 'setPayment', id: payId, data: payRest });
        }

        const CHUNK_SIZE = 400;
        for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
          const batch = writeBatch(db);
          for (const op of ops.slice(i, i + CHUNK_SIZE)) {
            if (op.kind === 'updateOrder') {
              batch.update(doc(db, 'orders', op.id), op.data);
            } else {
              batch.set(doc(db, 'customerPayments', op.id), op.data);
            }
          }
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'orders/settle-paid');
      }
    }

    await appendAudit(
      'SETTLE_ORDERS_PAID',
      'Order',
      'batch',
      `Settled & closed ${plan.ordersToClose.length} order(s), recorded ${allowedPayments.length} payment(s) ($${plan.totalNewPaidUsd.toFixed(2)}); kept ${plan.keptReturnedCount} Returned & ${plan.keptPendingCount} Pending open`,
    );

    showToast(
      `${t.orders.settleAllDoneToast} (+${allowedPayments.length} · $${plan.totalNewPaidUsd.toFixed(2)})`,
    );

    return {
      closedCount: plan.ordersToClose.length,
      paidCount: allowedPayments.length,
      reopenedKeptCount: allowedReopens.length,
      keptReturnedCount: plan.keptReturnedCount,
      keptPendingCount: plan.keptPendingCount,
      totalNewPaidUsd: plan.totalNewPaidUsd,
    };
  }, [
    appendAudit,
    customerPayments,
    isDemoMode,
    orders,
    permissions.canManagePayments,
    permissions.isAdmin,
    showToast,
    t.orders.allSettledBadge,
    t.orders.settleAllDoneToast,
    userProfile,
  ]);

  const deleteOrder = useCallback(
    async (orderId: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      if (isDemoMode) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
      } else {
        try {
          await deleteDoc(doc(db, 'orders', orderId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
        }
      }
      await appendAudit(
        'DELETE_ORDER',
        'Order',
        orderId,
        `Deleted order #${target.no} (${target.trackingNumber})`,
      );
      showToast(`${t.orders.deletedSuccess} (#${target.no})`);
    },
    [appendAudit, isDemoMode, orders, showToast, t.orders.deletedSuccess],
  );

  const addCustomer = useCallback(
    async (fullName: string, phoneNumber: string, notes?: string): Promise<Customer> => {
      const existing = findMatchingCustomer(customers, fullName, phoneNumber);
      if (existing) {
        showToast(t.customers.duplicateCustomerInfo);
        return existing;
      }
      const created = await ensureCustomer(fullName, phoneNumber, notes);
      await appendAudit(
        'CREATE_CUSTOMER',
        'Customer',
        created.id,
        `Customer ${created.fullName} (${created.phoneNumber})`,
      );
      showToast(`${created.fullName} (${created.customerCode})`);
      return created;
    },
    [appendAudit, customers, ensureCustomer, showToast, t.customers.duplicateCustomerInfo],
  );

  const updateCustomer = useCallback(
    async (
      customerId: string,
      fullName: string,
      phoneNumber: string,
      notes?: string,
    ): Promise<number> => {
      const now = new Date().toISOString();
      const trimmedName = fullName.trim();
      const trimmedPhone = phoneNumber.trim();
      const existingCustomer = customers.find((c) => c.id === customerId);
      const oldNormPhone = existingCustomer ? normalizePhone(existingCustomer.phoneNumber) : '';

      const patch: Record<string, unknown> = {
        fullName: trimmedName,
        phoneNumber: trimmedPhone,
        updatedAt: now,
      };
      if (notes !== undefined) patch.notes = notes.trim();

      const linkedOrders = orders.filter(
        (o) =>
          o.customerId === customerId ||
          (oldNormPhone && normalizePhone(o.phoneNumber) === oldNormPhone),
      );

      if (isDemoMode) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === customerId ? ({ ...c, ...patch } as Customer) : c)),
        );
        const linkedIdSet = new Set(linkedOrders.map((o) => o.id));
        setOrders((prev) =>
          prev.map((o) =>
            linkedIdSet.has(o.id)
              ? {
                  ...o,
                  customerId,
                  customerName: trimmedName,
                  phoneNumber: trimmedPhone,
                  updatedAt: now,
                }
              : o,
          ),
        );
      } else {
        try {
          // Commit customer update + cascading order sync in safe batches (max 400 writes/batch)
          const CHUNK_SIZE = 400;
          const totalChunks = Math.max(1, Math.ceil(linkedOrders.length / CHUNK_SIZE));
          for (let i = 0; i < totalChunks; i++) {
            const batch = writeBatch(db);
            if (i === 0) {
              batch.update(doc(db, 'customers', customerId), patch);
            }
            const slice = linkedOrders.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            for (const ord of slice) {
              batch.update(doc(db, 'orders', ord.id), {
                customerName: trimmedName,
                phoneNumber: trimmedPhone,
                updatedAt: now,
              });
            }
            await batch.commit();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `customers/${customerId}`);
        }
      }

      await appendAudit(
        'UPDATE_CUSTOMER',
        'Customer',
        customerId,
        `Updated customer "${trimmedName}" (${trimmedPhone}) — synced ${linkedOrders.length} linked order(s)`,
      );
      showToast(
        `${trimmedName} — ${t.orders.updatedSuccess} (${linkedOrders.length} ${t.orders.title.toLowerCase()})`,
      );
      return linkedOrders.length;
    },
    [appendAudit, customers, isDemoMode, orders, showToast, t.orders.title, t.orders.updatedSuccess],
  );

  const recordCustomerPayment = useCallback(
    async (input: RecordPaymentInput) => {
      const order = orders.find((o) => o.id === input.orderId);
      if (!order) return;
      const now = new Date().toISOString();
      const paymentId = createId('pay');
      const paymentCode = formatPaymentCode('PAY', customerPayments.length + 1);
      const payload: Omit<CustomerPayment, 'id'> = {
        paymentCode,
        orderId: order.id,
        orderCode: order.orderCode,
        customerId: order.customerId,
        customerName: order.customerName,
        paymentDate: input.paymentDate,
        amountUsd: roundUsd(input.amountUsd),
        paymentMethod: input.paymentMethod,
        ...(input.transactionRef?.trim() ? { transactionRef: input.transactionRef.trim() } : {}),
        ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
        createdBy: userProfile?.uid || 'demo-admin',
        createdAt: now,
      };

      if (isDemoMode) {
        setCustomerPayments((prev) => [{ id: paymentId, ...payload }, ...prev]);
      } else {
        try {
          await setDoc(doc(db, 'customerPayments', paymentId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `customerPayments/${paymentId}`);
        }
      }

      await appendAudit(
        'CUSTOMER_PAYMENT',
        'CustomerPayment',
        paymentId,
        `Recorded ${input.paymentMethod} $${payload.amountUsd.toFixed(2)} for ${order.orderCode}`,
      );
    },
    [appendAudit, customerPayments.length, isDemoMode, orders, userProfile],
  );

  const recordCompanyPayment = useCallback(
    async (input: RecordPaymentInput) => {
      const order = orders.find((o) => o.id === input.orderId);
      if (!order) return;
      const now = new Date().toISOString();
      const paymentId = createId('cmp');
      const paymentCode = formatPaymentCode('CMP', companyPayments.length + 1);
      const payload: Omit<CompanyPayment, 'id'> = {
        paymentCode,
        orderId: order.id,
        orderCode: order.orderCode,
        customerName: order.customerName,
        paymentDate: input.paymentDate,
        amountUsd: roundUsd(input.amountUsd),
        paymentMethod: input.paymentMethod,
        ...(input.transactionRef?.trim() ? { transactionRef: input.transactionRef.trim() } : {}),
        ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
        createdBy: userProfile?.uid || 'demo-admin',
        createdAt: now,
      };

      if (isDemoMode) {
        setCompanyPayments((prev) => [{ id: paymentId, ...payload }, ...prev]);
      } else {
        try {
          await setDoc(doc(db, 'companyPayments', paymentId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `companyPayments/${paymentId}`);
        }
      }

      await appendAudit(
        'COMPANY_PAYMENT',
        'CompanyPayment',
        paymentId,
        `Paid company ${input.paymentMethod} $${payload.amountUsd.toFixed(2)} for ${order.orderCode}`,
      );
    },
    [appendAudit, companyPayments.length, isDemoMode, orders, userProfile],
  );

  const commitImportBatch = useCallback(
    async (
      fileName: string,
      items: ImportReviewItem[],
      totalRowsRead: number,
      duplicateCount: number,
      reviewCount: number,
    ): Promise<ImportBatch> => {
      const readyItems = items.filter((i) => i.classification === 'ready');
      const batchId = createId('batch');
      const now = new Date().toISOString();
      const uid = userProfile?.uid || 'demo-admin';

      const workingCustomers = [...customers];
      const newCustomers: Customer[] = [];
      const newOrders: Order[] = [];

      let nextFallbackNo = getNextOrderNo(orders, settings.nextOrderNo);

      for (const item of readyItems) {
        let matched = findMatchingCustomer(workingCustomers, item.customerName, item.phoneNumber);
        if (!matched) {
          const customerId = createId('cus');
          const customerCode = formatCustomerCode(workingCustomers.length + 1);
          matched = {
            id: customerId,
            customerCode,
            fullName: item.customerName.trim(),
            phoneNumber: item.phoneNumber.trim(),
            createdBy: uid,
            createdAt: now,
            updatedAt: now,
          };
          workingCustomers.push(matched);
          newCustomers.push(matched);
        }

        const seqNo = item.no && item.no >= 1 ? item.no : nextFallbackNo++;
        if (seqNo >= nextFallbackNo) {
          nextFallbackNo = seqNo + 1;
        }
        const orderId = createId('ord');
        const order: Order = {
          id: orderId,
          orderCode: formatOrderCode(seqNo),
          no: seqNo,
          date: item.date,
          customerId: matched.id,
          customerName: item.customerName,
          phoneNumber: item.phoneNumber,
          trackingNumber: item.trackingNumber,
          amountUsd: roundUsd(item.amountUsd ?? 0),
          status: (item.status || 'Pending') as OrderStatus,
          ...(item.notes ? { notes: item.notes } : {}),
          ...(item.paymentToCompany ? { paymentToCompany: item.paymentToCompany } : {}),
          ...(item.paymentToCompanyAmount > 0
            ? { paymentToCompanyAmount: roundUsd(item.paymentToCompanyAmount) }
            : {}),
          importBatchId: batchId,
          createdBy: uid,
          createdAt: now,
          updatedAt: now,
        };
        newOrders.push(order);
      }

      const totalAmountUsd = roundUsd(newOrders.reduce((s, o) => s + o.amountUsd, 0));
      const batchRecord: ImportBatch = {
        id: batchId,
        fileName,
        totalRowsRead,
        importedCount: newOrders.length,
        duplicateCount,
        reviewCount,
        totalAmountUsd,
        confirmedBy: uid,
        confirmedAt: now,
      };

      if (isDemoMode) {
        setCustomers((prev) => [...newCustomers, ...prev]);
        setOrders((prev) => [...newOrders, ...prev]);
        setImportBatches((prev) => [batchRecord, ...prev]);
        setSettings((prev) => ({ ...prev, nextOrderNo: nextFallbackNo, updatedAt: now }));
      } else {
        try {
          type WriteItem =
            | { col: 'customers'; id: string; data: Record<string, unknown> }
            | { col: 'orders'; id: string; data: Record<string, unknown> }
            | { col: 'importBatches'; id: string; data: Record<string, unknown> };

          const ops: WriteItem[] = [];
          for (const cus of newCustomers) {
            const { id, ...rest } = cus;
            ops.push({ col: 'customers', id, data: rest });
          }
          for (const ord of newOrders) {
            const { id, ...rest } = ord;
            ops.push({ col: 'orders', id, data: rest });
          }
          const { id: bId, ...batchRest } = batchRecord;
          ops.push({ col: 'importBatches', id: bId, data: batchRest });

          const CHUNK_SIZE = 400;
          for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
            const batch = writeBatch(db);
            for (const op of ops.slice(i, i + CHUNK_SIZE)) {
              batch.set(doc(db, op.col, op.id), op.data);
            }
            await batch.commit();
          }

          if (permissions.isAdmin) {
            await setDoc(
              doc(db, 'settings', 'branch'),
              {
                branchName: settings.branchName,
                subtitle: settings.subtitle,
                currency: 'USD',
                nextOrderNo: nextFallbackNo,
                ...(typeof settings.defaultPricePerKg === 'number'
                  ? { defaultPricePerKg: settings.defaultPricePerKg }
                  : {}),
                updatedBy: uid,
                updatedAt: now,
              },
              { merge: true },
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `importBatches/${batchId}`);
        }
      }

      await appendAudit(
        'IMPORT_FILE_BATCH',
        'ImportBatch',
        batchId,
        `Imported ${newOrders.length} orders from ${fileName} ($${totalAmountUsd.toFixed(2)})`,
      );
      showToast(`${t.importData.importSuccess} (+${newOrders.length} · $${totalAmountUsd.toFixed(2)})`);

      return batchRecord;
    },
    [
      appendAudit,
      customers,
      isDemoMode,
      orders,
      permissions.isAdmin,
      settings.branchName,
      settings.defaultPricePerKg,
      settings.nextOrderNo,
      settings.subtitle,
      showToast,
      t.importData.importSuccess,
      userProfile,
    ],
  );

  const syncOfficialTrackerOrders = useCallback(async (): Promise<number> => {
    const missingRows = findMissingOfficialRows(orders, OFFICIAL_TRACKER_53_ROWS);
    if (missingRows.length === 0) {
      return 0;
    }

    const batchId = createId('batch');
    const now = new Date().toISOString();
    const uid = userProfile?.uid || 'demo-admin';

    const workingCustomers = [...customers];
    const newCustomers: Customer[] = [];
    const newOrders: Order[] = [];

    for (const row of missingRows) {
      let matched = findMatchingCustomer(workingCustomers, row.customerName, row.phoneNumber);
      if (!matched) {
        const customerId = createId('cus');
        const customerCode = formatCustomerCode(workingCustomers.length + 1);
        matched = {
          id: customerId,
          customerCode,
          fullName: row.customerName.trim(),
          phoneNumber: row.phoneNumber.trim(),
          createdBy: uid,
          createdAt: now,
          updatedAt: now,
        };
        workingCustomers.push(matched);
        newCustomers.push(matched);
      }

      const orderId = createId('ord');
      const order: Order = {
        id: orderId,
        orderCode: formatOrderCode(row.no),
        no: row.no,
        date: row.date,
        customerId: matched.id,
        customerName: row.customerName,
        phoneNumber: row.phoneNumber,
        trackingNumber: row.trackingNumber,
        amountUsd: roundUsd(row.amountUsd),
        status: row.status,
        ...(row.notes ? { notes: row.notes } : {}),
        ...(row.warehouseNote ? { warehouseNote: row.warehouseNote } : {}),
        ...(row.returnReason ? { returnReason: row.returnReason } : {}),
        ...(row.isClosed
          ? {
              isClosed: true,
              closedAt: now,
              closedBy: userProfile?.displayName || userProfile?.email || 'Admin',
            }
          : {}),
        ...(typeof row.weightKg === 'number' && row.weightKg > 0 ? { weightKg: roundUsd(row.weightKg) } : {}),
        ...(typeof row.pricePerKg === 'number' && row.pricePerKg > 0
          ? { pricePerKg: roundUsd(row.pricePerKg) }
          : {}),
        ...(typeof row.shippingFee === 'number' && row.shippingFee > 0
          ? { shippingFee: roundUsd(row.shippingFee) }
          : {}),
        importBatchId: batchId,
        createdBy: uid,
        createdAt: now,
        updatedAt: now,
      };
      newOrders.push(order);
    }

    const totalAmountUsd = roundUsd(newOrders.reduce((s, o) => s + o.amountUsd, 0));
    const maxSeqAfter = Math.max(
      getNextOrderNo(orders, settings.nextOrderNo) - 1,
      ...newOrders.map((o) => o.no),
    );
    const nextSeqAfter = maxSeqAfter + 1;

    const batchRecord: ImportBatch = {
      id: batchId,
      fileName: 'KX_Express.xlsx_-_Delivery_Tracker_53_Rows.pdf',
      totalRowsRead: OFFICIAL_TRACKER_53_ROWS.length,
      importedCount: newOrders.length,
      duplicateCount: OFFICIAL_TRACKER_53_ROWS.length - newOrders.length,
      reviewCount: 0,
      totalAmountUsd,
      confirmedBy: uid,
      confirmedAt: now,
    };

    if (isDemoMode) {
      setCustomers((prev) => [...newCustomers, ...prev]);
      setOrders((prev) => [...newOrders, ...prev]);
      setImportBatches((prev) => [batchRecord, ...prev]);
      setSettings((prev) => ({ ...prev, nextOrderNo: nextSeqAfter, updatedAt: now }));
    } else {
      try {
        type WriteItem =
          | { col: 'customers'; id: string; data: Record<string, unknown> }
          | { col: 'orders'; id: string; data: Record<string, unknown> }
          | { col: 'importBatches'; id: string; data: Record<string, unknown> };

        const ops: WriteItem[] = [];
        for (const cus of newCustomers) {
          const { id, ...rest } = cus;
          ops.push({ col: 'customers', id, data: rest });
        }
        for (const ord of newOrders) {
          const { id, ...rest } = ord;
          ops.push({ col: 'orders', id, data: rest });
        }
        const { id: bId, ...batchRest } = batchRecord;
        ops.push({ col: 'importBatches', id: bId, data: batchRest });

        const CHUNK_SIZE = 400;
        for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
          const batch = writeBatch(db);
          for (const op of ops.slice(i, i + CHUNK_SIZE)) {
            batch.set(doc(db, op.col, op.id), op.data);
          }
          await batch.commit();
        }

        if (permissions.isAdmin) {
          await setDoc(
            doc(db, 'settings', 'branch'),
            {
              branchName: settings.branchName,
              subtitle: settings.subtitle,
              currency: 'USD',
              nextOrderNo: nextSeqAfter,
              ...(typeof settings.defaultPricePerKg === 'number'
                ? { defaultPricePerKg: settings.defaultPricePerKg }
                : {}),
              updatedBy: uid,
              updatedAt: now,
            },
            { merge: true },
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `importBatches/${batchId}`);
      }
    }

    await appendAudit(
      'SYNC_OFFICIAL_TRACKER',
      'ImportBatch',
      batchId,
      `Synced ${newOrders.length} official orders from KX_Express.xlsx ($${totalAmountUsd.toFixed(2)})`,
    );
    showToast(`${t.orders.syncOfficialSuccess} (+${newOrders.length})`);
    return newOrders.length;
  }, [
    appendAudit,
    customers,
    isDemoMode,
    orders,
    permissions.isAdmin,
    settings.branchName,
    settings.defaultPricePerKg,
    settings.nextOrderNo,
    settings.subtitle,
    showToast,
    t.orders.syncOfficialSuccess,
    userProfile,
  ]);

  const updateBranchSettings = useCallback(
    async (branchName: string, subtitle: string, defaultPricePerKg?: number) => {
      const now = new Date().toISOString();
      const cleanRate =
        typeof defaultPricePerKg === 'number' &&
        Number.isFinite(defaultPricePerKg) &&
        defaultPricePerKg >= 0
          ? roundUsd(defaultPricePerKg)
          : settings.defaultPricePerKg;
      const payload: Omit<BranchSettings, 'id'> = {
        branchName: branchName.trim(),
        subtitle: subtitle.trim(),
        currency: 'USD',
        nextOrderNo,
        ...(typeof cleanRate === 'number' ? { defaultPricePerKg: cleanRate } : {}),
        updatedBy: userProfile?.uid || 'demo-admin',
        updatedAt: now,
      };
      if (isDemoMode) {
        setSettings({ id: 'branch', ...payload });
      } else {
        try {
          await setDoc(doc(db, 'settings', 'branch'), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'settings/branch');
        }
      }
      await appendAudit(
        'UPDATE_SETTINGS',
        'BranchSettings',
        'branch',
        `Updated branch settings: ${branchName}${typeof cleanRate === 'number' ? ` ($${cleanRate.toFixed(2)}/kg)` : ''}`,
      );
      showToast(t.orders.updatedSuccess);
    },
    [appendAudit, isDemoMode, nextOrderNo, settings.defaultPricePerKg, showToast, t.orders.updatedSuccess, userProfile],
  );

  const updateUserRole = useCallback(
    async (uid: string, role: UserRole, active: boolean) => {
      const now = new Date().toISOString();
      if (isDemoMode) {
        setUsers((prev) =>
          prev.map((u) => (u.uid === uid ? { ...u, role, active, updatedAt: now } : u)),
        );
        return;
      }
      try {
        await updateDoc(doc(db, 'users', uid), { role, active, updatedAt: now });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
      await appendAudit('UPDATE_USER_ROLE', 'UserProfile', uid, `Assigned role ${role} (active=${active})`);
    },
    [appendAudit, isDemoMode],
  );

  const createRoleInvite = useCallback(
    async (email: string, role: UserRole) => {
      const now = new Date().toISOString();
      const normalizedEmail = email.trim().toLowerCase();
      const inviteId = createId('inv');
      const payload: Omit<RoleInvite, 'id'> = {
        email: normalizedEmail,
        role,
        invitedBy: userProfile?.uid || 'demo-admin',
        createdAt: now,
      };
      if (isDemoMode) {
        setRoleInvites((prev) => [{ id: inviteId, ...payload }, ...prev]);
        return;
      }
      try {
        await setDoc(doc(db, 'roleInvites', inviteId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `roleInvites/${inviteId}`);
      }
      await appendAudit('CREATE_ROLE_INVITE', 'RoleInvite', inviteId, `Pre-authorized ${normalizedEmail} as ${role}`);
    },
    [appendAudit, isDemoMode, userProfile],
  );

  const deleteRoleInvite = useCallback(
    async (inviteId: string) => {
      if (isDemoMode) {
        setRoleInvites((prev) => prev.filter((i) => i.id !== inviteId));
        return;
      }
      try {
        await deleteDoc(doc(db, 'roleInvites', inviteId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `roleInvites/${inviteId}`);
      }
    },
    [isDemoMode],
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        branch: settings.branchName,
        orders,
        customers,
        customerPayments,
        companyPayments,
        importBatches,
      },
      null,
      2,
    );
  }, [companyPayments, customerPayments, customers, importBatches, orders, settings.branchName]);

  const restoreBackupJson = useCallback(
    async (jsonText: string): Promise<number> => {
      const parsed = JSON.parse(jsonText) as {
        orders?: Order[];
        customers?: Customer[];
        customerPayments?: CustomerPayment[];
        companyPayments?: CompanyPayment[];
      };

      const restoredOrders = Array.isArray(parsed.orders) ? parsed.orders : [];
      const restoredCustomers = Array.isArray(parsed.customers) ? parsed.customers : [];
      const restoredCustPays = Array.isArray(parsed.customerPayments) ? parsed.customerPayments : [];
      const restoredCompPays = Array.isArray(parsed.companyPayments) ? parsed.companyPayments : [];

      if (isDemoMode) {
        setOrders(restoredOrders);
        setCustomers(restoredCustomers);
        setCustomerPayments(restoredCustPays);
        setCompanyPayments(restoredCompPays);
        await appendAudit(
          'RESTORE_BACKUP',
          'Database',
          'backup',
          `Restored ${restoredOrders.length} orders and ${restoredCustomers.length} customers`,
        );
        return restoredOrders.length;
      }

      try {
        const batch = writeBatch(db);
        for (const cus of restoredCustomers) {
          const { id, ...rest } = cus;
          batch.set(doc(db, 'customers', id), rest);
        }
        for (const ord of restoredOrders) {
          const { id, ...rest } = ord;
          batch.set(doc(db, 'orders', id), rest);
        }
        for (const cp of restoredCustPays) {
          const { id, ...rest } = cp;
          batch.set(doc(db, 'customerPayments', id), rest);
        }
        for (const cmp of restoredCompPays) {
          const { id, ...rest } = cmp;
          batch.set(doc(db, 'companyPayments', id), rest);
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'restore-backup');
      }

      await appendAudit(
        'RESTORE_BACKUP',
        'Database',
        'backup',
        `Restored ${restoredOrders.length} orders from backup`,
      );
      return restoredOrders.length;
    },
    [appendAudit, isDemoMode],
  );

  const unsyncedLocalOrders = useMemo(() => {
    void localSyncRevision;
    if (isDemoMode || !firebaseUser || !userProfile) return [];
    if (!hasPersistedWorkspace()) return [];
    const localData = loadPersistedWorkspace(SEED_WORKSPACE_DEFAULTS);
    return findUnsyncedLocalOrders(localData.orders, orders);
  }, [firebaseUser, isDemoMode, localSyncRevision, orders, userProfile]);

  const syncLocalRecordsToCloud = useCallback(async (): Promise<number> => {
    if (isDemoMode || !firebaseUser || !userProfile || !permissions.canCreateOrder) return 0;
    if (unsyncedLocalOrders.length === 0) return 0;

    const now = new Date().toISOString();
    const uid = userProfile.uid;
    const workingCustomers = [...customers];
    const newCustomers: Customer[] = [];
    const newOrders: Order[] = [];
    let nextSeq = getNextOrderNo(orders, settings.nextOrderNo);
    const usedNos = new Set(orders.map((o) => o.no));

    for (const localOrd of unsyncedLocalOrders) {
      let matched = findMatchingCustomer(workingCustomers, localOrd.customerName, localOrd.phoneNumber);
      if (!matched) {
        const customerId = createId('cus');
        const customerCode = formatCustomerCode(workingCustomers.length + 1);
        matched = {
          id: customerId,
          customerCode,
          fullName: localOrd.customerName.trim(),
          phoneNumber: localOrd.phoneNumber.trim(),
          createdBy: uid,
          createdAt: now,
          updatedAt: now,
        };
        workingCustomers.push(matched);
        newCustomers.push(matched);
      }

      const assignedNo = !usedNos.has(localOrd.no) && localOrd.no >= 1 ? localOrd.no : nextSeq++;
      usedNos.add(assignedNo);
      if (assignedNo >= nextSeq) nextSeq = assignedNo + 1;

      const orderId = createId('ord');
      newOrders.push({
        id: orderId,
        orderCode: formatOrderCode(assignedNo),
        no: assignedNo,
        date: localOrd.date,
        customerId: matched.id,
        customerName: localOrd.customerName.trim(),
        phoneNumber: localOrd.phoneNumber.trim(),
        trackingNumber: localOrd.trackingNumber.trim(),
        amountUsd: roundUsd(localOrd.amountUsd),
        status: localOrd.status,
        ...(localOrd.notes ? { notes: localOrd.notes } : {}),
        ...(localOrd.warehouseNote ? { warehouseNote: localOrd.warehouseNote } : {}),
        ...(localOrd.returnReason ? { returnReason: localOrd.returnReason } : {}),
        createdBy: uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      type WriteItem =
        | { col: 'customers'; id: string; data: Record<string, unknown> }
        | { col: 'orders'; id: string; data: Record<string, unknown> };
      const ops: WriteItem[] = [];
      for (const cus of newCustomers) {
        const { id, ...rest } = cus;
        ops.push({ col: 'customers', id, data: rest });
      }
      for (const ord of newOrders) {
        const { id, ...rest } = ord;
        ops.push({ col: 'orders', id, data: rest });
      }
      const CHUNK_SIZE = 400;
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        for (const op of ops.slice(i, i + CHUNK_SIZE)) {
          batch.set(doc(db, op.col, op.id), op.data);
        }
        await batch.commit();
      }
      if (permissions.isAdmin) {
        await setDoc(
          doc(db, 'settings', 'branch'),
          {
            branchName: settings.branchName,
            subtitle: settings.subtitle,
            currency: 'USD',
            nextOrderNo: nextSeq,
            ...(typeof settings.defaultPricePerKg === 'number'
              ? { defaultPricePerKg: settings.defaultPricePerKg }
              : {}),
            updatedBy: uid,
            updatedAt: now,
          },
          { merge: true },
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'orders/sync-local-to-cloud');
    }

    setLocalSyncRevision((r) => r + 1);
    await appendAudit(
      'SYNC_LOCAL_TO_CLOUD',
      'Order',
      'cloud-sync',
      `Synced ${newOrders.length} locally saved order(s) to Cloud Firestore`,
    );
    showToast(`Cloud Firestore synced (+${newOrders.length})`);
    return newOrders.length;
  }, [
    appendAudit,
    customers,
    firebaseUser,
    isDemoMode,
    orders,
    permissions.canCreateOrder,
    permissions.isAdmin,
    settings.branchName,
    settings.defaultPricePerKg,
    settings.nextOrderNo,
    settings.subtitle,
    showToast,
    unsyncedLocalOrders,
    userProfile,
  ]);

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    userProfile,
    isDemoMode,
    activeNav,
    setActiveNav,
    activeTrackerFolder,
    setActiveTrackerFolder,
    openTrackerFolder,
    lastSavedAt,
    unsyncedLocalCount: unsyncedLocalOrders.length,
    syncLocalRecordsToCloud,
    language,
    setLanguage,
    t,
    mobileMenuOpen,
    setMobileMenuOpen,
    errorBanner,
    clearError,
    toastMessage,
    showToast,
    clearToast,
    orders,
    customers,
    customerPayments,
    companyPayments,
    importBatches,
    auditLogs,
    settings,
    users,
    roleInvites,
    nextOrderNo,
    permissions,
    loginWithGoogle,
    enterDemoMode,
    logout,
    addOrder,
    updateOrder,
    updateOrderStatusQuick,
    toggleOrderClosed,
    batchUpdateOrdersStatus,
    batchCloseOrders,
    settleRemainingOrdersAsPaid,
    deleteOrder,
    addCustomer,
    updateCustomer,
    recordCustomerPayment,
    recordCompanyPayment,
    commitImportBatch,
    syncOfficialTrackerOrders,
    updateBranchSettings,
    updateUserRole,
    createRoleInvite,
    deleteRoleInvite,
    exportBackupJson,
    restoreBackupJson,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
