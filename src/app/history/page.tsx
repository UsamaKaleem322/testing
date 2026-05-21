'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { stressAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface Record {
  id: number;
  sound_name: string;
  stress_before: number;
  stress_after: number;
  stress_difference: number;
  predicted_relaxation_score: number | null;
  relaxation_message: string;
  created_at: string;
}

export default function HistoryPage() {
  const [records, setRecords] = useState<Record[]>([]);

  useEffect(() => {
    stressAPI.history()
      .then(res => setRecords(res.data))
      .catch(() => toast.error('Failed to load history'));
  }, []);

  const chartData = records.slice(0, 10).reverse().map(r => ({
    name: r.sound_name.substring(0, 15),
    'Stress Before': r.stress_before,
    'Stress After': r.stress_after,
    'Reduction': r.stress_difference,
  }));

  return (
    <ProtectedRoute>
      <Navbar />
      <main className="max-w-[1600px] mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Stress History</h1>

        {/* Chart */}
        {chartData.length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Stress Levels Over Sessions</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Stress Before" fill="#ef4444" />
                <Bar dataKey="Stress After" fill="#10b981" />
                <Bar dataKey="Reduction" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">All Records</h2>
          {records.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="pb-3 text-sm font-medium text-gray-500">Sound</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Before</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">After</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Reduction</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Relaxation Score</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Message</th>
                    <th className="pb-3 text-sm font-medium text-gray-500">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 text-gray-800 font-medium">{record.sound_name}</td>
                      <td className="py-3 text-red-500 font-semibold">{record.stress_before}</td>
                      <td className="py-3 text-emerald-500 font-semibold">{record.stress_after}</td>
                      <td className="py-3">
                        <span className={`font-semibold ${record.stress_difference > 0 ? 'text-blue-600' : record.stress_difference < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                          {record.stress_difference > 0 ? '+' : ''}{record.stress_difference}
                        </span>
                      </td>
                      <td className="py-3 text-gray-700">{record.predicted_relaxation_score ?? 'N/A'}</td>
                      <td className="py-3 text-gray-500 text-sm max-w-xs truncate">{record.relaxation_message || '-'}</td>
                      <td className="py-3 text-gray-500 text-sm">{new Date(record.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">No stress records yet. Go to Analysis page to start!</p>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}
