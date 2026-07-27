import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, UserPlus, AlertCircle } from 'lucide-react';

export const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('viewer');
  
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    
    try {
      await register(username, email, password, fullName, role);
      // Automatically redirect to login after successful register
      navigate('/login');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Try a different username/email.');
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
            <ShieldAlert className="h-8 w-8 text-brand-300" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-wider">LivestockGuard AI</h1>
          <p className="text-slate-400 text-sm mt-1">Herd Telemetry & Health Analytics</p>
        </div>

        {/* Card */}
        <div className="glass-premium p-8 rounded-2xl border border-slate-800/80 bg-[#111827]/80 shadow-xl">
          <h2 className="text-xl font-bold text-white mb-5">Create Your Account</h2>

          {error && (
            <div className="mb-4 p-4 rounded-xl bg-red-950/40 border border-red-900/60 text-red-400 flex items-start gap-3 text-sm animate-shake">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. David Cooper"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-850 focus:border-brand-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. cooper@farm.com"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-850 focus:border-brand-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="cooper"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-855 focus:border-brand-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Platform Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-855 focus:border-brand-500 text-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm cursor-pointer"
                >
                  <option value="viewer">Viewer (Farm Hand)</option>
                  <option value="vet">Veterinarian</option>
                  <option value="admin">Farm Admin</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-850 focus:border-brand-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm"
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 mt-5 px-6 py-3 bg-brand-900 hover:bg-brand-800 disabled:bg-brand-950 text-white rounded-xl font-bold text-sm shadow-lg shadow-brand-900/20 transition-all cursor-pointer"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Register Account</span>
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-400 hover:underline font-semibold">
              Sign In
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};
