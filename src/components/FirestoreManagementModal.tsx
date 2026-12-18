import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { DataService } from '../services/dataService';
import { AuthService } from '../services/authService';
import { testConnection } from '../firebase';
import firebaseConfigData from '../../firebase-applet-config.json';
import {
  Database,
  Shield,
  UserCheck,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  UploadCloud,
  LogOut,
  Layers,
  KeyRound,
  Server,
  ArrowRightLeft,
} from 'lucide-react';

interface FirestoreManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onToggleRole: () => void;
  onSignOut: () => void;
  onDataRefreshed: () => void;
}

export const FirestoreManagementModal: React.FC<FirestoreManagementModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onToggleRole,
  onSignOut,
  onDataRefreshed,
}) => {
  const [stats, setStats] = useState({
    issuesCount: 0,
    verificationsCount: 0,
    usersCount: 0,
    online: true,
  });
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'failed' | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const loadStats = async () => {
    const s = await DataService.getFirestoreStats();
    setStats(s);
  };

  useEffect(() => {
    if (isOpen) {
      loadStats();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const ok = await testConnection();
      setTestResult(ok ? 'success' : 'failed');
      await loadStats();
    } catch {
      setTestResult('failed');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSeedData = async () => {
    setIsSeeding(true);
    setSeedMessage(null);
    try {
      const res = await DataService.seedFirestoreData();
      setSeedMessage(res.message);
      await loadStats();
      onDataRefreshed();
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Seeding failed');
    } finally {
      setIsSeeding(false);
    }
  };

  const fbUser = AuthService.getCurrentFirebaseUser();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] shadow-2xl border border-slate-100 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[14px] bg-blue-600 flex items-center justify-center text-white shadow-md">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Firestore &amp; Auth Management</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Connected
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Project ID: <span className="font-mono text-blue-200 font-bold">{firebaseConfigData.projectId}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Active Authentication Section */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-[18px] p-4.5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Active Firebase Authentication
                </h3>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                {fbUser ? (fbUser.isAnonymous ? 'Anonymous Auth Session' : 'Email/Password Verified') : 'Demo State'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-[14px] border border-slate-200/60">
                <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Signed In As</span>
                <p className="font-bold text-slate-900 truncate">{currentUser.name}</p>
                <p className="text-slate-500 text-[11px] truncate">{currentUser.email}</p>
              </div>

              <div className="p-3 bg-white rounded-[14px] border border-slate-200/60">
                <span className="text-slate-400 block text-[10px] uppercase font-bold mb-0.5">Auth UID &amp; Role</span>
                <p className="font-mono text-slate-700 text-[11px] truncate">
                  {fbUser?.uid || currentUser.id}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-bold text-blue-600 capitalize">{currentUser.role}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-500 text-[11px]">{currentUser.badge || 'Active Member'}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-200/60">
              <button
                type="button"
                onClick={onToggleRole}
                className="px-3 py-1.5 rounded-[10px] bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                <span>Switch Role to {currentUser.role === 'citizen' ? 'Authority' : 'Citizen'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignOut();
                }}
                className="px-3 py-1.5 rounded-[10px] bg-rose-50 border border-rose-200/70 hover:bg-rose-100 text-xs font-semibold text-rose-700 flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out Account</span>
              </button>
            </div>
          </div>

          {/* Firestore Collections & Health */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-[18px] p-4.5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Firestore Database Collections (default)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'Checking...' : 'Ping Firestore'}</span>
              </button>
            </div>

            {testResult && (
              <div
                className={`mb-3 p-2.5 rounded-[12px] text-xs flex items-center gap-2 ${
                  testResult === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {testResult === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>
                  {testResult === 'success'
                    ? 'Connected to Firestore backend in real-time!'
                    : 'Operating with persistent local offline cache while backend initializes.'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-white rounded-[14px] border border-slate-200/60 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  /issues
                </span>
                <span className="text-xl font-extrabold text-blue-600">{stats.issuesCount}</span>
                <p className="text-[10px] text-slate-500 mt-0.5">Defect Tickets</p>
              </div>

              <div className="p-3 bg-white rounded-[14px] border border-slate-200/60 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  /verifications
                </span>
                <span className="text-xl font-extrabold text-emerald-600">{stats.verificationsCount}</span>
                <p className="text-[10px] text-slate-500 mt-0.5">Citizen Votes</p>
              </div>

              <div className="p-3 bg-white rounded-[14px] border border-slate-200/60 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  /users
                </span>
                <span className="text-xl font-extrabold text-indigo-600">{stats.usersCount}</span>
                <p className="text-[10px] text-slate-500 mt-0.5">Profiles</p>
              </div>
            </div>

            {/* Seed / Populate Data Section */}
            <div className="mt-4 pt-4 border-t border-slate-200/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Populate Initial Database</h4>
                  <p className="text-[11px] text-slate-500">
                    Upload realistic civic defects, GPS coordinates, and initial verification records to your Firestore project.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSeedData}
                  disabled={isSeeding}
                  className="px-3.5 py-2 rounded-[12px] bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-all shadow-sm"
                >
                  <UploadCloud className={`w-4 h-4 ${isSeeding ? 'animate-bounce' : ''}`} />
                  <span>{isSeeding ? 'Writing to Firestore...' : 'Seed Data to Firestore'}</span>
                </button>
              </div>

              {seedMessage && (
                <div className="mt-3 p-2.5 rounded-[12px] bg-blue-50 text-blue-800 text-xs border border-blue-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{seedMessage}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[12px] bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            Close Manager
          </button>
        </div>
      </div>
    </div>
  );
};
