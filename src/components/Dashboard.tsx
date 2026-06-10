import { useEffect, useState } from 'react';
import { Users, UserCheck, DollarSign, AlertCircle, TrendingUp, Calendar, RefreshCw } from 'lucide-react';
import { DashboardStats, SystemSettings } from '../types';

interface DashboardProps {
  settings: SystemSettings;
  currentUser?: { id: string; fullName: string; username: string; role: string; branchId?: string } | null;
}

export default function Dashboard({ settings, currentUser }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [branches, setBranches] = useState<any[]>([]);
  
  const isUserAdmin = currentUser?.role === 'Administrator';
  const userBranchId = currentUser?.branchId || '';
  const [selectedBranch, setSelectedBranch] = useState('');

  // Scale selected branch based on non-admin user
  useEffect(() => {
    if (!isUserAdmin && userBranchId) {
      setSelectedBranch(userBranchId);
    }
  }, [currentUser]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Load branches list if administrator
      if (isUserAdmin && branches.length === 0) {
        const brRes = await fetch('/api/branches');
        if (brRes.ok) {
          const brData = await brRes.json();
          setBranches(brData);
        }
      }

      const activeBranchId = isUserAdmin ? selectedBranch : userBranchId;
      const url = activeBranchId ? `/api/dashboard?branchId=${activeBranchId}` : '/api/dashboard';
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        setError('Could not fetch dashboard analytics.');
      }
    } catch (err) {
      setError('Cannot connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [selectedBranch]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Loading dashboard metrics...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-950 p-6 rounded-2xl text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-slate-800 dark:text-rose-400 font-heading text-lg font-semibold mb-1">An Error Occurred</h3>
        <p className="text-slate-600 dark:text-slate-400 text-sm mb-4">{error || 'No stats found'}</p>
        <button onClick={fetchStats} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-sm font-medium transition duration-200">
          Try Again
        </button>
      </div>
    );
  }

  const currency = settings.currency || 'USD';

  // Find max value in monthly revenue list for scaling chart columns
  const maxCollected = Math.max(...stats.monthlyRevenue.collected, 1);
  const maxPending = Math.max(...stats.monthlyRevenue.pending, 1);
  const chartMax = Math.max(maxCollected + maxPending, 500);

  // Total attendance count
  const totalAttendanceDays = stats.attendanceDistribution.present + 
                             stats.attendanceDistribution.absence + 
                             stats.attendanceDistribution.late + 
                             stats.attendanceDistribution.excused;

  const percentPresent = totalAttendanceDays > 0 ? Math.round((stats.attendanceDistribution.present / totalAttendanceDays) * 100) : 85;
  const percentAbsent = totalAttendanceDays > 0 ? Math.round((stats.attendanceDistribution.absence / totalAttendanceDays) * 100) : 5;
  const percentLate = totalAttendanceDays > 0 ? Math.round((stats.attendanceDistribution.late / totalAttendanceDays) * 100) : 8;
  const percentExcused = totalAttendanceDays > 0 ? Math.round((stats.attendanceDistribution.excused / totalAttendanceDays) * 100) : 2;

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">Dashboard Overview</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Detailed overview analytics for {settings.schoolName}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {isUserAdmin ? (
            <select
              className="px-3.5 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-350 focus:outline-none hover:cursor-pointer min-h-[38px] transition"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
            >
              <option value="">All Branches Stats</option>
              {branches.map(br => (
                <option key={br.id} value={br.id}>{br.name}</option>
              ))}
            </select>
          ) : (
            <span className="px-3 py-2 text-xs font-semibold text-indigo-605 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900/30 flex items-center justify-center min-h-[38px]">
              Branch: {branches.find(b => b.id === userBranchId)?.name || 'Assigned Campus'}
            </span>
          )}
          <div className="flex items-center gap-2 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 px-3.5 py-1.5 rounded-full border border-indigo-100/50 dark:border-indigo-900/30 w-fit h-[38px]">
            <Calendar className="w-3.5 h-3.5" />
            <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center justify-between group hover:border-indigo-500/30 dark:hover:border-indigo-500/30 transition-all duration-300">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block">Total Students</span>
            <span className="text-3xl font-bold text-slate-800 dark:text-white font-heading mt-1 block">{stats.totalStudents}</span>
          </div>
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-100/30 dark:border-indigo-900/40 group-hover:scale-105 transition duration-300">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center justify-between group hover:border-emerald-500/30 dark:hover:border-emerald-500/30 transition-all duration-300">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block">Active Students</span>
            <span className="text-3xl font-bold text-slate-800 dark:text-white font-heading mt-1 block">{stats.activeStudents}</span>
          </div>
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100/30 dark:border-emerald-900/40 group-hover:scale-105 transition duration-300">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center justify-between group hover:border-sky-500/30 dark:hover:border-sky-500/30 transition-all duration-300">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block">Collected Fees</span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white font-heading mt-1 block">
              {currency === 'USD' ? '$' : currency + ' '}{stats.collectedFees.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="w-12 h-12 bg-sky-50 dark:bg-sky-950/40 rounded-xl flex items-center justify-center text-sky-600 dark:text-sky-400 border border-sky-100/30 dark:border-sky-900/40 group-hover:scale-105 transition duration-300">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center justify-between group hover:border-amber-500/30 dark:hover:border-amber-500/30 transition-all duration-300">
          <div>
            <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider block">Pending Fees</span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white font-heading mt-1 block">
              {currency === 'USD' ? '$' : currency + ' '}{stats.pendingFees.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-400 border border-amber-100/30 dark:border-amber-900/40 group-hover:scale-105 transition duration-300">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Visual Analytics Block */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Chart Card */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              <h3 className="font-heading text-lg font-semibold text-slate-800 dark:text-white">Monthly Revenue (6 Months)</h3>
            </div>
            <div className="flex gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-emerald-500"></span> Collected</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-amber-500"></span> Pending</span>
            </div>
          </div>

          {/* Bar Charts Custom SVG/CSS Wrapper */}
          <div className="h-64 flex items-end gap-4 sm:gap-6 pt-4 border-b border-slate-100 dark:border-slate-700 pb-2">
            {stats.monthlyRevenue.months.map((month, idx) => {
              const coll = stats.monthlyRevenue.collected[idx] || 0;
              const pend = stats.monthlyRevenue.pending[idx] || 0;
              const total = coll + pend;

              const percentColl = total > 0 ? (coll / chartMax) * 100 : 0;
              const percentPend = total > 0 ? (pend / chartMax) * 100 : 0;

              return (
                <div key={month} className="flex-1 flex flex-col items-center h-full group relative">
                  {/* Tooltip on Hover */}
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 bg-slate-800 dark:bg-slate-900 text-white text-[10px] p-2 rounded-lg shadow-lg z-10 pointer-events-none transition duration-200 text-center min-w-[80px]">
                    <p className="font-semibold text-emerald-400">Collected: ${coll}</p>
                    <p className="font-semibold text-amber-400">Pending: ${pend}</p>
                  </div>
                  <div className="w-full flex-1 flex flex-col justify-end gap-1 px-1 sm:px-2">
                    {/* Pending part */}
                    {percentPend > 0 && (
                      <div 
                        style={{ height: `${percentPend}%` }} 
                        className="w-full bg-amber-400 dark:bg-amber-500 rounded-t-sm transition-all duration-500"
                      />
                    )}
                    {/* Collected part */}
                    {percentColl > 0 && (
                      <div 
                        style={{ height: `${percentColl}%` }} 
                        className="w-full bg-emerald-500 dark:bg-emerald-600 rounded-b-sm rounded-t-xs transition-all duration-500"
                      />
                    )}
                  </div>
                  <span className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-3">{month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Attendance Distribution Card */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <div className="flex items-center gap-2 mb-6">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <h3 className="font-heading text-lg font-semibold text-slate-800 dark:text-white">Attendance Rate</h3>
          </div>

          <div className="space-y-6">
            {/* Present progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Present
                </span>
                <span className="font-bold text-slate-800 dark:text-white">{percentPresent}%</span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div style={{ width: `${percentPresent}%` }} className="h-full bg-emerald-500 rounded-full" />
              </div>
            </div>

            {/* Absent progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Absent
                </span>
                <span className="font-bold text-slate-800 dark:text-white">{percentAbsent}%</span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div style={{ width: `${percentAbsent}%` }} className="h-full bg-rose-500 rounded-full" />
              </div>
            </div>

            {/* Late progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Late
                </span>
                <span className="font-bold text-slate-800 dark:text-white">{percentLate}%</span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div style={{ width: `${percentLate}%` }} className="h-full bg-amber-500 rounded-full" />
              </div>
            </div>

            {/* Excused progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span> Excused
                </span>
                <span className="font-bold text-slate-800 dark:text-white">{percentExcused}%</span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div style={{ width: `${percentExcused}%` }} className="h-full bg-sky-500 rounded-full" />
              </div>
            </div>
          </div>

          <div className="mt-8 bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/40 p-4 rounded-xl text-center">
            <span className="text-slate-400 dark:text-slate-500 text-[10px] uppercase font-bold tracking-wider">Quick Insight</span>
            <p className="text-slate-600 dark:text-slate-300 text-xs mt-1 leading-relaxed">
              Students keep an incredibly stable attendance record, with present rates hovering around <strong className="text-emerald-500 font-semibold">{percentPresent}%</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
