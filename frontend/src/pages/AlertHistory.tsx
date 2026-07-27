import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore, type Alert } from '../store/livestockStore';
import { 
  Search, 
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle
} from 'lucide-react';

export const AlertHistory: React.FC = () => {
  const { token, apiUrl } = useAuth();
  const navigate = useNavigate();
  const { animals } = useLivestockStore();

  const [alertsList, setAlertsList] = useState<Alert[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Selected resolved notes to view in modal
  const [activeNotesModal, setActiveNotesModal] = useState<string | null>(null);

  useEffect(() => {
    const fetchAllAlerts = async () => {
      setLoading(true);
      try {
        // Query endpoints without active filter to fetch full history
        const res = await fetch(`${apiUrl}/api/alerts`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAlertsList(data);
        }
      } catch (err) {
        console.error('Error fetching alerts history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllAlerts();
  }, [token, apiUrl]);

  // Filtering Logic
  const filteredAlerts = alertsList.filter(alert => {
    const anim = alert.animal || animals.find(a => a.id === alert.animal_id);
    const animalName = anim?.name || '';
    const animalTag = anim?.tag_id || '';

    const matchesSearch = 
      animalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animalTag.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.message.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || alert.status === statusFilter;
    const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

  // Pagination Logic
  const totalItems = filteredAlerts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const paginatedAlerts = filteredAlerts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset page to 1 on filter/search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, severityFilter]);

  const severityBadges = {
    high: 'bg-red-150 text-red-700 dark:bg-red-950/40 dark:text-red-400 border-red-200',
    medium: 'bg-amber-150 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200',
    low: 'bg-blue-150 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200'
  };

  const statusBadges = {
    new: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200/50',
    acknowledged: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200/50',
    resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-450 border-green-200/50'
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">System Alert Registry</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Complete historical record of livestock telemetry warnings and status evaluations.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by animal, tag, or details..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500 font-semibold"
          />
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-4">
          
          {/* Status filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold uppercase">Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer"
            >
              <option value="all">All States</option>
              <option value="new">New</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {/* Severity filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold uppercase">Severity</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer"
            >
              <option value="all">All Severities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

        </div>

      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between">
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#111827]/40 border-b border-slate-200 dark:border-darkBorder text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-4 px-6">Timestamp</th>
                <th className="py-4 px-6">Animal Name</th>
                <th className="py-4 px-6">Tag ID</th>
                <th className="py-4 px-6">Severity</th>
                <th className="py-4 px-6">Category</th>
                <th className="py-4 px-6">Trigger Reason / Diagnostic Message</th>
                <th className="py-4 px-6">Assigned Vet</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-center">Action</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-150 dark:divide-darkBorder font-medium text-slate-700 dark:text-slate-350">
              {loading ? (
                [1,2,3,4,5].map(i => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={9} className="py-6 px-6"><div className="h-4 bg-slate-100 dark:bg-slate-900 rounded"></div></td>
                  </tr>
                ))
              ) : paginatedAlerts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-6 text-center text-slate-400">
                    No historical incidents found.
                  </td>
                </tr>
              ) : (
                paginatedAlerts.map((alert) => {
                  const anim = alert.animal || animals.find(a => a.id === alert.animal_id);
                  
                  return (
                    <tr key={alert.id} className="hover:bg-slate-50/50 dark:hover:bg-[#111827]/10 transition-colors">
                      <td className="py-4.5 px-6 whitespace-nowrap">
                        {new Date(alert.timestamp).toLocaleString()}
                      </td>
                      <td className="py-4.5 px-6 font-bold text-slate-900 dark:text-white">
                        {anim?.name || 'Unknown'}
                      </td>
                      <td className="py-4.5 px-6 font-mono text-[11px] text-slate-400 font-semibold">{anim?.tag_id || 'N/A'}</td>
                      
                      <td className="py-4.5 px-6">
                        <span className={`px-2.5 py-0.5 rounded-lg border uppercase font-bold text-[9px] ${severityBadges[alert.severity as 'high'|'medium'|'low']}`}>
                          {alert.severity}
                        </span>
                      </td>
                      
                      <td className="py-4.5 px-6 font-bold text-slate-900 dark:text-white">{alert.category}</td>
                      
                      <td className="py-4.5 px-6 max-w-xs truncate leading-relaxed" title={alert.message}>
                        {alert.message}
                      </td>
                      
                      <td className="py-4.5 px-6">
                        {alert.assigned_vet ? (
                          <span className="flex items-center gap-1">
                            <span className="w-4 h-4 rounded-full bg-brand-900 text-white flex items-center justify-center text-[8px] font-bold">
                              {alert.assigned_vet.full_name?.split(' ').map((n: string)=>n[0]).join('') || 'V'}
                            </span>
                            <span>{alert.assigned_vet.full_name}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      <td className="py-4.5 px-6">
                        <span className={`px-2.5 py-0.5 rounded-lg border font-bold uppercase text-[9px] ${statusBadges[alert.status as 'new'|'acknowledged'|'resolved']}`}>
                          {alert.status}
                        </span>
                      </td>

                      <td className="py-4.5 px-6">
                        <div className="flex items-center justify-center gap-3">
                          {/* Go to profile */}
                          <button
                            onClick={() => navigate(`/profile/${alert.animal_id}`)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-darkBorder hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            title="View Animal Profile"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                          
                          {/* View resolution report */}
                          {alert.status === 'resolved' ? (
                            <button
                              onClick={() => setActiveNotesModal(alert.resolution_notes || "No resolution details logged.")}
                              className="p-1.5 rounded-lg border border-green-200 dark:border-green-950/60 bg-green-50/10 dark:bg-green-950/10 text-green-600 dark:text-green-400 hover:bg-green-100/50 cursor-pointer"
                              title="Inspection Resolution Report"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <div className="w-7 h-7"></div> // Spacer
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-darkBorder flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} logs
            </span>
            
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-xl border border-slate-200 dark:border-darkBorder hover:bg-slate-50 dark:hover:bg-slate-950/30 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    currentPage === idx + 1
                      ? 'bg-brand-900 text-white shadow-md'
                      : 'text-slate-400 border border-slate-200 dark:border-darkBorder hover:bg-slate-50 dark:hover:bg-slate-950/30'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-xl border border-slate-200 dark:border-darkBorder hover:bg-slate-50 dark:hover:bg-slate-950/30 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Resolution Notes Modal Popover */}
      {activeNotesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-darkCard w-full max-w-md rounded-2xl border border-slate-200 dark:border-darkBorder shadow-2xl p-6 relative">
            <h3 className="text-base font-extrabold flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle className="h-5 w-5" /> Resolution Report
            </h3>
            
            <div className="mt-4 p-4 bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder rounded-xl">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                {activeNotesModal}
              </p>
            </div>

            <button
              onClick={() => setActiveNotesModal(null)}
              className="w-full mt-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Close Details
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
