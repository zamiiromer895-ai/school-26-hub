import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, X, RefreshCw, AlertTriangle, UserPlus } from 'lucide-react';
import { Student } from '../types';

interface StudentsProps {
  onRefreshStats: () => void;
  currentUser?: { id: string; fullName: string; username: string; role: string; branchId?: string } | null;
}

export default function Students({ onRefreshStats, currentUser }: StudentsProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Scoped default branch for non-administrators
  const isUserAdmin = currentUser?.role === 'Administrator';
  const userAssignedBranchId = currentUser?.branchId || '';
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('');

  useEffect(() => {
    if (!isUserAdmin && userAssignedBranchId) {
      setSelectedBranchFilter(userAssignedBranchId);
    }
  }, [currentUser]);
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalEditId, setModalEditId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [branchId, setBranchId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchStudentsAndBranches = async () => {
    setLoading(true);
    try {
      const branchRes = await fetch('/api/branches');
      if (branchRes.ok) {
        const branchData = await branchRes.json();
        setBranches(branchData);
      }

      const res = await fetch('/api/students');
      if (res.ok) {
        const data = await res.json();
        setStudents(data);
      } else {
        setError('Could not load student list.');
      }
    } catch (err) {
      setError('Cannot connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentsAndBranches();
  }, []);

  const openAddModal = () => {
    setModalEditId(null);
    setFullName('');
    setStudentClass('');
    setGender('Male');
    setGuardianPhone('');
    setStatus('active');
    setBranchId(isUserAdmin ? (branches && branches[0] ? branches[0].id : '') : userAssignedBranchId);
    setShowModal(true);
  };

  const openEditModal = (student: Student) => {
    setModalEditId(student.id);
    setFullName(student.fullName);
    setStudentClass(student.class);
    setGender(student.gender);
    setGuardianPhone(student.guardianPhone);
    setStatus(student.status);
    setBranchId(student.branchId || (branches && branches[0] ? branches[0].id : ''));
    setShowModal(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !studentClass.trim()) return;

    setSubmitting(true);
    const payload = {
      fullName: fullName.trim(),
      class: studentClass.trim(),
      gender,
      guardianPhone: guardianPhone.trim(),
      status,
      branchId,
    };

    try {
      const url = modalEditId ? `/api/students/${modalEditId}` : '/api/students';
      const method = modalEditId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowModal(false);
        fetchStudentsAndBranches();
        onRefreshStats();
      } else {
        alert('An error occurred during saving the student records!');
      }
    } catch (err) {
      alert('Could not establish connection to the backend.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete student ${name} and all related records?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/students/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setStudents(students.filter(s => s.id !== id));
        onRefreshStats();
      } else {
        alert('Could not delete the student records!');
      }
    } catch (err) {
      alert('Could not connect to the server.');
    }
  };

  const filteredStudents = students.filter(s => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = s.fullName.toLowerCase().includes(term) ||
           s.class.toLowerCase().includes(term) ||
           s.status.toLowerCase().includes(term);
    const matchesBranch = selectedBranchFilter === '' || s.branchId === selectedBranchFilter;
    return matchesSearch && matchesBranch;
  });

  if (loading && students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Loading student directory...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">Student Directory</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Add, update or remove registered students across school branches.</p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white font-medium px-4 py-2.5 rounded-xl transition duration-200 flex items-center justify-center gap-2 shadow-sm active:scale-95 cursor-pointer text-sm font-sans"
        >
          <Plus className="w-4 h-4" />
          Add New Student
        </button>
      </div>

      {/* Outer Card with Filter & Grid */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs overflow-hidden">
        {/* Filter bar */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-705 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 text-slate-400 dark:text-slate-500 w-5 h-5 pointer-events-none" />
            <input
              type="text"
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/20 transition duration-200"
              placeholder="Search by student name, class, status..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="shrink-0 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Branch:</span>
            {isUserAdmin ? (
              <select
                className="px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 hover:cursor-pointer"
                value={selectedBranchFilter}
                onChange={(e) => setSelectedBranchFilter(e.target.value)}
              >
                <option value="">All Branches</option>
                {branches.map(br => (
                  <option key={br.id} value={br.id}>{br.name}</option>
                ))}
              </select>
            ) : (
              <span className="px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/45 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
                {branches.find(b => b.id === userAssignedBranchId)?.name || 'Assigned Campus'}
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="p-5 text-center text-rose-500 bg-rose-50/50 dark:bg-rose-950/20 border-b border-rose-100 dark:border-rose-950 flex items-center justify-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Desktop Students Table / Mobile Cards */}
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-sm">No students found matching the filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {/* Desktop Table View */}
            <table className="w-full border-collapse text-left text-slate-600 dark:text-slate-300 hidden md:table font-sans">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-850/50 text-slate-400 dark:text-slate-500 font-heading text-xs font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-750">
                   <th className="p-4 pl-6">Student Name</th>
                   <th className="p-4">Class</th>
                   <th className="p-4">Branch</th>
                   <th className="p-4">Gender</th>
                   <th className="p-4">Guardian Phone</th>
                   <th className="p-4">Status</th>
                   <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredStudents.map((student) => {
                  const studentBr = branches.find(b => b.id === student.branchId)?.name || 'Main Campus';
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-750/30 transition-colors duration-200">
                      <td className="p-4 pl-6 font-medium text-slate-800 dark:text-white">{student.fullName}</td>
                      <td className="p-4">{student.class}</td>
                      <td className="p-4">
                        <span className="text-xs font-medium text-indigo-650 bg-indigo-50/60 dark:text-indigo-400 dark:bg-indigo-950/40 px-2 py-1 rounded-lg">
                          {studentBr}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${student.gender === 'Female' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400' : 'bg-slate-100 text-slate-705 dark:bg-slate-700 dark:text-slate-300'}`}>
                          {student.gender}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-xs">{student.guardianPhone || '-'}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full tracking-wider ${student.status === 'active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-450'}`}>
                          {student.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(student)}
                            title="Edit student"
                            className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center transition-colors duration-200"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student.id, student.fullName)}
                            title="Delete student"
                            className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-450 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center transition-colors duration-200"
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

            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/60 p-4 space-y-4">
              {filteredStudents.map((student) => {
                const studentBr = branches.find(b => b.id === student.branchId)?.name || 'Main Campus';
                return (
                  <div key={student.id} className="p-4 bg-slate-50/55 dark:bg-slate-900/10 rounded-xl space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-slate-800 dark:text-white">{student.fullName}</h4>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">{student.class} | {student.gender}</p>
                        <p className="text-[11px] text-indigo-500 dark:text-indigo-400 font-semibold mt-1">Branch: {studentBr}</p>
                      </div>
                      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${student.status === 'active' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-450'}`}>
                        {student.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    {student.guardianPhone && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <strong>Guardian Phone:</strong> <span className="font-mono text-xs">{student.guardianPhone}</span>
                      </div>
                    )}
                    <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/40">
                      <button
                        onClick={() => openEditModal(student)}
                        className="px-3.5 py-2 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-lg text-slate-700 dark:text-slate-300 flex items-center gap-1.5 min-h-[44px]"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteStudent(student.id, student.fullName)}
                        className="px-3.5 py-2 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-600 rounded-lg flex items-center gap-1.5 min-h-[44px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal (Overlay Popup) */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-filter backdrop-blur-sm flex items-center justify-center p-4 z-[999]">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-750 p-6 sm:p-8 animate-fade-in max-h-[90vh] overflow-y-auto font-sans">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-lg font-bold text-slate-850 dark:text-white">
                  {modalEditId ? 'Edit Student Details' : 'Register New Student'}
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                  Student Full Name *
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., Hassan Ali Warsame"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                  Assigned Branch *
                </label>
                {isUserAdmin ? (
                  <select
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 hover:cursor-pointer text-sm"
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                  >
                    {branches.length === 0 ? (
                      <option value="">No branches configured</option>
                    ) : (
                      branches.map(br => (
                        <option key={br.id} value={br.id}>{br.name}</option>
                      ))
                    )}
                  </select>
                ) : (
                  <div className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-755 rounded-xl text-slate-700 dark:text-slate-400 text-sm font-medium">
                    {branches.find(b => b.id === userAssignedBranchId)?.name || 'My Campus'}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                    Class / Grade *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                    placeholder="e.g., Grade 4A or Form 1"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                    Gender
                  </label>
                  <select
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 hover:cursor-pointer"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                  Guardian Phone
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., +25261xxxxxxx"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 text-sm font-medium mb-1.5">
                  Student Status
                </label>
                <select
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 hover:cursor-pointer"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700/60 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-900 transition active:scale-95 min-h-[44px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-505 dark:bg-indigo-550 text-white rounded-xl text-sm font-medium hover:shadow-lg transition active:scale-95 disabled:opacity-50 min-h-[44px] cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Records'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
