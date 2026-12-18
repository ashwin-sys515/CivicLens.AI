import React, { useState, useEffect } from 'react';
import { User } from '../types';
import {
  Sparkles,
  MapPin,
  ShieldCheck,
  Layers,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Users,
  Building2,
  Wrench,
  AlertTriangle,
  Github,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react';

interface LandingPageProps {
  currentUser?: User;
  onStartReport: () => void;
  onExploreMap: () => void;
  onGoToAuth: (role?: 'citizen' | 'authority') => void;
  onEnterApp: () => void;
  onSelectRoleAndEnter?: (role: 'citizen' | 'authority') => void;
  onOpenProfile?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentUser,
  onStartReport,
  onExploreMap,
  onGoToAuth,
  onEnterApp,
  onSelectRoleAndEnter,
  onOpenProfile,
}) => {
  // Count-up animations for live statistics
  const [stats, setStats] = useState({
    reported: 12000,
    resolved: 7800,
    satisfaction: 85,
    hotspots: 120,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setStats((prev) => ({
        reported: Math.min(12540, prev.reported + 54),
        resolved: Math.min(8210, prev.resolved + 41),
        satisfaction: Math.min(92, prev.satisfaction + 1),
        hotspots: Math.min(148, prev.hotspots + 3),
      }));
    }, 40);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[14px] bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-black text-xl tracking-tight text-slate-900">
                CivicLens <span className="text-blue-600 font-bold">AI</span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">
                Urban Infrastructure Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {currentUser && onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all text-xs font-bold text-slate-800"
                title={`Open profile for ${currentUser.name}`}
              >
                <img
                  src={
                    currentUser.photo ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&h=80&q=80'
                  }
                  alt={currentUser.name}
                  className="w-6 h-6 rounded-full object-cover border border-slate-200"
                  referrerPolicy="no-referrer"
                />
                <span className="hidden sm:inline max-w-[110px] truncate">{currentUser.name}</span>
                <span className="text-[10px] text-blue-600 capitalize hidden md:inline">({currentUser.role})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onGoToAuth('citizen')}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-emerald-700 px-3 py-2 rounded-[12px] bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition-colors"
              title="Log in with citizen username and password to open Citizen View"
            >
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>Citizen Login</span>
            </button>
            <button
              type="button"
              onClick={() => onGoToAuth('authority')}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-700 px-3 py-2 rounded-[12px] bg-slate-50 hover:bg-blue-50 border border-slate-200/80 transition-colors"
              title="Log in with admin username and password to open Authority View"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Admin Panel Login</span>
            </button>

            <button
              type="button"
              onClick={onEnterApp}
              className="px-3.5 sm:px-4 py-2 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/20 flex items-center gap-1.5 transition-all"
            >
              <span>Launch</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="py-16 md:py-24 px-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
                Making Cities Smarter Through{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                  AI
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-2xl">
                Report civic problems in seconds. AI intelligently groups duplicate complaints, prioritizes urgent infrastructure issues, and helps authorities resolve them transparently.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onStartReport}
                  className="px-6 py-3.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-500/25 flex items-center gap-2 hover:-translate-y-0.5 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Report Issue</span>
                </button>
                <button
                  type="button"
                  onClick={onExploreMap}
                  className="px-6 py-3.5 rounded-[14px] bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold border border-slate-200 shadow-sm flex items-center gap-2 hover:-translate-y-0.5 transition-all"
                >
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <span>Explore Community Map</span>
                </button>
              </div>

              {/* Trust badges */}
              <div className="pt-4 flex items-center gap-6 text-xs text-slate-500 font-medium">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Sub-second AI Defect Scan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Citizen Verified Resolution</span>
                </div>
              </div>
            </div>

            {/* Right Hero Illustration */}
            <div className="lg:col-span-5">
              <div className="relative rounded-[24px] overflow-hidden bg-slate-900 p-6 shadow-2xl border border-slate-800">
                {/* City Mesh Graphic */}
                <div className="relative aspect-[4/3] w-full rounded-[18px] overflow-hidden bg-slate-950 flex flex-col items-center justify-center p-4">
                  <svg className="absolute inset-0 w-full h-full opacity-60" viewBox="0 0 400 300">
                    <defs>
                      <linearGradient id="gridG" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#0f172a" stopOpacity="0.8" />
                      </linearGradient>
                    </defs>
                    <rect width="400" height="300" fill="url(#gridG)" />
                    {/* Road Network Lines */}
                    <path d="M 50,280 L 180,120 L 350,260" stroke="#3b82f6" strokeWidth="3" fill="none" opacity="0.7" />
                    <path d="M 20,150 L 380,150" stroke="#64748b" strokeWidth="2" strokeDasharray="6 4" fill="none" />
                    <path d="M 220,20 L 220,280" stroke="#64748b" strokeWidth="2" fill="none" />
                    <path d="M 120,40 L 280,240" stroke="#38bdf8" strokeWidth="2" opacity="0.4" fill="none" />
                  </svg>

                  {/* AI Floating Pins */}
                  <div className="absolute top-12 left-14 flex items-center gap-2 bg-slate-900/90 border border-rose-500/40 px-3 py-1.5 rounded-full shadow-lg backdrop-blur-md animate-bounce">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    <span className="text-[11px] font-bold text-rose-300">Pothole • 96% Severity</span>
                  </div>

                  <div className="absolute bottom-16 right-10 flex items-center gap-2 bg-slate-900/90 border border-emerald-500/40 px-3 py-1.5 rounded-full shadow-lg backdrop-blur-md">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-[11px] font-bold text-emerald-300">Repaved • Verified</span>
                  </div>

                  <div className="absolute top-28 right-16 flex items-center gap-2 bg-slate-900/90 border border-amber-500/40 px-3 py-1.5 rounded-full shadow-lg backdrop-blur-md">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="text-[11px] font-bold text-amber-300">8 Duplicates Merged</span>
                  </div>

                  {/* Center Hub Graphic */}
                  <div className="relative z-10 w-20 h-20 rounded-full bg-blue-600/20 border-2 border-blue-400/60 flex items-center justify-center backdrop-blur-md shadow-2xl">
                    <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg">
                      <Sparkles className="w-6 h-6" />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-slate-300">Real-Time City AI Heatmap</span>
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Active Node Live
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Statistics (Glassmorphism Cards) */}
        <section className="py-8 px-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-white/90 backdrop-blur-md rounded-[20px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-1">
                Citizens Logged
              </span>
              <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-sans tracking-tight">
                {stats.reported.toLocaleString()}
              </div>
              <p className="text-xs text-slate-500 mt-1">Issues Reported</p>
            </div>

            <div className="bg-white/90 backdrop-blur-md rounded-[20px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block mb-1">
                Resolved Works
              </span>
              <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-sans tracking-tight">
                {stats.resolved.toLocaleString()}
              </div>
              <p className="text-xs text-slate-500 mt-1">Repairs Completed</p>
            </div>

            <div className="bg-white/90 backdrop-blur-md rounded-[20px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block mb-1">
                Trust Index
              </span>
              <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-sans tracking-tight">
                {stats.satisfaction}%
              </div>
              <p className="text-xs text-slate-500 mt-1">Citizen Satisfaction</p>
            </div>

            <div className="bg-white/90 backdrop-blur-md rounded-[20px] p-5 sm:p-6 border border-slate-200/70 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
              <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block mb-1">
                GIS Density
              </span>
              <div className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-sans tracking-tight">
                {stats.hotspots}
              </div>
              <p className="text-xs text-slate-500 mt-1">Active Hotspots Monitored</p>
            </div>
          </div>
        </section>

        {/* Dual-Level Prototype Interactive Launcher */}
        <section className="py-10 px-6 max-w-7xl mx-auto">
          <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 rounded-[28px] p-6 sm:p-10 border border-slate-800 shadow-2xl relative overflow-hidden text-white">
            <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute left-1/3 bottom-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-3xl mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Credential-Based Role Access • Admin vs Citizen</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Admin Panel Login vs. Citizen Portal Login
              </h2>
              <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                Log in with the <strong className="text-blue-400">Admin credentials</strong> to enter the municipal <strong>Authority View</strong> to inspect queues and solve defects. Or log in with the <strong className="text-emerald-400">Citizen credentials</strong> to enter the <strong>Citizen View</strong> to report road hazards with the AI camera and verify repairs.
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Card 1: Citizen Level */}
              <div className="bg-slate-900/80 backdrop-blur-md rounded-[22px] p-6 sm:p-7 border border-emerald-500/30 hover:border-emerald-500/60 transition-all flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-[14px] bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                      <Users className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Opens Citizen View
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>Citizen Community Portal</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      For community residents to report road hazards, upvote neighborhood issues, and vote on repair quality.
                    </p>
                  </div>

                  {/* Credentials Box */}
                  <div className="p-3 rounded-[12px] bg-emerald-950/40 border border-emerald-500/30 font-mono text-xs text-emerald-300">
                    <div className="flex justify-between">
                      <span>Username: <strong className="text-white">citizen</strong></span>
                      <span>Password: <strong className="text-white">citizen123</strong></span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs text-slate-300 pt-2 border-t border-white/10">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>AI Camera: Instant defect &amp; depth scan</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Smart duplicate clustering (join active tickets)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Citizen verification: Vote Yes/No on repairs</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onGoToAuth('citizen')}
                    className="w-full py-3 px-4 rounded-[14px] bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition-all hover:scale-[1.01]"
                  >
                    <span>Log In to Citizen View (citizen / citizen123)</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                  {onSelectRoleAndEnter && (
                    <button
                      type="button"
                      onClick={() => onSelectRoleAndEnter('citizen')}
                      className="w-full py-2 px-3 rounded-[12px] bg-emerald-950/30 hover:bg-emerald-950/60 text-emerald-300 text-[11px] font-semibold border border-emerald-500/20 text-center transition-colors"
                    >
                      Instant One-Click Entry as Citizen
                    </button>
                  )}
                </div>
              </div>

              {/* Card 2: Authority Level */}
              <div className="bg-slate-900/80 backdrop-blur-md rounded-[22px] p-6 sm:p-7 border border-blue-500/30 hover:border-blue-500/60 transition-all flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-[14px] bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Opens Authority View
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>Admin &amp; Authority Command Panel</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      For Municipal Public Works engineers and administrators to inspect GIS complaints, triage severity, and solve defects.
                    </p>
                  </div>

                  {/* Credentials Box */}
                  <div className="p-3 rounded-[12px] bg-blue-950/40 border border-blue-500/30 font-mono text-xs text-blue-300">
                    <div className="flex justify-between">
                      <span>Username: <strong className="text-white">admin</strong></span>
                      <span>Password: <strong className="text-white">admin123</strong></span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs text-slate-300 pt-2 border-t border-white/10">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                      <span>AI Triage Queue ranked by risk &amp; priority</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                      <span>Dispatch response squads (Asphalt, Sanitation, Drainage)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                      <span>Log repair, upload proof of resolution &amp; close</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onGoToAuth('authority')}
                    className="w-full py-3 px-4 rounded-[14px] bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-900/30 transition-all hover:scale-[1.01]"
                  >
                    <span>Log In to Authority View (admin / admin123)</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                  {onSelectRoleAndEnter && (
                    <button
                      type="button"
                      onClick={() => onSelectRoleAndEnter('authority')}
                      className="w-full py-2 px-3 rounded-[12px] bg-blue-950/30 hover:bg-blue-950/60 text-blue-300 text-[11px] font-semibold border border-blue-500/20 text-center transition-colors"
                    >
                      Instant One-Click Entry as Admin
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                The view is strictly determined by your login credentials: <strong>admin</strong> logs into Authority View, <strong>citizen</strong> logs into Citizen View.
              </span>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 md:py-20 px-6 max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Smarter Governance, Engineered for Trust
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Three pillars powering an automated, citizen-verified civic lifecycle.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1: AI Detection */}
            <div className="group bg-white rounded-[20px] p-7 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_36px_-4px_rgba(37,99,235,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="w-13 h-13 rounded-[16px] bg-blue-50 text-blue-600 flex items-center justify-center mb-5 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  AI Computer Vision
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Citizens upload a photo. In under 2 seconds, our computer vision pipeline classifies defect category, calculates surface severity score (1-100), and auto-tags priority.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-blue-600">
                <span>Vision Confidence 96%</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Feature 2: Duplicate Grouping */}
            <div className="group bg-white rounded-[20px] p-7 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_36px_-4px_rgba(16,185,129,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="w-13 h-13 rounded-[16px] bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                  <Layers className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  Duplicate Grouping
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Stops ticket spam. Our geospatial clustering algorithms detect if 10 citizens report the same pothole, automatically merging them into a single high-priority community thread.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-emerald-600">
                <span>Cluster Similarity Threshold</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Feature 3: Transparent Tracking */}
            <div className="group bg-white rounded-[20px] p-7 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_36px_-4px_rgba(245,158,11,0.12)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="w-13 h-13 rounded-[16px] bg-amber-50 text-amber-600 flex items-center justify-center mb-5 group-hover:bg-amber-600 group-hover:text-white transition-colors duration-300">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  Transparent Tracking
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Authorities submit &apos;Before & After&apos; inspection photos. The ticket is only closed when local citizens cast a verified &apos;Yes, Resolved&apos; vote on the public ledger.
                </p>
              </div>
              <div className="pt-6 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-amber-600">
                <span>Consensus Verification</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 px-6 py-10 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-[10px] bg-blue-600 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-slate-900 text-sm">
              CivicLens AI
            </span>
            <span className="text-xs text-slate-400 ml-2">
              © 2026 CivicLens AI. Hackathon Edition.
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-semibold text-slate-500">
            <button type="button" onClick={onEnterApp} className="hover:text-slate-900">
              About
            </button>
            <a href="mailto:support@civiclens.org" className="hover:text-slate-900">
              Contact
            </a>
            <span className="hover:text-slate-900 cursor-pointer">Privacy Policy</span>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 hover:text-slate-900"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
