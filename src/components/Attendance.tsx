import { useState, useEffect } from 'react';
import { Calendar, Save, CheckCircle2, RefreshCw, AlertTriangle } from 'lucide-react';
import { Student, AttendanceRecord, AttendanceStatus } from '../types';

interface AttendanceProps {
  currentUser?: { id: string; fullName: string; username: string; role: string; branchId?: string } | null;
}

export default function Attendance({ currentUser }: AttendanceProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [branches, setBranches] = useState<any[]>([]);
  const isUserAdmin = currentUser?.role === 'Administrator';
  const userAssignedBranchId = currentUser?.branchId || '';
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('');

  useEffect(() => {
    if (!isUserAdmin && userAssignedBranchId) {
      setSelectedBranchFilter(userAssignedBranchId);
    }
  }, [currentUser]);

  const fetchStudentsAndRecords = async (targetDate: string) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      // Fetch branches list
      const branchRes = await fetch('/api/branches');
      if (branchRes.ok) {
        const branchData = await branchRes.json();
        setBranches(branchData);
      }

      // Fetch active students first
      const studentRes = await fetch('/api/students');
      if (studentRes.ok) {
        const studentData = await studentRes.json();
        let filtered = studentData.filter((s: Student) => s.status === 'active');
        
        // Filter based on role clearance boundaries
        if (!isUserAdmin && userAssignedBranchId) {
          filtered = filtered.filter((s: Student) => s.branchId === userAssignedBranchId);
        } else if (selectedBranchFilter) {
          filtered = filtered.filter((s: Student) => s.branchId === selectedBranchFilter);
        }
        
        setStudents(filtered);
      } else {
        setError('Could not load student list.');
        setLoading(false);
        return;
      }

      // Fetch attendance records for this date
      const recordRes = await fetch(`/api/attendance?date=${targetDate}`);
      if (recordRes.ok) {
        const recordData = await recordRes.json();
        setRecords(recordData);
      } else {
        setError('Could not fetch attendance records for this date.');
      }
    } catch (err) {
      setError('Cannot connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentsAndRecords(date);
  }, [date, selectedBranchFilter]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setRecords(prev => {
      const idx = prev.findIndex(r => r.studentId === studentId);
      const timestamp = new Date().toISOString();
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], status };
        return updated;
      } else {
        return [...prev, { studentId, status, timestamp }];
      }
    });
  };

  const markAll = (status: AttendanceStatus) => {
    const timestamp = new Date().toISOString();
    const updated = students.map(s => ({
      studentId: s.id,
      status,
      timestamp
    }));
    setRecords(updated);
  };

  const handleSaveAttendance = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    // Ensure all active students have some status (default to Present if unset)
    const finalizedRecords = students.map(s => {
      const existing = records.find(r => r.studentId === s.id);
      return existing || {
        studentId: s.id,
        status: 'Present' as AttendanceStatus,
        timestamp: new Date().toISOString()
      };
    });

    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, records: finalizedRecords }),
      });

      if (res.ok) {
        setSuccess(`Attendance sheet for date ${date} saved successfully!`);
        setRecords(finalizedRecords);
        setTimeout(() => setSuccess(''), 4000);
      } else {
        setError('An error occurred during saving.');
      }
    } catch (err) {
      setError('Could not connect to the backend server.');
    } finally {
      setSaving(false);
    }
  };

  const getStudentStatus = (studentId: string): AttendanceStatus => {
    const rec = records.find(r => r.studentId === studentId);
    return rec ? rec.status : 'Present'; // default to Present in rendering
  };

  if (loading && students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Fetching attendance records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">Daily Attendance</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Check and record daily presence for active students.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {isUserAdmin ? (
            <select
              className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 h-[44px] hover:cursor-pointer"
              value={selectedBranchFilter}
              onChange={(e) => setSelectedBranchFilter(e.target.value)}
            >
              <option value="">All Branches</option>
              {branches.map(br => (
                <option key={br.id} value={br.id}>{br.name}</option>
              ))}
            </select>
          ) : (
            <span className="px-3.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/45 rounded-xl border border-indigo-100 dark:border-indigo-900/30 flex items-center justify-center h-[44px]">
              Branch: {branches.find(b => b.id === userAssignedBranchId)?.name || 'Assigned Campus'}
            </span>
          )}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 text-slate-400 w-4 h-4 pointer-events-none" />
            <input
              type="date"
              className="pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500 h-[44px] hover:cursor-pointer"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>
          <button
            onClick={handleSaveAttendance}
            disabled={saving}
            className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-505 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 h-[44px] cursor-pointer font-sans"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-205 text-emerald-650 dark:text-emerald-400 p-4 rounded-xl flex items-center gap-2 text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-205 text-rose-650 dark:text-rose-450 p-4 rounded-xl flex items-center gap-2 text-sm animate-fade-in">
          <AlertTriangle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}

      {students.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 p-12 text-center text-slate-500">
          <AlertTriangle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <p className="text-sm">No active students registered in the system yet.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs overflow-hidden">
          {/* Quick Actions Panel */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60 flex flex-wrap gap-3">
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold flex items-center pr-2">Quick Check All:</span>
            <button
              onClick={() => markAll('Present')}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:text-emerald-500 dark:hover:text-emerald-400 rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              All Present
            </button>
            <button
              onClick={() => markAll('Absent')}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-rose-505 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              All Absent
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-slate-600 dark:text-slate-300">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-850/50 text-slate-400 dark:text-slate-500 font-heading text-xs font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-750">
                  <th className="p-4 pl-6 font-semibold">Student Name</th>
                  <th className="p-4 font-semibold">Class</th>
                  <th className="p-4 font-semibold">Attendance Status Option</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 font-sans">
                {students.map((student) => {
                  const currentStatus = getStudentStatus(student.id);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-750/10 transition">
                      <td className="p-4 pl-6 font-medium text-slate-800 dark:text-white">
                        {student.fullName}
                      </td>
                      <td className="p-4 text-sm text-slate-500 dark:text-slate-400">
                        {student.class}
                      </td>
                      <td className="p-4">
                        {/* Attendance radio button group with touch targets >= 44px */}
                        <div className="flex flex-wrap gap-2.5 sm:gap-4 py-1">
                          {(['Present', 'Absent', 'Late', 'Excused'] as AttendanceStatus[]).map((statusOption) => {
                            const isSelected = currentStatus === statusOption;
                            // Beautiful colors for selected buttons
                            let activeClassArr = '';
                            if (statusOption === 'Present') activeClassArr = 'peer-checked:bg-emerald-500 peer-checked:text-white border-emerald-100 text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20';
                            if (statusOption === 'Absent') activeClassArr = 'peer-checked:bg-rose-505 peer-checked:text-white border-rose-100 text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20';
                            if (statusOption === 'Late') activeClassArr = 'peer-checked:bg-amber-500 peer-checked:text-white border-amber-100 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20';
                            if (statusOption === 'Excused') activeClassArr = 'peer-checked:bg-sky-505 peer-checked:text-white border-sky-100 text-sky-600 dark:text-sky-450 bg-sky-50/50 dark:bg-sky-950/20';

                            return (
                              <label key={statusOption} className="relative flex items-center cursor-pointer select-none">
                                <input
                                  type="radio"
                                  name={`attendance_${student.id}`}
                                  value={statusOption}
                                  checked={isSelected}
                                  onChange={() => handleStatusChange(student.id, statusOption)}
                                  className="sr-only peer"
                                />
                                <div className={`px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition duration-150 flex items-center justify-center min-h-[44px] min-w-[76px] check-label ${activeClassArr} peer-checked:shadow-xs ${isSelected ? 'shadow-sm translate-y-[-1px]' : ''}`}>
                                  {statusOption}
                                </div>
                              </label>
                            );
                          })}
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
    </div>
  );
}
