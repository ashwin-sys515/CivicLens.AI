import React from 'react';
import { useStore, getAdaptiveWarningDistances } from '../store/useStore';
import { getHazardFreshness } from '../utils/hazardFreshness';
import {
  AlertTriangle,
  Volume2,
  VolumeX,
  X,
  ShieldAlert,
  ArrowDownRight,
  CheckCircle2,
  ThumbsDown,
  Gauge,
} from 'lucide-react';

export const DriverWarningHUD: React.FC = () => {
  const {
    activeAlert,
    voiceAlertsEnabled,
    toggleVoiceAlerts,
    dismissCurrentAlert,
    setSelectedIssue,
    confirmHazardStatus,
    userLocation,
  } = useStore();

  if (!activeAlert) return null;

  const { issue, distanceMeters, urgency } = activeAlert;
  const speed = userLocation.speedKmh ?? 30;
  const { dangerRadiusMeters } = getAdaptiveWarningDistances(speed);
  const isDanger = urgency === 'danger' || distanceMeters <= dangerRadiusMeters;
  const isOpenManhole = issue.category === 'Open Manhole';

  const handleConfirmStillThere = async () => {
    await confirmHazardStatus(issue.id, true);
    dismissCurrentAlert();
  };

  const handleConfirmFixed = async () => {
    await confirmHazardStatus(issue.id, false);
    dismissCurrentAlert();
  };

  return (
    <div className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-lg animate-bounce-short">
      <div
        className={`relative overflow-hidden rounded-3xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl border-2 transition-all ${
          isDanger
            ? 'bg-gradient-to-r from-red-950/95 via-rose-900/95 to-slate-950/95 border-red-500 shadow-red-500/30'
            : 'bg-gradient-to-r from-amber-950/95 via-yellow-950/95 to-slate-950/95 border-amber-400 shadow-amber-400/20'
        } text-white`}
      >
        {/* Pulsing warning indicator ribbon */}
        <div
          className={`absolute top-0 left-0 right-0 h-1.5 ${
            isDanger ? 'bg-red-500 animate-pulse' : 'bg-amber-400'
          }`}
        />

        <div className="flex items-start justify-between gap-3">
          {/* Icon & Distance Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 font-extrabold shadow-md ${
                isDanger
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {isOpenManhole ? (
                <ShieldAlert className="w-7 h-7" />
              ) : (
                <AlertTriangle className="w-7 h-7" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-black tracking-wider uppercase px-2 py-0.5 rounded-full ${
                    isDanger
                      ? 'bg-red-500/30 text-red-300 border border-red-500/40'
                      : 'bg-amber-400/30 text-amber-200 border border-amber-400/40'
                  }`}
                >
                  {isDanger ? '⚠️ Danger Ahead' : 'Caution Ahead'}
                </span>
                <span className="text-xs text-slate-300 font-semibold truncate">
                  {issue.address}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-black tracking-tight text-white truncate mt-0.5">
                {issue.category.toUpperCase()} • {issue.title}
              </h3>
            </div>
          </div>

          {/* Action buttons (Mute & Dismiss) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleVoiceAlerts}
              title={voiceAlertsEnabled ? 'Mute voice alerts' : 'Unmute voice alerts'}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            >
              {voiceAlertsEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={dismissCurrentAlert}
              title="Dismiss warning"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dynamic Distance Countdown & Action Footer */}
        <div className="mt-3.5 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-black text-[#FFD200] tabular-nums tracking-tighter">
                {distanceMeters}
              </span>
              <span className="text-xs font-bold text-slate-300 uppercase">meters</span>
            </div>

            <div className="flex flex-col text-[11px] text-slate-300">
              <span className="font-bold text-white flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
                Adaptive Horizon ({speed} km/h)
              </span>
              <span className="text-slate-400">
                {issue.confirmationsCount || 0} checks · {getHazardFreshness(issue)}
              </span>
            </div>
          </div>

          {/* 1-Tap Quick Community Feedback Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleConfirmStillThere}
              title="Confirm hazard is still active on the road"
              className="px-2.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/35 border border-red-500/40 text-red-200 text-[11px] font-black transition-all flex items-center gap-1"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              Still There
            </button>
            <button
              type="button"
              onClick={handleConfirmFixed}
              title="Report road has been repaired or cleared"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-200 text-[11px] font-black transition-all flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Fixed ✨
            </button>
            <button
              type="button"
              onClick={() => setSelectedIssue(issue)}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold transition-all border border-white/10"
            >
              Details
            </button>
            <button
              type="button"
              onClick={dismissCurrentAlert}
              className="px-3 py-1.5 rounded-xl bg-[#FFD200] hover:bg-[#ffc000] text-slate-950 text-[11px] font-black shadow-lg transition-all"
            >
              Passed ✓
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
