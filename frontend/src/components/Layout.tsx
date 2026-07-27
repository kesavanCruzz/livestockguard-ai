import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore } from '../store/livestockStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { 
  LayoutDashboard, 
  BellRing, 
  History, 
  BarChart3, 
  Cpu, 
  Settings as SettingsIcon, 
  Info, 
  LogOut, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  ShieldAlert,
  Wifi,
  WifiOff
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { stats } = useLivestockStore();
  const { connected } = useWebSocket(); // Hook activates WS connection
  const location = useLocation();
  const navigate = useNavigate();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(
    (localStorage.getItem('theme') as 'light' | 'dark') || 'dark'
  );

  // Initialize theme on load
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const navItems = [
    { name: 'Herd Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Anomaly Feed', path: '/feed', icon: BellRing, badge: stats.active_alerts_count },
    { name: 'Alert History', path: '/alerts', icon: History },
    { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
    { name: 'ML Engine Control', path: '/ml', icon: Cpu },
    { name: 'System Settings', path: '/settings', icon: SettingsIcon },
    { name: 'About & Architecture', path: '/about', icon: Info },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-darkBg text-slate-800 dark:text-slate-100 transition-colors duration-200">
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-darkCard border-r border-slate-200 dark:border-darkBorder shadow-sm">
        {/* Brand Logo */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-200 dark:border-darkBorder bg-brand-900 text-white">
          <ShieldAlert className="h-6 w-6 text-brand-300 animate-pulse-slow" />
          <span className="font-bold text-lg tracking-wider">LivestockGuard AI</span>
        </div>
        
        {/* Nav Links */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-150 group ${
                  isActive
                    ? 'bg-brand-900 text-white shadow-md shadow-brand-900/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-brand-500'}`} />
                  <span className="font-medium text-sm">{item.name}</span>
                </div>
                {item.badge && item.badge > 0 ? (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isActive ? 'bg-red-500 text-white' : 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                  }`}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* User profile footer */}
        <div className="p-4 border-t border-slate-200 dark:border-darkBorder bg-slate-50 dark:bg-[#111827]/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-brand-900 text-white flex items-center justify-center font-bold text-sm shadow-md">
              {user?.full_name?.split(' ').map(n=>n[0]).join('') || user?.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{user?.full_name || user?.username}</p>
              <span className="inline-block px-2 py-0.5 mt-0.5 text-[10px] font-bold rounded bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300 uppercase">
                {user?.role === 'admin' ? 'Farm Admin' : user?.role === 'vet' ? 'Veterinarian' : 'Viewer'}
              </span>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 transition-colors text-sm font-medium"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-slate-900/60 backdrop-blur-sm transition-opacity duration-200">
          <div className="w-64 bg-white dark:bg-darkCard h-full flex flex-col shadow-2xl relative animate-slide-in">
            <button 
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-200 dark:border-darkBorder bg-brand-900 text-white">
              <ShieldAlert className="h-6 w-6 text-brand-300" />
              <span className="font-bold text-lg">LivestockGuard AI</span>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-150 ${
                      isActive
                        ? 'bg-brand-900 text-white shadow-md'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5" />
                      <span className="font-medium text-sm">{item.name}</span>
                    </div>
                    {item.badge && item.badge > 0 ? (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        isActive ? 'bg-red-500 text-white' : 'bg-red-100 text-red-600 dark:bg-red-950/50'
                      }`}>
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-200 dark:border-darkBorder bg-slate-50 dark:bg-[#111827]/40">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-brand-900 text-white flex items-center justify-center font-bold text-sm">
                  {user?.full_name?.split(' ').map(n=>n[0]).join('') || user?.username.substring(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{user?.full_name || user?.username}</p>
                  <span className="inline-block px-2 py-0.5 mt-0.5 text-[10px] font-bold rounded bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300 uppercase">
                    {user?.role === 'admin' ? 'Farm Admin' : user?.role === 'vet' ? 'Veterinarian' : 'Viewer'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => { logout(); navigate('/login'); }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-800 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 rounded-xl"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar */}
        <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-darkCard border-b border-slate-200 dark:border-darkBorder shadow-sm sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            >
              <Menu className="h-6 w-6" />
            </button>
            
            {/* Live WebSocket Status indicator */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold glass">
              {connected ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-green-500 animate-pulse" />
                  <span className="text-green-600 dark:text-green-400">Live Connection</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-red-500" />
                  <span className="text-red-600 dark:text-red-400">Disconnected</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-darkBorder text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Toggle Light/Dark Mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-yellow-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
            </button>

            {/* Quick Alerts trigger */}
            <Link
              to="/feed"
              className="p-2.5 rounded-xl border border-slate-200 dark:border-darkBorder text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
            >
              <BellRing className="h-4 w-4" />
              {stats.active_alerts_count > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold ring-2 ring-white dark:ring-darkCard animate-pulse">
                  {stats.active_alerts_count}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Dynamic Route Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>

    </div>
  );
};
