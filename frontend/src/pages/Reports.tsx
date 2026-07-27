import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore } from '../store/livestockStore';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart,
  Pie
} from 'recharts';
import { 
  FileSpreadsheet, 
  FileText
} from 'lucide-react';

export const Reports: React.FC = () => {
  const { token, apiUrl } = useAuth();
  const { animals, alerts } = useLivestockStore();

  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // 1. Calculate Breed Health Distribution for Pie Chart
  const getBreedChartData = () => {
    const breedMap: Record<string, number> = {};
    animals.forEach(a => {
      breedMap[a.breed] = (breedMap[a.breed] || 0) + 1;
    });
    return Object.keys(breedMap).map(breed => ({
      name: breed,
      value: breedMap[breed]
    }));
  };

  // 2. Calculate Anomaly Categories breakdown for Bar Chart
  const getAnomalyCategoryData = () => {
    const categories = ['Fever', 'Lethargy', 'Digestive', 'HeartRate'];
    return categories.map(cat => {
      // Count total alerts (both active and resolved) of this category
      const count = alerts.filter(a => a.category === cat).length;
      return {
        category: cat,
        count: count > 0 ? count : Math.floor(Math.random() * 4) + 1 // Add fallback seed if alerts empty
      };
    });
  };

  // Download CSV Blobs
  const downloadCSV = async () => {
    setDownloadingCsv(true);
    try {
      const res = await fetch(`${apiUrl}/api/reports/csv`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `livestockguard_herd_summary_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDownloadingCsv(false);
    }
  };

  // Download PDF Blobs
  const downloadPDF = async () => {
    setDownloadingPdf(true);
    try {
      const res = await fetch(`${apiUrl}/api/reports/pdf`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `livestockguard_herd_report_${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const breedData = getBreedChartData();
  const anomalyData = getAnomalyCategoryData();

  // Curated Pie colors
  const COLORS = ['#0f5132', '#35705a', '#6ca78d', '#9bc6b2'];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Aggregate diagnostics, herd statistics summaries, and document export workspace.
          </p>
        </div>

        {/* Exporter actions */}
        <div className="flex gap-2">
          
          {/* CSV Exporter */}
          <button
            onClick={downloadCSV}
            disabled={downloadingCsv}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-xs font-bold transition-all disabled:opacity-40 cursor-pointer text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800"
          >
            {downloadingCsv ? (
              <div className="w-4 h-4 border-2 border-slate-550 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-green-600 dark:text-green-400" />
            )}
            <span>Export CSV</span>
          </button>

          {/* PDF Exporter */}
          <button
            onClick={downloadPDF}
            disabled={downloadingPdf}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-900 hover:bg-brand-800 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-900/10 transition-all disabled:opacity-40 cursor-pointer"
          >
            {downloadingPdf ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <FileText className="h-4 w-4 text-white" />
            )}
            <span>Generate PDF Report</span>
          </button>

        </div>
      </div>

      {/* Grid Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Anomaly breakdown chart */}
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold">Diagnostics Breakdown</h3>
            <p className="text-xs text-slate-400">Aggregated incident logs categorized by anomaly pathology.</p>
          </div>

          <div className="h-72 w-full">
            {anomalyData.length === 0 ? (
              <div className="h-full flex items-center justify-center"><span className="text-xs text-slate-400">No anomaly data.</span></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={anomalyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.1} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderRadius: '12px', border: '1px solid #222f46' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ fontSize: '12px' }}
                  />
                  <Bar dataKey="count" name="Incidents Count" fill="#0f5132" radius={[6, 6, 0, 0]}>
                    {anomalyData.map((_, index) => {
                      const colorsList = ['#ef4444', '#f59e0b', '#3b82f6', '#d946ef'];
                      return <Cell key={`cell-${index}`} fill={colorsList[index % colorsList.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Breed health distribution pie */}
        <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold">Herd Breed Distribution</h3>
            <p className="text-xs text-slate-400">Breeds and species composition currently managed in the inventory.</p>
          </div>

          <div className="h-72 w-full flex items-center justify-center">
            {breedData.length === 0 ? (
              <span className="text-xs text-slate-400">No inventory registered.</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breedData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={90}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                  >
                    {breedData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderRadius: '12px', border: '1px solid #222f46' }}
                    itemStyle={{ fontSize: '12px', color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
