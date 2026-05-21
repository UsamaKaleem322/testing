'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { dashboardAPI, modelAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import { FiActivity, FiTrendingDown, FiMusic, FiDatabase } from 'react-icons/fi';

interface DashboardStats {
  total_sessions: number;
  avg_stress_reduction: number;
  most_effective_sound: { sound__name: string; sound__dominant_frequency: number; avg_reduction: number } | null;
  recent_records: Array<{
    id: number;
    sound_name: string;
    stress_before: number;
    stress_after: number;
    stress_difference: number;
    predicted_relaxation_score: number | null;
    relaxation_message: string;
    created_at: string;
  }>;
  total_sounds_analyzed: number;
}

interface ModelMetrics {
  model_trained: boolean;
  total_training_records: number;
  min_records_needed: number;
  can_train: boolean;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelMetrics | null>(null);
  const [training, setTraining] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, modelRes] = await Promise.all([
        dashboardAPI.stats(),
        modelAPI.metrics(),
      ]);
      setStats(statsRes.data);
      setModelInfo(modelRes.data);
    } catch {
      toast.error('Failed to load dashboard data');
    }
  };

  const handleTrainModel = async () => {
    setTraining(true);
    try {
      const res = await modelAPI.train();
      toast.success(`Model trained! R² Score: ${res.data.metrics.r2_score}`);
      loadData();
    } catch {
      toast.error('Need at least 5 stress records to train the model');
    } finally {
      setTraining(false);
    }
  };

  return (
    <ProtectedRoute>
      <Navbar />
      <main className="max-w-[1600px] mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Dashboard</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={<FiActivity className="text-emerald-600" size={24} />}
            title="Total Sessions"
            value={stats?.total_sessions ?? 0}
            color="emerald"
          />
          <StatCard
            icon={<FiTrendingDown className="text-blue-600" size={24} />}
            title="Avg Stress Reduction"
            value={stats?.avg_stress_reduction ?? 0}
            color="blue"
          />
          <StatCard
            icon={<FiMusic className="text-purple-600" size={24} />}
            title="Sounds Analyzed"
            value={stats?.total_sounds_analyzed ?? 0}
            color="purple"
          />
          <StatCard
            icon={<FiDatabase className="text-orange-600" size={24} />}
            title="Training Records"
            value={modelInfo?.total_training_records ?? 0}
            color="orange"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Most Effective Sound */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Most Effective Sound</h2>
            {stats?.most_effective_sound ? (
              <div className="space-y-3">
                <p className="text-lg font-medium text-emerald-700">{stats.most_effective_sound.sound__name}</p>
                <p className="text-gray-600">
                  Dominant Frequency: <span className="font-semibold">{stats.most_effective_sound.sound__dominant_frequency} Hz</span>
                </p>
                <p className="text-gray-600">
                  Avg Stress Reduction: <span className="font-semibold text-emerald-600">{stats.most_effective_sound.avg_reduction?.toFixed(1)} points</span>
                </p>
              </div>
            ) : (
              <p className="text-gray-400">No data yet. Start analyzing sounds!</p>
            )}
          </div>

          {/* ML Model Status */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">ML Model Status</h2>
            <div className="space-y-3">
              <p className="text-gray-600">
                Status: <span className={`font-semibold ${modelInfo?.model_trained ? 'text-emerald-600' : 'text-orange-600'}`}>
                  {modelInfo?.model_trained ? 'Trained' : 'Not Trained'}
                </span>
              </p>
              <p className="text-gray-600">
                Records: <span className="font-semibold">{modelInfo?.total_training_records}</span> / {modelInfo?.min_records_needed} minimum
              </p>
              <button
                onClick={handleTrainModel}
                disabled={training || !modelInfo?.can_train}
                className="mt-2 px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {training ? 'Training...' : 'Train Model'}
              </button>
            </div>
          </div>
        </div>

        {/* Recent Records */}
        <div className="mt-8 bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Sessions</h2>
          {stats?.recent_records && stats.recent_records.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="pb-3 text-sm font-medium text-gray-500">Sound</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Before</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">After</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Reduction</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Relaxation Score</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_records.map((record) => (
                    <tr key={record.id} className="border-b border-gray-100">
                      <td className="py-3 text-gray-800">{record.sound_name}</td>
                      <td className="py-3 text-red-500 font-semibold">{record.stress_before}</td>
                      <td className="py-3 text-emerald-500 font-semibold">{record.stress_after}</td>
                      <td className="py-3 font-semibold text-blue-600">{record.stress_difference}</td>
                      <td className="py-3 text-gray-700">{record.predicted_relaxation_score ?? 'N/A'}</td>
                      <td className="py-3 text-gray-500 text-sm">{new Date(record.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-400">No sessions yet. Go to Sounds page to start!</p>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}

function StatCard({ icon, title, value, color }: { icon: React.ReactNode; title: string; value: number; color: string }) {
  const bgColors: Record<string, string> = {
    emerald: 'bg-emerald-50', blue: 'bg-blue-50', purple: 'bg-purple-50', orange: 'bg-orange-50',
  };
  return (
    <div className="bg-white rounded-xl shadow-md p-6 flex items-center space-x-4">
      <div className={`p-3 rounded-lg ${bgColors[color]}`}>{icon}</div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
}
