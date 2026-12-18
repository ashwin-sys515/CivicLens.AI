import React, { useState, useEffect, useRef } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
} from '@vis.gl/react-google-maps';
import { Issue, UserLocation, LocationStatus } from '../types';
import { useStore, getDistanceMeters, NEARBY_HAZARD_RADIUS_METERS } from '../store/useStore';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Navigation,
  MapPin,
  Flame,
  Radio,
  Plus,
  Minus,
  LocateFixed,
} from 'lucide-react';

interface InteractiveMapProps {
  issues?: Issue[];
  selectedIssueId?: string | null;
  onSelectIssue?: (issue: Issue) => void;
  className?: string;
  height?: string;
  showHeatmap?: boolean;
  isPickerMode?: boolean;
  pickerLat?: number;
  pickerLng?: number;
  onPickLocation?: (lat: number, lng: number, addressHint?: string) => void;
}

// ── Custom Vehicle Marker for Rapido Map ────────────────────────────────────
interface VehicleMarkerProps {
  location: UserLocation;
  vehicleType: 'bike' | 'car';
  locationStatus: LocationStatus;
  hasLiveLocation: boolean;
}

const VehicleMarker: React.FC<VehicleMarkerProps> = ({ location, vehicleType, locationStatus, hasLiveLocation }) => {
  const locationLabel = locationStatus === 'live'
    ? null
    : locationStatus === 'simulation'
    ? 'TEST'
    : hasLiveLocation ? 'LAST' : 'DEMO';
  const isRadarActive = locationStatus === 'live' || locationStatus === 'simulation';

  return (
    <AdvancedMarker
      position={{ lat: location.latitude, lng: location.longitude }}
      zIndex={200}
      title={locationStatus === 'live' ? 'Your vehicle · live GPS' : locationStatus === 'simulation' ? 'Test drive location' : hasLiveLocation ? 'Last known GPS location' : 'Demo location'}
    >
      <div className="relative flex items-center justify-center">
        {/* Radar Proximity Wave */}
        {isRadarActive && <div className="absolute w-24 h-24 rounded-full bg-amber-400/20 border border-amber-400/40 animate-ping pointer-events-none" />}
        {isRadarActive && <div className="absolute w-14 h-14 rounded-full bg-amber-400/30 pointer-events-none" />}

        {/* Rapido Yellow Vehicle Disc */}
        <div className="relative w-10 h-10 rounded-full bg-[#FFD200] border-2 border-slate-950 shadow-[0_0_20px_rgba(255,210,0,0.8)] flex items-center justify-center text-slate-950 font-black">
          {vehicleType === 'bike' ? (
            <span className="text-base">🏍️</span>
          ) : (
            <span className="text-base">🚗</span>
          )}

          {/* Speed Badge */}
          {isRadarActive && location.speedKmh !== undefined && (
            <div className="absolute -bottom-2 bg-slate-950 text-[#FFD200] text-[9px] font-black px-1.5 py-0.2 rounded-full border border-amber-400/40 whitespace-nowrap">
              {locationLabel ? `${locationLabel} · ` : ''}{location.speedKmh} km/h
            </div>
          )}
          {!isRadarActive && locationLabel && (
            <div className="absolute -bottom-2 bg-slate-950 text-slate-200 text-[8px] font-black px-1.5 py-0.2 rounded-full border border-slate-500 whitespace-nowrap">
              {locationLabel}
            </div>
          )}
        </div>
      </div>
    </AdvancedMarker>
  );
};

// ── Custom Hazard Markers for Google Maps ───────────────────────────────────
interface HazardMarkersProps {
  issues: Issue[];
  selectedIssueId: string | null;
  onSelectIssue?: (issue: Issue) => void;
  userLocation: UserLocation;
}

const HazardMarkers: React.FC<HazardMarkersProps> = ({
  issues,
  selectedIssueId,
  onSelectIssue,
  userLocation,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <>
      {issues.map((issue) => {
        const isOpenManhole = issue.category === 'Open Manhole';
        const isMarkedFixed = issue.status === 'Resolved' || issue.status === 'Verified' || issue.isStillActive === false;
        const isSelected = issue.id === selectedIssueId;
        const isHovered = issue.id === hoveredId;
        const dist = getDistanceMeters(
          userLocation.latitude,
          userLocation.longitude,
          issue.latitude,
          issue.longitude
        );

        return (
          <AdvancedMarker
            key={issue.id}
            position={{ lat: issue.latitude, lng: issue.longitude }}
            onClick={() => onSelectIssue?.(issue)}
            zIndex={isSelected ? 150 : 50}
            title={`${issue.category}: ${issue.title} (${dist}m away)`}
          >
            <div
              className="relative flex flex-col items-center cursor-pointer select-none"
              onMouseEnter={() => setHoveredId(issue.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                transform: isSelected ? 'scale(1.25)' : isHovered ? 'scale(1.15)' : 'scale(1)',
                transition: 'transform 0.18s ease-out',
              }}
            >
              {/* Pulsing ring for critical hazards */}
              {!isMarkedFixed && (issue.severity >= 85 || isOpenManhole || isSelected) && (
                <div
                  className={`absolute w-12 h-12 rounded-full animate-ping pointer-events-none ${
                    isOpenManhole ? 'bg-red-500/40' : 'bg-amber-400/40'
                  }`}
                  style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
                />
              )}

              {/* Marker Icon */}
              <div
                className={`w-9 h-9 rounded-2xl flex items-center justify-center font-black shadow-2xl border-2 ${
                  isMarkedFixed
                    ? 'bg-slate-600 text-white border-slate-300'
                    : isOpenManhole
                    ? 'bg-red-600 text-white border-white shadow-red-500/50'
                    : 'bg-[#FFD200] text-slate-950 border-slate-950 shadow-amber-400/40'
                }`}
              >
                {isMarkedFixed ? (
                  <CheckCircle2 className="w-5 h-5 text-white" />
                ) : isOpenManhole ? (
                  <ShieldAlert className="w-5 h-5 text-white" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-slate-950" />
                )}
              </div>

              {/* Distance pill badge */}
              <div
                className={`mt-1 text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg whitespace-nowrap border ${
                  isMarkedFixed
                    ? 'bg-slate-950 text-slate-300 border-slate-500'
                    : isOpenManhole
                    ? 'bg-slate-950 text-red-400 border-red-500/50'
                    : 'bg-slate-950 text-[#FFD200] border-amber-400/50'
                }`}
              >
                {dist}m
              </div>
            </div>
          </AdvancedMarker>
        );
      })}
    </>
  );
};

// ── Google Maps Map Viewport Auto-Center ────────────────────────────────────
const MapViewportController: React.FC<{
  userLocation: UserLocation;
  selectedIssue: Issue | null;
}> = ({ userLocation, selectedIssue }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (selectedIssue) {
      map.panTo({ lat: selectedIssue.latitude, lng: selectedIssue.longitude });
      map.setZoom(16);
    } else {
      map.panTo({ lat: userLocation.latitude, lng: userLocation.longitude });
    }
  }, [map, userLocation, selectedIssue]);

  return null;
};

// ── Interactive Rapido Vector City Canvas (Offline / No Key Fallback) ───────
interface VectorCityMapProps {
  issues: Issue[];
  userLocation: UserLocation;
  locationStatus: LocationStatus;
  hasLiveLocation: boolean;
  selectedIssueId: string | null;
  onSelectIssue?: (issue: Issue) => void;
  vehicleType: 'bike' | 'car';
}

const RapidoVectorMap: React.FC<VectorCityMapProps> = ({
  issues,
  userLocation,
  locationStatus,
  hasLiveLocation,
  selectedIssueId,
  onSelectIssue,
  vehicleType,
}) => {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Plot hazards relative to the active location so the offline schematic works outside the demo city.
  const toCanvasCoords = (lat: number, lng: number) => {
    const centerLat = userLocation.latitude;
    const centerLng = userLocation.longitude;
    const scale = 10000;
    const x = 500 + (lng - centerLng) * scale;
    const y = 500 - (lat - centerLat) * scale;
    return { x, y };
  };

  const vehicleCoords = toCanvasCoords(userLocation.latitude, userLocation.longitude);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  return (
    <div
      className="relative w-full h-full bg-[#111622] overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* City Street Grid & Road Network SVG */}
      <svg
        className="w-full h-full absolute inset-0"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: isDragging ? 'none' : 'transform 0.15s ease-out',
        }}
        viewBox="0 0 1000 1000"
      >
        <defs>
          <radialGradient id="radarScan" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD200" stopOpacity="0.35" />
            <stop offset="60%" stopColor="#FFD200" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#FFD200" stopOpacity="0" />
          </radialGradient>
          <pattern id="streetGrid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#1E2638" strokeWidth="1.5" />
          </pattern>
        </defs>

        <rect width="1000" height="1000" fill="#111622" />
        <rect width="1000" height="1000" fill="url(#streetGrid)" opacity="0.7" />

        {/* Arterial Highways & Roads */}
        <g strokeLinecap="round">
          {/* Main Expressway */}
          <path d="M 50 180 Q 400 250 950 210" fill="none" stroke="#252F46" strokeWidth="32" />
          <path d="M 50 180 Q 400 250 950 210" fill="none" stroke="#374462" strokeWidth="24" />
          <path d="M 50 180 Q 400 250 950 210" fill="none" stroke="#FFD200" strokeWidth="2" strokeDasharray="12 12" opacity="0.6" />

          {/* Central Avenue Corridor */}
          <path d="M 120 850 L 880 150" fill="none" stroke="#252F46" strokeWidth="28" />
          <path d="M 120 850 L 880 150" fill="none" stroke="#374462" strokeWidth="20" />
          <path d="M 120 850 L 880 150" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="10 10" opacity="0.4" />

          {/* Cross Street Avenues */}
          <path d="M 280 100 L 280 900" fill="none" stroke="#1E273A" strokeWidth="18" />
          <path d="M 500 100 L 500 900" fill="none" stroke="#1E273A" strokeWidth="20" />
          <path d="M 720 100 L 720 900" fill="none" stroke="#1E273A" strokeWidth="18" />

          {/* Market Diagonal Route */}
          <path d="M 100 480 Q 500 520 900 490" fill="none" stroke="#1E273A" strokeWidth="20" />
        </g>

        {/* Road Labels */}
        <text x="320" y="160" fill="#64748B" fontSize="12" fontWeight="700" letterSpacing="1.5">
          SCHEMATIC ROAD GRID
        </text>
        <text x="620" y="380" fill="#64748B" fontSize="11" fontWeight="700" transform="rotate(-42 620 380)">
          HAZARD DISTANCES USE GPS
        </text>
        <text x="510" y="880" fill="#475569" fontSize="10" fontWeight="600">
          APPROXIMATE LOCAL AREA
        </text>

        {/* Vehicle Radar Pulse */}
        {(locationStatus === 'live' || locationStatus === 'simulation') && <circle
          cx={vehicleCoords.x}
          cy={vehicleCoords.y}
          r="140"
          fill="url(#radarScan)"
          className="animate-pulse"
        />}
        {(locationStatus === 'live' || locationStatus === 'simulation') && <circle
          cx={vehicleCoords.x}
          cy={vehicleCoords.y}
          r="80"
          fill="none"
          stroke="#FFD200"
          strokeWidth="1.5"
          opacity="0.4"
          strokeDasharray="6 6"
        />}

        {/* Pinned Road Hazards on Vector Map */}
        {issues.map((issue) => {
          const coords = toCanvasCoords(issue.latitude, issue.longitude);
          const isOpenManhole = issue.category === 'Open Manhole';
          const isMarkedFixed = issue.status === 'Resolved' || issue.status === 'Verified' || issue.isStillActive === false;
          const isSelected = issue.id === selectedIssueId;
          const dist = getDistanceMeters(
            userLocation.latitude,
            userLocation.longitude,
            issue.latitude,
            issue.longitude
          );

          return (
            <g
              key={issue.id}
              role="button"
              tabIndex={0}
              aria-label={`${issue.category}: ${issue.title}, ${dist} meters away`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectIssue?.(issue);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectIssue?.(issue);
                }
              }}
              className="cursor-pointer group focus-visible:outline focus-visible:outline-2"
              transform={`translate(${coords.x}, ${coords.y})`}
            >
              {/* Alert Ping Ring */}
              {!isMarkedFixed && <circle
                r={isSelected ? '28' : '20'}
                fill={isOpenManhole ? '#EF4444' : '#FFD200'}
                opacity={isSelected ? '0.35' : '0.2'}
                className="animate-ping"
              />}

              {/* Marker Base Disc */}
              <rect
                x="-16"
                y="-16"
                width="32"
                height="32"
                rx="10"
                fill={isMarkedFixed ? '#64748B' : isOpenManhole ? '#DC2626' : '#FFD200'}
                stroke="#0F172A"
                strokeWidth="2.5"
                filter="drop-shadow(0px 4px 10px rgba(0,0,0,0.5))"
              />

              {/* Hazard Symbol */}
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fontSize="16"
                fontWeight="900"
                fill={isMarkedFixed || isOpenManhole ? '#FFFFFF' : '#0F172A'}
              >
                {isMarkedFixed ? '✓' : isOpenManhole ? '!' : '▲'}
              </text>

              {/* Distance Tag */}
              <rect
                x="-26"
                y="20"
                width="52"
                height="18"
                rx="9"
                fill="#0F172A"
                stroke={isMarkedFixed ? '#94A3B8' : isOpenManhole ? '#EF4444' : '#FFD200'}
                strokeWidth="1"
              />
              <text
                x="0"
                y="32"
                textAnchor="middle"
                fontSize="9"
                fontWeight="900"
                fill={isMarkedFixed ? '#CBD5E1' : isOpenManhole ? '#FCA5A5' : '#FFD200'}
              >
                {dist}m
              </text>
            </g>
          );
        })}

        {/* Live Vehicle Marker */}
        <g transform={`translate(${vehicleCoords.x}, ${vehicleCoords.y})`}>
          <circle r="18" fill="#FFD200" stroke="#0F172A" strokeWidth="3" />
          <text x="0" y="5" textAnchor="middle" fontSize="13">
            {vehicleType === 'bike' ? '🏍️' : '🚗'}
          </text>
          {locationStatus !== 'live' && (
            <text x="0" y="34" textAnchor="middle" fontSize="9" fontWeight="900" fill="#E2E8F0" stroke="#0F172A" strokeWidth="3" paintOrder="stroke">
              {locationStatus === 'simulation' ? 'TEST' : hasLiveLocation ? 'LAST KNOWN' : 'DEMO'}
            </text>
          )}
        </g>
      </svg>

      {/* Floating Canvas Zoom & Recenter Controls */}
      <div className="absolute right-4 bottom-44 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(z + 0.25, 2.5))}
          className="w-10 h-10 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700/80 flex items-center justify-center shadow-xl active:scale-95 transition-all"
          title="Zoom In"
        >
          <Plus className="w-5 h-5 text-amber-400" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(z - 0.25, 0.6))}
          className="w-10 h-10 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700/80 flex items-center justify-center shadow-xl active:scale-95 transition-all"
          title="Zoom Out"
        >
          <Minus className="w-5 h-5 text-amber-400" />
        </button>
        <button
          type="button"
          onClick={() => {
            setOffset({ x: 0, y: 0 });
            setZoom(1);
          }}
          className="w-10 h-10 rounded-2xl bg-[#FFD200] hover:bg-[#ffc000] text-slate-950 flex items-center justify-center shadow-xl active:scale-95 transition-all font-black"
          title="Center on Vehicle"
        >
          <LocateFixed className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

// ── Main Public Component: InteractiveMap ───────────────────────────────────
export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  issues: propIssues,
  selectedIssueId: propSelectedId,
  onSelectIssue: propOnSelect,
  className = '',
  height = 'h-full',
}) => {
  const store = useStore();
  const issues = propIssues ?? store.issues;
  const nearbyIssues = issues.filter((issue) => getDistanceMeters(
    store.userLocation.latitude,
    store.userLocation.longitude,
    issue.latitude,
    issue.longitude
  ) <= NEARBY_HAZARD_RADIUS_METERS);
  const selectedIssueId = propSelectedId ?? store.selectedIssue?.id ?? null;
  const onSelectIssue = propOnSelect ?? store.setSelectedIssue;
  const userLocation = store.userLocation;
  const vehicleType = store.vehicleType;
  const locationStatus = store.locationStatus;

  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
  const hasRealKey = Boolean(apiKey && apiKey !== 'MY_GOOGLE_MAPS_API_KEY' && apiKey.length > 10);

  if (!hasRealKey) {
    return (
      <div className={`relative w-full ${height} overflow-hidden ${className}`}>
        <RapidoVectorMap
          issues={nearbyIssues}
          userLocation={userLocation}
          locationStatus={locationStatus}
          hasLiveLocation={store.hasLiveLocation}
          selectedIssueId={selectedIssueId}
          onSelectIssue={onSelectIssue}
          vehicleType={vehicleType}
        />
      </div>
    );
  }

  // Real Google Map
  return (
    <div className={`relative w-full ${height} overflow-hidden ${className}`}>
      <APIProvider apiKey={apiKey || ''}>
        <Map
          defaultCenter={{ lat: userLocation.latitude, lng: userLocation.longitude }}
          defaultZoom={15}
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_git_agentskills_v1']}
          gestureHandling="greedy"
          disableDefaultUI={true}
          style={{ width: '100%', height: '100%' }}
          colorScheme="DARK"
        >
          <MapViewportController
            userLocation={userLocation}
            selectedIssue={store.selectedIssue}
          />
          <VehicleMarker
            location={userLocation}
            vehicleType={vehicleType}
            locationStatus={locationStatus}
            hasLiveLocation={store.hasLiveLocation}
          />
          <HazardMarkers
            issues={nearbyIssues}
            selectedIssueId={selectedIssueId}
            onSelectIssue={onSelectIssue}
            userLocation={userLocation}
          />
        </Map>
      </APIProvider>
    </div>
  );
};
