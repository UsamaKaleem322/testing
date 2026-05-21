'use client';

import { useEffect, useState, useRef } from 'react';
import Navbar from '@/components/Navbar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { soundAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import { FiUpload, FiPlay, FiPause, FiCheckCircle, FiClock } from 'react-icons/fi';
import Link from 'next/link';

interface Sound {
  id: number;
  name: string;
  audio_file: string;
  is_sample: boolean;
  dominant_frequency: number | null;
  duration: number | null;
  is_analyzed: boolean;
  created_at: string;
}

export default function SoundsPage() {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    loadSounds();
  }, []);

  const loadSounds = async () => {
    try {
      const res = await soundAPI.list();
      setSounds(res.data);
    } catch {
      toast.error('Failed to load sounds');
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return toast.error('Please select a .wav file');
    if (!file.name.endsWith('.wav')) return toast.error('Only .wav files are supported');

    const formData = new FormData();
    formData.append('audio_file', file);
    formData.append('name', name || file.name.replace('.wav', ''));

    setUploading(true);
    try {
      await soundAPI.upload(formData);
      toast.success('Sound uploaded successfully!');
      setName('');
      if (fileRef.current) fileRef.current.value = '';
      loadSounds();
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (id: number) => {
    setAnalyzingId(id);
    try {
      await soundAPI.analyze(id);
      toast.success('Sound analyzed successfully!');
      loadSounds();
    } catch {
      toast.error('Analysis failed');
    } finally {
      setAnalyzingId(null);
    }
  };

  const togglePlay = (sound: Sound) => {
    if (playingId === sound.id) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      if (audioRef.current) {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:8000';
        audioRef.current.src = `${baseUrl}${sound.audio_file}`;
        audioRef.current.play();
        setPlayingId(sound.id);
      }
    }
  };

  return (
    <ProtectedRoute>
      <Navbar />
      <audio ref={audioRef} onEnded={() => setPlayingId(null)} />
      <main className="max-w-[1600px] mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Bird Sounds</h1>

        {/* Upload Section */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Upload New Sound</h2>
          <form onSubmit={handleUpload} className="flex flex-col sm:flex-row items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Sound Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Morning Robin Song"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Audio File (.wav)</label>
              <input
                type="file"
                ref={fileRef}
                accept=".wav"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>
            <button
              type="submit"
              disabled={uploading}
              className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 flex items-center space-x-2"
            >
              <FiUpload />
              <span>{uploading ? 'Uploading...' : 'Upload'}</span>
            </button>
          </form>
        </div>

        {/* Sounds List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sounds.map((sound) => (
            <div key={sound.id} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-800 truncate">{sound.name}</h3>
                {sound.is_sample && (
                  <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">Sample</span>
                )}
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                {sound.duration && <p>Duration: {sound.duration.toFixed(1)}s</p>}
                {sound.dominant_frequency && <p>Dominant Freq: {sound.dominant_frequency} Hz</p>}
                <p className="flex items-center space-x-1">
                  {sound.is_analyzed ? (
                    <><FiCheckCircle className="text-emerald-500" /><span className="text-emerald-600">Analyzed</span></>
                  ) : (
                    <><FiClock className="text-orange-500" /><span className="text-orange-600">Not Analyzed</span></>
                  )}
                </p>
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => togglePlay(sound)}
                  className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition"
                >
                  {playingId === sound.id ? <><FiPause /><span>Pause</span></> : <><FiPlay /><span>Play</span></>}
                </button>

                {!sound.is_analyzed && (
                  <button
                    onClick={() => handleAnalyze(sound.id)}
                    disabled={analyzingId === sound.id}
                    className="flex-1 px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition disabled:opacity-50"
                  >
                    {analyzingId === sound.id ? 'Analyzing...' : 'Analyze'}
                  </button>
                )}

                {sound.is_analyzed && (
                  <Link
                    href={`/analysis?sound=${sound.id}`}
                    className="flex-1 px-3 py-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition text-center"
                  >
                    Stress Test
                  </Link>
                )}
              </div>
            </div>
          ))}

          {sounds.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-400">
              No sounds yet. Upload a bird sound to get started!
            </div>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}
