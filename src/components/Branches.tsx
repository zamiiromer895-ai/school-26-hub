import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Building2, Plus, MapPin, Edit3, Trash2, Calendar, Users, Check, X, AlertTriangle } from 'lucide-react';

interface Branch {
  id: string;
  name: string;
  location: string;
  createdAt: string;
}

export default function Branches() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states (Add/Edit)
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [students, setStudents] = useState<any[]>([]);

  const fetchBranchesAndData = async () => {
    setLoading(true);
    try {
      const branchRes = await fetch('/api/branches');
      const studentRes = await fetch('/api/students');
      
      if (branchRes.ok && studentRes.ok) {
        setBranches(await branchRes.json());
        setStudents(await studentRes.json());
      }
    } catch (err) {
      setError('Could not load branch information!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranchesAndData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Branch name is highly recommended!');
      return;
    }

    try {
      const url = editId ? `/api/branches/${editId}` : '/api/branches';
      const method = editId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, location })
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to save the branch details.');
      }

      setSuccess(editId ? 'Branch updated successfully!' : 'New school branch established successfully!');
      setName('');
      setLocation('');
      setEditId(null);
      setShowForm(false);
      fetchBranchesAndData();
    } catch (err: any) {
      setError(err.message || 'An error occurred during submission');
    }
  };

  const handleEdit = (branch: Branch) => {
    setEditId(branch.id);
    setName(branch.name);
    setLocation(branch.location);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string, branchName: string) => {
    const studentCount = students.filter(s => s.branchId === id).length;
    if (studentCount > 0) {
      setError(`Campus location "${branchName}" cannot be removed because it holds active registration of ${studentCount} students!`);
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete school branch "${branchName}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/branches/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Could not delete branch.');
      }

      setSuccess('Branch location dropped successfully!');
      fetchBranchesAndData();
    } catch (err: any) {
      setError(err.message || 'An error occurred during deletion.');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-705/50 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-855 dark:text-white flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-indigo-500" />
            Branch Control Panel
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage physical locations, regional campuses, and localized educational branches.</p>
        </div>
        {!showForm && (
          <button 
            onClick={() => { setShowForm(true); setEditId(null); setName(''); setLocation(''); }}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-xs font-sans"
          >
            <Plus className="w-4 h-4" />
            Add New Branch
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3 animate-fade-in">
          <AlertTriangle className="w-5 h-5 text-rose-450 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError('')} className="ml-auto text-slate-400 hover:text-white cursor-pointer">✕</button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-3 animate-fade-in">
          <Check className="w-5 h-5 shrink-0" />
          <span>{success}</span>
          <button onClick={() => setSuccess('')} className="ml-auto text-slate-400 hover:text-white cursor-pointer">✕</button>
        </div>
      )}

      {/* Form Panel */}
      {showForm && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-705/50 shadow-sm font-sans"
        >
          <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              {editId ? 'Modify Branch Details' : 'Register New Campus Branch'}
            </h3>
            <button 
              onClick={() => { setShowForm(false); setEditId(null); }}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="branch_name" className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Branch Location Name *
              </label>
              <input
                id="branch_name"
                type="text"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-4 text-slate-850 dark:text-white text-sm focus:outline-none transition"
                placeholder="e.g., Hodan Campus, Zoobe Intersection"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="branch_loc" className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Geographical Address
              </label>
              <input
                id="branch_loc"
                type="text"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-4 text-slate-850 dark:text-white text-sm focus:outline-none transition"
                placeholder="e.g., Mogadishu, Somalia"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditId(null); }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-650 rounded-xl text-slate-600 dark:text-slate-300 text-sm transition font-semibold cursor-pointer min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-505 text-white rounded-xl text-sm transition font-semibold cursor-pointer shadow-xs min-h-[44px]"
              >
                {editId ? 'Update Campus' : 'Build Branch'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Grid List of current Branches */}
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
        </div>
      ) : branches.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-dashed border-slate-200 dark:border-slate-700 p-12 text-center rounded-2xl flex flex-col items-center justify-center">
          <Building2 className="w-12 h-12 text-slate-350 dark:text-slate-600 mb-3" />
          <h4 className="text-slate-700 dark:text-slate-300 font-bold">No registered campuses found!</h4>
          <p className="text-slate-400 text-sm mt-1 max-w-sm">Use the form toggle button in top right to create your very first regional branch.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
          {branches.map((branch, index) => {
            const studentCount = students.filter(s => s.branchId === branch.id).length;
            const boysCount = students.filter(s => s.branchId === branch.id && s.gender === 'Male').length;
            const girlsCount = students.filter(s => s.branchId === branch.id && s.gender === 'Female').length;

            return (
              <motion.div
                key={branch.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705/40 p-6 rounded-2xl shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Card Header title */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl text-indigo-650 dark:text-indigo-400">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-450 dark:text-slate-450 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 rounded-full font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(branch.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}</span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-800 dark:text-white tracking-tight">{branch.name}</h3>
                  <div className="flex items-center gap-1.5 text-slate-450 dark:text-slate-450 text-xs mt-2.5">
                    <MapPin className="w-4 h-4 text-slate-405" />
                    <span>{branch.location || 'Not Specified'}</span>
                  </div>

                  {/* Branch Stats */}
                  <div className="grid grid-cols-3 gap-2 border-t border-b border-slate-50 dark:border-slate-700/50 py-3.5 my-4">
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total</p>
                      <p className="text-base font-extrabold text-indigo-650 dark:text-indigo-400 mt-1">{studentCount}</p>
                    </div>
                    <div className="text-center border-l border-r border-slate-100 dark:border-slate-700/50 font-sans">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Male</p>
                      <p className="text-sm font-bold text-slate-750 dark:text-slate-300 mt-1">{boysCount}</p>
                    </div>
                    <div className="text-center font-sans">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Female</p>
                      <p className="text-sm font-bold text-slate-750 dark:text-slate-300 mt-1">{girlsCount}</p>
                    </div>
                  </div>
                </div>

                {/* Card Actions inside branches */}
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    onClick={() => handleEdit(branch)}
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-755 border border-slate-100 dark:border-slate-700 rounded-xl text-slate-505 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Edit branch"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(branch.id, branch.name)}
                    className="p-2.5 bg-rose-50/40 hover:bg-rose-100/50 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 border border-rose-100/35 dark:border-rose-900/30 rounded-xl text-rose-500 hover:text-rose-650 dark:hover:text-rose-400 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Delete branch"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
