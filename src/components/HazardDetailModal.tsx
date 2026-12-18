import React, { useState, useRef } from 'react';
import { useStore, getDistanceMeters } from '../store/useStore';
import { getHazardFreshness, needsHazardReconfirmation } from '../utils/hazardFreshness';
import { AIService } from '../services/aiService';
import type { RepairVerificationResult } from '../types';
import {
  X,
  MapPin,
  AlertTriangle,
  ShieldAlert,
  ThumbsUp,
  CheckCircle2,
  Share2,
  Navigation,
  Clock,
  Sparkles,
  Loader2,
  ShieldCheck,
  Upload,
  Lock,
} from 'lucide-react';

export const HazardDetailModal: React.FC = () => {
  const {
    selectedIssue,
    setSelectedIssue,
    userLocation,
    confirmHazardStatus,
    currentRole,
    currentUser,
    showToast,
  } = useStore();

  const [isVerifyingRepair, setIsVerifyingRepair] = useState(false);
  const [verificationResult, setVerificationResult] = useState<RepairVerificationResult | null>(null);
  const [repairImage, setRepairImage] = useState<string | null>(null);
  const repairFileInputRef = useRef<HTMLInputElement>(null);

  if (!selectedIssue) return null;

  const isAuthority = currentRole === 'authority' || currentUser?.role === 'authority';

  const handleRepairPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image file must be under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRepairImage(String(reader.result));
      showToast('📷 Repair photo uploaded. Click "Run AI Audit".');
    };
    reader.readAsDataURL(file);
  };

  const handleRunRepairAudit = async () => {
    if (!repairImage) {
      showToast('⚠️ Upload a real photo of the repaired road first.');
      repairFileInputRef.current?.click();
      return;
    }

    setIsVerifyingRepair(true);
    try {
      const result = await AIService.verifyRoadRepair(selectedIssue.image, repairImage);
      setVerificationResult(result);
      if (result.isRepaired) {
        showToast('✅ AI Engineering Audit: Repair verified with ' + result.confidenceScore + '% confidence.');
      } else {
        showToast('⚠️ AI Audit: Repair incomplete or unverified: ' + result.explanation);
      }
    } catch {
      showToast('Repair audit failed to complete.');
    } finally {
      setIsVerifyingRepair(false);
    }
  };

  const distance = getDistanceMeters(
    userLocation.latitude,
    userLocation.longitude,
    selectedIssue.latitude,
    selectedIssue.longitude
  );

  const isOpenManhole = selectedIssue.category === 'Open Manhole';
  const isMarkedFixed = selectedIssue.status === 'Resolved'
    || selectedIssue.status === 'Verified'
    || selectedIssue.isStillActive === false;
  const needsRecheck = needsHazardReconfirmation(selectedIssue);
  const statusLabel = isMarkedFixed ? 'Marked fixed' : needsRecheck ? 'Needs recheck' : 'Active report';

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Road Hazard Alert: ${selectedIssue.title}`,
        text: `Caution! ${selectedIssue.category} at ${selectedIssue.address}. Tracked on CivicLens Road Radar.`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('📋 Link copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-labelledby="hazard-detail-title" className="relative w-full max-w-lg bg-slate-900 text-white rounded-3xl border-2 border-slate-700 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Photo header with badges */}
        <div className="relative h-60 w-full overflow-hidden bg-slate-950">
          <img
            src={selectedIssue.image}
            alt={selectedIssue.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-slate-950/60" />

          {/* Top buttons */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <span
              className={`text-xs font-black uppercase px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5 ${
                isOpenManhole
                  ? 'bg-red-500 text-white'
                  : 'bg-[#FFD200] text-slate-950'
              }`}
            >
              {isOpenManhole ? <ShieldAlert className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{selectedIssue.category}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share hazard"
                className="w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-900 flex items-center justify-center text-white backdrop-blur-sm transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedIssue(null)}
                aria-label="Close hazard details"
                className="w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-900 flex items-center justify-center text-white backdrop-blur-sm transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Distance & Danger overlay */}
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <div>
              <span className="text-2xl font-black text-[#FFD200] tabular-nums">
                {distance} meters
              </span>
              <p className="text-xs text-slate-300 font-semibold">from your current vehicle radar</p>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-slate-400">DANGER SCORE</div>
              <div className="text-xl font-black text-rose-400">{selectedIssue.severity} / 100</div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div>
            <h3 id="hazard-detail-title" className="text-lg font-black text-white tracking-tight">
              {selectedIssue.title}
            </h3>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{selectedIssue.address}</span>
            </p>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60">
            {selectedIssue.description}
          </p>

          {/* Verification community counters */}
          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center font-bold">
                <ThumbsUp className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  {selectedIssue.confirmationsCount || 0} Driver Confirmations
                </div>
                <div className={`text-[10px] ${needsRecheck ? 'text-amber-300' : 'text-slate-400'}`}>
                  {getHazardFreshness(selectedIssue)}
                </div>
              </div>
            </div>

            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
              isMarkedFixed
                ? 'text-slate-300 bg-slate-700/60 border-slate-600'
                : needsRecheck
                ? 'text-amber-300 bg-amber-500/10 border-amber-500/20'
                : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
            }`}>
              {statusLabel}
            </span>
          </div>

          {/* AI Repair Verification Box */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950/50 to-slate-900 border border-indigo-500/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Gemini Vision Repair Audit
              </span>
              <input
                type="file"
                ref={repairFileInputRef}
                onChange={handleRepairPhotoUpload}
                accept="image/*"
                className="hidden"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => repairFileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold transition-all flex items-center gap-1"
                >
                  <Upload className="w-3 h-3 text-amber-400" />
                  <span>{repairImage ? 'Change Evidence' : 'Upload Proof'}</span>
                </button>
                {repairImage && (
                  <button
                    type="button"
                    onClick={handleRunRepairAudit}
                    disabled={isVerifyingRepair}
                    className="px-2.5 py-1 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-500/40 text-indigo-200 text-[11px] font-black transition-all flex items-center gap-1 disabled:opacity-50"
                  >
                    {isVerifyingRepair ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Auditing...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Run AI Audit</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {repairImage && (
              <div className="mb-2 h-24 w-full rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                <img src={repairImage} alt="Repair Evidence" className="w-full h-full object-cover" />
              </div>
            )}

            {verificationResult ? (
              <div className="text-[11px] text-slate-300 space-y-1 bg-slate-950/50 p-2.5 rounded-xl border border-indigo-500/20">
                <div className="flex items-center justify-between font-bold">
                  <span className={verificationResult.isRepaired ? 'text-emerald-400' : 'text-rose-400'}>
                    Result: {verificationResult.repairQuality}
                  </span>
                  <span className="text-indigo-300 font-mono">{verificationResult.confidenceScore}% confidence</span>
                </div>
                <p className="text-slate-400 leading-snug">{verificationResult.explanation}</p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 leading-snug">
                Upload real photo evidence of the completed repair. Gemini compares landmarks and asphalt leveling before human authority review.
              </p>
            )}
          </div>

          {/* Action buttons: Authority Resolution vs Citizen Verification Vote */}
          {isAuthority ? (
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 bg-amber-400/10 px-3 py-1.5 rounded-xl border border-amber-400/20">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Authority Mode: You have permission to sign-off and resolve public hazards.</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => confirmHazardStatus(selectedIssue.id, true)}
                  className="py-3 px-4 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>Still Active</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    confirmHazardStatus(selectedIssue.id, false);
                    setSelectedIssue(null);
                  }}
                  className="py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  <span>Resolve & Clear</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => confirmHazardStatus(selectedIssue.id, true)}
                  className="py-3 px-4 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>Vote: Still There</span>
                </button>

                <button
                  type="button"
                  onClick={() => confirmHazardStatus(selectedIssue.id, false)}
                  className="py-3 px-4 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-xs border border-emerald-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Vote: May Be Fixed</span>
                </button>
              </div>
              <p className="text-[10px] text-center text-slate-400 flex items-center justify-center gap-1">
                <Lock className="w-3 h-3 text-slate-500" />
                <span>Road safety policy: Official clearance requires municipal authority verification.</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
