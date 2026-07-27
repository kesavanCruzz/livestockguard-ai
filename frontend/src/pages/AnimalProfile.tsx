import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore, type Reading, type VetNote } from '../store/livestockStore';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  ArrowLeft, 
  Thermometer, 
  Heart, 
  Activity as ActivityIcon, 
  Calendar, 
  CheckCircle,
  Clock, 
  FileText, 
  Plus, 
  Trash2,
  AlertOctagon,
  Scale
} from 'lucide-react';

export const AnimalProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token, apiUrl, isVet } = useAuth();
  const { vitalsQueue, setHistoricalReadings } = useLivestockStore();

  const [animal, setAnimal] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [historyReadings, setHistoryReadings] = useState<Reading[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  
  // Vet notes state
  const [notes, setNotes] = useState<VetNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [notesLoading, setNotesLoading] = useState(false);

  const animalId = Number(id);

  // 1. Fetch Animal Profile
  useEffect(() => {
    const fetchAnimal = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/animals/${animalId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAnimal(data);
        } else {
          navigate('/');
        }
      } catch (err) {
        console.error('Error fetching animal:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnimal();
  }, [animalId, token, apiUrl, navigate]);

  // 2. Fetch Historical Readings for Charting
  useEffect(() => {
    const fetchHistory = async () => {
      setHistoryLoading(true);
      try {
        const res = await fetch(`${apiUrl}/api/animals/${animalId}/trends?range_type=${timeRange}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setHistoryReadings(data);
          
          // Seed the live queue in Zustand so it starts with history too
          if (timeRange === '24h') {
            setHistoricalReadings(animalId, data);
          }
        }
      } catch (err) {
        console.error('Error fetching trends:', err);
      } finally {
        setHistoryLoading(false);
      }
    };
    fetchHistory();
  }, [animalId, timeRange, token, apiUrl, setHistoricalReadings]);

  // 3. Fetch Vet Notes
  useEffect(() => {
    const fetchNotes = async () => {
      setNotesLoading(true);
      try {
        const res = await fetch(`${apiUrl}/api/animals/${animalId}/notes`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setNotes(data);
        }
      } catch (err) {
        console.error('Error fetching notes:', err);
      } finally {
        setNotesLoading(false);
      }
    };
    fetchNotes();
  }, [animalId, token, apiUrl]);

  // 4. Add Vet Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      const res = await fetch(`${apiUrl}/api/animals/${animalId}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ note: newNote })
      });
      
      if (res.ok) {
        const addedNote = await res.json();
        setNotes([addedNote, ...notes]);
        setNewNote('');
      }
    } catch (err) {
      console.error('Failed to save note:', err);
    }
  };

  // 5. Delete Vet Note
  const handleDeleteNote = async (noteId: number) => {
    try {
      const res = await fetch(`${apiUrl}/api/animals/notes/${noteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotes(notes.filter(n => n.id !== noteId));
      }
    } catch (err) {
      console.error('Failed to delete note:', err);
    }
  };

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-900 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 mt-2 text-sm">Loading profile...</p>
      </div>
    );
  }

  if (!animal) return null;

  // Live WebSocket vitals stream
  const liveQueue = vitalsQueue[animalId] || [];
  const latestLive = liveQueue.length > 0 ? liveQueue[liveQueue.length - 1] : null;

  // Format time for X-Axis in chart
  const formatChartData = (readings: Reading[]) => {
    return readings.map(r => {
      const date = new Date(r.timestamp);
      let timeStr = '';
      if (timeRange === '24h') {
        timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } else {
        timeStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:00`;
      }
      return {
        ...r,
        timeFormatted: timeStr,
        // Shorten floats for Tooltip
        temp: parseFloat(r.temperature.toFixed(1)),
        hr: parseFloat(r.heart_rate.toFixed(0)),
        score: parseFloat(r.anomaly_score.toFixed(1))
      };
    });
  };

  const chartData = formatChartData(timeRange === '24h' && liveQueue.length > 0 ? liveQueue : historyReadings);

  // Status visual configurations
  const statusConfig = {
    healthy: { badge: 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 border-green-300', icon: CheckCircle },
    suspect: { badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300', icon: Clock },
    sick: { badge: 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300 border-red-300 animate-pulse-critical', icon: AlertOctagon }
  };
  const activeStatus = statusConfig[animal.status as 'healthy'|'suspect'|'sick'];
  const StatusIcon = activeStatus.icon;

  return (
    <div className="space-y-6">
      
      {/* Back button and profile header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-darkBorder rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-semibold cursor-pointer w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Herd Directory</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-slate-400">STATUS:</span>
          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider ${activeStatus.badge}`}>
            <StatusIcon className="h-3.5 w-3.5" />
            <span>{animal.status}</span>
          </span>
        </div>
      </div>

      {/* Animal Vitals Card & Metadata Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card (Left column) */}
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {animal.tag_id}
              </span>
              <span className="text-xs text-slate-400">Registered {new Date(animal.created_at).toLocaleDateString()}</span>
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-4">{animal.name}</h2>
            <p className="text-sm text-slate-400 font-semibold">{animal.breed}</p>

            {/* Vitals Specs */}
            <div className="mt-6 space-y-3.5">
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm text-slate-400">Age</span>
                <span className="font-bold text-sm">{animal.age_months} months</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm text-slate-400 flex items-center gap-1"><Scale className="h-4 w-4 text-slate-400" /> Weight</span>
                <span className="font-bold text-sm">{animal.weight_kg} kg</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm text-slate-400">Breed Temp Baseline</span>
                <span className="font-bold text-sm">{animal.breed_temp_baseline.toFixed(1)}°C</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-slate-400">Breed Heart Baseline</span>
                <span className="font-bold text-sm">{animal.breed_hr_baseline.toFixed(0)} bpm</span>
              </div>
            </div>
          </div>

          <div className="mt-8 p-4 bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder rounded-xl">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Current Health Alert</span>
            <p className="text-sm mt-1 font-medium">
              {animal.status === 'healthy' 
                ? 'All diagnostic tests normal. No active warnings.' 
                : animal.status === 'suspect' 
                  ? 'Vitals deviating slightly. Animal flagged for surveillance.' 
                  : 'Critical anomalies detected by AI. Vet attendance requested.'}
            </p>
          </div>
        </div>

        {/* Live Gauges (Right 2 columns) */}
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-5 gap-4">
          
          {/* Temperature */}
          <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-amber-500">
              <Thermometer className="h-6 w-6" />
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Live Temp</span>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold">
                {latestLive ? `${latestLive.temperature.toFixed(1)}°C` : `${animal.breed_temp_baseline.toFixed(1)}°C`}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">Normal: 38.0 - 39.5°C</p>
            </div>
          </div>

          {/* Heart Rate */}
          <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-pink-500">
              <Heart className="h-6 w-6" />
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Live HR</span>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold">
                {latestLive ? `${latestLive.heart_rate.toFixed(0)} bpm` : `${animal.breed_hr_baseline.toFixed(0)} bpm`}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">Normal: 50 - 90 bpm</p>
            </div>
          </div>

          {/* Activity Level */}
          <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-brand-500">
              <ActivityIcon className="h-6 w-6" />
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Activity</span>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold">
                {latestLive ? `${latestLive.activity_level.toFixed(0)}` : '90'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">steps/min</p>
            </div>
          </div>

          {/* Rumination Time */}
          <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-blue-500">
              <Clock className="h-6 w-6" />
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Rumination</span>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold">
                {latestLive ? `${latestLive.rumination_time.toFixed(0)}` : '480'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">mins/day</p>
            </div>
          </div>

          {/* Feeding Frequency */}
          <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-green-500">
              <Calendar className="h-6 w-6" />
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Feeding</span>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold">
                {latestLive ? `${latestLive.feeding_frequency.toFixed(1)}` : '7.0'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">visits/day</p>
            </div>
          </div>

        </div>

      </div>

      {/* Charts & Vet Notes Tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend Charts Panel (Left 2 columns) */}
        <div className="lg:col-span-2 bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">Vitals Telemetry</h3>
              <p className="text-xs text-slate-400">Historical logs of body temperature and heart rate fluctuations.</p>
            </div>

            {/* Time range picker */}
            <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl w-fit border border-slate-200/50 dark:border-slate-800/50">
              {['24h', '7d', '30d'].map(range => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                    timeRange === range
                      ? 'bg-white dark:bg-darkCard text-brand-900 dark:text-brand-300 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          </div>

          {/* Vitals Line Chart */}
          <div className="h-72 w-full">
            {historyLoading ? (
              <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 dark:bg-[#111827]/10 rounded-xl">
                <span className="text-xs text-slate-400">Loading historical data...</span>
              </div>
            ) : chartData.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center bg-slate-50 dark:bg-[#111827]/10 rounded-xl">
                <span className="text-xs text-slate-400">No telemetries logged.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.1} />
                  <XAxis dataKey="timeFormatted" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis yAxisId="left" stroke="#d946ef" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                  <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderRadius: '12px', border: '1px solid #222f46' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                  <Line yAxisId="left" type="monotone" dataKey="hr" name="Heart Rate (bpm)" stroke="#d946ef" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                  <Line yAxisId="right" type="monotone" dataKey="temp" name="Temperature (°C)" stroke="#f59e0b" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Anomaly Score Timeline Chart */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="mb-4">
              <h4 className="text-sm font-bold">AI Anomaly Score Timeline</h4>
              <p className="text-[11px] text-slate-400">Anomaly output score (0-100). Higher represents abnormal variance.</p>
            </div>
            
            <div className="h-44 w-full">
              {historyLoading ? (
                <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 dark:bg-[#111827]/10 rounded-xl"></div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.1} />
                    <XAxis dataKey="timeFormatted" stroke="#64748b" fontSize={9} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={9} tickLine={false} domain={[0, 100]} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#151c2c', borderRadius: '12px', border: '1px solid #222f46' }}
                      labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                      itemStyle={{ fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="score" name="Anomaly Score" stroke="#ef4444" strokeWidth={1.5} dot={false} fill="rgba(239, 68, 68, 0.1)" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Vet Notes Component (Right 1 column) */}
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col justify-between h-[520px]">
          
          <div className="flex flex-col h-full overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="h-5 w-5 text-slate-400" />
              <h3 className="text-lg font-bold">Clinical Notes</h3>
            </div>
            
            {/* Notes List */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {notesLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <div key={i} className="h-20 bg-slate-50 dark:bg-slate-900 rounded-xl animate-pulse"></div>
                  ))}
                </div>
              ) : notes.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-10">
                  <FileText className="h-8 w-8 text-slate-350 dark:text-slate-700 mb-2" />
                  <p className="text-xs text-slate-400">No veterinary notes recorded.</p>
                </div>
              ) : (
                notes.map((note) => (
                  <div 
                    key={note.id} 
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder relative group hover:border-slate-200 dark:hover:border-slate-800 transition-colors"
                  >
                    {/* Delete Note button (visible on hover for Vets/Admins) */}
                    {isVet && (
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="absolute top-3 right-3 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20"
                        title="Delete Note"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <p className="text-xs text-slate-500 font-bold dark:text-slate-400">
                      {note.vet?.full_name || 'System'}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                      {new Date(note.timestamp).toLocaleString()}
                    </p>
                    <p className="text-sm mt-2 text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                      {note.note}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Add Note Form */}
          {isVet ? (
            <form onSubmit={handleAddNote} className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record veterinary checkup notes..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                  required
                />
                <button
                  type="submit"
                  className="p-3 bg-brand-900 hover:bg-brand-800 text-white rounded-xl shadow-md transition-colors cursor-pointer"
                  title="Add Note"
                >
                  <Plus className="h-4.5 w-4.5" />
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-805 text-center">
              <p className="text-xs text-slate-400 font-medium">Note entry is restricted to Veterinarians.</p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
