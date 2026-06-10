import React, { useState, useEffect } from 'react';
import { BookOpen, Lock, ShieldAlert, KeyRound, UserPlus, ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (token: string, user: { id: string; fullName: string; username: string; role: string; branchId?: string }) => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

export default function Login({ onLoginSuccess }: LoginProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  // Input states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Administrator' | 'Teacher' | 'Accountant'>('Teacher');
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  
  // Forgot password inputs
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch branches on component load
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await fetch('/api/branches');
        if (res.ok) {
          const data = await res.json();
          setBranches(data);
          if (data.length > 0) {
            setSelectedBranchId(data[0].id);
          }
        }
      } catch (err) {
        console.error('Ma rari karo laamaha nidaamka', err);
      }
    };
    fetchBranches();
  }, [mode]);

  const resetForms = () => {
    setError('');
    setSuccess('');
    setUsername('');
    setPassword('');
    setFullName('');
    setEmail('');
    setForgotUsername('');
    setForgotEmail('');
    setNewPassword('');
    setConfirmPassword('');
    setRole('Teacher');
    if (branches.length > 0) {
      setSelectedBranchId(branches[0].id);
    } else {
      setSelectedBranchId('');
    }
  };

  const handleModeChange = (newMode: AuthMode) => {
    resetForms();
    setMode(newMode);
  };

  // 1. Submit Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onLoginSuccess(data.token, data.user);
      } else {
        setError(data.message || 'Invalid username or password! Please use the correct credentials (try admin/123 if applicable).');
      }
    } catch (err) {
      setError('Cannot connect to the backend server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Submit Signup
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName || !username || !email || !password) {
      setError('Please fill in all mandatory fields!');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, username, email, password, role, branchId: selectedBranchId }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess('Account created successfully! Redirecting to login...');
        setTimeout(() => {
          handleModeChange('login');
        }, 2000);
      } else {
        setError(data.message || 'An error occurred during registration.');
      }
    } catch (err) {
      setError('Cannot connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Submit Forgot Password
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!forgotUsername || !forgotEmail || !newPassword || !confirmPassword) {
      setError('Please fill in all required fields!');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match!');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: forgotUsername, email: forgotEmail, newPassword }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess('Your new password has been set successfully! Redirecting...');
        setTimeout(() => {
          handleModeChange('login');
        }, 2000);
      } else {
        setError(data.message || 'Information verification failed. Please check your username and email.');
      }
    } catch (err) {
      setError('Cannot connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-screen" className="min-h-screen bg-slate-50 dark:bg-slate-905 flex items-center justify-center p-4 selection:bg-indigo-505 selection:text-white transition-colors duration-300 font-sans">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700/60 p-8 relative overflow-hidden transition-all duration-300">
        
        {/* Top header decoration */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-750" />

        <div className="flex flex-col items-center justify-center mb-6">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/50 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3 border border-indigo-100/50 dark:border-indigo-900/50 shadow-sm">
            <BookOpen className="w-7 h-7" />
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white">School 26</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 text-center font-medium font-sans">Finance, Fee Records & Attendance Portal</p>
        </div>

        {/* Dynamic Mode Title Banner */}
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold text-indigo-700 bg-indigo-50/60 dark:text-indigo-400 dark:bg-indigo-950/40 tracking-wider uppercase border border-indigo-100/20">
            {mode === 'login' && 'Sign In to Portal'}
            {mode === 'signup' && 'Register New Account'}
            {mode === 'forgot' && 'Reset Your Password'}
          </span>
        </div>

        {/* Error Notification Alert */}
        {error && (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 text-xs rounded-xl p-3.5 mb-6 flex items-start gap-3 shadow-xs">
            <ShieldAlert className="w-4.5 h-4.5 shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Success Notification Alert */}
        {success && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-250 text-emerald-650 dark:text-emerald-400 text-xs rounded-xl p-3.5 mb-6 flex items-start gap-3 shadow-xs">
            <CheckCircle2 className="w-4.5 h-4.5 shrink-0 mt-0.5" />
            <span className="font-medium">{success}</span>
          </div>
        )}

        {/* VIEW 1: LOGIN MODE */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-slate-660 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="username">
                Admin or Teacher Username
              </label>
              <input
                id="username"
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="e.g., admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-slate-660 dark:text-slate-400 text-xs font-semibold" htmlFor="password">
                  Security Password
                </label>
                <button
                  type="button"
                  onClick={() => handleModeChange('forgot')}
                  className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-450 text-[11px] font-bold transition hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <input
                id="password"
                type="password"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-505 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-bold rounded-xl active:scale-[0.99] transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 min-h-[44px] cursor-pointer mt-2"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <Lock className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <span className="text-slate-400 dark:text-slate-500 text-xs">Don't have an account? </span>
              <button
                type="button"
                onClick={() => handleModeChange('signup')}
                className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 font-bold text-xs hover:underline transition cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </form>
        )}

        {/* VIEW 2: SIGNUP MODE */}
        {mode === 'signup' && (
          <form onSubmit={handleSignupSubmit} className="space-y-4">
            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="fullName">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="e.g., Mohamed Ali"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="signupUsername">
                Username (No Spaces)
              </label>
              <input
                id="signupUsername"
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="e.g., mohamed26"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
              />
            </div>

            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="signupEmail">
                Email Address (For password reset)
              </label>
              <input
                id="signupEmail"
                type="email"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="email@school.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="signupPassword">
                Password (Min 4 characters)
              </label>
              <input
                id="signupPassword"
                type="password"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5">
                Assign System Role
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('Teacher')}
                  className={`py-2 text-[11px] font-bold border rounded-xl transition cursor-pointer ${
                    role === 'Teacher'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-550 text-indigo-650 dark:text-indigo-400 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-805'
                  }`}
                >
                  Teacher
                </button>
                <button
                  type="button"
                  onClick={() => setRole('Accountant')}
                  className={`py-2 text-[11px] font-bold border rounded-xl transition cursor-pointer ${
                    role === 'Accountant'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-550 text-indigo-650 dark:text-indigo-400 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-805'
                  }`}
                >
                  Accountant
                </button>
              </div>
            </div>

            {branches.length > 0 && (
              <div>
                <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="signupBranch">
                  Assigned School Branch
                </label>
                <select
                  id="signupBranch"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 hover:cursor-pointer transition"
                  value={selectedBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-505 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-bold rounded-xl active:scale-[0.99] transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 min-h-[44px] cursor-pointer mt-2"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <UserPlus className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('login')}
              className="w-full py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-350 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-805 transition flex items-center justify-center gap-1.5 h-[38px] mt-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
          </form>
        )}

        {/* VIEW 3: FORGOT PASSWORD */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-amber-850 dark:text-amber-400 text-[11px] rounded-xl p-3 flex gap-2 mb-2 font-medium font-sans leading-relaxed">
              <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Enter your registered username and email to reset your security password.</span>
            </div>

            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="forgotUsername">
                Username
              </label>
              <input
                id="forgotUsername"
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="e.g., admin"
                value={forgotUsername}
                onChange={(e) => setForgotUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="forgotEmail">
                Email Address
              </label>
              <input
                id="forgotEmail"
                type="email"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                placeholder="email@school.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
              <div>
                <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="newPassword">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-650 dark:text-slate-400 text-xs font-semibold mb-1.5" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-705 rounded-xl text-slate-800 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-all duration-200"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-505 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-bold rounded-xl active:scale-[0.99] transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 min-h-[44px] cursor-pointer mt-2"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Reset Password</span>
                  <KeyRound className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('login')}
              className="w-full py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-350 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-805 transition flex items-center justify-center gap-1.5 h-[38px] mt-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
          </form>
        )}

        {/* Footer info */}
        <div className="mt-6 text-center border-t border-slate-200 dark:border-slate-700/60 pt-5">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold tracking-wide uppercase">
            100% Secure School Management Hub
          </p>
        </div>

      </div>
    </div>
  );
}
