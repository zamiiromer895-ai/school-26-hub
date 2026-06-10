import React, { useState, useEffect } from 'react';
import { 
  Save, 
  AlertTriangle, 
  RefreshCw, 
  CheckCircle, 
  ShieldAlert, 
  Users, 
  ListFilter, 
  Database, 
  Trash2, 
  Edit2, 
  Plus, 
  X, 
  Download, 
  UserPlus, 
  Activity, 
  LogOut, 
  CalendarRange 
} from 'lucide-react';
import { SystemSettings, User, AuditLog } from '../types';

interface SettingsProps {
  settings: SystemSettings;
  onUpdateSettings: (newSettings: SystemSettings) => void;
}

export default function Settings({ settings, onUpdateSettings }: SettingsProps) {
  // Tabs
  const [activeTab, setActiveTab] = useState<'general' | 'accounts' | 'logs' | 'maintenance'>('general');

  // General settings state
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [currency, setCurrency] = useState(settings.currency);
  const [feeAmount, setFeeAmount] = useState(settings.feeAmount);
  const [attendanceRules, setAttendanceRules] = useState(settings.attendanceRules);
  const [systemTheme, setSystemTheme] = useState(settings.systemTheme);
  const [academicYear, setAcademicYear] = useState(settings.academicYear || '2026/2027');
  const [allowSelfRegistration, setAllowSelfRegistration] = useState(settings.allowSelfRegistration || false);
  const [backupInterval, setBackupInterval] = useState(settings.backupInterval || 'manual');

  const [savingGeneral, setSavingGeneral] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Users management state
  const [users, setUsers] = useState<User[]>([]);
  const [systemBranches, setSystemBranches] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // User form state
  const [formFullName, setFormFullName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<'Administrator' | 'Teacher' | 'Accountant'>('Teacher');
  const [formEmail, setFormEmail] = useState('');
  const [formBranchId, setFormBranchId] = useState('');
  const [userActionError, setUserActionError] = useState('');
  const [userActionSuccess, setUserActionSuccess] = useState('');
  const [submittingUser, setSubmittingUser] = useState(false);

  // Logs state
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Get active session user
  const getSessionUser = () => {
    try {
      const stored = sessionStorage.getItem('dugsiga_2026_user');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return { fullName: 'System Admin' };
  };

  // Fetch initial data
  useEffect(() => {
    if (activeTab === 'accounts') {
      fetchUsers();
      fetchBranches();
    } else if (activeTab === 'logs') {
      fetchLogs();
    }
  }, [activeTab]);

  const fetchBranches = async () => {
    try {
      const res = await fetch('/api/branches');
      if (res.ok) {
        setSystemBranches(await res.json());
      }
    } catch (e) {}
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGeneral(true);
    setSuccessMsg('');
    setErrorMsg('');

    const sessionUser = getSessionUser();

    const updated: SystemSettings = {
      schoolName,
      currency,
      feeAmount: Number(feeAmount),
      attendanceRules,
      systemTheme,
      academicYear,
      allowSelfRegistration,
      backupInterval
    };

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-fullname': sessionUser.fullName 
        },
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        onUpdateSettings(updated);
        setSuccessMsg('System configuration settings saved successfully!');
        setTimeout(() => setSuccessMsg(''), 4500);
      } else {
        setErrorMsg('Failed to save the configuration settings on the server.');
      }
    } catch (err) {
      setErrorMsg('Could not establish connection to the backend server.');
    } finally {
      setSavingGeneral(false);
    }
  };

  const openUserModal = (user: User | null = null) => {
    setUserActionError('');
    setUserActionSuccess('');
    if (user) {
      setEditingUser(user);
      setFormFullName(user.fullName);
      setFormUsername(user.username);
      setFormPassword(''); // blank for pwd security
      setFormRole(user.role);
      setFormEmail(user.email);
      setFormBranchId(user.branchId || '');
    } else {
      setEditingUser(null);
      setFormFullName('');
      setFormUsername('');
      setFormPassword('');
      setFormRole('Teacher');
      setFormEmail('');
      setFormBranchId(systemBranches[0]?.id || '');
    }
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserActionError('');
    setUserActionSuccess('');
    setSubmittingUser(true);

    if (!formFullName || !formUsername || (!editingUser && !formPassword)) {
      setUserActionError('Please fill in all requested fields!');
      setSubmittingUser(false);
      return;
    }

    const sessionUser = getSessionUser();
    const payload = {
      fullName: formFullName,
      username: formUsername,
      role: formRole,
      email: formEmail,
      branchId: formBranchId,
      ...(formPassword ? { password: formPassword } : {})
    };

    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-user-fullname': sessionUser.fullName
        },
        body: JSON.stringify(payload)
      });

      const resData = await res.json();
      if (res.ok) {
        setUserActionSuccess(editingUser ? 'User profile updated successfully!' : 'New staff account created successfully!');
        fetchUsers();
        setTimeout(() => {
          setUserModalOpen(false);
        }, 1500);
      } else {
        setUserActionError(resData.error || 'An error occurred during profile write.');
      }
    } catch (err) {
      setUserActionError('Failed to establish server connection.');
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleDeleteUser = async (userToDelete: User) => {
    if (userToDelete.username === 'admin') {
      alert("You are forbidden from deleting the primary 'admin' root profile!");
      return;
    }

    if (confirm(`Are you sure you want to permanently delete the account profile of: ${userToDelete.fullName}?`)) {
      const sessionUser = getSessionUser();
      try {
        const res = await fetch(`/api/users/${userToDelete.id}`, {
          method: 'DELETE',
          headers: {
            'x-user-fullname': sessionUser.fullName
          }
        });
        if (res.ok) {
          fetchUsers();
          alert('Staff user account successfully removed!');
        } else {
          const r = await res.json();
          alert(r.error || 'Could not delete user.');
        }
      } catch (e) {
        alert('Communication error dropped request.');
      }
    }
  };

  const handleBackup = () => {
    window.open('/api/settings/backup', '_blank');
  };

  const handleResetSystem = async () => {
    if (confirm('CRITICAL DATABASE RESET WARNING: Are you absolutely sure you want to wipe all records? This operations clears students list, registers, ledger files, history tracks and reboots the factory settings. THIS ACTION IS ENTIRELY IRREVERSIBLE!')) {
      const sessionUser = getSessionUser();
      try {
        const res = await fetch('/api/settings/reset', {
          method: 'POST',
          headers: {
            'x-user-fullname': sessionUser.fullName
          }
        });
        if (res.ok) {
          alert('Database reset successful. The page will reload momentarily to refresh system context.');
          window.location.reload();
        }
      } catch (err) {
        alert('Could not establish database reset daemon communication.');
      }
    }
  };

  const handleLoadDemo = async () => {
    const sessionUser = getSessionUser();
    try {
      const res = await fetch('/api/settings/load-demo', {
        method: 'POST',
        headers: {
          'x-user-fullname': sessionUser.fullName
        }
      });
      if (res.ok) {
        alert('Default Somali educational test dataset has been seeded to your environment successfully! The page will reload now.');
        window.location.reload();
      }
    } catch (e) {
      alert('Failed to execute demo mock seeding.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in pb-12 font-sans">
      
      {/* Title */}
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">System Administration</h2>
        <p className="text-slate-505 dark:text-slate-400 text-sm mt-1">
          Configure academic years, manage staff logins, review activity trails, and execute secure system backups.
        </p>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex border-b border-slate-205 dark:border-slate-700 overflow-x-auto gap-1">
        <button
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition shrink-0 cursor-pointer ${
            activeTab === 'general'
              ? 'border-indigo-600 text-indigo-650 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          General Settings
        </button>
        <button
          onClick={() => setActiveTab('accounts')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition shrink-0 cursor-pointer ${
            activeTab === 'accounts'
              ? 'border-indigo-600 text-indigo-650 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          Staff User Accounts
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition shrink-0 cursor-pointer ${
            activeTab === 'logs'
              ? 'border-indigo-600 text-indigo-650 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          System Audit Logs
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`px-4 py-2.5 font-bold text-sm border-b-2 transition shrink-0 cursor-pointer ${
            activeTab === 'maintenance'
              ? 'border-indigo-600 text-indigo-650 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          Maintenance & Backup
        </button>
      </div>

      {/* Success/Error Alerts */}
      {successMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-emerald-650 dark:text-emerald-400 p-4 rounded-xl flex items-center gap-2 text-sm max-w-xl">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-650 dark:text-rose-400 p-4 rounded-xl flex items-center gap-2 text-sm max-w-xl">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: GENERAL SETTINGS */}
      {activeTab === 'general' && (
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 p-6 sm:p-8 space-y-6 shadow-xs font-sans">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                School / Academy Name
              </label>
              <input
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                Academic School Year
              </label>
              <input
                type="text"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="e.g., 2026/2027"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                Late Policy Penalty / Attendance Rules
              </label>
              <input
                type="text"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                value={attendanceRules}
                onChange={(e) => setAttendanceRules(e.target.value)}
                placeholder="Deductions after 15mins late"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                Default Monthly Tuition Rate
              </label>
              <input
                type="number"
                step="0.01"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                value={feeAmount}
                onChange={(e) => setFeeAmount(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                Preferred System Currency
              </label>
              <select
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-indigo-500 text-sm hover:cursor-pointer"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="USD">USD ($)</option>
                <option value="SLSH">SLSH (Sh.So.)</option>
                <option value="EURO">EURO (€)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                Automatic Database Backup Interval
              </label>
              <select
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-850 dark:text-white focus:outline-none focus:border-indigo-500 text-sm hover:cursor-pointer"
                value={backupInterval}
                onChange={(e) => setBackupInterval(e.target.value as any)}
              >
                <option value="manual">Manual (Self Triggered)</option>
                <option value="daily">Daily backup cycle</option>
                <option value="weekly">Weekly backup cycle</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-700/60 pt-6">
            <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
              Interface Theme Customization
            </label>
            <div className="flex gap-4">
              <label className="inline-flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  value="light"
                  checked={systemTheme === 'light'}
                  onChange={() => setSystemTheme('light')}
                  className="sr-only peer"
                />
                <div className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 peer-checked:bg-indigo-600 peer-checked:text-white peer-checked:border-indigo-605 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900 min-h-[44px] flex items-center justify-center transition">
                  Light Theme
                </div>
              </label>

              <label className="inline-flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  value="dark"
                  checked={systemTheme === 'dark'}
                  onChange={() => setSystemTheme('dark')}
                  className="sr-only peer"
                />
                <div className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 peer-checked:bg-slate-900 peer-checked:text-white peer-checked:border-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900 min-h-[44px] flex items-center justify-center transition">
                  Dark Theme
                </div>
              </label>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-700/60 pt-6 flex justify-end">
            <button
              type="submit"
              disabled={savingGeneral}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-505 text-white font-semibold rounded-xl text-sm transition flex items-center gap-2 cursor-pointer h-[44px] hover:shadow-lg active:scale-95 text-sans"
            >
              {savingGeneral ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Configuration
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: STAFF / USER ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 p-6 space-y-6 shadow-xs font-sans">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-850 dark:text-white">Registered System User Accounts</h3>
              <p className="text-slate-505 dark:text-slate-400 text-xs mt-0.5 font-medium">Manage school administrators, educators, and billing accountants.</p>
            </div>
            <button
              onClick={() => openUserModal(null)}
              className="px-4 py-2.5 bg-indigo-600 text-white hover:bg-indigo-505 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer h-[44px] shadow-sm font-sans"
            >
              <UserPlus className="w-4 h-4" />
              Add New Staff Account
            </button>
          </div>

          {loadingUsers ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-100 dark:border-slate-700/50 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-700/50 text-slate-500 dark:text-slate-400">
                    <th className="p-4 font-semibold text-xs uppercase">Staff Full Name</th>
                    <th className="p-4 font-semibold text-xs uppercase">Username</th>
                    <th className="p-4 font-semibold text-xs uppercase">Assigned Role</th>
                    <th className="p-4 font-semibold text-xs uppercase">Assigned Branch</th>
                    <th className="p-4 font-semibold text-xs uppercase">Email Address</th>
                    <th className="p-4 font-semibold text-xs uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-450 dark:text-slate-500 text-sm">
                        No other staff user accounts found in the database.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const assignedBr = u.username === 'admin' 
                        ? 'All Campuses (Root)' 
                        : systemBranches.find(b => b.id === u.branchId)?.name || 'Main Campus';
                      return (
                        <tr key={u.id} className="text-slate-750 dark:text-slate-300 hover:bg-slate-50/40 dark:hover:bg-slate-750/30">
                          <td className="p-4 font-bold">{u.fullName}</td>
                          <td className="p-4">
                            <code className="text-xs bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-md text-indigo-650 dark:text-indigo-400">{u.username}</code>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 text-[11px] font-semibold rounded-full uppercase tracking-wider ${
                              u.role === 'Administrator' 
                                ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-100/40' 
                                : u.role === 'Accountant'
                                ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100/40'
                                : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border border-indigo-100/40'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="text-xs font-semibold text-slate-550 bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded-lg">
                              {assignedBr}
                            </span>
                          </td>
                          <td className="p-4">{u.email || '-'}</td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => openUserModal(u)}
                                className="p-2 text-slate-400 hover:text-indigo-600 transition hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                                title="Edit staff profile"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u)}
                                disabled={u.username === 'admin'}
                                className="p-2 text-slate-405 hover:text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-955 rounded-lg disabled:opacity-40 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                                title="Delete user"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT TRAIL / SYSTEM LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 p-6 space-y-6 shadow-xs font-sans">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-850 dark:text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-500" />
                Audit Trails & Logs
              </h3>
              <p className="text-slate-505 dark:text-slate-400 text-xs mt-0.5">Trace user transactions, student operations, registries compiled, and settings configured.</p>
            </div>
            <button
              onClick={fetchLogs}
              className="p-2 border border-slate-205 dark:border-slate-700 rounded-xl hover:bg-slate-50 text-slate-550 dark:text-slate-300 dark:hover:bg-slate-900 transition flex items-center justify-center text-xs gap-1.5 h-[38px] font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Logs
            </button>
          </div>

          {loadingLogs ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin" />
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2">
              {logs.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-sm">
                  System audit logs are currently empty.
                </div>
              ) : (
                logs.map((log) => (
                  <div 
                    key={log.id} 
                    className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100/40 dark:border-slate-700/20 flex items-start gap-3.5 text-xs text-slate-600 dark:text-slate-350"
                  >
                    <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5 font-sans">
                      <Activity className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-bold text-slate-800 dark:text-white text-sm">
                          {log.action}
                        </span>
                        <span className="text-slate-400 font-mono text-[10px]">
                          {new Date(log.timestamp).toLocaleString('en-US')}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 font-medium text-xs">{log.details}</p>
                      <div className="flex items-center gap-1.5 mt-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400">
                        <span>Action performed by:</span>
                        <span className="font-bold text-slate-600 dark:text-slate-300 bg-indigo-50/50 dark:bg-indigo-950/20 px-2 py-0.5 rounded">
                          {log.user}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SYSTEM MAINTENANCE / DATABASE */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6 font-sans">
          
          {/* Back up tools */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 p-6 space-y-4 shadow-xs font-sans">
            <div>
              <h3 className="text-lg font-bold text-slate-850 dark:text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-500" />
                Database Backup & Maintenance
              </h3>
              <p className="text-slate-505 dark:text-slate-400 text-xs mt-0.5">Export application schemas, rosters, and financial datasets to a secure JSON offline backup.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleBackup}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-505 hover:to-emerald-450 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer h-[44px]"
              >
                <Download className="w-4 h-4" />
                Export SQL/JSON Backup
              </button>

              <button
                type="button"
                onClick={handleLoadDemo}
                className="px-5 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer h-[44px]"
              >
                <Database className="w-4 h-4" />
                Seed Somali Demo Dataset
              </button>
            </div>
          </div>

          {/* Danger zone reset */}
          <div className="bg-rose-50 dark:bg-rose-955 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 font-sans">
            <div>
              <h3 className="font-heading text-lg font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                System Reset (Danger Zone)
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">Permanently erase all registered students, attendance history, generated invoices, and log files.</p>
            </div>
            <button
              type="button"
              onClick={handleResetSystem}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-505 text-white text-xs font-bold rounded-xl transition active:scale-95 cursor-pointer h-[44px]"
            >
              Reset System Database
            </button>
          </div>
        </div>
      )}

      {/* MODAL DIALOG: USER CREATE / EDIT */}
      {userModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-55 font-sans">
          <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl animate-fade-in font-sans">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-700/50">
              <h3 className="text-base font-bold text-slate-855 dark:text-white">
                {editingUser ? 'Modify Staff Account Details' : 'Register New Staff Profile'}
              </h3>
              <button 
                onClick={() => setUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {userActionError && (
              <div className="bg-rose-50 dark:bg-rose-955 border border-rose-200 text-rose-650 dark:text-rose-400 p-3 rounded-lg flex items-center gap-2 text-xs">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{userActionError}</span>
              </div>
            )}

            {userActionSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-955 border border-emerald-250 text-emerald-650 dark:text-emerald-400 p-3 rounded-lg flex items-center gap-2 text-xs">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{userActionSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Full Professional Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 text-xs py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                  placeholder="e.g., Ahmed Warsame"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Secure Login Username</label>
                <input
                  type="text"
                  required
                  disabled={!!editingUser && editingUser.username === 'admin'}
                  className="w-full px-4 text-xs py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="e.g., ahmed123"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">
                  {editingUser ? 'New Password (leave blank to keep current)' : 'Secure Password'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                   className="w-full px-4 text-xs py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Staff Permission Role</label>
                <select
                  disabled={!!editingUser && editingUser.username === 'admin'}
                  className="w-full px-4 text-xs py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50 hover:cursor-pointer"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as any)}
                >
                  <option value="Administrator">Administrator (Full Access)</option>
                  <option value="Accountant">Accountant (Financial Control)</option>
                  <option value="Teacher">Teacher (Attendance & Rosters)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Contact Email Address</label>
                <input
                  type="email"
                  className="w-full px-4 text-xs py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="e.g., contact@academy.com"
                />
              </div>

              {formRole !== 'Administrator' && systemBranches.length > 0 && (
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Associated Campus Branch</label>
                  <select
                    className="w-full px-4 text-xs py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 hover:cursor-pointer"
                    value={formBranchId}
                    onChange={(e) => setFormBranchId(e.target.value)}
                  >
                    {systemBranches.map((br) => (
                      <option key={br.id} value={br.id}>{br.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-750 flex justify-end gap-2 text-xs font-sans">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-655 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 font-bold transition h-[40px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingUser}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-505 text-white rounded-xl font-bold transition flex items-center gap-1.5 h-[40px] cursor-pointer"
                >
                  {submittingUser && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  Save User Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
