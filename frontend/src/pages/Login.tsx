import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, LogIn, AlertCircle } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Incorrect username or password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (userType: 'admin' | 'vet' | 'viewer') => {
    setError(null);
    setSubmitting(true);
    let u = '';
    let p = '';

    if (userType === 'admin') {
      u = 'admin';
      p = 'admin123';
    } else if (userType === 'vet') {
      u = 'vet';
      p = 'vet123';
    } else {
      u = 'viewer';
      p = 'viewer123';
    }

    setUsername(u);
    setPassword(p);

    try {
      await login(u, p);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-950 via-slate-950 to-slate-950">
      
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-brand-900 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-900/40 mb-3 border border-brand-500/20">
            <ShieldAlert className="h-8 w-8 text-brand-300 animate-pulse-slow" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-wider">LivestockGuard AI</h1>
          <p className="text-slate-400 text-sm mt-1">Intelligent Herd Telemetry & Health Monitoring</p>
        </div>

        {/* Card */}
        <div className="glass-premium p-8 rounded-2xl border border-slate-800/80 bg-[#111827]/80">
          <h2 className="text-xl font-bold text-white mb-6">Sign In to Dashboard</h2>

          {error && (
            <div className="mb-4 p-4 rounded-xl bg-red-950/40 border border-red-900/60 text-red-400 flex items-start gap-3 text-sm">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800 focus:border-brand-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800 focus:border-brand-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm transition-colors"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 mt-6 px-6 py-3.5 bg-brand-900 hover:bg-brand-800 disabled:bg-brand-950 text-white rounded-xl font-bold text-sm shadow-lg shadow-brand-900/20 hover:shadow-brand-800/30 transition-all cursor-pointer"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Authenticate</span>
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="text-brand-400 hover:underline font-semibold">
              Create Account
            </Link>
          </p>
        </div>

        {/* Quick Demo Access */}
        <div className="mt-8 p-5 glass rounded-2xl border border-slate-800/50">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">
            Quick Access Demo Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleQuickLogin('admin')}
              disabled={submitting}
              className="px-2 py-2 bg-slate-800/60 hover:bg-slate-800 text-[11px] font-bold text-slate-300 hover:text-white border border-slate-700/60 rounded-xl transition-all cursor-pointer"
            >
              Farm Admin
            </button>
            <button
              onClick={() => handleQuickLogin('vet')}
              disabled={submitting}
              className="px-2 py-2 bg-slate-800/60 hover:bg-slate-800 text-[11px] font-bold text-slate-300 hover:text-white border border-slate-700/60 rounded-xl transition-all cursor-pointer"
            >
              Dr. Mitchell (Vet)
            </button>
            <button
              onClick={() => handleQuickLogin('viewer')}
              disabled={submitting}
              className="px-2 py-2 bg-slate-800/60 hover:bg-slate-800 text-[11px] font-bold text-slate-300 hover:text-white border border-slate-700/60 rounded-xl transition-all cursor-pointer"
            >
              Farm Hand
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
