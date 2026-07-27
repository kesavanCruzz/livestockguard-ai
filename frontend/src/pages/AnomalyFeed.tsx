import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore, type Alert } from '../store/livestockStore';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Search, 
  Filter, 
  ArrowRight,
  ClipboardList,
  UserCheck
} from 'lucide-react';

export const AnomalyFeed: React.FC = () => {
  const { token, apiUrl } = useAuth();
  const navigate = useNavigate();
  const { alerts, setAlerts, updateAlertStatus, animals } = useLivestockStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [vetsList, setVetsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Fetch Active Alerts on load
  useEffect(() => {
    const fetchActiveAlerts = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/alerts?status=new`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const ackRes = await fetch(`${apiUrl}/api/alerts?status=acknowledged`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok && ackRes.ok) {
          const newAlerts = await res.json();
          const ackAlerts = await ackRes.json();
          setAlerts([...newAlerts, ...ackAlerts]);
        }
      } catch (err) {
        console.error('Failed to fetch active alerts:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchActiveAlerts();
  }, [token, apiUrl, setAlerts]);

  // 2. Fetch Vets list for assignment
  useEffect(() => {
    const fetchVets = async () => {
      try {
        const res = await fetch(`${apiUrl}/auth/users`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const users = await res.json();
          // Filter to vets and admins
          const vets = users.filter((u: any) => u.role === 'vet' || u.role === 'admin');
          setVetsList(vets);
        }
      } catch (e) {
        // Safe to ignore or use local defaults if not admin
      }
    };
    fetchVets();
  }, [token, apiUrl]);

  // 3. Acknowledge Alert (changes status to acknowledged)
  const handleAcknowledge = async (alertId: number) => {
    try {
      const res = await fetch(`${apiUrl}/api/alerts/${alertId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'acknowledged' })
      });
      if (res.ok) {
        updateAlertStatus(alertId, 'acknowledged');
        // Update selected alert visual state
        if (selectedAlert?.id === alertId) {
          setSelectedAlert({ ...selectedAlert, status: 'acknowledged' });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 4. Resolve Alert
  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlert || !resolutionNotes.trim()) return;

    try {
      const res = await fetch(`${apiUrl}/api/alerts/${selectedAlert.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: 'resolved',
          resolution_notes: resolutionNotes
        })
      });
      if (res.ok) {
        const data = await res.json();
        updateAlertStatus(selectedAlert.id, 'resolved', data.resolved_at);
        setSelectedAlert(null);
        setResolutionNotes('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 5. Assign Vet
  const handleAssignVet = async (vetId: number) => {
    if (!selectedAlert) return;
    try {
      const res = await fetch(`${apiUrl}/api/alerts/${selectedAlert.id}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ assigned_vet_id: vetId })
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedAlert(updated);
        // Refresh alert in list
        const refreshedAlerts = alerts.map(a => a.id === updated.id ? { ...a, assigned_vet_id: vetId, assigned_vet: updated.assigned_vet } : a);
        setAlerts(refreshedAlerts);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Filtering alerts
  const filteredAlerts = alerts.filter(alert => {
    // Exclude resolved alerts from feed
    if (alert.status === 'resolved') return false;

    // Resolve animal details either from embedded object or store list
    const animalDetail = alert.animal || animals.find(a => a.id === alert.animal_id);
    const animalName = animalDetail?.name || '';
    const animalTag = animalDetail?.tag_id || '';

    const matchesSearch = 
      animalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animalTag.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.message.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;

    return matchesSearch && matchesSeverity;
  });

  const severityStyles = {
    high: 'border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/10 text-red-600 dark:text-red-400 font-bold',
    medium: 'border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/10 text-amber-600 dark:text-amber-400 font-bold',
    low: 'border-blue-200 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/10 text-blue-600 dark:text-blue-400 font-bold'
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      
      {/* Title */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">Active Anomaly Workspace</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Acknowledge and resolve sensor faults or physiological alerts.
        </p>
      </div>

      {/* Workspace Split Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch min-h-0">
        
        {/* Alerts List column */}
        <div className="lg:col-span-2 flex flex-col space-y-4 min-h-0 bg-white dark:bg-darkCard p-5 border border-slate-200 dark:border-darkBorder rounded-2xl shadow-sm">
          
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search active alerts..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer"
              >
                <option value="all">All Severities</option>
                <option value="high">High Severity</option>
                <option value="medium">Medium Severity</option>
                <option value="low">Low Severity</option>
              </select>
            </div>
          </div>

          {/* Incidents Queue */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[300px]">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-28 bg-slate-50 dark:bg-slate-900 rounded-xl animate-pulse"></div>
                ))}
              </div>
            ) : filteredAlerts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-20">
                <CheckCircle className="h-12 w-12 text-green-500 mb-3" />
                <h3 className="font-bold text-lg">All systems green</h3>
                <p className="text-slate-450 text-sm mt-1">There are no active livestock anomalies detected.</p>
              </div>
            ) : (
              filteredAlerts.map((alert) => {
                const anim = alert.animal || animals.find(a => a.id === alert.animal_id);
                const isSelected = selectedAlert?.id === alert.id;
                
                return (
                  <div
                    key={alert.id}
                    onClick={() => { setSelectedAlert(alert); setResolutionNotes(''); }}
                    className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer relative ${
                      isSelected 
                        ? 'ring-2 ring-brand-900 dark:ring-brand-500 bg-brand-50/10 dark:bg-brand-900/10 border-brand-900' 
                        : alert.severity === 'high' 
                          ? 'border-red-200 dark:border-red-950/50 bg-red-50/10 dark:bg-red-950/5 animate-pulse-critical' 
                          : 'border-slate-200 dark:border-darkBorder hover:border-slate-350 dark:hover:border-slate-700 bg-slate-50/20 dark:bg-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase">{anim?.tag_id || 'L-XXX'}</span>
                          <span className="text-[10px] text-slate-400">•</span>
                          <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">{anim?.name || 'Unknown'}</span>
                          <span className="text-[10px] text-slate-400">•</span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            alert.status === 'new' 
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400' 
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400'
                          }`}>
                            {alert.status}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold mt-2 text-slate-900 dark:text-white">{alert.category} Alert</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {alert.message}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2 text-right shrink-0">
                        <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider border ${severityStyles[alert.severity]}`}>
                          {alert.severity}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Detailed Operations Drawer (Right 1 column) */}
        <div className="bg-white dark:bg-darkCard p-6 border border-slate-200 dark:border-darkBorder rounded-2xl shadow-sm flex flex-col justify-between items-stretch">
          {selectedAlert ? (
            <div className="flex flex-col h-full justify-between">
              
              {/* Alert details */}
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-400 uppercase rounded">
                      Incident #{selectedAlert.id}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase border ${severityStyles[selectedAlert.severity]}`}>
                      {selectedAlert.severity}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold mt-3">{selectedAlert.category} Anomaly</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Detected {new Date(selectedAlert.timestamp).toLocaleString()}</p>
                </div>

                {/* Diagnostics block */}
                <div className="p-4 bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder rounded-xl space-y-3.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <ClipboardList className="h-4 w-4" /> Diagnostic Logs
                  </h4>
                  <p className="text-sm font-semibold leading-relaxed text-slate-800 dark:text-slate-200">
                    {selectedAlert.message}
                  </p>
                  
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <span>Animal Profile</span>
                    <button 
                      onClick={() => navigate(`/profile/${selectedAlert.animal_id}`)}
                      className="text-brand-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Go to Vitals</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Action flow */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4" /> Operations Action
                  </h4>

                  {/* Status transitions */}
                  <div className="flex gap-2">
                    {selectedAlert.status === 'new' && (
                      <button
                        onClick={() => handleAcknowledge(selectedAlert.id)}
                        className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Acknowledge Alert</span>
                      </button>
                    )}
                    
                    {selectedAlert.status === 'acknowledged' && (
                      <div className="w-full flex items-center gap-2 p-2 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-400 text-xs font-bold rounded-xl border border-amber-200 dark:border-amber-900/30">
                        <Clock className="h-4 w-4" />
                        <span>Incident Acknowledged (Ongoing surveillance)</span>
                      </div>
                    )}
                  </div>

                  {/* Assign Vet dropdown */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-slate-400 uppercase">Assign Veterinary Care</label>
                    <select
                      value={selectedAlert.assigned_vet_id || ''}
                      onChange={(e) => handleAssignVet(Number(e.target.value))}
                      className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      <option value="">Unassigned</option>
                      {vetsList.map(v => (
                        <option key={v.id} value={v.id}>{v.full_name || v.username} ({v.role.toUpperCase()})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Resolve incident form */}
              <form onSubmit={handleResolve} className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase">Resolution Report</label>
                  <textarea
                    rows={3}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Enter diagnostic conclusions and veterinary actions taken..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-500 resize-none font-medium"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-green-700 hover:bg-green-600 text-white text-xs font-bold rounded-xl shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Resolve Incident</span>
                </button>
              </form>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-20">
              <AlertTriangle className="h-8 w-8 text-slate-350 dark:text-slate-700 mb-2" />
              <h4 className="font-bold text-sm">No Alert Selected</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                Select an active alert from the feed to initiate clinical resolution workflows.
              </p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
