import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { AddShipmentView } from './components/AddShipmentView';
import { AuthScreen } from './components/AuthScreen';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { ExportReportsView } from './components/ExportReportsView';
import { ImportDataView } from './components/ImportDataView';
import { OrdersView } from './components/OrdersView';
import { PaymentsView } from './components/PaymentsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TrackerFoldersView } from './components/TrackerFoldersView';
import { TrackingSearchView } from './components/TrackingSearchView';
import { UserManagementView } from './components/UserManagementView';
import { AppProvider, useApp } from './context/AppContext';

function MainWorkspace() {
  const {
    authReady,
    userProfile,
    activeNav,
    errorBanner,
    clearError,
    toastMessage,
    clearToast,
    t,
  } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#072053] flex flex-col items-center justify-center gap-3 text-white text-sm">
        <div className="w-20 h-20 rounded-2xl bg-white p-2 shadow-lg ring-4 ring-white/15 overflow-hidden">
          <img
            src="/assets/aistudio/photo_2026-12-23_10-47-59_f81ab371.jpg"
            alt="KX Express"
            className="w-full h-full object-contain"
          />
        </div>
        <span className="text-blue-100 text-xs font-medium">{t.common.loading}</span>
      </div>
    );
  }

  if (!userProfile) {
    return <AuthScreen />;
  }

  const renderSection = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardView />;
      case 'addShipment':
        return <AddShipmentView />;
      case 'trackerFolders':
        return <TrackerFoldersView />;
      case 'orders':
        return <OrdersView />;
      case 'customerOrders':
        return <CustomerOrdersView />;
      case 'customers':
        return <CustomersView />;
      case 'tracking':
        return <TrackingSearchView />;
      case 'payments':
        return <PaymentsView mode="customer" />;
      case 'companyPayments':
        return <PaymentsView mode="company" />;
      case 'reports':
        return <ReportsView />;
      case 'exportReports':
        return <ExportReportsView />;
      case 'import':
        return <ImportDataView />;
      case 'settings':
        return <SettingsView />;
      case 'users':
        return <UserManagementView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FC]">
      <TopBar />
      <div className="flex-1 flex min-w-0">
        <Sidebar />
        <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto">
          {errorBanner && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={clearError}
                aria-label={t.common.close}
                className="p-1 rounded hover:bg-red-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {renderSection()}
        </main>
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0B192C] text-white border border-slate-700 shadow-xl rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2.5 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
          <span className="leading-snug">{toastMessage}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label={t.common.close}
            className="p-1 rounded hover:bg-white/10 ml-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainWorkspace />
    </AppProvider>
  );
}
