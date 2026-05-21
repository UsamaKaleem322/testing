'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { FiLogOut, FiHome, FiUpload, FiActivity, FiBarChart2 } from 'react-icons/fi';

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  if (!user) return null;

  return (
    <nav className="bg-gradient-to-r from-emerald-700 to-teal-600 text-white shadow-lg">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <span className="text-2xl">🐦</span>
            <span className="font-bold text-lg">BirdSound Analyzer</span>
          </Link>

          <div className="flex items-center space-x-1">
            <Link href="/dashboard" className="flex items-center space-x-1 px-3 py-2 rounded-lg hover:bg-white/10 transition">
              <FiHome size={18} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link href="/sounds" className="flex items-center space-x-1 px-3 py-2 rounded-lg hover:bg-white/10 transition">
              <FiUpload size={18} />
              <span className="hidden sm:inline">Sounds</span>
            </Link>
            <Link href="/analysis" className="flex items-center space-x-1 px-3 py-2 rounded-lg hover:bg-white/10 transition">
              <FiActivity size={18} />
              <span className="hidden sm:inline">Analysis</span>
            </Link>
            <Link href="/history" className="flex items-center space-x-1 px-3 py-2 rounded-lg hover:bg-white/10 transition">
              <FiBarChart2 size={18} />
              <span className="hidden sm:inline">History</span>
            </Link>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-sm text-emerald-100">Hi, {user.first_name || user.username}</span>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-1 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition"
            >
              <FiLogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
