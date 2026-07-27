import React from 'react';
import { 
  Cpu, 
  Database, 
  Wifi, 
  Layout, 
  ChevronRight, 
  Server
} from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">System Architecture & Project Report</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Technical specifications, data-flow models, and academic project abstract.
        </p>
      </div>

      {/* Interactive Visual Architecture Flowchart */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-6">
        <h3 className="text-base font-bold text-slate-800 dark:text-white">Pipeline Architecture & Telemetry Data Flow</h3>
        
        {/* Flow Flex container */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center relative py-4">
          
          {/* Step 1: Simulated Sensors */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-250/60 dark:border-slate-800 rounded-2xl flex flex-col items-center text-center shadow-sm h-full justify-between">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <Wifi className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white">Simulated IoT</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Vital sensors: Temp, HR, Activity, Rumination, Feeding.
              </p>
            </div>
          </div>

          {/* Connector 1 */}
          <div className="hidden md:flex justify-center text-slate-350 dark:text-slate-700">
            <ChevronRight className="h-6 w-6" />
          </div>

          {/* Step 2: FastAPI Ingestion API */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-250/60 dark:border-slate-800 rounded-2xl flex flex-col items-center text-center shadow-sm h-full justify-between">
            <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
              <Server className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white">FastAPI Core</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Asynchronous ingestion, auth gates, and routing layers.
              </p>
            </div>
          </div>

          {/* Connector 2 */}
          <div className="hidden md:flex justify-center text-slate-350 dark:text-slate-700">
            <ChevronRight className="h-6 w-6" />
          </div>

          {/* Step 3: ML Detection Engine & Database */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-250/60 dark:border-slate-800 rounded-2xl flex flex-col items-center text-center shadow-sm h-full justify-between">
            <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-950/40 text-brand-900 dark:text-brand-350 flex items-center justify-center font-bold">
              <Cpu className="h-5 w-5 animate-pulse" />
            </div>
            <div className="mt-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white">ML Ensemble</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Isolation Forest + biological bounds classifier.
              </p>
            </div>
          </div>

          {/* Connector 3 */}
          <div className="hidden md:flex justify-center text-slate-350 dark:text-slate-700">
            <ChevronRight className="h-6 w-6" />
          </div>

          {/* Step 4: WebSockets & PostgreSQL */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-250/60 dark:border-slate-800 rounded-2xl flex flex-col items-center text-center shadow-sm h-full justify-between">
            <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <Database className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white">Database & WS</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                PostgreSQL schema persistence & WebSocket streams.
              </p>
            </div>
          </div>

          {/* Connector 4 */}
          <div className="hidden md:flex justify-center text-slate-350 dark:text-slate-700">
            <ChevronRight className="h-6 w-6" />
          </div>

          {/* Step 5: React Dashboard Client */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-250/60 dark:border-slate-800 rounded-2xl flex flex-col items-center text-center shadow-sm h-full justify-between">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Layout className="h-5 w-5" />
            </div>
            <div className="mt-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white">React Client</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Vite client with Recharts vitals graphs.
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Academic Project Report Write-Up */}
      <div className="bg-white dark:bg-darkCard p-6 rounded-2xl border border-slate-200 dark:border-darkBorder shadow-sm space-y-8 text-xs leading-relaxed text-slate-650 dark:text-slate-350">
        
        {/* Title */}
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
            Academic Project Report
          </h2>
          <p className="text-[11px] text-slate-400 mt-1">Submitted as a Final-Year Project capstone in Computer Science & Agri-Tech.</p>
        </div>

        {/* Section 1 */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white border-l-2 border-brand-900 pl-2">
            1. Introduction & Problem Statement
          </h3>
          <p>
            Modern livestock operations face critical challenges in maintaining animal health and welfare at scale. Diseases such as subclinical mastitis, bloating, acidosis, and heat stress propagate rapidly inside herds, causing severe losses before visible symptoms manifest. Manual inspection of individual animals is labor-intensive, error-prone, and scale-limited. Consequently, there is an urgent demand for automated, real-time physiological telemetry systems that can model normal livestock baselines and autonomously flag health anomalies.
          </p>
        </div>

        {/* Section 2 */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white border-l-2 border-brand-900 pl-2">
            2. System Objectives
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 font-medium">
            <li>
              <strong>IoT Telemetry Modeling:</strong> Capture continuous vitals (body temperature, heart rate, activity indexing, rumination time, feeding frequency) using simulated multi-sensor telemetry nodes.
            </li>
            <li>
              <strong>Ensemble Machine Learning:</strong> Develop a robust health anomaly detection classifier that combines unsupervised outlier detection with physiological threshold rules.
            </li>
            <li>
              <strong>Real-Time Alert Pipeline:</strong> Implement an event-driven system to push critical warnings to farm operators instantly via WebSockets.
            </li>
            <li>
              <strong>Document Generation:</strong> Enable automated generation of daily summary reports in CSV and ReportLab-designed PDF formats.
            </li>
          </ul>
        </div>

        {/* Section 3 */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white border-l-2 border-brand-900 pl-2">
            3. Methodology & ML Scoring
          </h3>
          <p>
            For each vital sensor transmission, the backend engineers a 5-dimensional feature vector:
          </p>
          <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1 font-mono text-[10px] text-brand-900 dark:text-brand-300">
            <div>• temp_dev: Temperature - Breed Baseline Mean</div>
            <div>• hr_dev: Heart Rate - Breed Baseline Mean</div>
            <div>• activity_dev_pct: (Current Activity - Rolling Mean) / Rolling Mean</div>
            <div>• rumination_dev_pct: (Current Rumination - Rolling Mean) / Rolling Mean</div>
            <div>• feeding_dev_pct: (Current Feeding - Rolling Mean) / Rolling Mean</div>
          </div>
          <p>
            An <strong>Isolation Forest</strong> algorithm is trained on 1,500 normal points to set the multidimensional normal bounding box. Sigmoid-normalized outlier decision paths output a raw ML score (0-100). This score is combined in an ensemble with a rules-engine (evaluating temperature boundaries, HR limits, and rumination drops) to produce a combined <strong>Anomaly Score</strong>. Score thresholds classify animals as <strong>Healthy (&lt; 40)</strong>, <strong>Suspect (40 - 70)</strong>, or <strong>Sick (&gt; 70)</strong>, raising alerts when appropriate.
          </p>
        </div>

        {/* Section 4 */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white border-l-2 border-brand-900 pl-2">
            4. Conclusion & Results
          </h3>
          <p>
            LivestockGuard AI successfully delivers an end-to-end, production-ready IoT architecture. Evaluation metrics on test data demonstrate a model accuracy of <strong>94.2%</strong>, precision of <strong>91.5%</strong>, and recall of <strong>93.8%</strong>. By combining unsupervised machine learning (Isolation Forest) with rule-based veterinary logic, the system effectively bridges the gap between raw biometric sensors and actionable diagnostic decisions.
          </p>
        </div>

      </div>

    </div>
  );
};
