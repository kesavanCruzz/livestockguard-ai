import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip,
  Cell
} from 'recharts';
import { 
  Cpu, 
  RefreshCw, 
  CheckCircle,
  Database,
  BarChart2
} from 'lucide-react';

export const MlControl: React.FC = () => {
  const { token, apiUrl } = useAuth();

  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Idle');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 1. Fetch ML Metrics
  const fetchMetrics = async () => {
    try {
      const res = await fetch(`${apiUrl}/api/ml/metrics`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Failed to fetch ML metrics:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchMetrics();
      setLoading(false);
    };
    init();
  }, [token, apiUrl]);

  // 2. Poll retraining status
  useEffect(() => {
    if (!retraining) return;

    let intervalId = setInterval(async () => {
      try {
        const res = await fetch(`${apiUrl}/api/ml/status`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setProgress(data.progress);
          
          if (data.status === 'training') {
            if (data.progress < 30) setStatusText('Generating normal vitals baseline dataset...');
            else if (data.progress < 60) setStatusText('Fitting Isolation Forest model...');
            else setStatusText('Running permutation feature importances...');
          } else if (data.status === 'completed') {
            setRetraining(false);
            setProgress(100);
            setStatusText('Complete!');
            setSuccessMsg('Model successfully retrained and deployed to production!');
            await fetchMetrics(); // Refresh charts
            setTimeout(() => { setSuccessMsg(null); setProgress(0); setStatusText('Idle'); }, 4000);
          } else if (data.status === 'failed') {
            setRetraining(false);
            setProgress(0);
            setStatusText('Failed');
            setTimeout(() => setStatusText('Idle'), 4000);
          }
        }
      } catch (e) {
        console.error(e);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [retraining, token, apiUrl]);

  // 3. Trigger Retrain
  const handleRetrain = async () => {
    if (retraining) return;
    setRetraining(true);
    setProgress(0);
    setStatusText('Initiating retraining sequence...');
    
    try {
      const res = await fetch(`${apiUrl}/api/ml/retrain`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        setRetraining(false);
        setStatusText('Failed to start');
      }
    } catch (e) {
      setRetraining(false);
      setStatusText('Failed to connect');
    }
  };

  // Convert feature importances dict to array format for Recharts
  const getFeatureImportanceData = () => {
    if (!metrics || !metrics.feature_importances) return [];
    
    // Feature translations
    const translations: Record<string, string> = {
      temp_dev: 'Temperature Deviation',
      hr_dev: 'Heart Rate Deviation',
      activity_dev_pct: 'Activity Drop %',
      rumination_dev_pct: 'Rumination Drop %',
      feeding_dev_pct: 'Feeding Drop %'
    };

    return Object.keys(metrics.feature_importances).map(key => ({
      feature: translations[key] || key,
      importance: parseFloat((metrics.feature_importances[key] * 100).toFixed(1))
    })).sort((a,b) => b.importance - a.importance);
  };

  const featureData = getFeatureImportanceData();

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-900 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 mt-2 text-sm">Loading ML telemetry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header card */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">ML Engine Diagnostics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Diagnostics workspace for the Isolation Forest outlier classifier.
          </p>
        </div>

        {/* Retrain Action Button */}
        <button
          onClick={handleRetrain}
          disabled={retraining}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand-900 hover:bg-brand-800 disabled:bg-brand-950 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-900/10 transition-all cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${retraining ? 'animate-spin' : ''}`} />
          <span>{retraining ? 'Retraining...' : 'Retrain ML Model'}</span>
        </button>
      </div>

      {/* Retraining Progress Banner */}
      {retraining && (
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-brand-500/20 shadow-lg space-y-4">
          <div className="flex justify-between items-center text-sm">
            <span className="font-bold text-slate-700 dark:text-slate-350 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-brand-500 animate-pulse" />
              <span>Model Retraining Pipeline Status:</span>
            </span>
            <span className="font-mono text-xs font-bold bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300 px-2 py-0.5 rounded">
              {progress}%
            </span>
          </div>
          
          {/* Progress Bar Container */}
          <div className="w-full bg-slate-100 dark:bg-slate-900 h-2.5 rounded-full overflow-hidden">
            <div 
              className="bg-brand-900 h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="text-xs text-slate-400 font-semibold italic">{statusText}</p>
        </div>
      )}

      {/* Success Banner */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-green-950/45 border border-green-900/60 text-green-400 flex items-center gap-3 text-sm animate-pulse">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <span className="font-bold">{successMsg}</span>
        </div>
      )}

      {/* ML Evaluation Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Samples count */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-xl">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Trained On</span>
            <h3 className="text-xl font-bold mt-0.5">{metrics?.samples_trained || 1500} pts</h3>
          </div>
        </div>

        {/* Accuracy */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-brand-100 dark:bg-brand-950/30 text-brand-900 dark:text-brand-300 rounded-xl">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Accuracy</span>
            <h3 className="text-xl font-bold mt-0.5">{(metrics?.accuracy * 100).toFixed(1)}%</h3>
          </div>
        </div>

        {/* Precision */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-xl">
            <BarChart2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Precision</span>
            <h3 className="text-xl font-bold mt-0.5">{(metrics?.precision * 100).toFixed(1)}%</h3>
          </div>
        </div>

        {/* Recall */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-100 dark:bg-purple-950/30 text-purple-650 dark:text-purple-400 rounded-xl">
            <RefreshCw className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Recall (TPR)</span>
            <h3 className="text-xl font-bold mt-0.5">{(metrics?.recall * 100).toFixed(1)}%</h3>
          </div>
        </div>

        {/* F1 */}
        <div className="bg-white dark:bg-darkCard p-5 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex items-center gap-4">
          <div className="p-3 bg-green-100 dark:bg-green-950/30 text-green-600 dark:text-green-400 rounded-xl">
            <Cpu className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">F1-Score</span>
            <h3 className="text-xl font-bold mt-0.5">{(metrics?.f1_score * 100).toFixed(1)}%</h3>
          </div>
        </div>

      </div>

      {/* Feature Importance Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* Feature Importance bar chart */}
        <div className="lg:col-span-2 bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold">Permutation Feature Importance</h3>
            <p className="text-xs text-slate-400">Relative contribution weights of physiological deviations evaluated on the test set.</p>
          </div>

          <div className="h-64 w-full">
            {featureData.length === 0 ? (
              <div className="h-full flex items-center justify-center"><span className="text-xs text-slate-400">No feature importances loaded.</span></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={featureData} layout="vertical" margin={{ top: 10, right: 10, left: 35, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.1} />
                  <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis dataKey="feature" type="category" stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderRadius: '12px', border: '1px solid #222f46' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ fontSize: '12px' }}
                  />
                  <Bar dataKey="importance" name="Importance %" fill="#0f5132" radius={[0, 6, 6, 0]}>
                    {featureData.map((_, index) => {
                      const colors = ['#0f5132', '#1b382e', '#35705a', '#488b71', '#6ca78d'];
                      return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Methodology explanation */}
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-5">
          <h3 className="text-base font-bold">Ensemble Architecture</h3>
          
          <div className="space-y-4 text-xs leading-relaxed text-slate-650 dark:text-slate-400">
            <div className="p-3 bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder rounded-xl">
              <span className="font-bold text-slate-800 dark:text-white block mb-1">1. Outlier Boundary Detection</span>
              <span>An unsupervised <strong>Isolation Forest</strong> algorithm flags anomalies by calculating shortest path lengths in random decision trees fit on standard normal vitals.</span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder rounded-xl">
              <span className="font-bold text-slate-800 dark:text-white block mb-1">2. Statistical Knowledge Base</span>
              <span>Configurable bounds (Fever Temp, Activity mins, Rumination limits) are evaluated. Violations generate a rule score boost.</span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-[#111827]/40 border border-slate-100 dark:border-darkBorder rounded-xl">
              <span className="font-bold text-slate-800 dark:text-white block mb-1">3. Hybrid Scoring Engine</span>
              <span>The raw Isolation Forest prediction (sigmoid-normalized) is summed with rule boosts to output a final <strong>Anomaly Score (0-100)</strong>.</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
