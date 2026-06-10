import { useState } from 'react';
import { Download, FileText, CheckCircle, RefreshCw } from 'lucide-react';

export default function Reports() {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleDownload = async (type: string, filename: string) => {
    setDownloading(type);
    setSuccess(null);
    try {
      let url = '';
      if (type === 'students') url = '/api/students';
      else if (type === 'fees') url = '/api/fees';
      else if (type === 'attendance') {
        const today = new Date().toISOString().split('T')[0];
        url = `/api/attendance?date=${today}`;
      }

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(downloadUrl);
        
        const label = type === 'students' ? 'Student directory' : type === 'fees' ? 'Fees and financial database' : "Today's attendance worksheet";
        setSuccess(`${label} file has been exported successfully!`);
        setTimeout(() => setSuccess(null), 4000);
      } else {
        alert('An error occurred while generating the report.');
      }
    } catch (err) {
      alert('Could not establish connection to the server.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">Database Reports</h2>
        <p className="text-slate-505 dark:text-slate-400 text-sm mt-1">Browse, analyze, and export active JSON report structures of your organization.</p>
      </div>

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-250 text-emerald-650 dark:text-emerald-400 p-4 rounded-xl flex items-center gap-2 text-sm animate-fade-in max-w-xl">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Student roster report */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-slate-800 dark:text-white">Student Roster</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              Export the complete student roster directory, with details about their status, classes, global branches, and guardian contacts.
            </p>
          </div>
          <button
            onClick={() => handleDownload('students', 'student_roster.json')}
            disabled={downloading !== null}
            className="w-full mt-6 py-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 border border-slate-200 dark:border-slate-805 text-slate-750 dark:text-slate-300 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer h-[44px] font-sans"
          >
            {downloading === 'students' ? (
              <RefreshCw className="w-4 h-4 animate-spin text-slate-500" />
            ) : (
              <Download className="w-4 h-4 text-slate-550" />
            )}
            Download JSON
          </button>
        </div>

        {/* Financial reports */}
        <div className="bg-white dark:bg-slate-805 p-6 rounded-2xl border border-slate-100 dark:border-slate-705 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-slate-800 dark:text-white">Financial Ledger</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              Export financial ledgers including invoices, student fees collected, pending balances, and payment audit logs.
            </p>
          </div>
          <button
            onClick={() => handleDownload('fees', 'financial_fees_report.json')}
            disabled={downloading !== null}
            className="w-full mt-6 py-2.5 bg-slate-50 hover:bg-slate-105 dark:bg-slate-900 dark:hover:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 border border-slate-200 dark:border-slate-805 text-slate-750 dark:text-slate-300 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer h-[44px] font-sans"
          >
            {downloading === 'fees' ? (
              <RefreshCw className="w-4 h-4 animate-spin text-slate-500" />
            ) : (
              <Download className="w-4 h-4 text-slate-550" />
            )}
            Download JSON
          </button>
        </div>

        {/* Attendance reports */}
        <div className="bg-white dark:bg-slate-805 p-6 rounded-2xl border border-slate-100 dark:border-slate-705 shadow-xs flex flex-col justify-between group hover:shadow-md transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-slate-800 dark:text-white">Today's Attendance</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              Export today's compiled attendance matrix containing status codes of present, absent, late, or excused students.
            </p>
          </div>
          <button
            onClick={() => handleDownload('attendance', 'daily_attendance_today.json')}
            disabled={downloading !== null}
            className="w-full mt-6 py-2.5 bg-slate-50 hover:bg-slate-105 dark:bg-slate-900 dark:hover:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 border border-slate-200 dark:border-slate-805 text-slate-750 dark:text-slate-300 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer h-[44px] font-sans"
          >
            {downloading === 'attendance' ? (
              <RefreshCw className="w-4 h-4 animate-spin text-slate-500" />
            ) : (
              <Download className="w-4 h-4 text-slate-550" />
            )}
            Download JSON
          </button>
        </div>
      </div>
    </div>
  );
}
