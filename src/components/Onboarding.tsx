import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, GraduationCap, Building2, User, Mail, Lock, ShieldCheck, ChevronRight, Check } from 'lucide-react';

interface OnboardingProps {
  onOnboardingComplete: (settings: any) => void;
}

export default function Onboarding({ onOnboardingComplete }: OnboardingProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Form states
  const [schoolName, setSchoolName] = useState('');
  const [branchName, setBranchName] = useState('Primary Branch');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!schoolName.trim()) {
      setError('Please enter the full school name!');
      return;
    }
    if (!branchName.trim()) {
      setError('Please enter the primary branch/location name!');
      return;
    }

    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!adminFullName.trim() || !adminUsername.trim() || !adminEmail.trim() || !adminPassword.trim()) {
      setError('Please fill in all administrator credential fields!');
      return;
    }

    if (adminPassword.length < 4) {
      setError('The security password must be at least 4 characters long!');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName,
          branchName,
          adminFullName,
          adminUsername,
          adminPassword,
          adminEmail
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'An error occurred during onboarding configuration saving.');
      }

      setSuccess(true);
      setTimeout(async () => {
        // Fetch new settings to refresh the parent App component
        const settingsRes = await fetch('/api/settings');
        if (settingsRes.ok) {
          const updatedSettings = await settingsRes.json();
          onOnboardingComplete(updatedSettings);
        } else {
          onOnboardingComplete({ schoolName, isSetupCompleted: true });
        }
      }, 1500);

    } catch (err: any) {
      setError(err.message || 'Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white font-sans overflow-hidden py-12 px-4 relative">
      {/* Background ambient aesthetic */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-xl bg-slate-800/85 backdrop-blur-md border border-slate-700/60 p-8 sm:p-10 rounded-3xl shadow-2xl relative z-10"
      >
        {/* Brand logo header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="p-3 bg-gradient-to-tr from-indigo-500 to-indigo-600 rounded-2xl shadow-lg mb-4">
            <GraduationCap className="w-8 h-8 text-white text-emerald-300" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight font-heading bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
            School System Onboarding
          </h1>
          <p className="text-slate-400 text-sm mt-2 max-w-md">
            Welcome to the modern school and campus management platform. Please start the configuration to launch the system.
          </p>

          {/* Stepper indicators */}
          <div className="flex items-center gap-2 mt-6">
            <span className={`h-2 rounded-full transition-all duration-300 ${step === 1 ? 'w-8 bg-indigo-500' : 'w-2 bg-slate-600'}`} />
            <span className={`h-2 rounded-full transition-all duration-300 ${step === 2 ? 'w-8 bg-indigo-500' : 'w-2 bg-slate-600'}`} />
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-2.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        {success ? (
          <motion.div 
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="text-center py-8 flex flex-col items-center justify-center"
          >
            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 border-2 border-emerald-500/30 rounded-full flex items-center justify-center mb-5">
              <Check className="w-8 h-8 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-white">System Onboarded Successfully!</h3>
            <p className="text-slate-400 text-sm mt-2">Your school has been configured. Redirecting to dashboard...</p>
          </motion.div>
        ) : (
          <form onSubmit={step === 1 ? handleNextStep : handleSubmit} className="space-y-6">
            {step === 1 ? (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-5"
              >
                <div className="border-b border-slate-700/50 pb-2 mb-4">
                  <h3 className="text-base font-semibold text-slate-200 flex items-center gap-2">
                    <Building2 className="w-4.5 h-4.5 text-indigo-400" />
                    School & Core Branch Info
                  </h3>
                </div>

                <div className="space-y-2">
                  <label htmlFor="schoolName" className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    School or Sponsor Name <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="schoolName"
                      type="text"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl py-3 pl-11 pr-4 text-slate-100 text-sm focus:outline-none transition"
                      placeholder="e.g., Al-Ansar High School"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      required
                    />
                    <BookOpen className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="branchName" className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Primary Branch / Campus <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="branchName"
                      type="text"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl py-3 pl-11 pr-4 text-slate-100 text-sm focus:outline-none transition"
                      placeholder="e.g., Main Campus or Hodan Branch"
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      required
                    />
                    <Building2 className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-400" />
                  </div>
                  <p className="text-[11px] text-slate-400">You can create additional branches or change names inside the settings panel later.</p>
                </div>

                <button
                  id="btn-next-step"
                  type="submit"
                  className="w-full mt-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  Continue to Credentials
                  <ChevronRight className="w-4 h-4" />
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-5"
              >
                <div className="border-b border-slate-700/50 pb-2 mb-4 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-200 flex items-center gap-2">
                    <ShieldCheck className="w-4.5 h-4.5 text-indigo-400" />
                    Super Administrator Credentials
                  </h3>
                  <button 
                    type="button" 
                    onClick={() => setStep(1)} 
                    className="text-xs text-indigo-400 hover:underline cursor-pointer"
                  >
                    Back to School Form
                  </button>
                </div>

                <div className="space-y-2">
                  <label htmlFor="adminFullName" className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Super Admin Full Name <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="adminFullName"
                      type="text"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl py-2.5 pl-11 pr-4 text-slate-100 text-sm focus:outline-none transition"
                      placeholder="e.g., Omar Mohamed Cilmi"
                      value={adminFullName}
                      onChange={(e) => setAdminFullName(e.target.value)}
                      required
                    />
                    <User className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="adminUsername" className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Username <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="adminUsername"
                        type="text"
                        className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl py-2.5 pl-11 pr-4 text-slate-100 text-sm focus:outline-none transition"
                        placeholder="admin"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        required
                      />
                      <User className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="adminEmail" className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Email address <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="adminEmail"
                        type="email"
                        className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl py-2.5 pl-11 pr-4 text-slate-100 text-sm focus:outline-none transition"
                        placeholder="admin@school.com"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        required
                      />
                      <Mail className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="adminPassword" className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Security Password <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="adminPassword"
                      type="password"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl py-2.5 pl-11 pr-4 text-slate-100 text-sm focus:outline-none transition"
                      placeholder="••••••••"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                    />
                    <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                  </div>
                </div>

                <button
                  id="btn-complete-setup"
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6 py-3.5 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-700 text-white font-semibold rounded-xl text-sm transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? 'Initializing Core Database...' : 'Complete Onboarding & Setup'}
                  {!loading && <Check className="w-4.5 h-4.5" />}
                </button>
              </motion.div>
            )}
          </form>
        )}
      </motion.div>
    </div>
  );
}
