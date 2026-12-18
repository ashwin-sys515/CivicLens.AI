import React, { useState } from 'react';
import { useStore, getDistanceMeters, NEARBY_HAZARD_RADIUS_METERS } from '../store/useStore';
import { Issue } from '../types';
import { getHazardFreshness, needsHazardReconfirmation } from '../utils/hazardFreshness';
import {
  Camera,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  Navigation2,
  MapPin,
  CheckCircle2,
  ShieldAlert,
  Flame,
  ThumbsUp,
  SlidersHorizontal,
} from 'lucide-react';

export const RapidoBottomSheet: React.FC = () => {
  const {
    issues,
    userLocation,
    locationStatus,
    selectedCategory,
    setSelectedCategory,
    setSelectedIssue,
    setIsReportingModalOpen,
    confirmHazardStatus,
  } = useStore();

  const [isExpanded, setIsExpanded] = useState(false);

  // Filter issues according to category
  const filtered = issues.filter((issue) => {
    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Pothole') return issue.category === 'Pothole';
    if (selectedCategory === 'Open Manhole') return issue.category === 'Open Manhole';
    if (selectedCategory === 'Critical') return issue.priority === 'Critical' || issue.severity >= 85;
    return true;
  });

  // Calculate distance for all issues and sort closest first
  const issuesWithDistance = filtered.map((issue) => {
    const dist = getDistanceMeters(
      userLocation.latitude,
      userLocation.longitude,
      issue.latitude,
      issue.longitude
    );
    return { ...issue, distanceToUserMeters: dist };
  })
    .filter((issue) => (issue.distanceToUserMeters ?? Infinity) <= NEARBY_HAZARD_RADIUS_METERS)
    .sort((a, b) => (a.distanceToUserMeters ?? 0) - (b.distanceToUserMeters ?? 0));

  const categories = [
    { id: 'All', label: 'All Hazards' },
    { id: 'Pothole', label: '🕳️ Potholes' },
    { id: 'Open Manhole', label: '⚠️ Open Manholes' },
    { id: 'Critical', label: '🔥 High Danger' },
  ];

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-30 transition-all duration-300 ease-out select-none ${
        isExpanded ? 'bottom-sheet-expanded' : 'bottom-sheet-collapsed'
      }`}
    >
      <div
        className="h-full bg-slate-900/95 backdrop-blur-2xl text-white rounded-t-[28px] sm:rounded-t-[32px] border-t-2 border-slate-700/80 shadow-[0_-12px_40px_rgba(0,0,0,0.6)] flex flex-col px-3 sm:px-5 lg:px-8 pt-2 max-w-4xl mx-auto w-full"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 16px)' }}
      >
        {/* Drag handle */}
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls="hazard-radar-list"
          aria-label={isExpanded ? 'Collapse nearby hazard list' : 'Expand nearby hazard list'}
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex flex-col items-center py-1.5 cursor-pointer group bg-transparent border-0"
        >
          <span className="block w-12 h-1.5 rounded-full bg-slate-600 group-hover:bg-amber-400 transition-colors" />
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 group-hover:text-amber-400 mt-1">
            <span>{isExpanded ? 'Collapse Radar List' : 'Nearby Hazards Drawer'}</span>
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </span>
        </button>

        {/* Primary Rapido Action Bar */}
        <div className="flex items-center gap-2 sm:gap-3 mt-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsReportingModalOpen(true)}
            className="flex-1 flex items-center justify-center gap-2 py-3 sm:py-3.5 px-4 sm:px-5 rounded-2xl bg-[#FFD200] hover:bg-[#ffc200] active:scale-[0.98] text-slate-950 font-black text-sm tracking-tight shadow-xl shadow-amber-500/20 transition-all cursor-pointer"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-950 text-[#FFD200] flex items-center justify-center shrink-0">
              <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <span className="text-xs sm:text-sm">SPOT &amp; PIN HAZARD</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
                title="Show hazards within 5 km"
            className="flex items-center gap-1.5 px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors shrink-0"
          >
                <span className={`w-2 h-2 rounded-full ${
                  locationStatus === 'live' ? 'bg-emerald-400 animate-pulse' : locationStatus === 'simulation' ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'
                }`} />
            <span>{issuesWithDistance.length} Nearby</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none shrink-0">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#FFD200] text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Expandable Hazard List */}
        {isExpanded && (
          <div id="hazard-radar-list" className="flex-1 overflow-y-auto mt-3 pr-1 space-y-3 pb-6">
            {issuesWithDistance.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <p className="text-sm font-semibold">No reports within 5 km in this category.</p>
                <p className="text-xs text-slate-500 mt-1">Choose another filter or report a road issue nearby.</p>
              </div>
            ) : (
              issuesWithDistance.map((hazard) => {
                const isOpenManhole = hazard.category === 'Open Manhole';
                const isMarkedFixed = hazard.status === 'Resolved'
                  || hazard.status === 'Verified'
                  || hazard.isStillActive === false;

                return (
                  <div
                    key={hazard.id}
                    className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 hover:border-amber-400/50 transition-all flex items-center justify-between gap-3 group"
                  >
                    {/* Thumbnail & Category */}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`View ${hazard.category}: ${hazard.title}`}
                      onClick={() => setSelectedIssue(hazard)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedIssue(hazard);
                        }
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-slate-700">
                        <img
                          src={hazard.image}
                          alt={hazard.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span
                          className={`absolute top-1 left-1 w-2.5 h-2.5 rounded-full ${
                            isMarkedFixed ? 'bg-slate-400' : isOpenManhole ? 'bg-red-500' : 'bg-amber-400'
                          }`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              isMarkedFixed
                                ? 'bg-slate-700 text-slate-300 border border-slate-600'
                                : isOpenManhole
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                            }`}
                          >
                            {hazard.category}
                          </span>
                          <span className="text-xs font-black text-[#FFD200] tabular-nums">
                            {hazard.distanceToUserMeters}m away
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-white truncate mt-0.5 group-hover:text-amber-300 transition-colors">
                          {hazard.title}
                        </h4>
                        <p className="text-[11px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span>{hazard.address}</span>
                        </p>
                        <p className={`text-[10px] truncate mt-1 ${
                          isMarkedFixed ? 'text-slate-400' : needsHazardReconfirmation(hazard) ? 'text-amber-300' : 'text-emerald-300'
                        }`}>
                          {isMarkedFixed ? 'Marked fixed · ' : ''}{getHazardFreshness(hazard)}
                        </p>
                      </div>
                    </div>

                    {/* Quick actions */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedIssue(hazard)}
                        className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-amber-400 hover:text-slate-950 text-slate-200 text-xs font-bold transition-all flex items-center gap-1"
                      >
                        <Navigation2 className="w-3 h-3" />
                        <span>Map</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => confirmHazardStatus(hazard.id, true)}
                        aria-label={`Confirm ${hazard.title} is still active`}
                        className="text-[10px] font-semibold text-slate-400 hover:text-emerald-400 flex items-center gap-1 transition-colors px-1 py-0.5"
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span>Still here</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
