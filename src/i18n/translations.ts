import type { Language, OrderStatus, PaymentMethod, ReportDatePreset, UserRole } from '../types/logistics';

export interface Translations {
  appName: string;
  branchLocation: string;
  branchName: string;
  businessSubtitle: string;
  demoModeBanner: string;
  signInWithGoogle: string;
  exploreDemo: string;
  signOut: string;
  welcomeTitle: string;
  welcomeDesc: string;
  login: {
    portalTitle: string;
    portalSubtitle: string;
    slogan: string;
    routeLabel: string;
    feature1Title: string;
    feature1Desc: string;
    feature2Title: string;
    feature2Desc: string;
    feature3Title: string;
    feature3Desc: string;
    signInHeading: string;
    signInDesc: string;
    orDivider: string;
    securityNote: string;
    rolesSummary: string;
  };
  nav: {
    dashboard: string;
    addShipment: string;
    trackerFolders: string;
    orders: string;
    customerOrders: string;
    customers: string;
    reports: string;
    exportReports: string;
    exportShort: string;
    settings: string;
    tracking: string;
    payments: string;
    companyPayments: string;
    import: string;
    users: string;
  };
  navGroups: {
    trackerFolders: string;
    moreFolders: string;
    operations: string;
    financeReports: string;
    system: string;
  };
  months: {
    all: string;
    allYears: string;
    year: string;
    names: string[]; // 01..12
  };
  roles: Record<UserRole, string>;
  statuses: Record<OrderStatus, string>;
  paymentMethods: Record<PaymentMethod, string>;
  presets: Record<ReportDatePreset, string>;
  common: {
    search: string;
    add: string;
    edit: string;
    delete: string;
    save: string;
    cancel: string;
    confirm: string;
    close: string;
    viewDetails: string;
    actions: string;
    all: string;
    date: string;
    month: string;
    status: string;
    notes: string;
    amountUsd: string;
    customerName: string;
    phoneNumber: string;
    trackingNumber: string;
    orderId: string;
    no: string;
    createdAt: string;
    updatedAt: string;
    paymentToCompany: string;
    noData: string;
    loading: string;
    paid: string;
    unpaid: string;
    partial: string;
    remaining: string;
    exportExcel: string;
    exportPdf: string;
    exportCsv: string;
    printReport: string;
    previewExport: string;
    exportExcelFailed: string;
    exportPdfFailed: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    totalOrders: string;
    totalAmount: string;
    delivered: string;
    pending: string;
    returned: string;
    unpaid: string;
    paid: string;
    totalCustomers: string;
    ordersByDay: string;
    ordersByMonth: string;
    amountByMonth: string;
    statusRatio: string;
    revenueOverTime: string;
    companyPaymentStats: string;
    recentShipments: string;
    companyPaidLabel: string;
    customerPaidLabel: string;
    warehouseOpsTitle: string;
    inWarehouse: string;
    dispatched: string;
    returnedBack: string;
    closedOrders: string;
    openOrders: string;
  };
  orders: {
    title: string;
    addNew: string;
    editOrder: string;
    searchPlaceholder: string;
    filterByDate: string;
    filterByMonth: string;
    filterByStatus: string;
    clearFilters: string;
    duplicateTrackingWarn: string;
    customerSuggestFound: string;
    nextSeqHint: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    paymentIndependenceNote: string;
    deliveryVsPayment: string;
    saveOrder: string;
    weightKg: string;
    pricePerKg: string;
    shippingFee: string;
    applyCalculatedFee: string;
    weightOptionalHint: string;
    confirmEditTitle: string;
    confirmEditBody: string;
    savedSuccess: string;
    updatedSuccess: string;
    deletedSuccess: string;
    pageOf: string;
    showingRange: string;
    tabAll: string;
    tabInWarehouse: string;
    tabDispatched: string;
    tabReturned: string;
    tabClosed: string;
    tabOpen: string;
    viewFlat: string;
    viewByMonthYear: string;
    selectedSumTitle: string;
    selectedOrdersCount: string;
    sumAmount: string;
    sumPaid: string;
    sumRemaining: string;
    clearSelection: string;
    exportSelected: string;
    tableTotalRow: string;
    amountAdderTitle: string;
    amountAdderPlaceholder: string;
    applySum: string;
    amountAdderHint: string;
    actionHoldWarehouse: string;
    actionDispatch: string;
    actionReturn: string;
    actionCloseOrder: string;
    actionReopenOrder: string;
    closedLabel: string;
    openLabel: string;
    lockedHint: string;
    warehouseNoteLabel: string;
    warehouseNotePlaceholder: string;
    returnReasonLabel: string;
    returnReasonPlaceholder: string;
    batchClose: string;
    batchReopen: string;
    batchDispatch: string;
    batchWarehouse: string;
    batchReturn: string;
    closedSuccess: string;
    reopenedSuccess: string;
    batchUpdatedSuccess: string;
    yearLabel: string;
    closingColumn: string;
    quickEntryTitle: string;
    quickEntryAutoHint: string;
    quickAddBtn: string;
    amountSmartPlaceholder: string;
    advancedOptionsShow: string;
    advancedOptionsHide: string;
    syncOfficialBanner: string;
    syncOfficialBtn: string;
    syncOfficialSuccess: string;
    autoUpdatedToast: string;
    importExcelBtn: string;
    showAllOrders: string;
    rowsPerPage: string;
    sortNewest: string;
    sortOriginal: string;
    viewAllReset: string;
    closedPaidLabel: string;
    settleAllBtn: string;
    settleAllBanner: string;
    settleAllDoneToast: string;
    allSettledBadge: string;
    errNameDateRequired: string;
  };
  customers: {
    title: string;
    addCustomer: string;
    editCustomer: string;
    customerId: string;
    fullName: string;
    trackingNumbers: string;
    totalOrders: string;
    totalAmount: string;
    deliveredOrders: string;
    pendingOrders: string;
    returnedOrders: string;
    totalPaid: string;
    outstandingBalance: string;
    shipmentHistory: string;
    syncOrdersHint: string;
    duplicateCustomerInfo: string;
  };
  customerOrders: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    expandAll: string;
    collapseAll: string;
    exportCustomerOrders: string;
    ordersUnit: string;
    customersUnit: string;
    filterAll: string;
    filterHasPending: string;
    filterHasUnpaid: string;
    filterHasReturned: string;
    sortMostOrders: string;
    sortHighestAmount: string;
    sortLatest: string;
    sortNameAsc: string;
    customerSubtotal: string;
  };
  tracking: {
    title: string;
    subtitle: string;
    placeholder: string;
    searchBtn: string;
    matchedCount: string;
    notFoundTitle: string;
    currentStatus: string;
    quickStatusUpdate: string;
  };
  payments: {
    customerTitle: string;
    companyTitle: string;
    recordPayment: string;
    paymentId: string;
    paymentDate: string;
    method: string;
    transactionRef: string;
    selectOrder: string;
    totalOrderAmount: string;
    totalPaid: string;
    remainingBalance: string;
    unpaidAmount: string;
    independenceRule: string;
    paymentHistory: string;
  };
  reports: {
    title: string;
    subtitle: string;
    startDate: string;
    endDate: string;
    deliveredQty: string;
    deliveredAmt: string;
    pendingQty: string;
    pendingAmt: string;
    returnedQty: string;
    returnedAmt: string;
    totalShipmentAmt: string;
    totalCustPayments: string;
    totalCompPayments: string;
    outstandingBal: string;
    reportExportDate: string;
    reportSummary: string;
    monthlySummaryTitle: string;
    monthlySummarySubtitle: string;
    totalLabel: string;
    exportCenterTitle: string;
    exportCenterSubtitle: string;
    vectorPdfBadge: string;
    excelFormulaBadge: string;
  };
  importData: {
    title: string;
    subtitle: string;
    uploadPdf: string;
    uploadingHint: string;
    parsingPdf: string;
    loadSampleBtn: string;
    loadOfficialBtn: string;
    totalRowsRead: string;
    readyToImport: string;
    duplicatesDetected: string;
    needsReview: string;
    importTotalAmount: string;
    beforeAfterTitle: string;
    beforeImport: string;
    afterImport: string;
    orderCount: string;
    maxSequenceNo: string;
    confirmImportBtn: string;
    adminRequiredNote: string;
    importSuccess: string;
    historyTitle: string;
    classificationReady: string;
    classificationDuplicate: string;
    classificationReview: string;
    classificationExcluded: string;
    downloadTemplate: string;
    selectSheet: string;
    viewAllOrders: string;
    dropHint: string;
    noRowsFound: string;
  };
  settings: {
    title: string;
    branchConfig: string;
    nextOrderNoLabel: string;
    defaultPricePerKgLabel: string;
    defaultPricePerKgHint: string;
    backupTitle: string;
    backupDesc: string;
    downloadBackup: string;
    restoreTitle: string;
    restoreDesc: string;
    restoreBtn: string;
    auditLogTitle: string;
  };
  users: {
    title: string;
    subtitle: string;
    inviteEmail: string;
    assignRole: string;
    addInviteBtn: string;
    activeStatus: string;
    pendingInvites: string;
    rolePermissionsTitle: string;
    nameCol: string;
    emailCol: string;
    adminRoleDesc: string;
    managerRoleDesc: string;
    staffRoleDesc: string;
    viewerRoleDesc: string;
  };
  trackerFolders: {
    foldersAriaLabel: string;
    folderTotal: string;
    folderDelivered: string;
    folderPending: string;
    folderReturned: string;
    totalAmountRow: string;
    monthlySummaryBanner: string;
    monthlyDeliveredQty: string;
    monthlyDeliveredAmt: string;
    monthlyPendingQty: string;
    monthlyPendingAmt: string;
    monthlyReturnedQty: string;
    monthlyTotalRow: string;
    autoSavedLocal: string;
    cloudSynced: string;
    pendingStatusTip: string;
    quickCustomerEntryTitle: string;
    quickCustomerEntryHint: string;
    customerNameRequired: string;
    invalidAmount: string;
    savedNewCustomerToast: string;
    statusSavedToast: string;
    unsyncedCloudBanner: string;
    syncNowBtn: string;
    syncSuccessToast: string;
  };
  addShipment: {
    pageTitle: string;
    viewOrdersBtn: string;
    shipmentInfoTitle: string;
    shipmentStatusTitle: string;
    additionalInfoTitle: string;
    noLabel: string;
    dateLabel: string;
    customerNameLabel: string;
    customerPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    trackingLabel: string;
    trackingPlaceholder: string;
    amountLabel: string;
    statusLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    paymentToCompanyLabel: string;
    paymentToCompanyPlaceholder: string;
    paymentToCompanyHint: string;
    companyPaymentDateLabel: string;
    paymentMethodLabel: string;
    attachmentLabel: string;
    chooseFileBtn: string;
    noFileChosen: string;
    removeFileBtn: string;
    attachmentHint: string;
    attachmentInvalidType: string;
    attachmentTooLarge: string;
    cancelBtn: string;
    saveBtn: string;
    saveAndNewBtn: string;
    savedToast: string;
    savedBannerPrefix: string;
    errDateRequired: string;
    errCustomerRequired: string;
    errPhoneRequired: string;
    errTrackingRequired: string;
    errDuplicateTracking: string;
    errInvalidAmount: string;
    errInvalidCompanyPayment: string;
    pendingOrdersTooltip: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'KX EXPRESS',
    branchLocation: 'KRONG AREYKSAT BRANCH',
    branchName: 'KX EXPRESS – KRONG AREYKSAT BRANCH',
    businessSubtitle: 'CHINA SHIPMENT RECEIVING TO CAMPUCHEA',
    demoModeBanner: 'Auto-saved on this device · Sign in with Google to sync across devices on Cloud Firestore',
    signInWithGoogle: 'Sign in with Google',
    exploreDemo: 'Preview Workspace',
    signOut: 'Sign Out',
    welcomeTitle: 'Delivery Management System',
    welcomeDesc:
      'Operations hub for China-to-Cambodia cargo receiving, tracking, customer billing, and company settlement at Krong AreyKsat Branch.',
    login: {
      portalTitle: 'Branch Operations Portal',
      portalSubtitle: 'Krong AreyKsat Branch · China to Cambodia Logistics',
      slogan: 'GLOBAL · RELIABLE · FAST',
      routeLabel: 'China Receiving → Krong AreyKsat Hub',
      feature1Title: 'Warehouse, Dispatch & Closing Control',
      feature1Desc: 'Track parcels held in stock, dispatch to customers, handle returns, and lock finalized orders.',
      feature2Title: 'Month/Year Split & Live USD Summation',
      feature2Desc: 'Separate shipments cleanly by month and year with instant multi-order total calculators.',
      feature3Title: 'Official Excel & Khmer Vector PDF',
      feature3Desc: 'Export formula-driven workbooks and A4 landscape Khmer PDF reports with zero errors.',
      signInHeading: 'Sign in to KX Express',
      signInDesc: 'Use your authorized branch Google account to sync live orders and financial ledgers.',
      orDivider: 'or inspect workspace',
      securityNote: 'Protected by Firebase Authentication & Role-Based Cloud Firestore Security',
      rolesSummary: 'Roles: Admin · Manager · Staff · Viewer',
    },
    nav: {
      dashboard: 'Dashboard',
      addShipment: 'Add Shipment',
      trackerFolders: 'KX Tracker Folders',
      orders: 'Orders',
      customerOrders: 'Customer Orders',
      customers: 'Customers',
      reports: 'Reports',
      exportReports: 'Export Reports',
      exportShort: 'Export',
      settings: 'Settings',
      tracking: 'Tracking',
      payments: 'Payments',
      companyPayments: 'Company Payments',
      import: 'Import Excel / PDF',
      users: 'User Management',
    },
    navGroups: {
      trackerFolders: 'KX Order Folders',
      moreFolders: 'KX Folders & More',
      operations: 'Operations',
      financeReports: 'Finance & Reports',
      system: 'System',
    },
    months: {
      all: 'All Months',
      allYears: 'All Years',
      year: 'Year',
      names: [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ],
    },
    roles: {
      Admin: 'Admin',
      Manager: 'Manager',
      Staff: 'Staff',
      Viewer: 'Viewer',
    },
    statuses: {
      Pending: 'Pending',
      Arrived: 'Arrived',
      'Ready for Pickup': 'Ready for Pickup',
      Delivered: 'Delivered',
      Returned: 'Returned',
      Cancelled: 'Cancelled',
    },
    paymentMethods: {
      ABA: 'ABA',
      Cash: 'Cash',
      'Bank Transfer': 'Bank Transfer',
      Other: 'Other',
    },
    presets: {
      all_time: 'All Time',
      today: 'Today',
      this_week: 'This Week',
      this_month: 'This Month',
      last_month: 'Last Month',
      this_year: 'This Year',
      last_year: 'Last Year',
      custom: 'Custom Date Range',
    },
    common: {
      search: 'Search',
      add: 'Add',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save',
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      viewDetails: 'Details',
      actions: 'Actions',
      all: 'All',
      date: 'Date',
      month: 'Month',
      status: 'Status',
      notes: 'Notes',
      amountUsd: 'Amount ($)',
      customerName: 'Customer Name',
      phoneNumber: 'Phone Number',
      trackingNumber: 'Tracking Number',
      orderId: 'Order ID',
      no: 'No',
      createdAt: 'Created At',
      updatedAt: 'Updated At',
      paymentToCompany: 'Payment to Company',
      noData: 'No matching records found.',
      loading: 'Loading...',
      paid: 'Paid',
      unpaid: 'Unpaid',
      partial: 'Partial',
      remaining: 'Remaining',
      exportExcel: 'Export Excel',
      exportPdf: 'Export PDF',
      exportCsv: 'Export CSV',
      printReport: 'Print Report',
      previewExport: 'Preview & Export',
      exportExcelFailed: 'Excel export failed. Please try again.',
      exportPdfFailed: 'PDF export failed. Please try again.',
    },
    dashboard: {
      title: 'Operations Dashboard',
      subtitle: 'Live China-to-Cambodia shipment throughput, payment collection, and company settlement',
      totalOrders: 'Total Orders',
      totalAmount: 'Total Amount',
      delivered: 'Delivered',
      pending: 'Pending',
      returned: 'Returned',
      unpaid: 'Unpaid Balance',
      paid: 'Paid Collected',
      totalCustomers: 'Total Customers',
      ordersByDay: 'Orders by Day',
      ordersByMonth: 'Orders by Month',
      amountByMonth: 'Total Amount by Month (USD)',
      statusRatio: 'Delivered / Pending / Returned Ratio',
      revenueOverTime: 'Revenue & Collection Over Time',
      companyPaymentStats: 'Company Payment Settlement',
      recentShipments: 'Recent Shipments',
      companyPaidLabel: 'Company Paid',
      customerPaidLabel: 'Customer Paid',
      warehouseOpsTitle: 'Warehouse & Order Closing Summary',
      inWarehouse: 'In Warehouse',
      dispatched: 'Dispatched / Delivered',
      returnedBack: 'Returned Back',
      closedOrders: 'Closed / Finalized',
      openOrders: 'Open Orders',
    },
    orders: {
      title: 'Shipment Orders',
      addNew: 'Add New Shipment',
      editOrder: 'Edit Shipment',
      searchPlaceholder: 'Search by Tracking, Customer Name, or Phone...',
      filterByDate: 'Date',
      filterByMonth: 'Month',
      filterByStatus: 'Status',
      clearFilters: 'Clear Filters',
      duplicateTrackingWarn: 'Warning: This Tracking Number already exists in the system.',
      customerSuggestFound: 'Existing customer matched. Select to auto-fill:',
      nextSeqHint: 'Next sequential No (never re-numbers previous orders)',
      deleteConfirmTitle: 'Delete Shipment Order',
      deleteConfirmBody: 'Are you sure you want to permanently delete this shipment record? This action is logged.',
      paymentIndependenceNote: 'Delivery status does not auto-mark payment as Paid.',
      deliveryVsPayment: 'Delivery & Financial Breakdown',
      saveOrder: 'Save Order',
      weightKg: 'Weight (kg)',
      pricePerKg: 'Price / kg ($)',
      shippingFee: 'Shipping Fee ($)',
      applyCalculatedFee: 'Use Shipping Fee as Amount',
      weightOptionalHint: 'Optional — existing order amounts remain unchanged unless you apply.',
      confirmEditTitle: 'Confirm Order Update',
      confirmEditBody: 'Confirm saving changes to this order? Dashboard and Monthly Reports will recalculate automatically.',
      savedSuccess: 'Order saved and synced to database.',
      updatedSuccess: 'Order updated and reports recalculated.',
      deletedSuccess: 'Order deleted and totals updated.',
      pageOf: 'Page',
      showingRange: 'Showing',
      tabAll: 'All Orders',
      tabInWarehouse: 'In Warehouse',
      tabDispatched: 'Dispatched',
      tabReturned: 'Returned',
      tabClosed: 'Closed',
      tabOpen: 'Open',
      viewFlat: 'Table View',
      viewByMonthYear: 'Split by Month / Year',
      selectedSumTitle: 'Selected Amount Sum',
      selectedOrdersCount: 'Selected',
      sumAmount: 'Total Amount',
      sumPaid: 'Paid',
      sumRemaining: 'Remaining',
      clearSelection: 'Clear',
      exportSelected: 'Export Selected',
      tableTotalRow: 'Filtered Total',
      amountAdderTitle: 'Quick Amount Adder (Sum Multiple Parcels)',
      amountAdderPlaceholder: 'e.g. 1.80 + 3.60 + 4.50',
      applySum: 'Apply Sum',
      amountAdderHint: 'Add multiple parcel fees separated by +, space, or comma to auto-sum into Amount ($).',
      actionHoldWarehouse: 'Hold in Warehouse',
      actionDispatch: 'Dispatch / Deliver',
      actionReturn: 'Return Back',
      actionCloseOrder: 'Close Order',
      actionReopenOrder: 'Reopen Order',
      closedLabel: 'Closed',
      openLabel: 'Open',
      lockedHint: 'Order is closed/locked. Only Admin can reopen it for editing.',
      warehouseNoteLabel: 'Warehouse Location / Hold Note',
      warehouseNotePlaceholder: 'e.g. Shelf A2 · Holding for customer pickup',
      returnReasonLabel: 'Return Reason',
      returnReasonPlaceholder: 'e.g. Customer declined / Sent back to China hub',
      batchClose: 'Close Selected',
      batchReopen: 'Reopen',
      batchDispatch: 'Mark Dispatched',
      batchWarehouse: 'Hold in Warehouse',
      batchReturn: 'Mark Returned',
      closedSuccess: 'Order closed and locked.',
      reopenedSuccess: 'Order reopened for editing.',
      batchUpdatedSuccess: 'Selected orders updated successfully.',
      yearLabel: 'Year',
      closingColumn: 'Closing',
      quickEntryTitle: 'Quick Add Order',
      quickEntryAutoHint: 'Auto-updates table, totals & reports instantly',
      quickAddBtn: 'Add Order',
      amountSmartPlaceholder: 'Amount ($) or 1.8+3.6',
      advancedOptionsShow: 'More options (Weight, Warehouse, Notes, Company)',
      advancedOptionsHide: 'Hide advanced options',
      syncOfficialBanner: 'Official KX_Express.xlsx has missing orders ready to sync',
      syncOfficialBtn: 'Import Now',
      syncOfficialSuccess: 'Official orders imported & synced',
      autoUpdatedToast: 'Added & auto-updated all totals & reports',
      importExcelBtn: 'Import Excel',
      showAllOrders: 'All',
      rowsPerPage: 'Display',
      sortNewest: 'Newest First',
      sortOriginal: 'Original (#1→)',
      viewAllReset: 'View All Orders',
      closedPaidLabel: 'Closed · Paid',
      settleAllBtn: 'Close All (Paid)',
      settleAllBanner: 'Remaining delivered orders ready to close as Paid (Returned & Pending stay open)',
      settleAllDoneToast: 'Closed & marked remaining orders as Paid (Returned & Pending kept open)',
      allSettledBadge: 'Settled · Paid',
      errNameDateRequired: 'Customer Name and Date are required.',
    },
    customers: {
      title: 'Customer Management',
      addCustomer: 'Add Customer',
      editCustomer: 'Edit Customer',
      customerId: 'Customer ID',
      fullName: 'Customer Name',
      trackingNumbers: 'Tracking No.',
      totalOrders: 'Total Orders',
      totalAmount: 'Total Amount',
      deliveredOrders: 'Delivered',
      pendingOrders: 'Pending',
      returnedOrders: 'Returned',
      totalPaid: 'Total Paid',
      outstandingBalance: 'Outstanding Balance',
      shipmentHistory: 'Customer Shipment History',
      syncOrdersHint: 'Updating Customer Name or Phone automatically updates all linked shipment orders.',
      duplicateCustomerInfo: 'Customer already exists — matched existing record without duplicating.',
    },
    customerOrders: {
      title: 'All Orders by Customer',
      subtitle: 'View every customer with their complete order list, totals, and balance',
      searchPlaceholder: 'Search customer name, phone, or tracking...',
      expandAll: 'Expand All',
      collapseAll: 'Collapse',
      exportCustomerOrders: 'Export',
      ordersUnit: 'orders',
      customersUnit: 'customers',
      filterAll: 'All Customers',
      filterHasPending: 'Has Pending / Warehouse',
      filterHasUnpaid: 'Has Balance Due',
      filterHasReturned: 'Has Returned',
      sortMostOrders: 'Most Orders',
      sortHighestAmount: 'Highest Total ($)',
      sortLatest: 'Latest Order',
      sortNameAsc: 'Name A–Z',
      customerSubtotal: 'Customer Total',
    },
    tracking: {
      title: 'Tracking Search',
      subtitle: 'Look up one or multiple tracking numbers (separate by new line, comma, or space)',
      placeholder: 'Enter or paste tracking numbers...\nExample:\nYT883920112\nJT552019443',
      searchBtn: 'Search Tracking',
      matchedCount: 'Matched Shipments',
      notFoundTitle: 'Tracking Numbers Not Found',
      currentStatus: 'Current Status',
      quickStatusUpdate: 'Update Status',
    },
    payments: {
      customerTitle: 'Customer Payments',
      companyTitle: 'Company Payments',
      recordPayment: 'Record Payment',
      paymentId: 'Payment ID',
      paymentDate: 'Payment Date',
      method: 'Payment Method',
      transactionRef: 'Transaction Reference',
      selectOrder: 'Select Order',
      totalOrderAmount: 'Total Amount',
      totalPaid: 'Total Paid',
      remainingBalance: 'Remaining Balance',
      unpaidAmount: 'Unpaid Amount',
      independenceRule: 'Payments are tracked independently from delivery status (Delivered ≠ Paid). Multiple partial payments are supported.',
      paymentHistory: 'Payment Ledger',
    },
    reports: {
      title: 'Financial & Operations Reports',
      subtitle: 'Live database metrics across Monthly, Annual, and Custom intervals',
      startDate: 'Start Date',
      endDate: 'End Date',
      deliveredQty: 'Delivered Quantity',
      deliveredAmt: 'Delivered Amount',
      pendingQty: 'Pending Quantity',
      pendingAmt: 'Pending Amount',
      returnedQty: 'Returned Quantity',
      returnedAmt: 'Returned Amount',
      totalShipmentAmt: 'Total Shipment Amount',
      totalCustPayments: 'Total Customer Payments',
      totalCompPayments: 'Total Company Payments',
      outstandingBal: 'Outstanding Balance',
      reportExportDate: 'Report Export Date',
      reportSummary: 'Report Summary',
      monthlySummaryTitle: 'Monthly Summary Report',
      monthlySummarySubtitle: 'Auto-calculated by month from valid orders (Cancelled excluded, Returned separated)',
      totalLabel: 'TOTAL',
      exportCenterTitle: 'Export Reports (Excel & PDF)',
      exportCenterSubtitle: 'Export formatted KX Express Krong AreyKsat reports matching the official A4 Landscape template',
      vectorPdfBadge: 'True A4 Landscape Vector PDF · Khmer Unicode · Auto-Paginated Headers',
      excelFormulaBadge: 'Live Excel Formulas (.xlsx) · Editable · Zero #REF! Errors',
    },
    importData: {
      title: 'Import Orders from Excel & PDF',
      subtitle: 'Upload Excel (.xlsx, .xls, .csv) or PDF shipment files — automatically validates columns, blocks duplicates, and preserves all existing orders',
      uploadPdf: 'Select Excel or PDF File',
      uploadingHint: 'Supports KX Express Excel sheets (.xlsx, .xls, .csv) and PDF shipment trackers',
      parsingPdf: 'Reading file rows...',
      loadSampleBtn: 'Load Sample Batch',
      loadOfficialBtn: 'Load Official Tracker (53 Rows)',
      totalRowsRead: 'Total Rows Read',
      readyToImport: 'Ready to Import',
      duplicatesDetected: 'Duplicate Tracking',
      needsReview: 'Needs Review',
      importTotalAmount: 'Import Total (USD)',
      beforeAfterTitle: 'Before vs After Import Comparison',
      beforeImport: 'Before Import',
      afterImport: 'After Import',
      orderCount: 'Order Count',
      maxSequenceNo: 'Highest Sequence No',
      confirmImportBtn: 'Confirm & Commit Import',
      adminRequiredNote: 'Only an Administrator can finalize and commit imported rows.',
      importSuccess: 'Import committed successfully to database.',
      historyTitle: 'Confirmed Import History',
      classificationReady: 'Ready',
      classificationDuplicate: 'Duplicate',
      classificationReview: 'Needs Review',
      classificationExcluded: 'Excluded',
      downloadTemplate: 'Download Excel Template',
      selectSheet: 'Worksheet',
      viewAllOrders: 'View All Orders',
      dropHint: 'Drag & drop an Excel (.xlsx, .xls, .csv) or PDF file here, or click to select',
      noRowsFound: 'No valid shipment rows found in this file. Please check column headers (Date, Customer Name, Phone, Tracking, Amount, Status).',
    },
    settings: {
      title: 'Branch Settings & Backup',
      branchConfig: 'Branch Configuration',
      nextOrderNoLabel: 'Next Sequential Order No',
      defaultPricePerKgLabel: 'Default Price per kg ($)',
      defaultPricePerKgHint: 'Used to auto-calculate Shipping Fee = Weight × Price/kg on new orders without altering old orders.',
      backupTitle: 'Database Backup (JSON)',
      backupDesc: 'Export all orders, customers, payments, and import logs to a portable JSON archive.',
      downloadBackup: 'Download Full Backup',
      restoreTitle: 'Restore Database',
      restoreDesc: 'Restore or merge records from a verified KX Express JSON backup file (Admin only).',
      restoreBtn: 'Select Backup JSON',
      auditLogTitle: 'Edit & Activity Audit Log',
    },
    users: {
      title: 'User Management & RBAC',
      subtitle: 'Manage team access roles: Admin, Manager, Staff, and Viewer',
      inviteEmail: 'Team Member Email',
      assignRole: 'Assign Role',
      addInviteBtn: 'Pre-Authorize Role',
      activeStatus: 'Active',
      pendingInvites: 'Pre-Authorized Role Invites',
      rolePermissionsTitle: 'Role Access Matrix',
      nameCol: 'Name',
      emailCol: 'Email',
      adminRoleDesc: 'Full control: Orders, Customers, Payments, Import Confirmation, Backup/Restore, and User Management.',
      managerRoleDesc: 'Manage Orders, Customers, Customer/Company Payments, and Financial Reports.',
      staffRoleDesc: 'Add new shipments, update delivery statuses, and perform Tracking Search.',
      viewerRoleDesc: 'Read-only access across authorized branch dashboards and reports.',
    },
    trackerFolders: {
      foldersAriaLabel: 'Order Folders',
      folderTotal: 'Total Orders',
      folderDelivered: 'Delivered',
      folderPending: 'Pending',
      folderReturned: 'Returned',
      totalAmountRow: 'TOTAL AMOUNT',
      monthlySummaryBanner: 'MONTHLY SUMMARY REPORT',
      monthlyDeliveredQty: 'Delivered (Qty)',
      monthlyDeliveredAmt: 'Delivered ($)',
      monthlyPendingQty: 'Pending (Qty)',
      monthlyPendingAmt: 'Pending ($)',
      monthlyReturnedQty: 'Returned (Qty)',
      monthlyTotalRow: 'Total',
      autoSavedLocal: 'Auto-saved in system',
      cloudSynced: 'Cloud Firestore Synced',
      pendingStatusTip: 'Update row status directly: Delivered · Pending · Returned',
      quickCustomerEntryTitle: 'Add New Customer Order',
      quickCustomerEntryHint: 'Auto-saves immediately and keeps all data safe across updates',
      customerNameRequired: 'Please enter the customer name.',
      invalidAmount: 'Please enter a valid USD amount (e.g. 5.40 or 1.80 + 3.60).',
      savedNewCustomerToast: 'Saved to system',
      statusSavedToast: 'Status updated & saved',
      unsyncedCloudBanner: 'local order(s) saved on this device ready to sync to Cloud Firestore',
      syncNowBtn: 'Sync to Cloud',
      syncSuccessToast: 'Synced local orders to Cloud Firestore',
    },
    addShipment: {
      pageTitle: 'Add New Shipment',
      viewOrdersBtn: 'View Orders',
      shipmentInfoTitle: 'Shipment Information',
      shipmentStatusTitle: 'Shipment Status',
      additionalInfoTitle: 'Additional Information',
      noLabel: 'No.',
      dateLabel: 'Date',
      customerNameLabel: 'Customer Name',
      customerPlaceholder: 'Enter customer name',
      phoneLabel: 'Phone Number',
      phonePlaceholder: 'e.g. 0968687438',
      trackingLabel: 'Tracking Number',
      trackingPlaceholder: 'Enter or scan tracking number (e.g. YT7638541834646)',
      amountLabel: 'Amount (USD)',
      statusLabel: 'Status',
      notesLabel: 'Notes',
      notesPlaceholder: 'Parcel note, warehouse shelf, or pickup info...',
      paymentToCompanyLabel: 'Payment to Company (USD)',
      paymentToCompanyPlaceholder: '0.00 (optional)',
      paymentToCompanyHint: 'Leave empty if unpaid; entering an amount records a Company Payment automatically.',
      companyPaymentDateLabel: 'Company Payment Date',
      paymentMethodLabel: 'Payment Method',
      attachmentLabel: 'Attachment',
      chooseFileBtn: 'Choose File',
      noFileChosen: 'No file chosen',
      removeFileBtn: 'Remove attachment',
      attachmentHint: 'Supports PDF, JPG, PNG up to 10MB',
      attachmentInvalidType: 'Unsupported file format. Please upload PDF, JPG, or PNG.',
      attachmentTooLarge: 'File is larger than 10MB. Please choose a smaller file.',
      cancelBtn: 'Cancel',
      saveBtn: 'Save',
      saveAndNewBtn: 'Save & Add New',
      savedToast: 'Shipment saved',
      savedBannerPrefix: 'Saved order',
      errDateRequired: 'Please select a shipment date.',
      errCustomerRequired: 'Please enter the customer name.',
      errPhoneRequired: 'Please enter the customer phone number.',
      errTrackingRequired: 'Please enter a tracking number.',
      errDuplicateTracking: 'Duplicate tracking number already exists in the system',
      errInvalidAmount: 'Please enter a valid USD amount (e.g. 4.50 or 1.80 + 3.60).',
      errInvalidCompanyPayment: 'Please enter a valid company payment amount (USD).',
      pendingOrdersTooltip: 'Pending Shipments',
    },
  },
  vi: {
    appName: 'KX EXPRESS',
    branchLocation: 'CHI NHÁNH KRONG AREYKSAT',
    branchName: 'KX EXPRESS – CHI NHÁNH KRONG AREYKSAT',
    businessSubtitle: 'NHẬN HÀNG VẬN CHUYỂN TỪ TRUNG QUỐC VỀ CAMPUCHIA',
    demoModeBanner: 'Tự động lưu dữ liệu trong hệ thống (không mất khi cập nhật) · Đăng nhập Google để đồng bộ Cloud',
    signInWithGoogle: 'Đăng nhập bằng Google',
    exploreDemo: 'Xem trước hệ thống',
    signOut: 'Đăng xuất',
    welcomeTitle: 'Hệ Thống Quản Lý Vận Chuyển',
    welcomeDesc:
      'Phần mềm điều hành nhận hàng Trung Quốc về Campuchia, tra cứu vận đơn, thu tiền khách hàng và đối soát thanh toán công ty tại chi nhánh Krong AreyKsat.',
    login: {
      portalTitle: 'Cổng Điều Hành Chi Nhánh',
      portalSubtitle: 'Chi nhánh Krong AreyKsat · Vận chuyển Trung Quốc – Campuchia',
      slogan: 'GLOBAL · RELIABLE · FAST',
      routeLabel: 'Kho Trung Quốc → Chi nhánh Krong AreyKsat',
      feature1Title: 'Quản lý Kho, Xuất đơn, Gửi về & Chốt đơn',
      feature1Desc: 'Theo dõi hàng giữ trong kho, xuất giao khách, hàng gửi về và khóa chốt đơn hoàn tất.',
      feature2Title: 'Tách Tháng / Năm & Cộng Số Tiền Nhanh',
      feature2Desc: 'Phân tách danh sách đơn theo từng tháng năm rõ ràng cùng thanh cộng tổng tiền nhiều đơn.',
      feature3Title: 'Xuất Báo Cáo Excel & PDF Chuẩn KX Express',
      feature3Desc: 'Xuất file Excel công thức tự động và PDF A4 tiếng Khmer sắc nét không lỗi công thức.',
      signInHeading: 'Đăng nhập hệ thống KX Express',
      signInDesc: 'Sử dụng tài khoản Google được cấp quyền của chi nhánh để đồng bộ dữ liệu trực tuyến.',
      orDivider: 'hoặc dùng thử giao diện',
      securityNote: 'Bảo mật bằng Firebase Authentication & phân quyền Cloud Firestore RBAC',
      rolesSummary: 'Vai trò: Quản trị viên · Quản lý · Nhân viên · Chỉ xem',
    },
    nav: {
      dashboard: 'Bảng điều khiển',
      addShipment: 'Thêm đơn hàng',
      trackerFolders: 'Thư mục KX Tracker',
      orders: 'Đơn hàng',
      customerOrders: 'Đơn của khách',
      customers: 'Khách hàng',
      reports: 'Báo cáo',
      exportReports: 'Xuất báo cáo',
      exportShort: 'Xuất báo cáo',
      settings: 'Cài đặt',
      tracking: 'Tra cứu vận đơn',
      payments: 'Thanh toán',
      companyPayments: 'Thanh toán công ty',
      import: 'Nhập Excel / PDF',
      users: 'Quản lý người dùng',
    },
    navGroups: {
      trackerFolders: 'Thư mục đơn hàng',
      moreFolders: 'Thư mục KX & Mở rộng',
      operations: 'Vận hành',
      financeReports: 'Tài chính & Báo cáo',
      system: 'Hệ thống',
    },
    months: {
      all: 'Tất cả các tháng',
      allYears: 'Tất cả các năm',
      year: 'Năm',
      names: [
        'Tháng 1',
        'Tháng 2',
        'Tháng 3',
        'Tháng 4',
        'Tháng 5',
        'Tháng 6',
        'Tháng 7',
        'Tháng 8',
        'Tháng 9',
        'Tháng 10',
        'Tháng 11',
        'Tháng 12',
      ],
    },
    roles: {
      Admin: 'Quản trị viên',
      Manager: 'Quản lý',
      Staff: 'Nhân viên',
      Viewer: 'Chỉ xem',
    },
    statuses: {
      Pending: 'Đang chờ',
      Arrived: 'Đã đến kho',
      'Ready for Pickup': 'Chờ nhận hàng',
      Delivered: 'Đã giao',
      Returned: 'Trả hàng',
      Cancelled: 'Đã hủy',
    },
    paymentMethods: {
      ABA: 'ABA',
      Cash: 'Tiền mặt',
      'Bank Transfer': 'Chuyển khoản',
      Other: 'Khác',
    },
    presets: {
      all_time: 'Tất cả thời gian',
      today: 'Hôm nay',
      this_week: 'Tuần này',
      this_month: 'Tháng này',
      last_month: 'Tháng trước',
      this_year: 'Năm nay',
      last_year: 'Năm trước',
      custom: 'Tùy chọn ngày',
    },
    common: {
      search: 'Tìm kiếm',
      add: 'Thêm',
      edit: 'Sửa',
      delete: 'Xóa',
      save: 'Lưu',
      cancel: 'Hủy',
      confirm: 'Xác nhận',
      close: 'Đóng',
      viewDetails: 'Chi tiết',
      actions: 'Thao tác',
      all: 'Tất cả',
      date: 'Ngày',
      month: 'Tháng',
      status: 'Trạng thái',
      notes: 'Ghi chú',
      amountUsd: 'Số tiền ($)',
      customerName: 'Tên khách hàng',
      phoneNumber: 'Số điện thoại',
      trackingNumber: 'Mã vận đơn',
      orderId: 'Mã đơn hàng',
      no: 'STT',
      createdAt: 'Ngày tạo',
      updatedAt: 'Cập nhật',
      paymentToCompany: 'Thanh toán công ty',
      noData: 'Không có dữ liệu phù hợp.',
      loading: 'Đang tải...',
      paid: 'Đã thanh toán',
      unpaid: 'Chưa thanh toán',
      partial: 'Trả một phần',
      remaining: 'Còn nợ',
      exportExcel: 'Xuất Excel',
      exportPdf: 'Xuất PDF',
      exportCsv: 'Xuất CSV',
      printReport: 'In báo cáo',
      previewExport: 'Xem trước & Xuất file',
      exportExcelFailed: 'Xuất file Excel thất bại. Vui lòng thử lại.',
      exportPdfFailed: 'Xuất file PDF thất bại. Vui lòng thử lại.',
    },
    dashboard: {
      title: 'Tổng quan Vận hành',
      subtitle: 'Thống kê đơn hàng Trung Quốc – Campuchia, công nợ khách hàng và đối soát công ty theo thời gian thực',
      totalOrders: 'Tổng số đơn',
      totalAmount: 'Tổng tiền',
      delivered: 'Đã giao',
      pending: 'Đang chờ',
      returned: 'Hàng trả lại',
      unpaid: 'Chưa thanh toán',
      paid: 'Đã thanh toán',
      totalCustomers: 'Tổng khách hàng',
      ordersByDay: 'Đơn hàng theo ngày',
      ordersByMonth: 'Đơn hàng theo tháng',
      amountByMonth: 'Tổng tiền theo tháng (USD)',
      statusRatio: 'Tỷ lệ Đã giao / Đang chờ / Trả lại',
      revenueOverTime: 'Doanh thu & Tiền thu theo thời gian',
      companyPaymentStats: 'Thống kê thanh toán cho công ty',
      recentShipments: 'Đơn hàng gần đây',
      companyPaidLabel: 'Đã trả công ty',
      customerPaidLabel: 'Khách đã trả',
      warehouseOpsTitle: 'Trạng thái Kho hàng & Chốt đơn',
      inWarehouse: 'Giữ trong kho',
      dispatched: 'Đã xuất / Đã giao',
      returnedBack: 'Gửi về / Hoàn trả',
      closedOrders: 'Đã chốt đơn',
      openOrders: 'Chưa chốt',
    },
    orders: {
      title: 'Quản lý Đơn hàng',
      addNew: 'Thêm đơn mới',
      editOrder: 'Chỉnh sửa đơn hàng',
      searchPlaceholder: 'Tìm theo Tracking, Tên khách hàng, Số điện thoại...',
      filterByDate: 'Lọc theo ngày',
      filterByMonth: 'Lọc theo tháng',
      filterByStatus: 'Trạng thái',
      clearFilters: 'Xóa bộ lọc',
      duplicateTrackingWarn: 'Cảnh báo: Mã Tracking này đã tồn tại trong hệ thống.',
      customerSuggestFound: 'Gợi ý khách hàng đã có trong hệ thống:',
      nextSeqHint: 'Số thứ tự tiếp theo (không đánh lại số đơn cũ)',
      deleteConfirmTitle: 'Xóa đơn hàng',
      deleteConfirmBody: 'Bạn có chắc chắn muốn xóa đơn hàng này? Hành động này sẽ được ghi vào lịch sử chỉnh sửa.',
      paymentIndependenceNote: 'Trạng thái Đã giao không tự động đánh dấu là Đã thanh toán.',
      deliveryVsPayment: 'Chi tiết Giao nhận & Thanh toán',
      saveOrder: 'Lưu đơn hàng',
      weightKg: 'Trọng lượng (kg)',
      pricePerKg: 'Đơn giá / kg ($)',
      shippingFee: 'Phí vận chuyển ($)',
      applyCalculatedFee: 'Áp dụng làm số tiền đơn',
      weightOptionalHint: 'Tùy chọn — không thay đổi số tiền các đơn hàng cũ khi chưa xác nhận.',
      confirmEditTitle: 'Xác nhận cập nhật đơn hàng',
      confirmEditBody: 'Xác nhận lưu thay đổi cho đơn hàng này? Dashboard và báo cáo tháng sẽ tự động tính lại.',
      savedSuccess: 'Đã lưu đơn hàng và đồng bộ cơ sở dữ liệu.',
      updatedSuccess: 'Đã cập nhật đơn hàng và tính lại báo cáo.',
      deletedSuccess: 'Đã xóa đơn hàng và cập nhật tổng số liệu.',
      pageOf: 'Trang',
      showingRange: 'Hiển thị',
      tabAll: 'Tất cả đơn',
      tabInWarehouse: 'Giữ trong kho',
      tabDispatched: 'Đã xuất / Giao',
      tabReturned: 'Gửi về / Hoàn',
      tabClosed: 'Đã chốt',
      tabOpen: 'Chưa chốt',
      viewFlat: 'Bảng danh sách',
      viewByMonthYear: 'Tách Tháng / Năm',
      selectedSumTitle: 'Cộng tiền các đơn đã chọn',
      selectedOrdersCount: 'Đã chọn',
      sumAmount: 'Tổng tiền ($)',
      sumPaid: 'Đã thu ($)',
      sumRemaining: 'Còn nợ ($)',
      clearSelection: 'Bỏ chọn',
      exportSelected: 'Xuất đơn đã chọn',
      tableTotalRow: 'Tổng cộng danh sách lọc',
      amountAdderTitle: 'Máy tính cộng số tiền nhanh (Nhiều kiện hàng)',
      amountAdderPlaceholder: 'Ví dụ: 1.80 + 3.60 + 4.50',
      applySum: 'Áp dụng tổng',
      amountAdderHint: 'Nhập nhiều khoản tiền cách nhau bởi dấu +, dấu cách hoặc xuống dòng để cộng tổng nhanh.',
      actionHoldWarehouse: 'Giữ trong kho',
      actionDispatch: 'Xuất / Giao khách',
      actionReturn: 'Gửi về / Hoàn trả',
      actionCloseOrder: 'Chốt đơn',
      actionReopenOrder: 'Mở chốt đơn',
      closedLabel: 'Đã chốt',
      openLabel: 'Đang mở',
      lockedHint: 'Đơn đã chốt và khóa chỉnh sửa. Chỉ Quản trị viên mới có thể mở chốt.',
      warehouseNoteLabel: 'Vị trí kệ / Ghi chú giữ kho',
      warehouseNotePlaceholder: 'Ví dụ: Kệ A2 · Giữ trong kho chờ khách qua lấy',
      returnReasonLabel: 'Lý do gửi về / hoàn trả',
      returnReasonPlaceholder: 'Ví dụ: Khách hủy nhận / Gửi hoàn về kho tổng',
      batchClose: 'Chốt đơn đã chọn',
      batchReopen: 'Mở chốt',
      batchDispatch: 'Xuất / Đã giao',
      batchWarehouse: 'Giữ trong kho',
      batchReturn: 'Gửi về',
      closedSuccess: 'Đã chốt và khóa đơn hàng.',
      reopenedSuccess: 'Đã mở chốt đơn hàng.',
      batchUpdatedSuccess: 'Đã cập nhật hàng loạt các đơn đã chọn.',
      yearLabel: 'Năm',
      closingColumn: 'Chốt đơn',
      quickEntryTitle: 'Nhập nhanh đơn mới',
      quickEntryAutoHint: 'Tự động cập nhật bảng, tổng tiền và báo cáo ngay lập tức',
      quickAddBtn: 'Thêm đơn',
      amountSmartPlaceholder: 'Số tiền ($) hoặc 1.8+3.6',
      advancedOptionsShow: 'Tùy chọn nâng cao (Cân nặng, Kệ kho, Ghi chú, Công ty)',
      advancedOptionsHide: 'Thu gọn tùy chọn nâng cao',
      syncOfficialBanner: 'File số liệu KX_Express.xlsx có đơn chưa đồng bộ vào hệ thống',
      syncOfficialBtn: 'Nhập ngay',
      syncOfficialSuccess: 'Đã nhập và đồng bộ đơn từ file số liệu',
      autoUpdatedToast: 'Đã thêm đơn & tự động cập nhật tổng tiền, báo cáo',
      importExcelBtn: 'Nhập Excel',
      showAllOrders: 'Tất cả',
      rowsPerPage: 'Hiển thị',
      sortNewest: 'Mới nhất trước',
      sortOriginal: 'Thứ tự gốc (#1→)',
      viewAllReset: 'Xem tất cả đơn',
      closedPaidLabel: 'Đã chốt · Đã thanh toán',
      settleAllBtn: 'Chốt tất cả (Đã thanh toán)',
      settleAllBanner: 'Đơn đã giao chưa chốt/chưa thanh toán sẵn sàng chốt (giữ nguyên đơn Trả hàng & Đang chờ)',
      settleAllDoneToast: 'Đã chốt đơn & đánh dấu Đã thanh toán (giữ nguyên đơn Trả hàng và Đang chờ)',
      allSettledBadge: 'Đã chốt · Đã thanh toán',
      errNameDateRequired: 'Vui lòng nhập tên khách hàng và ngày nhận đơn.',
    },
    customers: {
      title: 'Quản lý Khách hàng',
      addCustomer: 'Thêm khách hàng',
      editCustomer: 'Sửa thông tin khách hàng',
      customerId: 'Mã khách hàng',
      fullName: 'Tên khách hàng',
      trackingNumbers: 'Mã Tracking',
      totalOrders: 'Tổng đơn',
      totalAmount: 'Tổng tiền',
      deliveredOrders: 'Đã giao',
      pendingOrders: 'Đang chờ',
      returnedOrders: 'Trả lại',
      totalPaid: 'Đã thanh toán',
      outstandingBalance: 'Còn nợ',
      shipmentHistory: 'Lịch sử vận chuyển của khách',
      syncOrdersHint: 'Khi sửa tên hoặc số điện thoại, tất cả đơn hàng liên quan sẽ được cập nhật đồng bộ.',
      duplicateCustomerInfo: 'Khách hàng đã tồn tại — sử dụng hồ sơ có sẵn, không tạo trùng.',
    },
    customerOrders: {
      title: 'Danh sách tất cả đơn của khách',
      subtitle: 'Xem đầy đủ tất cả đơn hàng, tổng tiền và công nợ gộp theo từng khách hàng',
      searchPlaceholder: 'Tìm tên khách, SĐT hoặc mã Tracking...',
      expandAll: 'Mở tất cả',
      collapseAll: 'Thu gọn',
      exportCustomerOrders: 'Xuất đơn',
      ordersUnit: 'đơn',
      customersUnit: 'khách',
      filterAll: 'Tất cả khách',
      filterHasPending: 'Còn đơn chờ / kho',
      filterHasUnpaid: 'Còn nợ',
      filterHasReturned: 'Có đơn hoàn',
      sortMostOrders: 'Nhiều đơn nhất',
      sortHighestAmount: 'Tổng tiền cao nhất',
      sortLatest: 'Đơn mới nhất',
      sortNameAsc: 'Tên A–Z',
      customerSubtotal: 'Tổng đơn của khách',
    },
    tracking: {
      title: 'Tìm kiếm & Quản lý Tracking',
      subtitle: 'Nhập một hoặc nhiều mã Tracking cùng lúc (phân cách bằng xuống dòng, dấu phẩy hoặc khoảng trắng)',
      placeholder: 'Nhập hoặc dán danh sách mã Tracking...\nVí dụ:\nYT883920112\nJT552019443',
      searchBtn: 'Tra cứu Tracking',
      matchedCount: 'Đơn hàng tìm thấy',
      notFoundTitle: 'Mã Tracking chưa có trong hệ thống',
      currentStatus: 'Trạng thái hiện tại',
      quickStatusUpdate: 'Cập nhật trạng thái',
    },
    payments: {
      customerTitle: 'Thanh toán Khách hàng',
      companyTitle: 'Thanh toán Công ty',
      recordPayment: 'Ghi nhận thanh toán',
      paymentId: 'Mã thanh toán',
      paymentDate: 'Ngày thanh toán',
      method: 'Phương thức',
      transactionRef: 'Mã giao dịch',
      selectOrder: 'Chọn đơn hàng',
      totalOrderAmount: 'Tổng tiền đơn',
      totalPaid: 'Đã thanh toán',
      remainingBalance: 'Số tiền còn lại',
      unpaidAmount: 'Chưa thanh toán',
      independenceRule: 'Trạng thái giao hàng và thanh toán được quản lý độc lập (Đã giao ≠ Đã trả tiền). Hỗ trợ thanh toán nhiều lần.',
      paymentHistory: 'Lịch sử giao dịch thanh toán',
    },
    reports: {
      title: 'Báo cáo Tháng & Năm',
      subtitle: 'Số liệu tính trực tiếp từ cơ sở dữ liệu theo ngày, tháng, năm hoặc khoảng thời gian tùy chọn',
      startDate: 'Từ ngày',
      endDate: 'Đến ngày',
      deliveredQty: 'Số đơn đã giao',
      deliveredAmt: 'Tiền đơn đã giao',
      pendingQty: 'Số đơn đang chờ',
      pendingAmt: 'Tiền đơn đang chờ',
      returnedQty: 'Số đơn trả lại',
      returnedAmt: 'Tiền đơn trả lại',
      totalShipmentAmt: 'Tổng tiền vận chuyển',
      totalCustPayments: 'Tổng tiền khách đã trả',
      totalCompPayments: 'Tổng tiền trả công ty',
      outstandingBal: 'Công nợ còn lại',
      reportExportDate: 'Ngày xuất báo cáo',
      reportSummary: 'Tổng kết báo cáo',
      monthlySummaryTitle: 'Báo cáo tổng hợp theo tháng',
      monthlySummarySubtitle: 'Tự động thống kê theo tháng từ các đơn hợp lệ (không tính đơn đã hủy, tách riêng hàng hoàn trả)',
      totalLabel: 'TỔNG CỘNG',
      exportCenterTitle: 'Xuất Báo Cáo (Excel & PDF)',
      exportCenterSubtitle: 'Xuất file Excel và PDF A4 nằm ngang theo đúng mẫu chuẩn KX Express – Krong AreyKsat',
      vectorPdfBadge: 'PDF Bảng dữ liệu thật A4 Nằm ngang · Font Khmer Unicode · Tự chia trang & lặp tiêu đề',
      excelFormulaBadge: 'Excel công thức tự động (.xlsx) · Tiếp tục nhập liệu · Không lỗi #REF!',
    },
    importData: {
      title: 'Nhập Dữ Liệu từ Excel & PDF',
      subtitle: 'Tải file Excel (.xlsx, .xls, .csv) hoặc PDF danh sách vận chuyển — tự nhận diện cột, chống trùng mã Tracking và giữ nguyên đơn cũ',
      uploadPdf: 'Chọn file Excel / PDF',
      uploadingHint: 'Hỗ trợ file Excel (.xlsx, .xls, .csv) chuẩn KX Express và file PDF danh sách đơn',
      parsingPdf: 'Đang đọc dữ liệu từ file...',
      loadSampleBtn: 'Nạp dữ liệu mẫu',
      loadOfficialBtn: 'Nạp bảng chính thức (53 đơn)',
      totalRowsRead: 'Tổng dòng đọc được',
      readyToImport: 'Hợp lệ sẵn sàng nhập',
      duplicatesDetected: 'Trùng mã Tracking',
      needsReview: 'Cần kiểm tra lại',
      importTotalAmount: 'Tổng tiền dữ liệu nhập',
      beforeAfterTitle: 'So sánh số liệu trước và sau khi nhập',
      beforeImport: 'Trước khi nhập',
      afterImport: 'Sau khi nhập',
      orderCount: 'Tổng số đơn',
      maxSequenceNo: 'Số thứ tự lớn nhất',
      confirmImportBtn: 'Xác nhận & Hoàn tất Import',
      adminRequiredNote: 'Chỉ Quản trị viên (Admin) mới có quyền xác nhận hoàn tất Import.',
      importSuccess: 'Đã nhập dữ liệu vào cơ sở dữ liệu thành công.',
      historyTitle: 'Lịch sử các lần Import đã xác nhận',
      classificationReady: 'Hợp lệ',
      classificationDuplicate: 'Trùng Tracking',
      classificationReview: 'Cần kiểm tra',
      classificationExcluded: 'Bỏ qua',
      downloadTemplate: 'Tải file mẫu Excel',
      selectSheet: 'Trang tính (Sheet)',
      viewAllOrders: 'Xem danh sách tất cả đơn',
      dropHint: 'Kéo thả file Excel (.xlsx, .xls, .csv) hoặc PDF vào đây, hoặc bấm chọn file',
      noRowsFound: 'Không tìm thấy dòng đơn hàng hợp lệ trong file. Vui lòng kiểm tra hàng tiêu đề (Ngày, Tên khách, SĐT, Tracking, Số tiền, Trạng thái).',
    },
    settings: {
      title: 'Cài đặt, Sao lưu & Nhật ký',
      branchConfig: 'Thông tin chi nhánh',
      nextOrderNoLabel: 'Số thứ tự đơn kế tiếp',
      defaultPricePerKgLabel: 'Đơn giá mặc định theo kg ($)',
      defaultPricePerKgHint: 'Dùng để tự tính Phí vận chuyển = Trọng lượng × Đơn giá/kg cho đơn mới mà không ảnh hưởng đơn cũ.',
      backupTitle: 'Sao lưu toàn bộ dữ liệu (JSON)',
      backupDesc: 'Tải về bản sao lưu đầy đủ gồm đơn hàng, khách hàng, thanh toán và lịch sử.',
      downloadBackup: 'Tải bản sao lưu',
      restoreTitle: 'Khôi phục dữ liệu',
      restoreDesc: 'Khôi phục dữ liệu từ file JSON sao lưu hợp lệ (chỉ dành cho Admin).',
      restoreBtn: 'Chọn file JSON khôi phục',
      auditLogTitle: 'Lịch sử chỉnh sửa hệ thống',
    },
    users: {
      title: 'Quản lý Người dùng & Phân quyền',
      subtitle: 'Cấp quyền truy cập theo vai trò: Admin, Manager, Staff, Viewer',
      inviteEmail: 'Email nhân sự',
      assignRole: 'Phân quyền',
      addInviteBtn: 'Cấp quyền trước',
      activeStatus: 'Đang hoạt động',
      pendingInvites: 'Danh sách Email đã phân quyền trước',
      rolePermissionsTitle: 'Bảng quyền hạn theo vai trò',
      nameCol: 'Họ tên',
      emailCol: 'Email',
      adminRoleDesc: 'Toàn quyền: Thêm/sửa/xóa đơn hàng, thanh toán, xác nhận nhập file, sao lưu và quản lý người dùng.',
      managerRoleDesc: 'Quản lý đơn hàng, khách hàng, thanh toán khách hàng/công ty và xem báo cáo tài chính.',
      staffRoleDesc: 'Tạo đơn mới, cập nhật trạng thái giao nhận và tra cứu mã vận đơn.',
      viewerRoleDesc: 'Chỉ xem báo cáo và danh sách đơn hàng theo quyền được cấp.',
    },
    trackerFolders: {
      foldersAriaLabel: 'Thư mục đơn hàng',
      folderTotal: 'Tổng số đơn hàng',
      folderDelivered: 'Đã giao hàng',
      folderPending: 'Đang chờ / Tồn kho',
      folderReturned: 'Hàng trả lại',
      totalAmountRow: 'TỔNG CỘNG TIỀN HÀNG',
      monthlySummaryBanner: 'BÁO CÁO TỔNG HỢP THEO THÁNG',
      monthlyDeliveredQty: 'Đã giao (SL)',
      monthlyDeliveredAmt: 'Đã giao ($)',
      monthlyPendingQty: 'Đang chờ (SL)',
      monthlyPendingAmt: 'Đang chờ ($)',
      monthlyReturnedQty: 'Trả hàng (SL)',
      monthlyTotalRow: 'Tổng cộng',
      autoSavedLocal: 'Đã tự lưu trong hệ thống',
      cloudSynced: 'Đã đồng bộ Cloud Firestore',
      pendingStatusTip: 'Đổi trạng thái trực tiếp trên dòng: Đã giao · Đang chờ · Trả hàng',
      quickCustomerEntryTitle: 'Nhập khách mới & lưu ngay vào hệ thống',
      quickCustomerEntryHint: 'Tự động lưu vĩnh viễn và giữ nguyên dữ liệu khi cập nhật ứng dụng',
      customerNameRequired: 'Vui lòng nhập tên khách hàng.',
      invalidAmount: 'Vui lòng nhập số tiền hợp lệ (ví dụ: 5.40 hoặc 1.80 + 3.60).',
      savedNewCustomerToast: 'Đã lưu khách mới vào hệ thống',
      statusSavedToast: 'Đã cập nhật & lưu trạng thái',
      unsyncedCloudBanner: 'đơn đã lưu trên máy sẵn sàng đồng bộ lên Cloud Firestore',
      syncNowBtn: 'Đồng bộ lên Cloud',
      syncSuccessToast: 'Đã đồng bộ đơn cục bộ lên Cloud Firestore',
    },
    addShipment: {
      pageTitle: 'Thêm đơn hàng mới',
      viewOrdersBtn: 'Xem đơn hàng',
      shipmentInfoTitle: 'Thông tin đơn hàng',
      shipmentStatusTitle: 'Trạng thái đơn hàng',
      additionalInfoTitle: 'Thông tin bổ sung',
      noLabel: 'Số thứ tự (No.)',
      dateLabel: 'Ngày',
      customerNameLabel: 'Tên khách hàng',
      customerPlaceholder: 'Nhập tên khách hàng',
      phoneLabel: 'Số điện thoại',
      phonePlaceholder: 'VD: 0968687438',
      trackingLabel: 'Mã vận đơn (Tracking)',
      trackingPlaceholder: 'Nhập hoặc quét mã Tracking (VD: YT7638541834646)',
      amountLabel: 'Số tiền (USD)',
      statusLabel: 'Trạng thái',
      notesLabel: 'Ghi chú',
      notesPlaceholder: 'Ghi chú kiện hàng, kệ kho hoặc thông tin giao nhận...',
      paymentToCompanyLabel: 'Thanh toán cho công ty (USD)',
      paymentToCompanyPlaceholder: '0.00 (tùy chọn)',
      paymentToCompanyHint: 'Bỏ trống nếu chưa trả; nhập số tiền sẽ tự ghi nhận vào Thanh toán công ty.',
      companyPaymentDateLabel: 'Ngày thanh toán công ty',
      paymentMethodLabel: 'Phương thức thanh toán',
      attachmentLabel: 'Tệp đính kèm',
      chooseFileBtn: 'Chọn tệp',
      noFileChosen: 'Chưa chọn tệp',
      removeFileBtn: 'Xóa tệp đính kèm',
      attachmentHint: 'Hỗ trợ PDF, JPG, PNG tối đa 10MB',
      attachmentInvalidType: 'Định dạng không hỗ trợ. Vui lòng chọn tệp PDF, JPG hoặc PNG.',
      attachmentTooLarge: 'Tệp vượt quá 10MB. Vui lòng chọn tệp nhỏ hơn.',
      cancelBtn: 'Hủy',
      saveBtn: 'Lưu',
      saveAndNewBtn: 'Lưu & Thêm mới',
      savedToast: 'Đã lưu đơn hàng',
      savedBannerPrefix: 'Đã lưu đơn',
      errDateRequired: 'Vui lòng chọn ngày nhận đơn.',
      errCustomerRequired: 'Vui lòng nhập tên khách hàng.',
      errPhoneRequired: 'Vui lòng nhập số điện thoại khách hàng.',
      errTrackingRequired: 'Vui lòng nhập mã vận đơn (Tracking Number).',
      errDuplicateTracking: 'Mã vận đơn đã tồn tại trong hệ thống, không thể nhập trùng',
      errInvalidAmount: 'Vui lòng nhập số tiền USD hợp lệ (VD: 4.50 hoặc 1.80 + 3.60).',
      errInvalidCompanyPayment: 'Vui lòng nhập số tiền thanh toán công ty hợp lệ (USD).',
      pendingOrdersTooltip: 'Đơn đang chờ / tồn kho',
    },
  },
  km: {
    appName: 'KX EXPRESS',
    branchLocation: 'សាខាក្រុងអរិយក្សត្រ',
    branchName: 'KX EXPRESS – សាខាក្រុងអរិយក្សត្រ',
    businessSubtitle: 'សេវាទទួលដឹកជញ្ជូនទំនិញពីចិនមកកម្ពុជា',
    demoModeBanner: 'រក្សាទុកស្វ័យប្រវត្តិក្នុងប្រព័ន្ធ (មិនបាត់ទិន្នន័យពេលអាប់ដេត) · ចូល Google ដើម្បីធ្វើសមកាលកម្ម Cloud',
    signInWithGoogle: 'ចូលប្រើដោយប្រើ Google',
    exploreDemo: 'សាកល្បងប្រព័ន្ធ',
    signOut: 'ចាកចេញ',
    welcomeTitle: 'ប្រព័ន្ធគ្រប់គ្រងការដឹកជញ្ជូន',
    welcomeDesc:
      'កម្មវិធីគ្រប់គ្រងទំនិញពីប្រទេសចិនមកកម្ពុជា តាមដានលេខកូដដឹកជញ្ជូន ការទូទាត់អតិថិជន និងការទូទាត់ក្រុមហ៊ុន សម្រាប់សាខាក្រុងអរិយក្សត្រ។',
    login: {
      portalTitle: 'ច្រកចូលប្រតិបត្តិការសាខា',
      portalSubtitle: 'សាខាក្រុងអរិយក្សត្រ · ដឹកជញ្ជូនទំនិញពីចិនមកកម្ពុជា',
      slogan: 'GLOBAL · RELIABLE · FAST',
      routeLabel: 'ឃ្លាំងចិន → សាខាក្រុងអរិយក្សត្រ',
      feature1Title: 'គ្រប់គ្រងឃ្លាំង ចេញទំនិញ ផ្ញើត្រឡប់ និងបិទបញ្ជី',
      feature1Desc: 'តាមដានទំនិញរក្សាទុកក្នុងឃ្លាំង ទំនិញបានចេញ ទំនិញត្រឡប់ និងបិទចាក់សោការបញ្ជាទិញ។',
      feature2Title: 'បំបែកខែ/ឆ្នាំ និងបូកសរុបទឹកប្រាក់ស្វ័យប្រវត្តិ',
      feature2Desc: 'បំបែកការបញ្ជាទិញតាមខែនិងឆ្នាំយ៉ាងច្បាស់លាស់ ជាមួយឧបករណ៍បូកសរុបទឹកប្រាក់ភ្លាមៗ។',
      feature3Title: 'នាំចេញ Excel និង PDF ស្តង់ដារ KX Express',
      feature3Desc: 'នាំចេញឯកសារ Excel មានរូបមន្តស្វ័យប្រវត្តិ និង PDF A4 ភាសាខ្មែរត្រឹមត្រូវ។',
      signInHeading: 'ចូលប្រើប្រាស់ប្រព័ន្ធ KX Express',
      signInDesc: 'ប្រើគណនី Google របស់សាខាដែលបានអនុញ្ញាត ដើម្បីធ្វើសមកាលកម្មទិន្នន័យផ្ទាល់។',
      orDivider: 'ឬមើលប្រព័ន្ធសាកល្បង',
      securityNote: 'ការពារដោយ Firebase Authentication និង Cloud Firestore RBAC',
      rolesSummary: 'តួនាទី៖ អ្នកគ្រប់គ្រងជាន់ខ្ពស់ · អ្នកគ្រប់គ្រង · បុគ្គលិក · អ្នកមើល',
    },
    nav: {
      dashboard: 'ទំព័រដើម',
      addShipment: 'បញ្ចូលបញ្ញើថ្មី',
      trackerFolders: 'ថតឯកសារ KX Tracker',
      orders: 'បញ្ជីការបញ្ជាទិញ',
      customerOrders: 'ការបញ្ជាទិញតាមអតិថិជន',
      customers: 'អតិថិជន',
      reports: 'របាយការណ៍',
      exportReports: 'នាំចេញរបាយការណ៍',
      exportShort: 'នាំចេញឯកសារ',
      settings: 'ការកំណត់',
      tracking: 'ស្វែងរកលេខបញ្ញើ',
      payments: 'ការទូទាត់',
      companyPayments: 'ការទូទាត់ក្រុមហ៊ុន',
      import: 'នាំចូល Excel / PDF',
      users: 'គ្រប់គ្រងអ្នកប្រើប្រាស់',
    },
    navGroups: {
      trackerFolders: 'ថតឯកសារការបញ្ជាទិញ',
      moreFolders: 'ថតឯកសារ KX និងបន្ថែម',
      operations: 'ប្រតិបត្តិការ',
      financeReports: 'ហិរញ្ញវត្ថុ & របាយការណ៍',
      system: 'ប្រព័ន្ធ',
    },
    months: {
      all: 'គ្រប់ខែទាំងអស់',
      allYears: 'គ្រប់ឆ្នាំទាំងអស់',
      year: 'ឆ្នាំ',
      names: [
        'មករា',
        'កុម្ភៈ',
        'មីនា',
        'មេសា',
        'ឧសភា',
        'មិថុនា',
        'កក្កដា',
        'សីហា',
        'កញ្ញា',
        'តុលា',
        'វិច្ឆិកា',
        'ធ្នូ',
      ],
    },
    roles: {
      Admin: 'អ្នកគ្រប់គ្រងជាន់ខ្ពស់',
      Manager: 'អ្នកគ្រប់គ្រង',
      Staff: 'បុគ្គលិក',
      Viewer: 'អ្នកមើលតែប៉ុណ្ណោះ',
    },
    statuses: {
      Pending: 'កំពុងរង់ចាំ',
      Arrived: 'មកដល់ឃ្លាំង',
      'Ready for Pickup': 'រង់ចាំមកទទួល',
      Delivered: 'បានប្រគល់',
      Returned: 'បង្វិលសងវិញ',
      Cancelled: 'បានលុបចោល',
    },
    paymentMethods: {
      ABA: 'ABA',
      Cash: 'សាច់ប្រាក់',
      'Bank Transfer': 'ផ្ទេរប្រាក់តាមធនាគារ',
      Other: 'ផ្សេងៗ',
    },
    presets: {
      all_time: 'ពេលវេលាទាំងអស់',
      today: 'ថ្ងៃនេះ',
      this_week: 'សប្តាហ៍នេះ',
      this_month: 'ខែនេះ',
      last_month: 'ខែមុន',
      this_year: 'ឆ្នាំនេះ',
      last_year: 'ឆ្នាំមុន',
      custom: 'កំណត់កាលបរិច្ឆេទ',
    },
    common: {
      search: 'ស្វែងរក',
      add: 'បន្ថែម',
      edit: 'កែសម្រួល',
      delete: 'លុប',
      save: 'រក្សាទុក',
      cancel: 'បោះបង់',
      confirm: 'បញ្ជាក់',
      close: 'បិទ',
      viewDetails: 'ព័ត៌មានលម្អិត',
      actions: 'សកម្មភាព',
      all: 'ទាំងអស់',
      date: 'កាលបរិច្ឆេទ',
      month: 'ខែ',
      status: 'ស្ថានភាព',
      notes: 'កំណត់ចំណាំ',
      amountUsd: 'ចំនួនទឹកប្រាក់ ($)',
      customerName: 'ឈ្មោះអតិថិជន',
      phoneNumber: 'លេខទូរស័ព្ទ',
      trackingNumber: 'លេខកូដបញ្ញើ',
      orderId: 'លេខសម្គាល់ការបញ្ជាទិញ',
      no: 'លេខរៀង',
      createdAt: 'បានបង្កើតនៅ',
      updatedAt: 'បានធ្វើបច្ចុប្បន្នភាពនៅ',
      paymentToCompany: 'ការទូទាត់ទៅក្រុមហ៊ុន',
      noData: 'មិនមានទិន្នន័យត្រូវគ្នាទេ។',
      loading: 'កំពុងផ្ទុក...',
      paid: 'បានបង់ប្រាក់',
      unpaid: 'មិនទាន់បង់ប្រាក់',
      partial: 'បង់ប្រាក់មួយផ្នែក',
      remaining: 'នៅសល់',
      exportExcel: 'នាំចេញ Excel',
      exportPdf: 'នាំចេញ PDF',
      exportCsv: 'នាំចេញ CSV',
      printReport: 'បោះពុម្ពរបាយការណ៍',
      previewExport: 'មើលជាមុន និងនាំចេញ',
      exportExcelFailed: 'នាំចេញឯកសារ Excel មិនបានជោគជ័យ។ សូមព្យាយាមម្តងទៀត។',
      exportPdfFailed: 'នាំចេញឯកសារ PDF មិនបានជោគជ័យ។ សូមព្យាយាមម្តងទៀត។',
    },
    dashboard: {
      title: 'ផ្ទាំងគ្រប់គ្រងប្រតិបត្តិការ',
      subtitle: 'ស្ថិតិដឹកជញ្ជូនចិន-កម្ពុជា ការប្រមូលប្រាក់ពីអតិថិជន និងការទូទាត់ក្រុមហ៊ុនផ្ទាល់',
      totalOrders: 'សរុបការកុម្ម៉ង់',
      totalAmount: 'សរុបទឹកប្រាក់',
      delivered: 'បានប្រគល់',
      pending: 'កំពុងរង់ចាំ',
      returned: 'បង្វិលសងវិញ',
      unpaid: 'មិនទាន់បង់ប្រាក់',
      paid: 'បានបង់ប្រាក់',
      totalCustomers: 'អតិថិជនសរុប',
      ordersByDay: 'ការបញ្ជាទិញតាមថ្ងៃ',
      ordersByMonth: 'ការបញ្ជាទិញតាមខែ',
      amountByMonth: 'ទឹកប្រាក់សរុបតាមខែ (USD)',
      statusRatio: 'សមាមាត្រ បានដឹកជញ្ជូន / រង់ចាំ / ត្រឡប់មកវិញ',
      revenueOverTime: 'ចំណូល និងការប្រមូលប្រាក់តាមពេលវេលា',
      companyPaymentStats: 'ស្ថិតិការទូទាត់ទៅក្រុមហ៊ុន',
      recentShipments: 'ទំនិញថ្មីៗ',
      companyPaidLabel: 'បានបង់ទៅក្រុមហ៊ុន',
      customerPaidLabel: 'អតិថិជនបានបង់',
      warehouseOpsTitle: 'ស្ថានភាពឃ្លាំង និងការបិទបញ្ជី',
      inWarehouse: 'រក្សាទុកក្នុងឃ្លាំង',
      dispatched: 'បានចេញ / បានប្រគល់',
      returnedBack: 'ផ្ញើត្រឡប់វិញ',
      closedOrders: 'បានបិទបញ្ជី',
      openOrders: 'មិនទាន់បិទ',
    },
    orders: {
      title: 'ការគ្រប់គ្រងការបញ្ជាទិញ',
      addNew: 'បន្ថែមទំនិញថ្មី',
      editOrder: 'កែសម្រួលទំនិញ',
      searchPlaceholder: 'ស្វែងរកតាម Tracking ឈ្មោះអតិថិជន ឬលេខទូរស័ព្ទ...',
      filterByDate: 'ថ្ងៃទី',
      filterByMonth: 'ខែ',
      filterByStatus: 'ស្ថានភាព',
      clearFilters: 'សម្អាតតម្រង',
      duplicateTrackingWarn: 'ការព្រមាន៖ លេខ Tracking នេះមានរួចហើយនៅក្នុងប្រព័ន្ធ។',
      customerSuggestFound: 'រកឃើញអតិថិជនចាស់ សូមជ្រើសរើសដើម្បីបំពេញស្វ័យប្រវត្តិ៖',
      nextSeqHint: 'លេខរៀងបន្ទាប់ (មិនផ្លាស់ប្តូរលេខរៀងចាស់ទេ)',
      deleteConfirmTitle: 'លុបការបញ្ជាទិញ',
      deleteConfirmBody: 'តើអ្នកប្រាកដថាចង់លុបទិន្នន័យនេះមែនទេ? សកម្មភាពនេះនឹងត្រូវកត់ត្រាក្នុងប្រវត្តិ។',
      paymentIndependenceNote: 'ស្ថានភាពបានដឹកជញ្ជូន មិនមានន័យថាបានបង់ប្រាក់ដោយស្វ័យប្រវត្តិទេ។',
      deliveryVsPayment: 'ព័ត៌មានដឹកជញ្ជូន និងហិរញ្ញវត្ថុ',
      saveOrder: 'រក្សាទុកការបញ្ជាទិញ',
      weightKg: 'ទម្ងន់ (kg)',
      pricePerKg: 'តម្លៃ / kg ($)',
      shippingFee: 'ថ្លៃដឹកជញ្ជូន ($)',
      applyCalculatedFee: 'ប្រើជាទឹកប្រាក់សរុប',
      weightOptionalHint: 'ជាជម្រើស — មិនផ្លាស់ប្តូរទឹកប្រាក់ការបញ្ជាទិញចាស់ទេ។',
      confirmEditTitle: 'បញ្ជាក់ការកែសម្រួលការបញ្ជាទិញ',
      confirmEditBody: 'បញ្ជាក់ការរក្សាទុកការកែប្រែនេះ? ផ្ទាំងគ្រប់គ្រង និងរបាយការណ៍ប្រចាំខែនឹងគណនាឡើងវិញដោយស្វ័យប្រវត្តិ។',
      savedSuccess: 'បានរក្សាទុកការបញ្ជាទិញដោយជោគជ័យ។',
      updatedSuccess: 'បានធ្វើបច្ចុប្បន្នភាពការបញ្ជាទិញដោយជោគជ័យ។',
      deletedSuccess: 'បានលុបការបញ្ជាទិញដោយជោគជ័យ។',
      pageOf: 'ទំព័រ',
      showingRange: 'កំពុងបង្ហាញ',
      tabAll: 'ទាំងអស់',
      tabInWarehouse: 'ក្នុងឃ្លាំង',
      tabDispatched: 'បានចេញ / ប្រគល់',
      tabReturned: 'ផ្ញើត្រឡប់',
      tabClosed: 'បានបិទបញ្ជី',
      tabOpen: 'មិនទាន់បិទ',
      viewFlat: 'តារាងទូទៅ',
      viewByMonthYear: 'បំបែកតាមខែ / ឆ្នាំ',
      selectedSumTitle: 'បូកសរុបទឹកប្រាក់ដែលបានជ្រើស',
      selectedOrdersCount: 'បានជ្រើស',
      sumAmount: 'សរុបទឹកប្រាក់ ($)',
      sumPaid: 'បានបង់ ($)',
      sumRemaining: 'នៅសល់ ($)',
      clearSelection: 'សម្អាត',
      exportSelected: 'នាំចេញដែលបានជ្រើស',
      tableTotalRow: 'សរុបតាមតម្រង',
      amountAdderTitle: 'ម៉ាស៊ីនបូកទឹកប្រាក់រហ័ស',
      amountAdderPlaceholder: 'ឧទាហរណ៍៖ 1.80 + 3.60 + 4.50',
      applySum: 'ប្រើផលបូក',
      amountAdderHint: 'បញ្ចូលចំនួនទឹកប្រាក់ច្រើនបំបែកដោយសញ្ញា + ដើម្បីបូកសរុបដោយស្វ័យប្រវត្តិ។',
      actionHoldWarehouse: 'ទុកក្នុងឃ្លាំង',
      actionDispatch: 'ចេញទំនិញ / ប្រគល់',
      actionReturn: 'ផ្ញើត្រឡប់វិញ',
      actionCloseOrder: 'បិទបញ្ជី',
      actionReopenOrder: 'បើកឡើងវិញ',
      closedLabel: 'បានបិទ',
      openLabel: 'កំពុងបើក',
      lockedHint: 'ការបញ្ជាទិញត្រូវបានបិទចាក់សោ។ មានតែ Admin ប៉ុណ្ណោះដែលអាចបើកឡើងវិញបាន។',
      warehouseNoteLabel: 'កំណត់ចំណាំឃ្លាំង / ធ្នើរ',
      warehouseNotePlaceholder: 'ឧទាហរណ៍៖ ធ្នើរ A2 · រក្សាទុករង់ចាំអតិថិជន',
      returnReasonLabel: 'មូលហេតុផ្ញើត្រឡប់',
      returnReasonPlaceholder: 'ឧទាហរណ៍៖ អតិថិជនបោះបង់ / ផ្ញើត្រឡប់ទៅឃ្លាំងធំ',
      batchClose: 'បិទបញ្ជីដែលជ្រើស',
      batchReopen: 'បើកឡើងវិញ',
      batchDispatch: 'ដាក់ថាបានប្រគល់',
      batchWarehouse: 'ទុកក្នុងឃ្លាំង',
      batchReturn: 'ដាក់ថាត្រឡប់',
      closedSuccess: 'បានបិទនិងចាក់សោការបញ្ជាទិញ។',
      reopenedSuccess: 'បានបើកការបញ្ជាទិញឡើងវិញ។',
      batchUpdatedSuccess: 'បានធ្វើបច្ចុប្បន្នភាពការបញ្ជាទិញដែលបានជ្រើស។',
      yearLabel: 'ឆ្នាំ',
      closingColumn: 'ការបិទបញ្ជី',
      quickEntryTitle: 'បញ្ចូលការបញ្ជាទិញរហ័ស',
      quickEntryAutoHint: 'ធ្វើបច្ចុប្បន្នភាពតារាង សរុប និងរបាយការណ៍ដោយស្វ័យប្រវត្តិ',
      quickAddBtn: 'បន្ថែម',
      amountSmartPlaceholder: 'ទឹកប្រាក់ ($) ឬ 1.8+3.6',
      advancedOptionsShow: 'ជម្រើសបន្ថែម (ទម្ងន់ ឃ្លាំង កំណត់ចំណាំ ក្រុមហ៊ុន)',
      advancedOptionsHide: 'លាក់ជម្រើសបន្ថែម',
      syncOfficialBanner: 'ឯកសារ KX_Express.xlsx មានការបញ្ជាទិញមិនទាន់បញ្ចូល',
      syncOfficialBtn: 'បញ្ចូលឥឡូវនេះ',
      syncOfficialSuccess: 'បានបញ្ចូល និងធ្វើសមកាលកម្មទិន្នន័យផ្លូវការ',
      autoUpdatedToast: 'បានបន្ថែម និងធ្វើបច្ចុប្បន្នភាពសរុបដោយស្វ័យប្រវត្តិ',
      importExcelBtn: 'នាំចូល Excel',
      showAllOrders: 'ទាំងអស់',
      rowsPerPage: 'បង្ហាញ',
      sortNewest: 'ថ្មីបំផុតមុន',
      sortOriginal: 'លំដាប់ដើម (#1→)',
      viewAllReset: 'មើលការបញ្ជាទិញទាំងអស់',
      closedPaidLabel: 'បានបិទ · បានបង់ប្រាក់',
      settleAllBtn: 'បិទបញ្ជីទាំងអស់ (បានបង់ប្រាក់)',
      settleAllBanner: 'ការបញ្ជាទិញបានប្រគល់ដែលនៅសល់អាចបិទជាបានបង់ប្រាក់ (រក្សាទុកទំនិញត្រឡប់ និងកំពុងរង់ចាំ)',
      settleAllDoneToast: 'បានបិទបញ្ជី និងគូសថាបានបង់ប្រាក់ (រក្សាទុកទំនិញត្រឡប់ និងកំពុងរង់ចាំ)',
      allSettledBadge: 'បានបិទ · បានបង់ប្រាក់',
      errNameDateRequired: 'សូមបញ្ចូលឈ្មោះអតិថិជន និងកាលបរិច្ឆេទ។',
    },
    customers: {
      title: 'ការគ្រប់គ្រងអតិថិជន',
      addCustomer: 'បន្ថែមអតិថិជន',
      editCustomer: 'កែសម្រួលអតិថិជន',
      customerId: 'លេខសម្គាល់អតិថិជន',
      fullName: 'ឈ្មោះអតិថិជន',
      trackingNumbers: 'លេខកូដបញ្ញើ',
      totalOrders: 'បញ្ជាទិញសរុប',
      totalAmount: 'ទឹកប្រាក់សរុប',
      deliveredOrders: 'បានប្រគល់',
      pendingOrders: 'កំពុងរង់ចាំ',
      returnedOrders: 'បានត្រឡប់',
      totalPaid: 'បានបង់សរុប',
      outstandingBalance: 'ប្រាក់នៅជំពាក់',
      shipmentHistory: 'ប្រវត្តិដឹកជញ្ជូនរបស់អតិថិជន',
      syncOrdersHint: 'នៅពេលកែឈ្មោះ ឬលេខទូរស័ព្ទអតិថិជន ការបញ្ជាទិញពាក់ព័ន្ធទាំងអស់នឹងធ្វើបច្ចុប្បន្នភាពស្វ័យប្រវត្តិ។',
      duplicateCustomerInfo: 'អតិថិជនមានរួចហើយ — ប្រើទិន្នន័យចាស់ដោយមិនបង្កើតស្ទួន។',
    },
    customerOrders: {
      title: 'បញ្ជីការបញ្ជាទិញទាំងអស់តាមអតិថិជន',
      subtitle: 'មើលការបញ្ជាទិញទាំងអស់ ទឹកប្រាក់សរុប និងប្រាក់ជំពាក់តាមអតិថិជននីមួយៗ',
      searchPlaceholder: 'ស្វែងរកឈ្មោះអតិថិជន លេខទូរស័ព្ទ ឬ Tracking...',
      expandAll: 'បើកទាំងអស់',
      collapseAll: 'បង្រួម',
      exportCustomerOrders: 'នាំចេញ',
      ordersUnit: 'ការបញ្ជាទិញ',
      customersUnit: 'អតិថិជន',
      filterAll: 'អតិថិជនទាំងអស់',
      filterHasPending: 'មានទំនិញរង់ចាំ / ឃ្លាំង',
      filterHasUnpaid: 'នៅជំពាក់ប្រាក់',
      filterHasReturned: 'មានទំនិញត្រឡប់',
      sortMostOrders: 'ចំនួនច្រើនបំផុត',
      sortHighestAmount: 'ទឹកប្រាក់ខ្ពស់បំផុត',
      sortLatest: 'ថ្មីបំផុត',
      sortNameAsc: 'ឈ្មោះ A–Z',
      customerSubtotal: 'សរុបរបស់អតិថិជន',
    },
    tracking: {
      title: 'ស្វែងរក និងគ្រប់គ្រង Tracking',
      subtitle: 'បញ្ចូលលេខ Tracking មួយ ឬច្រើនក្នុងពេលតែមួយ (បំបែកដោយបន្ទាត់ថ្មី សញ្ញាក្បៀស ឬដកឃ្លា)',
      placeholder: 'បញ្ចូល ឬបិទភ្ជាប់លេខ Tracking...\nឧទាហរណ៍៖\nYT883920112\nJT552019443',
      searchBtn: 'ស្វែងរក Tracking',
      matchedCount: 'ទំនិញដែលរកឃើញ',
      notFoundTitle: 'លេខ Tracking មិនមានក្នុងប្រព័ន្ធ',
      currentStatus: 'ស្ថានភាពបច្ចុប្បន្ន',
      quickStatusUpdate: 'ធ្វើបច្ចុប្បន្នភាពស្ថានភាព',
    },
    payments: {
      customerTitle: 'ការទូទាត់អតិថិជន',
      companyTitle: 'ការទូទាត់ទៅក្រុមហ៊ុន',
      recordPayment: 'កត់ត្រាការបង់ប្រាក់',
      paymentId: 'លេខសម្គាល់ការបង់ប្រាក់',
      paymentDate: 'ថ្ងៃបង់ប្រាក់',
      method: 'វិធីសាស្ត្របង់ប្រាក់',
      transactionRef: 'លេខយោងប្រតិបត្តិការ',
      selectOrder: 'ជ្រើសរើសការបញ្ជាទិញ',
      totalOrderAmount: 'ទឹកប្រាក់សរុប',
      totalPaid: 'បានបង់សរុប',
      remainingBalance: 'ទឹកប្រាក់នៅសល់',
      unpaidAmount: 'ទឹកប្រាក់មិនទាន់បង់',
      independenceRule: 'ស្ថានភាពដឹកជញ្ជូន និងការបង់ប្រាក់ត្រូវបានគ្រប់គ្រងដាច់ដោយឡែកពីគ្នា។ អាចបង់ប្រាក់ច្រើនដងសម្រាប់ការបញ្ជាទិញមួយ។',
      paymentHistory: 'បញ្ជីប្រវត្តិការបង់ប្រាក់',
    },
    reports: {
      title: 'របាយការណ៍ប្រចាំខែ និងប្រចាំឆ្នាំ',
      subtitle: 'ទិន្នន័យគណនាដោយផ្ទាល់ពីមូលដ្ឋានទិន្នន័យតាមថ្ងៃ ខែ ឆ្នាំ ឬចន្លោះពេលកំណត់',
      startDate: 'កាលបរិច្ឆេទចាប់ផ្តើម',
      endDate: 'កាលបរិច្ឆេទបញ្ចប់',
      deliveredQty: 'ចំនួនបានដឹកជញ្ជូន',
      deliveredAmt: 'ទឹកប្រាក់បានដឹកជញ្ជូន',
      pendingQty: 'ចំនួនកំពុងរង់ចាំ',
      pendingAmt: 'ទឹកប្រាក់កំពុងរង់ចាំ',
      returnedQty: 'ចំនួនត្រឡប់មកវិញ',
      returnedAmt: 'ទឹកប្រាក់ត្រឡប់មកវិញ',
      totalShipmentAmt: 'ទឹកប្រាក់ដឹកជញ្ជូនសរុប',
      totalCustPayments: 'ប្រាក់អតិថិជនបង់សរុប',
      totalCompPayments: 'ប្រាក់បង់ទៅក្រុមហ៊ុនសរុប',
      outstandingBal: 'ប្រាក់ជំពាក់សរុប',
      reportExportDate: 'កាលបរិច្ឆេទនាំចេញរបាយការណ៍',
      reportSummary: 'សេចក្តីសង្ខេបរបាយការណ៍',
      monthlySummaryTitle: 'របាយការណ៍សរុបប្រចាំខែ',
      monthlySummarySubtitle: 'គណនាស្វ័យប្រវត្តិតាមខែពីការបញ្ជាទិញត្រឹមត្រូវ (មិនរាប់បញ្ចូលការលុបចោល និងបំបែកទំនិញត្រឡប់)',
      totalLabel: 'សរុប',
      exportCenterTitle: 'នាំចេញរបាយការណ៍ (Excel & PDF)',
      exportCenterSubtitle: 'នាំចេញឯកសារ Excel និង PDF A4 ផ្តេកតាមគំរូដើម KX Express – សាខាក្រុងអរិយក្សត្រ',
      vectorPdfBadge: 'PDF តារាងទិន្នន័យពិត A4 ផ្តេក · ពុម្ពអក្សរខ្មែរ Unicode · បំបែកទំព័រស្វ័យប្រវត្តិ',
      excelFormulaBadge: 'Excel រូបមន្តស្វ័យប្រវត្តិ (.xlsx) · អាចបន្ថែមទិន្នន័យបន្ត · គ្មានកំហុស #REF!',
    },
    importData: {
      title: 'នាំចូលទិន្នន័យពី Excel & PDF',
      subtitle: 'ផ្ទុកឡើងឯកសារ Excel (.xlsx, .xls, .csv) ឬ PDF — រកឃើញជួរឈរស្វ័យប្រវត្តិ ទប់ស្កាត់លេខ Tracking ស្ទួន និងរក្សាទិន្នន័យចាស់ទាំងអស់',
      uploadPdf: 'ជ្រើសរើសឯកសារ Excel / PDF',
      uploadingHint: 'គាំទ្រឯកសារ Excel (.xlsx, .xls, .csv) និង PDF របស់ KX Express',
      parsingPdf: 'កំពុងអានទិន្នន័យពីឯកសារ...',
      loadSampleBtn: 'សាកល្បងទិន្នន័យគំរូ',
      loadOfficialBtn: 'ផ្ទុកទិន្នន័យផ្លូវការ (53 ជួរ)',
      totalRowsRead: 'ជួរដេកសរុបដែលបានអាន',
      readyToImport: 'ត្រឹមត្រូវសម្រាប់នាំចូល',
      duplicatesDetected: 'លេខ Tracking ស្ទួន',
      needsReview: 'ត្រូវការត្រួតពិនិត្យ',
      importTotalAmount: 'ទឹកប្រាក់សរុបនៃការនាំចូល',
      beforeAfterTitle: 'ការប្រៀបធៀបទិន្នន័យមុន និងក្រោយពេលនាំចូល',
      beforeImport: 'មុនពេលនាំចូល',
      afterImport: 'ក្រោយពេលនាំចូល',
      orderCount: 'ចំនួនបញ្ជាទិញសរុប',
      maxSequenceNo: 'លេខរៀងខ្ពស់បំផុត',
      confirmImportBtn: 'បញ្ជាក់ និងបញ្ចប់ការនាំចូល',
      adminRequiredNote: 'មានតែអ្នកគ្រប់គ្រងជាន់ខ្ពស់ (Admin) ប៉ុណ្ណោះដែលអាចបញ្ជាក់ការនាំចូលបាន។',
      importSuccess: 'បាននាំចូលទិន្នន័យទៅក្នុងមូលដ្ឋានទិន្នន័យដោយជោគជ័យ។',
      historyTitle: 'ប្រវត្តិការនាំចូលដែលបានបញ្ជាក់',
      classificationReady: 'ត្រឹមត្រូវ',
      classificationDuplicate: 'ទិន្នន័យស្ទួន',
      classificationReview: 'ត្រូវត្រួតពិនិត្យ',
      classificationExcluded: 'ដកចេញ',
      downloadTemplate: 'ទាញយកគំរូ Excel',
      selectSheet: 'សន្លឹកការងារ (Sheet)',
      viewAllOrders: 'មើលបញ្ជីការបញ្ជាទិញទាំងអស់',
      dropHint: 'អូសនិងទម្លាក់ឯកសារ Excel (.xlsx, .xls, .csv) ឬ PDF ទីនេះ ឬចុចជ្រើសរើស',
      noRowsFound: 'រកមិនឃើញជួរការបញ្ជាទិញត្រឹមត្រូវក្នុងឯកសារទេ។ សូមពិនិត្យជួរឈរក្បាលតារាង។',
    },
    settings: {
      title: 'ការកំណត់ បម្រុងទុក និងប្រវត្តិ',
      branchConfig: 'ព័ត៌មានសាខា',
      nextOrderNoLabel: 'លេខរៀងការបញ្ជាទិញបន្ទាប់',
      defaultPricePerKgLabel: 'តម្លៃលំនាំដើមក្នុង 1 kg ($)',
      defaultPricePerKgHint: 'ប្រើសម្រាប់គណនាថ្លៃដឹកជញ្ជូន = ទម្ងន់ × តម្លៃ/kg លើការបញ្ជាទិញថ្មី ដោយមិនប៉ះពាល់ការបញ្ជាទិញចាស់។',
      backupTitle: 'បម្រុងទុកទិន្នន័យទាំងអស់ (JSON)',
      backupDesc: 'ទាញយកឯកសារបម្រុងទុកពេញលេញនៃការបញ្ជាទិញ អតិថិជន ការទូទាត់ និងប្រវត្តិ។',
      downloadBackup: 'ទាញយកឯកសារបម្រុងទុក',
      restoreTitle: 'ស្ដារទិន្នន័យឡើងវិញ',
      restoreDesc: 'ស្ដារទិន្នន័យពីឯកសារ JSON បម្រុងទុកដែលត្រឹមត្រូវ (សម្រាប់ Admin ប៉ុណ្ណោះ)។',
      restoreBtn: 'ជ្រើសរើសឯកសារ JSON',
      auditLogTitle: 'ប្រវត្តិការកែប្រែក្នុងប្រព័ន្ធ',
    },
    users: {
      title: 'ការគ្រប់គ្រងអ្នកប្រើប្រាស់ និងសិទ្ធិ',
      subtitle: 'កំណត់សិទ្ធិប្រើប្រាស់តាមតួនាទី៖ Admin, Manager, Staff, Viewer',
      inviteEmail: 'អ៊ីមែលបុគ្គលិក',
      assignRole: 'កំណត់តួនាទី',
      addInviteBtn: 'អនុញ្ញាតសិទ្ធិជាមុន',
      activeStatus: 'សកម្ម',
      pendingInvites: 'បញ្ជីអ៊ីមែលដែលបានអនុញ្ញាតជាមុន',
      rolePermissionsTitle: 'តារាងសិទ្ធិតាមតួនាទី',
      nameCol: 'ឈ្មោះ',
      emailCol: 'អ៊ីមែល',
      adminRoleDesc: 'សិទ្ធិពេញលេញ៖ គ្រប់គ្រងការបញ្ជាទិញ ការទូទាត់ ការនាំចូលទិន្នន័យ បម្រុងទុក និងគ្រប់គ្រងអ្នកប្រើប្រាស់។',
      managerRoleDesc: 'គ្រប់គ្រងការបញ្ជាទិញ អតិថិជន ការទូទាត់អតិថិជន/ក្រុមហ៊ុន និងរបាយការណ៍ហិរញ្ញវត្ថុ។',
      staffRoleDesc: 'បន្ថែមបញ្ញើថ្មី ធ្វើបច្ចុប្បន្នភាពស្ថានភាពដឹកជញ្ជូន និងស្វែងរកលេខកូដបញ្ញើ។',
      viewerRoleDesc: 'មើលតែប៉ុណ្ណោះលើផ្ទាំងគ្រប់គ្រង និងរបាយការណ៍ដែលបានអនុញ្ញាត។',
    },
    trackerFolders: {
      foldersAriaLabel: 'ថតឯកសារការបញ្ជាទិញ',
      folderTotal: 'សរុបការកុម្ម៉ង់',
      folderDelivered: 'បានប្រគល់',
      folderPending: 'នៅសល់ / រង់ចាំ',
      folderReturned: 'បង្វិលសងវិញ',
      totalAmountRow: 'សរុបទាំងអស់',
      monthlySummaryBanner: 'របាយការណ៍សរុបប្រចាំខែ',
      monthlyDeliveredQty: 'បានប្រគល់ (ចំនួន)',
      monthlyDeliveredAmt: 'បានប្រគល់ ($)',
      monthlyPendingQty: 'នៅសល់ (ចំនួន)',
      monthlyPendingAmt: 'នៅសល់ ($)',
      monthlyReturnedQty: 'បង្វិលសងវិញ (ចំនួន)',
      monthlyTotalRow: 'សរុប',
      autoSavedLocal: 'បានរក្សាទុកស្វ័យប្រវត្តិក្នុងប្រព័ន្ធ',
      cloudSynced: 'បានធ្វើសមកាលកម្ម Cloud Firestore',
      pendingStatusTip: 'ប្តូរស្ថានភាពផ្ទាល់លើជួរ៖ បានប្រគល់ · កំពុងរង់ចាំ · បង្វិលសងវិញ',
      quickCustomerEntryTitle: 'បញ្ចូលអតិថិជនថ្មី និងរក្សាទុកភ្លាមៗ',
      quickCustomerEntryHint: 'រក្សាទុកស្វ័យប្រវត្តិ និងមិនបាត់ទិន្នន័យពេលធ្វើបច្ចុប្បន្នភាពកម្មវិធី',
      customerNameRequired: 'សូមបញ្ចូលឈ្មោះអតិថិជន។',
      invalidAmount: 'សូមបញ្ចូលចំនួនទឹកប្រាក់ត្រឹមត្រូវ (ឧ. 5.40 ឬ 1.80 + 3.60)។',
      savedNewCustomerToast: 'បានរក្សាទុកអតិថិជនថ្មីក្នុងប្រព័ន្ធ',
      statusSavedToast: 'បានធ្វើបច្ចុប្បន្នភាព និងរក្សាទុកស្ថានភាព',
      unsyncedCloudBanner: 'ការបញ្ជាទិញដែលរក្សាទុកលើឧបករណ៍ រួចរាល់សម្រាប់ធ្វើសមកាលកម្មទៅ Cloud',
      syncNowBtn: 'ធ្វើសមកាលកម្មទៅ Cloud',
      syncSuccessToast: 'បានធ្វើសមកាលកម្មការបញ្ជាទិញទៅ Cloud Firestore',
    },
    addShipment: {
      pageTitle: 'បញ្ចូលបញ្ញើដឹកជញ្ជូនថ្មី',
      viewOrdersBtn: 'មើលបញ្ជីដឹកជញ្ជូន',
      shipmentInfoTitle: 'ព័ត៌មានបញ្ញើ',
      shipmentStatusTitle: 'ស្ថានភាពដឹកជញ្ជូន',
      additionalInfoTitle: 'ព័ត៌មានបន្ថែម',
      noLabel: 'លេខរៀង (No.)',
      dateLabel: 'កាលបរិច្ឆេទ',
      customerNameLabel: 'ឈ្មោះអតិថិជន',
      customerPlaceholder: 'បញ្ចូលឈ្មោះអតិថិជន',
      phoneLabel: 'លេខទូរស័ព្ទ',
      phonePlaceholder: 'ឧ. 0968687438',
      trackingLabel: 'លេខកូដបញ្ញើ (Tracking)',
      trackingPlaceholder: 'បញ្ចូល ឬស្កេនលេខកូដបញ្ញើ (ឧ. YT7638541834646)',
      amountLabel: 'ចំនួនទឹកប្រាក់ (USD)',
      statusLabel: 'ស្ថានភាព',
      notesLabel: 'កំណត់សម្គាល់',
      notesPlaceholder: 'កំណត់ចំណាំទំនិញ ធ្នើរឃ្លាំង ឬព័ត៌មានដឹកជញ្ជូន...',
      paymentToCompanyLabel: 'ការទូទាត់ទៅក្រុមហ៊ុន (USD)',
      paymentToCompanyPlaceholder: '0.00 (ជាជម្រើស)',
      paymentToCompanyHint: 'ទុកទទេប្រសិនបើមិនទាន់បង់; បញ្ចូលចំនួនប្រាក់ដើម្បីកត់ត្រាការទូទាត់ក្រុមហ៊ុនស្វ័យប្រវត្តិ។',
      companyPaymentDateLabel: 'ថ្ងៃទូទាត់ទៅក្រុមហ៊ុន',
      paymentMethodLabel: 'វិធីទូទាត់',
      attachmentLabel: 'ឯកសារភ្ជាប់',
      chooseFileBtn: 'ជ្រើសឯកសារ',
      noFileChosen: 'មិនទាន់ជ្រើសឯកសារ',
      removeFileBtn: 'លុបឯកសារភ្ជាប់',
      attachmentHint: 'គាំទ្រ PDF, JPG, PNG ទំហំអតិបរមា 10MB',
      attachmentInvalidType: 'ប្រភេទឯកសារមិនគាំទ្រ។ សូមជ្រើស PDF, JPG ឬ PNG។',
      attachmentTooLarge: 'ឯកសារធំជាង 10MB។ សូមជ្រើសឯកសារតូចជាងនេះ។',
      cancelBtn: 'បោះបង់',
      saveBtn: 'រក្សាទុក',
      saveAndNewBtn: 'រក្សាទុក និងបញ្ចូលថ្មី',
      savedToast: 'បានរក្សាទុកបញ្ញើ',
      savedBannerPrefix: 'បានរក្សាទុកលេខរៀង',
      errDateRequired: 'សូមជ្រើសរើសកាលបរិច្ឆេទ។',
      errCustomerRequired: 'សូមបញ្ចូលឈ្មោះអតិថិជន។',
      errPhoneRequired: 'សូមបញ្ចូលលេខទូរស័ព្ទអតិថិជន។',
      errTrackingRequired: 'សូមបញ្ចូលលេខកូដបញ្ញើ (Tracking Number)។',
      errDuplicateTracking: 'លេខកូដបញ្ញើនេះមានរួចហើយនៅក្នុងប្រព័ន្ធ មិនអាចបញ្ចូលស្ទួនបានទេ',
      errInvalidAmount: 'សូមបញ្ចូលចំនួនទឹកប្រាក់ USD ត្រឹមត្រូវ (ឧ. 4.50 ឬ 1.80 + 3.60)។',
      errInvalidCompanyPayment: 'សូមបញ្ចូលចំនួនប្រាក់ទូទាត់ក្រុមហ៊ុនត្រឹមត្រូវ (USD)។',
      pendingOrdersTooltip: 'បញ្ញើកំពុងរង់ចាំ / នៅសល់',
    },
  },
};
