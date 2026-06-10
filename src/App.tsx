import { useState, useEffect } from 'react';
import { 
  PieChart, 
  Users, 
  Calendar, 
  CreditCard, 
  FileText, 
  Settings as SettingsIcon, 
  LogOut, 
  Menu, 
  X, 
  BookOpen, 
  Sun, 
  Moon, 
  Lock,
  Building2
} from 'lucide-react';

import { SystemSettings } from './types';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Students from './components/Students';
import Attendance from './components/Attendance';
import Fees from './components/Fees';
import Reports from './components/Reports';
import Settings from './components/Settings';
import Onboarding from './components/Onboarding';
import Branches from './components/Branches';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; fullName: string; username: string; role: string; branchId?: string } | null>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'students' | 'attendance' | 'fees' | 'reports' | 'settings'>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loadingSettings, setLoadingSettings] = useState(true);
  
  const [settings, setSettings] = useState<SystemSettings>({
    schoolName: "",
    currency: "USD",
    feeAmount: 50,
    attendanceRules: "Strict 8:00 AM",
    systemTheme: "light",
    academicYear: "2026/2027",
    allowSelfRegistration: false,
    backupInterval: "manual",
    isSetupCompleted: false
  });

  // Fetch initial settings & check authentication
  useEffect(() => {
    const checkAuthAndSettings = async () => {
      // Check local authorization
      const isAuth = sessionStorage.getItem('dugsiga_2026_auth') === 'true';
      if (isAuth) {
        setIsAuthenticated(true);
        const storedUser = sessionStorage.getItem('dugsiga_2026_user');
        if (storedUser) {
          try {
            setCurrentUser(JSON.parse(storedUser));
          } catch (e) {}
        }
      }

      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const apiSettings = await res.json();
          setSettings(apiSettings);
          setTheme(apiSettings.systemTheme || 'light');
        }
      } catch (err) {
        console.error('Ma rari karo dejinta!', err);
      } finally {
        setLoadingSettings(false);
      }
    };
    checkAuthAndSettings();
  }, []);

  // Update theme class on root
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Inactivity timeout of 15 minutes
  useEffect(() => {
    let timeoutId: number;

    const resetInactivityTimer = () => {
      window.clearTimeout(timeoutId);
      if (isAuthenticated) {
        timeoutId = window.setTimeout(() => {
          handleLogout();
          console.log('Session expired due to inactivity.');
        }, 15 * 60 * 1000); // 15 mins
      }
    };

    const events = ['click', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => {
      window.addEventListener(event, resetInactivityTimer);
    });

    resetInactivityTimer();

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach(event => {
        window.removeEventListener(event, resetInactivityTimer);
      });
    };
  }, [isAuthenticated]);

  const handleLoginSuccess = (token: string, user: { id: string; fullName: string; username: string; role: string }) => {
    sessionStorage.setItem('dugsiga_2026_auth', 'true');
    sessionStorage.setItem('dugsiga_2026_user', JSON.stringify(user));
    setCurrentUser(user);
    setIsAuthenticated(true);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    sessionStorage.removeItem('dugsiga_2026_auth');
    sessionStorage.removeItem('dugsiga_2026_user');
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  const handleUpdateSettings = (newSettings: SystemSettings) => {
    setSettings(newSettings);
    setTheme(newSettings.systemTheme);
  };

  const handleOnboardingComplete = (newSettings: SystemSettings) => {
    setSettings(newSettings);
    setTheme(newSettings.systemTheme || 'light');
  };

  const triggerStatsRefresh = () => {
    // For manual force refresh triggers
  };

  if (loadingSettings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (settings.isSetupCompleted === false) {
    return <Onboarding onOnboardingComplete={handleOnboardingComplete} />;
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className={`min-h-screen flex bg-slate-50 dark:bg-slate-905 transition-colors duration-300 font-sans`}>
      
      {/* SIDEBAR NAVIGATION - DESKTOP & MOBILE TRANSITION */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700/60 flex flex-col transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Brand header */}
        <div className="h-18 flex items-center justify-between px-6 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="font-heading text-lg font-bold tracking-tight text-slate-850 dark:text-white">School 26 Hub</span>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)} 
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 md:hidden transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          <button
            onClick={() => { setCurrentView('dashboard'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
              currentView === 'dashboard' 
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <PieChart className="w-5 h-5 shrink-0" />
            Dashboard
          </button>

          <button
            onClick={() => { setCurrentView('students'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
              currentView === 'students' 
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-5 h-5 shrink-0" />
            Students
          </button>

          <button
            onClick={() => { setCurrentView('attendance'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
              currentView === 'attendance' 
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Calendar className="w-5 h-5 shrink-0" />
            Attendance
          </button>

          <button
            onClick={() => { setCurrentView('fees'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
              currentView === 'fees' 
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <CreditCard className="w-5 h-5 shrink-0" />
            Finances & Fees
          </button>

          <button
            onClick={() => { setCurrentView('reports'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
              currentView === 'reports' 
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-5 h-5 shrink-0" />
            Reports
          </button>

          {currentUser?.role === 'Administrator' && (
            <button
              onClick={() => { setCurrentView('branches'); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
                currentView === 'branches' 
                  ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Building2 className="w-5 h-5 shrink-0" />
              Branches
            </button>
          )}
        </nav>

        {/* Sidebar Footer - Settings and Logout */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-700/60 space-y-1">
          <button
            onClick={() => { setCurrentView('settings'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
              currentView === 'settings' 
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-650 dark:text-indigo-400' 
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <SettingsIcon className="w-5 h-5 shrink-0" />
            Settings
          </button>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* Backdrop overlay for mobile sidebar */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)} 
          className="fixed inset-0 z-40 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* MAIN CONTAINER CONTENT */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header of Main Panel */}
        <header className="h-18 min-h-[72px] bg-white/80 dark:bg-slate-800/80 backdrop-filter backdrop-blur-md border-b border-slate-150/70 dark:border-slate-700/50 flex items-center justify-between px-6 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 md:hidden transition min-w-[44px] min-h-[44px]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold text-indigo-600 bg-indigo-50/60 dark:text-indigo-400 dark:bg-indigo-950/40 border border-indigo-100/30 dark:border-indigo-900/30 tracking-wider uppercase">
              Production Environment (Live)
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick light/dark toggler */}
            <button
              onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-250 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? (
                <Moon className="w-5 h-5" />
              ) : (
                <Sun className="w-5 h-5" />
              )}
            </button>

            <div className="h-8 w-px bg-slate-100 dark:bg-slate-755 hidden sm:block" />

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800 dark:text-white">{currentUser?.fullName || 'Admin User'}</p>
                <p className="text-[10px] text-indigo-500 dark:text-indigo-400 font-semibold uppercase tracking-wider">{currentUser?.role || 'Super Administrator'}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white font-bold flex items-center justify-center shadow-xs text-sm border-2 border-white dark:border-slate-800 select-none">
                {currentUser ? currentUser.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'AD'}
              </div>
            </div>
          </div>
        </header>

        {/* View render hub */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="w-full max-w-7xl mx-auto h-full">
            {currentView === 'dashboard' && <Dashboard settings={settings} currentUser={currentUser} />}
            {currentView === 'students' && <Students onRefreshStats={triggerStatsRefresh} currentUser={currentUser} />}
            {currentView === 'attendance' && <Attendance currentUser={currentUser} />}
            {currentView === 'fees' && <Fees settings={settings} onRefreshStats={triggerStatsRefresh} currentUser={currentUser} />}
            {currentView === 'reports' && <Reports currentUser={currentUser} />}
            {currentView === 'settings' && <Settings settings={settings} onUpdateSettings={handleUpdateSettings} />}
            {currentView === 'branches' && <Branches />}
          </div>
        </main>
      </div>

    </div>
  );
}
