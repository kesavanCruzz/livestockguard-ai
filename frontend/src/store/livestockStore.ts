import { create } from 'zustand';

export interface Animal {
  id: number;
  tag_id: string;
  name: string;
  breed: string;
  age_months: number;
  weight_kg: number;
  status: 'healthy' | 'suspect' | 'sick';
  breed_temp_baseline: number;
  breed_hr_baseline: number;
  created_at: string;
}

export interface Reading {
  id: number;
  animal_id: number;
  timestamp: string;
  heart_rate: number;
  temperature: number;
  activity_level: number;
  rumination_time: number;
  feeding_frequency: number;
  anomaly_score: number;
  is_anomaly: boolean;
}

export interface Alert {
  id: number;
  animal_id: number;
  reading_id: number | null;
  timestamp: string;
  severity: 'low' | 'medium' | 'high';
  category: string;
  message: string;
  status: 'new' | 'acknowledged' | 'resolved';
  assigned_vet_id: number | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  animal?: Animal;
  assigned_vet?: { full_name: string | null; username: string; } | null;
}

export interface DashboardStats {
  total_animals: number;
  healthy_percentage: number;
  active_alerts_count: number;
  avg_temperature: number;
  avg_heart_rate: number;
}

export interface VetNote {
  id: number;
  animal_id: number;
  vet_id: number;
  timestamp: string;
  note: string;
  vet?: { full_name: string | null; username: string; } | null;
}

interface LivestockState {
  animals: Animal[];
  stats: DashboardStats;
  alerts: Alert[];
  vitalsQueue: Record<number, Reading[]>; // Keep track of live vitals per animal
  isDemoMode: boolean;
  
  // Setters and updaters
  setAnimals: (animals: Animal[]) => void;
  updateAnimalStatus: (animalId: number, status: Animal['status']) => void;
  setStats: (stats: DashboardStats) => void;
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: Alert) => void;
  updateAlertStatus: (alertId: number, status: Alert['status'], resolvedAt?: string | null) => void;
  addReading: (reading: Reading) => void;
  setDemoMode: (active: boolean) => void;
  
  // Initial historical load for charts
  setHistoricalReadings: (animalId: number, readings: Reading[]) => void;
}

export const useLivestockStore = create<LivestockState>((set) => ({
  animals: [],
  stats: {
    total_animals: 0,
    healthy_percentage: 100.0,
    active_alerts_count: 0,
    avg_temperature: 38.8,
    avg_heart_rate: 72.0
  },
  alerts: [],
  vitalsQueue: {},
  isDemoMode: false,

  setAnimals: (animals) => set({ animals }),
  
  updateAnimalStatus: (animalId, status) => set((state) => ({
    animals: state.animals.map((a) => a.id === animalId ? { ...a, status } : a)
  })),

  setStats: (stats) => set({ stats }),

  setAlerts: (alerts) => set({ alerts }),

  addAlert: (alert) => set((state) => {
    // Avoid duplicate alerts
    if (state.alerts.some((a) => a.id === alert.id)) {
      return {};
    }
    
    // Increment stats alert count if alert is active
    const isNew = alert.status === 'new' || alert.status === 'acknowledged';
    const newStats = isNew 
      ? { ...state.stats, active_alerts_count: state.stats.active_alerts_count + 1 }
      : state.stats;

    // Dynamically update the associated animal's status in the list
    const updatedAnimals = state.animals.map((a) => {
      if (a.id === alert.animal_id) {
        let newStatus: Animal['status'] = 'suspect';
        if (alert.severity === 'high') newStatus = 'sick';
        return { ...a, status: newStatus };
      }
      return a;
    });

    return {
      alerts: [alert, ...state.alerts],
      stats: newStats,
      animals: updatedAnimals
    };
  }),

  updateAlertStatus: (alertId, status, resolvedAt = null) => set((state) => {
    const alertToUpdate = state.alerts.find((a) => a.id === alertId);
    if (!alertToUpdate) return {};

    const updatedAlerts = state.alerts.map((a) => 
      a.id === alertId ? { ...a, status, resolved_at: resolvedAt } : a
    );

    // Recompute statistics
    const activeCount = updatedAlerts.filter((a) => a.status !== 'resolved').length;
    const newStats = { ...state.stats, active_alerts_count: activeCount };

    // Check if the animal has any remaining active alerts
    const animalId = alertToUpdate.animal_id;
    const animalAlerts = updatedAlerts.filter((a) => a.animal_id === animalId && a.status !== 'resolved');
    
    const updatedAnimals = state.animals.map((a) => {
      if (a.id === animalId) {
        if (animalAlerts.length === 0) return { ...a, status: 'healthy' as Animal['status'] };
        const hasHigh = animalAlerts.some((a) => a.severity === 'high');
        return { ...a, status: (hasHigh ? 'sick' : 'suspect') as Animal['status'] };
      }
      return a;
    });

    return {
      alerts: updatedAlerts,
      stats: newStats,
      animals: updatedAnimals
    };
  }),

  addReading: (reading) => set((state) => {
    const queue = { ...state.vitalsQueue };
    const animalId = reading.animal_id;
    
    if (!queue[animalId]) {
      queue[animalId] = [];
    }
    
    // Add to queue and cap at 150 points for charting performance
    const newQueue = [...queue[animalId], reading];
    if (newQueue.length > 150) {
      newQueue.shift();
    }
    
    queue[animalId] = newQueue;
    return { vitalsQueue: queue };
  }),

  setDemoMode: (active) => set({ isDemoMode: active }),

  setHistoricalReadings: (animalId, readings) => set((state) => {
    const queue = { ...state.vitalsQueue };
    queue[animalId] = readings;
    return { vitalsQueue: queue };
  })
}));
