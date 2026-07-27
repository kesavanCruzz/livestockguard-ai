import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore } from '../store/livestockStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Activity, 
  Thermometer, 
  Heart, 
  Search, 
  Filter, 
  Play, 
  Pause,
  AlertTriangle,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { token, apiUrl } = useAuth();
  const navigate = useNavigate();
  const { 
    animals, 
    setAnimals, 
    stats, 
    setStats, 
    vitalsQueue, 
    isDemoMode, 
    setDemoMode 
  } = useLivestockStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBreed, setSelectedBreed] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  // Fetch initial animals lists and stats
  useEffect(() => {
    const initData = async () => {
      try {
        const [animalsRes, statsRes, demoRes] = await Promise.all([
          fetch(`${apiUrl}/api/animals`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`${apiUrl}/api/animals/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`${apiUrl}/api/demo/status`, {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        if (animalsRes.ok) {
          const animalsData = await animalsRes.json();
          setAnimals(animalsData);
        }
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        }
        if (demoRes.ok) {
          const demoData = await demoRes.json();
          setDemoMode(demoData.demo_mode_active);
        }
      } catch (err) {
        console.error('Error fetching dashboard initial data:', err);
      } finally {
        setLoading(false);
      }
    };
    initData();
  }, [token, apiUrl, setAnimals, setStats, setDemoMode]);

  const handleToggleDemoMode = async () => {
    try {
      const res = await fetch(`${apiUrl}/api/demo/toggle`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDemoMode(data.demo_mode_active);
      }
    } catch (err) {
      console.error('Failed to toggle demo mode:', err);
    }
  };

  // Extract unique breeds for select filter
  const breeds = ['all', ...Array.from(new Set(animals.map(a => a.breed)))];

  // Filtering Logic
  const filteredAnimals = animals.filter(animal => {
    const matchesSearch = 
      animal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animal.tag_id.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesBreed = selectedBreed === 'all' || animal.breed === selectedBreed;
    const matchesStatus = selectedStatus === 'all' || animal.status === selectedStatus;

    return matchesSearch && matchesBreed && matchesStatus;
  });

  return (
    <div className="space-y-6">
      
      {/* Upper Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Herd Overview</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time IoT diagnostics and anomaly classifiers.
          </p>
        </div>

        {/* Demo Mode Toggle */}
        <button
          onClick={handleToggleDemoMode}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all cursor-pointer ${
            isDemoMode
              ? 'bg-amber-600 text-white hover:bg-amber-500 shadow-amber-600/10'
              : 'bg-brand-900 text-white hover:bg-brand-800 shadow-brand-900/10'
          }`}
        >
          {isDemoMode ? (
            <>
              <Pause className="h-4 w-4" />
              <span>Demo Mode Active (1.5s)</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              <span>Activate Demo Speed (5s)</span>
            </>
          )}
        </button>
      </div>

      {/* KPI Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total Animals */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-brand-100 dark:bg-brand-950/30 text-brand-900 dark:text-brand-300 rounded-xl">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Total Herd</span>
            <h3 className="text-xl font-bold mt-0.5">{stats.total_animals}</h3>
          </div>
        </div>

        {/* Healthy Percentage */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400 rounded-xl">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Healthy Rate</span>
            <h3 className="text-xl font-bold mt-0.5">{stats.healthy_percentage}%</h3>
          </div>
        </div>

        {/* Active Alerts */}
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 transition-colors ${
          stats.active_alerts_count > 0 
            ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/40' 
            : 'bg-white dark:bg-darkCard border-slate-200 dark:border-darkBorder'
        }`}>
          <div className={`p-3 rounded-xl ${
            stats.active_alerts_count > 0
              ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
          }`}>
            <AlertTriangle className={`h-6 w-6 ${stats.active_alerts_count > 0 ? 'animate-bounce' : ''}`} />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Active Alerts</span>
            <h3 className={`text-xl font-bold mt-0.5 ${stats.active_alerts_count > 0 ? 'text-red-600 dark:text-red-400' : ''}`}>
              {stats.active_alerts_count}
            </h3>
          </div>
        </div>

        {/* Average Temperature */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-xl">
            <Thermometer className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Avg Temp</span>
            <h3 className="text-xl font-bold mt-0.5">{stats.avg_temperature}°C</h3>
          </div>
        </div>

        {/* Average Heart Rate */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-pink-100 dark:bg-pink-950/30 text-pink-600 dark:text-pink-400 rounded-xl">
            <Heart className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Avg Heart Rate</span>
            <h3 className="text-xl font-bold mt-0.5">{stats.avg_heart_rate} bpm</h3>
          </div>
        </div>

      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or Tag ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Breed Selection */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={selectedBreed}
              onChange={(e) => setSelectedBreed(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer"
            >
              <option value="all">All Breeds</option>
              {breeds.filter(b => b !== 'all').map(breed => (
                <option key={breed} value={breed}>{breed}</option>
              ))}
            </select>
          </div>

          {/* Status Segmented Buttons */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
            {['all', 'healthy', 'suspect', 'sick'].map(status => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  selectedStatus === status
                    ? 'bg-white dark:bg-darkCard text-brand-900 dark:text-brand-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

        </div>

      </div>

      {/* Main Grid View */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="h-64 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : filteredAnimals.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl">
          <AlertTriangle className="h-10 w-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-lg">No livestock found</h3>
          <p className="text-slate-400 text-sm mt-1">Try adjusting your filters or search terms.</p>
        </div>
      ) : (
        <motion.div 
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <AnimatePresence>
            {filteredAnimals.map((animal) => {
              // Get the absolute latest reading from local Zustand queue if available
              const queue = vitalsQueue[animal.id] || [];
              const latestReading = queue.length > 0 ? queue[queue.length - 1] : null;

              // Color classes based on status
              const statusColorMap = {
                healthy: 'bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400',
                suspect: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
                sick: 'bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400 animate-pulse-critical'
              };

              const cardBorderColorMap = {
                healthy: 'hover:border-green-500/30',
                suspect: 'hover:border-amber-500/30',
                sick: 'hover:border-red-500/30 ring-1 ring-red-500/10'
              };

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={animal.id}
                  onClick={() => navigate(`/profile/${animal.id}`)}
                  className={`bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between ${cardBorderColorMap[animal.status]}`}
                >
                  {/* Card Top */}
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{animal.tag_id}</span>
                      <h4 className="font-bold text-base text-slate-800 dark:text-white mt-0.5">{animal.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{animal.breed}</p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-xl text-xs font-bold uppercase tracking-wider border ${statusColorMap[animal.status]}`}>
                      {animal.status}
                    </span>
                  </div>

                  {/* Card Telemetry Readings */}
                  <div className="my-5 grid grid-cols-2 gap-3 py-3 border-y border-slate-100 dark:border-darkBorder bg-slate-50/50 dark:bg-[#111827]/10 rounded-xl px-2">
                    <div className="flex items-center gap-2">
                      <Thermometer className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Temperature</p>
                        <p className="text-sm font-bold">
                          {latestReading ? `${latestReading.temperature.toFixed(1)}°C` : `${animal.breed_temp_baseline.toFixed(1)}°C`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Heart className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Heart Rate</p>
                        <p className="text-sm font-bold">
                          {latestReading ? `${latestReading.heart_rate.toFixed(0)} bpm` : `${animal.breed_hr_baseline.toFixed(0)} bpm`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Meta */}
                  <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>{animal.age_months}m old</span>
                    </div>
                    <span>{animal.weight_kg} kg</span>
                  </div>

                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

    </div>
  );
};
