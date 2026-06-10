import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Clock, X, RefreshCw, AlertTriangle, CheckCircle2, History } from 'lucide-react';
import { Student, FeeRecord, SystemSettings } from '../types';

interface FeesProps {
  settings: SystemSettings;
  onRefreshStats: () => void;
  currentUser?: { id: string; fullName: string; username: string; role: string; branchId?: string } | null;
}

export default function Fees({ settings, onRefreshStats, currentUser }: FeesProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [fees, setFees] = useState<Record<string, FeeRecord[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals state
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState<FeeRecord | null>(null);

  // Form states
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [month, setMonth] = useState('June');
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [amount, setAmount] = useState(() => settings.feeAmount || 50);
  const [paidAmount, setPaidAmount] = useState(0);
  const [editingFeeId, setEditingFeeId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Students
      const studentRes = await fetch('/api/students');
      let loadedStudents: Student[] = [];
      if (studentRes.ok) {
        loadedStudents = await studentRes.json();
        const activeLoaded = loadedStudents.filter(s => s.status === 'active');
        
        // Scope students based on login branch assignment
        if (currentUser && currentUser.role !== 'Administrator') {
          const uBranchId = currentUser.branchId || '';
          setStudents(activeLoaded.filter(s => s.branchId === uBranchId));
        } else {
          setStudents(activeLoaded);
        }
      } else {
        setError('Could not fetch active student list.');
      }

      // 2. Fetch Fees
      const feeRes = await fetch('/api/fees');
      if (feeRes.ok) {
        const feeData = await feeRes.json();
        setFees(feeData);
      } else {
        setError('Could not load financial records.');
      }
    } catch (err) {
      setError('Cannot connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingFeeId(null);
    setSelectedStudentId(students[0]?.id || '');
    setMonth('June');
    setYear(new Date().getFullYear());
    setAmount(settings.feeAmount || 50);
    setPaidAmount(0);
    setShowInvoiceModal(true);
  };

  const openEditModal = (fee: FeeRecord) => {
    setEditingFeeId(fee.id);
    setSelectedStudentId(fee.studentId);
    setMonth(fee.month);
    setYear(fee.year);
    setAmount(fee.amount);
    setPaidAmount(fee.paidAmount);
    setShowInvoiceModal(true);
  };

  const openHistoryModal = (fee: FeeRecord) => {
    setSelectedFee(fee);
    setShowHistoryModal(true);
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      alert('Please select a student!');
      return;
    }

    setSubmitting(true);
    const payload = {
      studentId: selectedStudentId,
      month,
      year: Number(year),
      amount: Number(amount),
      paidAmount: Number(paidAmount),
    };

    try {
      const url = editingFeeId ? `/api/fees/${editingFeeId}` : '/api/fees';
      const method = editingFeeId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSuccess(editingFeeId ? 'Invoice has been updated successfully!' : 'New fee invoice created successfully!');
        setShowInvoiceModal(false);
        fetchData();
        onRefreshStats();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        alert('An error occurred during submission.');
      }
    } catch (err) {
      alert('Could not establish server connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFee = async (feeId: string, studentId: string) => {
    if (!confirm('Are you absolutely sure you want to permanently delete this invoice and payment history?')) return;

    try {
      const res = await fetch(`/api/fees/${feeId}?studentId=${studentId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setSuccess('Invoice removed successfully.');
        fetchData();
        onRefreshStats();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        alert('An error occurred while deleting.');
      }
    } catch (err) {
      alert('Cannot connect to the server.');
    }
  };

  // Compile all fees from records and sort by recent
  const allFeeRecordsJoined: FeeRecord[] = [];
  Object.keys(fees).forEach(sid => {
    const matchingStudent = students.find(s => s.id === sid);
    const sName = matchingStudent ? matchingStudent.fullName : 'Inactive Student';
    const sClass = matchingStudent ? matchingStudent.class : '';

    if (matchingStudent) {
      fees[sid].forEach(fee => {
        allFeeRecordsJoined.push({
          ...fee,
          studentName: `${sName} (${sClass})`
        });
      });
    }
  });

  allFeeRecordsJoined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const monthsList = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  if (loading && allFeeRecordsJoined.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Loading fee invoice databases...</p>
      </div>
    );
  }

  const currencySign = settings.currency || 'USD';

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">Finances & Fees</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage monthly school fee collections, generate invoices, and trace transaction histories.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-505 text-white font-semibold px-4 py-2.5 rounded-xl transition duration-150 flex items-center justify-center gap-2 active:scale-95 h-[44px] cursor-pointer text-sm font-sans"
        >
          <Plus className="w-4 h-4" />
          Create New Invoice
        </button>
      </div>

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-205 text-emerald-650 dark:text-emerald-400 p-4 rounded-xl flex items-center gap-2 text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5" />
          <span>{success}</span>
        </div>
      )}

      {error ? (
        <div className="p-6 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-2xl text-center">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <p className="text-sm text-slate-700 dark:text-rose-400 font-semibold">{error}</p>
        </div>
      ) : allFeeRecordsJoined.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 p-12 text-center rounded-2xl border border-slate-100 dark:border-slate-700/60 text-slate-400">
          <Clock className="w-12 h-12 text-slate-350 mx-auto mb-3" />
          <p className="text-sm">No registered student fee invoices found in the system yet.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs overflow-hidden">
          <div className="overflow-x-auto font-sans">
            <table className="w-full text-left text-slate-600 dark:text-slate-300">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-850/50 text-slate-400 dark:text-slate-500 font-heading text-xs font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-750">
                  <th className="p-4 pl-6">Student & Class</th>
                  <th className="p-4">Billing Period</th>
                  <th className="p-4">Amount Invoice</th>
                  <th className="p-4">Amount Paid</th>
                  <th className="p-4">Remaining Balance</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {allFeeRecordsJoined.map((fee) => {
                  const pending = Math.max(fee.amount - fee.paidAmount, 0);
                  return (
                    <tr key={fee.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-755/10 transition">
                      <td className="p-4 pl-6 font-medium text-slate-850 dark:text-white">
                        {fee.studentName}
                      </td>
                      <td className="p-4 text-sm font-medium">
                        {fee.month} {fee.year}
                      </td>
                      <td className="p-4 font-mono text-xs">
                        {currencySign === 'USD' ? '$' : currencySign + ' '}{fee.amount.toFixed(2)}
                      </td>
                      <td className="p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                        {currencySign === 'USD' ? '$' : currencySign + ' '}{fee.paidAmount.toFixed(2)}
                      </td>
                      <td className="p-4 font-mono text-xs text-rose-500 dark:text-rose-450 font-semibold">
                        {currencySign === 'USD' ? '$' : currencySign + ' '}{pending.toFixed(2)}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full tracking-wider ${
                          fee.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' :
                          fee.status === 'partial' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' :
                          'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                        }`}>
                          {fee.status === 'paid' ? 'Paid' : fee.status === 'partial' ? 'Partial' : 'Unpaid'}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex justify-end gap-1.5 sm:gap-2">
                          <button
                            onClick={() => openEditModal(fee)}
                            title="Edit Invoice / Collect Payment"
                            className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openHistoryModal(fee)}
                            title="View Payment History"
                            className="p-2 text-slate-400 hover:text-sky-505 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                          >
                            <Clock className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteFee(fee.id, fee.studentId)}
                            title="Delete Invoice"
                            className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE/EDIT INVOICE MODAL */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-filter backdrop-blur-sm flex items-center justify-center p-4 z-[999]">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-750 p-6 sm:p-8 animate-fade-in max-h-[90vh] overflow-y-auto font-sans">
            <div className="flex justify-between items-center mb-6 font-sans">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                  <Plus className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-lg font-bold text-slate-850 dark:text-white">
                  {editingFeeId ? 'Update & Record Payment' : 'Create Student Invoice'}
                </h3>
              </div>
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice} className="space-y-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                  Select Student *
                </label>
                <select
                  disabled={editingFeeId !== null}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 disabled:opacity-60 hover:cursor-pointer"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  required
                >
                  <option value="">Please choose an active student...</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.class})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                    Month *
                  </label>
                  <select
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 hover:cursor-pointer"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    required
                  >
                    {monthsList.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                    Year *
                  </label>
                  <input
                    type="number"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                    Required Tuition Amount ({currencySign}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                    Collected / Paid Amount ({currencySign})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={amount}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700/60 mt-6 font-sans">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-900 transition active:scale-95 min-h-[44px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium hover:shadow-lg transition active:scale-95 disabled:opacity-50 min-h-[44px] cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Records'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUDIT HISTORY MODAL */}
      {showHistoryModal && selectedFee && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-filter backdrop-blur-sm flex items-center justify-center p-4 z-[999]">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-750 p-6 sm:p-8 animate-fade-in max-h-[85vh] overflow-y-auto font-sans">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 dark:border-slate-700/60 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-slate-855 dark:text-white">
                    Fee Payment History
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Audit trail logs for invoice #{selectedFee.id.slice(0, 8)}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedFee(null);
                  setShowHistoryModal(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 font-sans">
              {selectedFee.history && selectedFee.history.length > 0 ? (
                <div className="relative border-l-2 border-slate-100 dark:border-slate-700 ml-4 pl-6 space-y-6">
                  {selectedFee.history.map((h, i) => (
                    <div key={i} className="relative">
                      {/* Timeline dot */}
                      <span className="absolute -left-[31px] top-1 w-4.5 h-4.5 rounded-full border-2 border-white dark:border-slate-800 bg-sky-500 flex items-center justify-center shadow-xs" />
                      <div>
                        <p className="text-sm font-semibold text-slate-850 dark:text-white leading-tight">
                          {h.action}
                        </p>
                        <p className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 mt-1">
                          Amount: {currencySign === 'USD' ? '$' : currencySign + ' '}{h.amount.toFixed(2)}
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-mono">
                          {new Date(h.date).toLocaleString('en-US')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-450 text-sm text-center">No historic logs recorded for this invoice yet.</p>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700/60 mt-8">
              <button
                onClick={() => {
                  setSelectedFee(null);
                  setShowHistoryModal(false);
                }}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-650 text-slate-800 dark:text-white rounded-xl text-sm font-semibold transition active:scale-95 cursor-pointer min-h-[44px]"
              >
                Close Trace Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
