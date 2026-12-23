import { CheckCircle2, Download, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';

export function SettingsView() {
  const {
    settings,
    nextOrderNo,
    auditLogs,
    permissions,
    t,
    updateBranchSettings,
    exportBackupJson,
    restoreBackupJson,
  } = useApp();

  const [branchName, setBranchName] = useState(settings.branchName);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [defaultPricePerKg, setDefaultPricePerKg] = useState(
    settings.defaultPricePerKg !== undefined ? String(settings.defaultPricePerKg) : '1.80',
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBranchName(settings.branchName);
    setSubtitle(settings.subtitle);
    if (settings.defaultPricePerKg !== undefined) {
      setDefaultPricePerKg(String(settings.defaultPricePerKg));
    }
  }, [settings.branchName, settings.subtitle, settings.defaultPricePerKg]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.isAdmin) return;
    setSaving(true);
    setFeedback(null);
    try {
      const parsedRate = Number(defaultPricePerKg);
      await updateBranchSettings(
        branchName,
        subtitle,
        Number.isFinite(parsedRate) && parsedRate >= 0 ? parsedRate : undefined,
      );
      setFeedback('Branch settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kx-express-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !permissions.isAdmin) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const restoredCount = await restoreBackupJson(text);
      setFeedback(`Restored ${restoredCount} shipment orders from backup.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.settings.title}</h2>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#16A34A] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Branch Configuration */}
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-[#0F172A]">{t.settings.branchConfig}</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.branchName}
            </label>
            <input
              type="text"
              disabled={!permissions.isAdmin}
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.businessSubtitle}
            </label>
            <input
              type="text"
              disabled={!permissions.isAdmin}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.settings.defaultPricePerKgLabel}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={!permissions.isAdmin}
              value={defaultPricePerKg}
              onChange={(e) => setDefaultPricePerKg(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg disabled:bg-slate-100"
            />
            <p className="text-[11px] text-slate-500 mt-1">{t.settings.defaultPricePerKgHint}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600">{t.settings.nextOrderNoLabel}</span>
            <span className="font-mono-tabular font-bold text-[#0F172A]">#{nextOrderNo}</span>
          </div>
          {permissions.isAdmin && (
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg"
            >
              {saving ? t.common.loading : t.common.save}
            </button>
          )}
        </form>

        {/* Backup & Restore */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">{t.settings.backupTitle}</h3>
            <p className="text-xs text-slate-500 mt-1">{t.settings.backupDesc}</p>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.settings.downloadBackup}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-[#0F172A]">{t.settings.restoreTitle}</h3>
            <p className="text-xs text-slate-500 mt-1">{t.settings.restoreDesc}</p>
            <input
              ref={restoreInputRef}
              type="file"
              accept="application/json,.json"
              disabled={!permissions.isAdmin}
              onChange={(e) => void handleRestoreFile(e)}
              className="hidden"
              id="restore-json-input"
            />
            <label
              htmlFor="restore-json-input"
              className={`mt-3 inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg ${
                permissions.isAdmin
                  ? 'cursor-pointer bg-white hover:bg-slate-50 text-[#0F172A]'
                  : 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400'
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.settings.restoreBtn}</span>
            </label>
          </div>
        </div>
      </div>

      {/* Audit Log Viewer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.settings.auditLogTitle} ({auditLogs.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{t.common.date}</th>
                <th className="py-2.5 px-4 font-semibold">User</th>
                <th className="py-2.5 px-4 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                auditLogs.slice(0, 50).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono-tabular whitespace-nowrap text-slate-500">
                      {log.createdAt.slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0F172A]">
                      {log.actorName || log.actorEmail}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-[#2563EB] font-semibold">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
