import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types/logistics';

const ROLES: UserRole[] = ['Admin', 'Manager', 'Staff', 'Viewer'];

export function UserManagementView() {
  const {
    users,
    roleInvites,
    userProfile,
    permissions,
    t,
    updateUserRole,
    createRoleInvite,
    deleteRoleInvite,
  } = useApp();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('Staff');
  const [adding, setAdding] = useState(false);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !permissions.canManageUsers) return;
    setAdding(true);
    try {
      await createRoleInvite(inviteEmail, inviteRole);
      setInviteEmail('');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">{t.users.title}</h2>
        <p className="text-sm text-slate-500 mt-1">{t.users.subtitle}</p>
      </div>

      {/* Role Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-[#0F172A] mb-3">{t.users.rolePermissionsTitle}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-[#0B192C]">{t.roles.Admin}</div>
            <p className="text-slate-600 mt-1">{t.users.adminRoleDesc}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-[#2563EB]">{t.roles.Manager}</div>
            <p className="text-slate-600 mt-1">{t.users.managerRoleDesc}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-[#16A34A]">{t.roles.Staff}</div>
            <p className="text-slate-600 mt-1">{t.users.staffRoleDesc}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-slate-600">{t.roles.Viewer}</div>
            <p className="text-slate-600 mt-1">{t.users.viewerRoleDesc}</p>
          </div>
        </div>
      </div>

      {/* Pre-authorize Email Invite */}
      {permissions.canManageUsers && (
        <form
          onSubmit={(e) => void handleInvite(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-end gap-3"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.users.inviteEmail}
            </label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="staff@kxexpress.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="w-full sm:w-44">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.users.assignRole}
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t.roles[r]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.users.addInviteBtn}</span>
          </button>
        </form>
      )}

      {/* Registered Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {t.nav.users} ({users.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">{t.users.nameCol}</th>
                <th className="py-2.5 px-4 font-semibold">{t.users.emailCol}</th>
                <th className="py-2.5 px-4 font-semibold">{t.users.assignRole}</th>
                <th className="py-2.5 px-4 font-semibold">{t.users.activeStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.uid === userProfile?.uid;
                  return (
                    <tr key={u.id}>
                      <td className="py-2.5 px-4 font-medium text-[#0F172A]">{u.displayName}</td>
                      <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-600">
                        {u.email}
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          disabled={!permissions.canManageUsers || isSelf}
                          value={u.role}
                          aria-label={`Role for ${u.email}`}
                          onChange={(e) =>
                            void updateUserRole(u.uid, e.target.value as UserRole, u.active)
                          }
                          className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {t.roles[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="checkbox"
                          disabled={!permissions.canManageUsers || isSelf}
                          checked={u.active}
                          aria-label={`Active status for ${u.email}`}
                          onChange={(e) => void updateUserRole(u.uid, u.role, e.target.checked)}
                          className="w-4 h-4 accent-[#2563EB]"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Invites */}
      {roleInvites.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {t.users.pendingInvites} ({roleInvites.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {roleInvites.map((inv) => (
              <div key={inv.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono-tabular font-medium text-[#0F172A]">{inv.email}</span>
                  <span className="mx-2 text-slate-300">·</span>
                  <span className="font-semibold text-[#2563EB]">{t.roles[inv.role]}</span>
                </div>
                {permissions.canManageUsers && (
                  <button
                    type="button"
                    onClick={() => void deleteRoleInvite(inv.id)}
                    aria-label={`Remove invite ${inv.email}`}
                    className="p-1.5 text-slate-500 hover:text-[#DC2626]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
