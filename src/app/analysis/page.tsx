'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { soundAPI, stressAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import { FiPlay, FiPause } from 'react-icons/fi';

interface Sound {
  id: number;
  name: string;
  audio_file: string;
  dominant_frequency: number;
  mean_frequency: number;
  max_frequency: number;
  min_frequency: number;
  spectral_centroid: number;
  mfcc_mean: number[];
  duration: number;
  spectrogram_image: string;
  is_analyzed: boolean;
}

interface StressResult {
  stress_before: number;
  stress_after: number;
  stress_difference: number;
  predicted_relaxation_score: number | null;
  relaxation_message: string;
}

function AnalysisContent() {
  const searchParams = useSearchParams();
  const soundId = searchParams.get('sound');
  const [sound, setSound] = useState<Sound | null>(null);
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(soundId ? parseInt(soundId) : null);
  const [stressBefore, setStressBefore] = useState(5);
  const [stressAfter, setStressAfter] = useState(5);
  const [result, setResult] = useState<StressResult | null>(null);
  const [step, setStep] = useState<'select' | 'before' | 'listen' | 'after' | 'result'>('select');
  const [playing, setPlaying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    soundAPI.list().then(res => {
      const analyzed = res.data.filter((s: Sound) => s.is_analyzed);
      setSounds(analyzed);
      if (selectedId) {
        const found = analyzed.find((s: Sound) => s.id === selectedId);
        if (found) {
          setSound(found);
          setStep('before');
        }
      }
    });
  }, [selectedId]);

  const selectSound = (s: Sound) => {
    setSound(s);
    setSelectedId(s.id);
    setStep('before');
    setResult(null);
  };

  const startListening = () => {
    setStep('listen');
    if (audioRef.current && sound) {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:8000';
      audioRef.current.src = `${baseUrl}${sound.audio_file}`;
      audioRef.current.play();
      setPlaying(true);
    }
  };

  const togglePlay = () => {
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
    } else {
      audioRef.current?.play();
      setPlaying(true);
    }
  };

  const proceedToAfter = () => {
    audioRef.current?.pause();
    setPlaying(false);
    setStep('after');
  };

  const submitStress = async () => {
    if (!sound) return;
    setSubmitting(true);
    try {
      const res = await stressAPI.record({
        sound: sound.id,
        stress_before: stressBefore,
        stress_after: stressAfter,
      });
      setResult(res.data);
      setStep('result');
      toast.success('Stress record saved!');
    } catch {
      toast.error('Failed to save stress record');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAnalysis = () => {
    setStep('select');
    setSound(null);
    setSelectedId(null);
    setResult(null);
    setStressBefore(5);
    setStressAfter(5);
  };

  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:8000';

  return (
    <>
      <audio ref={audioRef} onEnded={() => { setPlaying(false); }} />
      <main className="max-w-[1600px] mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Stress Analysis</h1>

        {/* Step Progress */}
        <div className="flex items-center justify-center mb-8 space-x-2">
          {['Select Sound', 'Stress Before', 'Listen', 'Stress After', 'Results'].map((label, i) => {
            const steps = ['select', 'before', 'listen', 'after', 'result'];
            const isActive = steps.indexOf(step) >= i;
            return (
              <div key={label} className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isActive ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                  {i + 1}
                </div>
                <span className={`text-sm hidden sm:inline ${isActive ? 'text-emerald-700 font-medium' : 'text-gray-400'}`}>{label}</span>
                {i < 4 && <div className={`w-8 h-0.5 ${isActive ? 'bg-emerald-600' : 'bg-gray-200'}`} />}
              </div>
            );
          })}
        </div>

        {/* Step 1: Select Sound */}
        {step === 'select' && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Select a Bird Sound</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sounds.map(s => (
                <button
                  key={s.id}
                  onClick={() => selectSound(s)}
                  className="p-4 border-2 border-gray-200 rounded-xl hover:border-emerald-500 transition text-left"
                >
                  <p className="font-semibold text-gray-800">{s.name}</p>
                  <p className="text-sm text-gray-500">Freq: {s.dominant_frequency} Hz | Duration: {s.duration}s</p>
                </button>
              ))}
              {sounds.length === 0 && (
                <p className="col-span-full text-gray-400 text-center py-8">
                  No analyzed sounds available. Go to Sounds page to upload and analyze first.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Stress Before */}
        {step === 'before' && sound && (
          <div className="bg-white rounded-xl shadow-md p-6 text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Rate Your Current Stress Level</h2>
            <p className="text-gray-500 mb-6">Before listening to: <span className="font-medium text-emerald-700">{sound.name}</span></p>
            <div className="mb-6">
              <input
                type="range"
                min={1} max={10}
                value={stressBefore}
                onChange={(e) => setStressBefore(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <div className="flex justify-between text-sm text-gray-400 mt-1">
                <span>1 (Low)</span><span>5 (Medium)</span><span>10 (High)</span>
              </div>
              <p className="text-4xl font-bold text-emerald-600 mt-4">{stressBefore}</p>
            </div>
            <button onClick={startListening} className="px-8 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold">
              Start Listening
            </button>
          </div>
        )}

        {/* Step 3: Listen */}
        {step === 'listen' && sound && (
          <div className="bg-white rounded-xl shadow-md p-6 text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Listen to the Bird Sound</h2>
            <p className="text-gray-500 mb-6">{sound.name}</p>

            {sound.spectrogram_image && (
              <div className="mb-6">
                <img
                  src={`${baseUrl}/media/${sound.spectrogram_image}`}
                  alt="Spectrogram"
                  className="rounded-lg mx-auto max-w-full"
                />
              </div>
            )}

            <div className="flex items-center justify-center space-x-4 mb-6">
              <button
                onClick={togglePlay}
                className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 transition"
              >
                {playing ? <FiPause size={24} /> : <FiPlay size={24} />}
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-6">
              <div className="bg-emerald-50 p-3 rounded-lg">
                <p className="text-gray-500">Dominant Freq</p>
                <p className="font-bold text-emerald-700">{sound.dominant_frequency} Hz</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-gray-500">Mean Freq</p>
                <p className="font-bold text-blue-700">{sound.mean_frequency} Hz</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg">
                <p className="text-gray-500">Spectral Centroid</p>
                <p className="font-bold text-purple-700">{sound.spectral_centroid} Hz</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-lg">
                <p className="text-gray-500">Duration</p>
                <p className="font-bold text-orange-700">{sound.duration}s</p>
              </div>
            </div>

            <button onClick={proceedToAfter} className="px-8 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold">
              Done Listening - Rate Stress After
            </button>
          </div>
        )}

        {/* Step 4: Stress After */}
        {step === 'after' && sound && (
          <div className="bg-white rounded-xl shadow-md p-6 text-center">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Rate Your Stress Level After Listening</h2>
            <p className="text-gray-500 mb-6">After listening to: <span className="font-medium text-emerald-700">{sound.name}</span></p>
            <div className="mb-6">
              <input
                type="range"
                min={1} max={10}
                value={stressAfter}
                onChange={(e) => setStressAfter(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <div className="flex justify-between text-sm text-gray-400 mt-1">
                <span>1 (Low)</span><span>5 (Medium)</span><span>10 (High)</span>
              </div>
              <p className="text-4xl font-bold text-emerald-600 mt-4">{stressAfter}</p>
            </div>
            <button
              onClick={submitStress}
              disabled={submitting}
              className="px-8 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Submit & View Results'}
            </button>
          </div>
        )}

        {/* Step 5: Results */}
        {step === 'result' && result && sound && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-6 text-center">Analysis Results</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-red-50 p-6 rounded-xl text-center">
                <p className="text-sm text-gray-500 mb-1">Stress Before</p>
                <p className="text-4xl font-bold text-red-500">{result.stress_before}</p>
              </div>
              <div className="bg-emerald-50 p-6 rounded-xl text-center">
                <p className="text-sm text-gray-500 mb-1">Stress After</p>
                <p className="text-4xl font-bold text-emerald-500">{result.stress_after}</p>
              </div>
              <div className="bg-blue-50 p-6 rounded-xl text-center">
                <p className="text-sm text-gray-500 mb-1">Stress Reduction</p>
                <p className="text-4xl font-bold text-blue-600">{result.stress_difference}</p>
              </div>
            </div>

            {result.predicted_relaxation_score !== null && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-xl mb-6">
                <div className="text-center mb-3">
                  <p className="text-sm text-gray-500">Predicted Relaxation Score</p>
                  <p className="text-5xl font-bold text-emerald-600">{result.predicted_relaxation_score}</p>
                </div>
                <p className="text-center text-gray-700 italic">{result.relaxation_message}</p>
              </div>
            )}

            <div className="bg-gray-50 p-4 rounded-xl mb-6">
              <h3 className="font-semibold text-gray-700 mb-2">Sound Frequency Details</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div><span className="text-gray-500">Dominant: </span><span className="font-semibold">{sound.dominant_frequency} Hz</span></div>
                <div><span className="text-gray-500">Mean: </span><span className="font-semibold">{sound.mean_frequency} Hz</span></div>
                <div><span className="text-gray-500">Max: </span><span className="font-semibold">{sound.max_frequency} Hz</span></div>
                <div><span className="text-gray-500">Min: </span><span className="font-semibold">{sound.min_frequency} Hz</span></div>
              </div>
            </div>

            <div className="text-center">
              <button onClick={resetAnalysis} className="px-8 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold">
                Start New Analysis
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

export default function AnalysisPage() {
  return (
    <ProtectedRoute>
      <Navbar />
      <Suspense fallback={<div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600"></div></div>}>
        <AnalysisContent />
      </Suspense>
    </ProtectedRoute>
  );
}
