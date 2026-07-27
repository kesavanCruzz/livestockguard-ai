import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Settings as SettingsIcon, 
  Save, 
  Users, 
  Lock, 
  CheckCircle
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { token, apiUrl, isAdmin, user: currentUser } = useAuth();

  // Threshold sliders state
  const [thresholds, setThresholds] = useState<Record<string, number>>({
    max_temp: 39.6,
    min_temp: 37.5,
    max_hr: 95.0,
    min_hr: 45.0,
    min_activity: 30.0,
    min_rumination: 250.0,
    min_feeding: 2.5
  });

  // Users management state (Admin only)
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingThresholds, setLoadingThresholds] = useState(true);
  
  // Notification states
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [roleChangeUser, setRoleChangeUser] = useState<string | null>(null);

  // 1. Fetch current settings (thresholds)
  const fetchSettings = async () => {
    try {
      const res = await fetch(`${apiUrl}/api/settings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setThresholds(data);
      }
    } catch (e) {
      console.error('Failed to fetch settings:', e);
    } finally {
      setLoadingThresholds(false);
    }
  };

  // 2. Fetch users list (Admin only)
  const fetchUsers = async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const res = await fetch(`${apiUrl}/auth/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (e) {
      console.error('Failed to fetch users:', e);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchUsers();
  }, [token, apiUrl, isAdmin]);

  // 3. Update Thresholds
  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      const res = await fetch(`${apiUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(thresholds)
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. Update User Role
  const handleRoleChange = async (userId: number, username: string, newRole: string) => {
    if (!isAdmin) return;
    try {
      const res = await fetch(`${apiUrl}/auth/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        setRoleChangeUser(username);
        // Update user role locally in list
        setUsersList(usersList.map(u => u.id === userId ? { ...u, role: newRole } : u));
        setTimeout(() => setRoleChangeUser(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const sliderMeta = [
    { key: 'max_temp', label: 'Fever Temperature Threshold', min: 39.0, max: 41.5, step: 0.1, unit: '°C' },
    { key: 'min_temp', label: 'Hypothermia Temp Threshold', min: 35.0, max: 38.0, step: 0.1, unit: '°C' },
    { key: 'max_hr', label: 'Tachycardia Heart Rate', min: 80, max: 120, step: 1, unit: 'bpm' },
    { key: 'min_hr', label: 'Bradycardia Heart Rate', min: 30, max: 60, step: 1, unit: 'bpm' },
    { key: 'min_activity', label: 'Min Daily Activity index', min: 10, max: 50, step: 1, unit: 'steps' },
    { key: 'min_rumination', label: 'Min Daily Rumination time', min: 150, max: 350, step: 5, unit: 'mins' },
    { key: 'min_feeding', label: 'Min Daily Feeding visits', min: 1.0, max: 5.0, step: 0.1, unit: 'visits' },
  ];

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Adjust biological alert thresholds and configure user credentials.
        </p>
      </div>

      {/* Write Protection Guard */}
      {!isAdmin && (
        <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-900/60 text-amber-400 flex items-start gap-3 text-xs">
          <Lock className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Read-Only Mode:</span>
            <p className="mt-0.5 leading-relaxed font-medium">
              You are currently logged in as a <strong>{currentUser?.role.toUpperCase()}</strong>. Modifying telemetry configurations and altering user hierarchy roles requires Farm Admin credentials.
            </p>
          </div>
        </div>
      )}

      {/* Main settings panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        
        {/* Sliders card (Left column) */}
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <SettingsIcon className="h-5 w-5 text-slate-400" />
            <h2 className="text-lg font-bold">Vitals Sensitivities</h2>
          </div>

          {saveSuccess && (
            <div className="p-3.5 bg-green-950/40 border border-green-900/60 text-green-400 rounded-xl flex items-center gap-2 text-xs">
              <CheckCircle className="h-4 w-4" />
              <span className="font-bold">Threshold settings successfully updated!</span>
            </div>
          )}

          {loadingThresholds ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-14 bg-slate-50 dark:bg-[#111827]/40 rounded-xl"></div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSaveThresholds} className="space-y-6">
              <div className="space-y-5">
                {sliderMeta.map(meta => (
                  <div key={meta.key} className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-slate-700 dark:text-slate-350">{meta.label}</label>
                      <span className="font-bold text-brand-900 dark:text-brand-300 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-xl">
                        {thresholds[meta.key]?.toFixed(meta.step % 1 === 0 ? 0 : 1)} {meta.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-slate-400 font-bold">{meta.min}</span>
                      <input
                        type="range"
                        min={meta.min}
                        max={meta.max}
                        step={meta.step}
                        value={thresholds[meta.key] || meta.min}
                        disabled={!isAdmin}
                        onChange={(e) => setThresholds({ ...thresholds, [meta.key]: parseFloat(e.target.value) })}
                        className="flex-1 accent-brand-900 h-1.5 bg-slate-100 dark:bg-slate-900 rounded-lg appearance-none cursor-pointer disabled:opacity-40"
                      />
                      <span className="text-[10px] text-slate-400 font-bold">{meta.max}</span>
                    </div>
                  </div>
                ))}
              </div>

              {isAdmin && (
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 bg-brand-900 hover:bg-brand-800 text-white rounded-xl font-bold text-xs shadow-md shadow-brand-900/10 transition-all cursor-pointer"
                >
                  <Save className="h-4.5 w-4.5" />
                  <span>Commit Configurations</span>
                </button>
              )}
            </form>
          )}
        </div>

        {/* User Role management (Right column) */}
        {isAdmin ? (
          <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Users className="h-5 w-5 text-slate-400" />
              <h2 className="text-lg font-bold">User Access Manager</h2>
            </div>

            {roleChangeUser && (
              <div className="p-3.5 bg-green-950/40 border border-green-900/60 text-green-400 rounded-xl flex items-center gap-2 text-xs">
                <CheckCircle className="h-4 w-4" />
                <span className="font-bold">Role updated for {roleChangeUser}!</span>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-darkBorder overflow-hidden">
              {loadingUsers ? (
                <div className="space-y-4 animate-pulse">
                  {[1, 2].map(i => (
                    <div key={i} className="h-16 bg-slate-50 dark:bg-[#111827]/40 rounded-xl"></div>
                  ))}
                </div>
              ) : (
                usersList.map((usr) => (
                  <div key={usr.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center font-bold text-slate-600 dark:text-slate-350">
                        {usr.full_name?.split(' ').map((n:any)=>n[0]).join('') || usr.username.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{usr.full_name || usr.username}</p>
                        <p className="text-xs text-slate-400">{usr.email}</p>
                      </div>
                    </div>

                    <select
                      value={usr.role}
                      disabled={usr.username === currentUser?.username} // Cannot edit own role
                      onChange={(e) => handleRoleChange(usr.id, usr.username, e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      <option value="viewer">Viewer (Farm Hand)</option>
                      <option value="vet">Veterinarian</option>
                      <option value="admin">Farm Admin</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col items-center justify-center text-center h-64">
            <Lock className="h-8 w-8 text-slate-350 dark:text-slate-700 mb-2" />
            <h4 className="font-bold text-sm">Access Restricted</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-[220px] leading-relaxed">
              Viewing organization users and altering role parameters requires administrator credentials.
            </p>
          </div>
        )}

      </div>

    </div>
  );
};
