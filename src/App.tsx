import React, { useEffect, useState } from 'react';
import { useStore, getDistanceMeters, NEARBY_HAZARD_RADIUS_METERS } from './store/useStore';
import { repository } from './repositories';
import { alertSoundService } from './services/alertSoundService';
import { AuthService, AuthSession } from './services/authService';
import { AuthPage } from './pages/AuthPage';
import { InteractiveMap } from './components/InteractiveMap';
import { DriverWarningHUD } from './components/DriverWarningHUD';
import { RapidoBottomSheet } from './components/RapidoBottomSheet';
import { SnapHazardModal } from './components/SnapHazardModal';
import { HazardDetailModal } from './components/HazardDetailModal';
import {
  Volume2,
  VolumeX,
  Play,
  Square,
  Radio,
  CheckCircle2,
  Car,
  Bike,
  LogOut,
  Languages,
  Activity,
  Zap,
} from 'lucide-react';
import type { SupportedLanguage } from './services/alertSoundService';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => AuthService.subscribeToAuth((nextSession, loading) => {
    setSession(nextSession);
    setAuthLoading(loading);
  }), []);

  if (authLoading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-950 text-slate-200" aria-live="polite">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-5 py-4 text-sm font-semibold">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#FFD200] border-t-transparent" />
          Checking your secure session…
        </div>
      </main>
    );
  }

  if (!session) return <AuthPage />;
  return <AuthenticatedRadar authenticatedUser={session.user} />;
}

function AuthenticatedRadar({ authenticatedUser }: { authenticatedUser: AuthSession['user'] }) {
  const {
    issues,
    setIssues,
    setAuthenticatedUser,
    handleSignOut,
    isDriveModeActive,
    startDriveMode,
    stopDriveMode,
    isSimulatingDrive,
    locationStatus,
    hasLiveLocation,
    userLocation,
    toggleSimulatedDrive,
    vehicleType,
    setVehicleType,
    voiceAlertsEnabled,
    toggleVoiceAlerts,
    alertLanguage,
    setAlertLanguage,
    isBumpDetectionActive,
    toggleBumpDetection,
    simulateBumpImpact,
    toastMessage,
  } = useStore();

  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);

  useEffect(() => {
    setAuthenticatedUser(authenticatedUser);
  }, [authenticatedUser, setAuthenticatedUser]);

  const nearbyHazardCount = issues.filter((issue) => getDistanceMeters(
    userLocation.latitude,
    userLocation.longitude,
    issue.latitude,
    issue.longitude
  ) <= NEARBY_HAZARD_RADIUS_METERS).length;

  const locationLabel = locationStatus === 'live'
    ? 'Live GPS location'
    : locationStatus === 'simulation'
    ? 'Test drive simulation'
    : locationStatus === 'paused'
    ? hasLiveLocation ? 'Radar paused · last location shown' : 'Radar paused · demo area shown'
    : locationStatus === 'locating'
    ? hasLiveLocation ? 'Finding GPS · last location shown' : 'Finding GPS · demo area shown'
    : locationStatus === 'denied'
    ? hasLiveLocation ? 'GPS blocked · last location shown' : 'Location blocked · demo area shown'
    : hasLiveLocation ? 'GPS unavailable · last location shown' : 'Demo area · location unavailable';
  const locationBadge = locationStatus === 'live'
    ? { label: 'LIVE', style: 'bg-emerald-400 text-slate-950' }
    : locationStatus === 'simulation'
    ? { label: 'TEST', style: 'bg-amber-400 text-slate-950' }
    : locationStatus === 'paused'
    ? { label: 'PAUSED', style: 'bg-slate-600 text-white' }
    : { label: hasLiveLocation ? 'LAST' : 'DEMO', style: 'bg-slate-600 text-white' };

  useEffect(() => {
    // Safety Fix: Do not load fictional seed data unless explicit test simulation is active!
    repository.getIssues(isSimulatingDrive).then((loaded) => setIssues(loaded));

    // Auto-activate Radar on mount for immediate GPS acquisition
    startDriveMode();

    const unsubscribe = repository.subscribeToIssues((liveIssues) => {
      setIssues(liveIssues);
    });

    // Privacy Fix: Do NOT auto-start geolocation watchPosition on mount without user action!
    // Location sharing is now an explicit user choice.

    const unlockHandler = () => {
      alertSoundService.unlockAudio();
      window.removeEventListener('pointerdown', unlockHandler);
    };
    window.addEventListener('pointerdown', unlockHandler, { once: true });

    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', unlockHandler);
    };
  }, [setIssues, isSimulatingDrive]);

  return (
    /*
     * app-shell uses dvh (dynamic viewport height) — handles mobile browsers
     * with collapsible address bars (Chrome Android, Safari iOS) perfectly.
     * On desktop ≥1024px the map fills the full screen; controls scale up.
     */
    <div className="app-shell relative font-sans text-slate-100 select-none bg-slate-950">

      {/* ── 1. Fullscreen Edge-to-Edge Map ────────────────────────────── */}
      <div className="absolute inset-0 z-0">
        <InteractiveMap height="h-full" />
      </div>

      {/* ── 2. Top Floating Header ─────────────────────────────────────── */}
      <header
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 px-3 sm:px-5 lg:px-8 pointer-events-none"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 14px)' }}
      >
        {/* Brand + Vehicle Selector */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Brand Pill */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl">
            <div className="w-8 h-8 rounded-xl bg-[#FFD200] flex items-center justify-center text-slate-950 shadow-md shrink-0">
              <Radio className={`w-4 h-4 text-slate-950 ${locationStatus === 'live' || locationStatus === 'simulation' ? 'animate-pulse' : ''}`} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black tracking-tight text-white leading-none">
                  RoadRadar
                </span>
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md leading-none ${locationBadge.style}`}>
                  {locationBadge.label}
                </span>
              </div>
              <p className="max-w-[170px] truncate text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5" role="status" aria-live="polite">
                <span className={`w-1.5 h-1.5 rounded-full ${locationStatus === 'live' ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
                <span>{locationLabel} · {nearbyHazardCount} nearby</span>
              </p>
            </div>
          </div>

          {/* Vehicle mode toggle — sm screens and up */}
          <div className="hidden sm:flex items-center bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl p-1 shadow-2xl">
            <button
              type="button"
              onClick={() => setVehicleType('bike')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                vehicleType === 'bike'
                  ? 'bg-[#FFD200] text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bike className="w-3.5 h-3.5" />
              <span>Bike</span>
            </button>
            <button
              type="button"
              onClick={() => setVehicleType('car')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                vehicleType === 'car'
                  ? 'bg-[#FFD200] text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Car</span>
            </button>
          </div>
        </div>

        {/* Right controls: Language + Bump Shock + Sim Drive + Voice */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto relative">
          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              title="Change Voice Alert Language"
              className="flex items-center gap-1 px-2 sm:px-2.5 py-2 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 hover:bg-slate-800 text-slate-200 text-xs font-bold shadow-2xl transition-all"
            >
              <Languages className="w-3.5 h-3.5 text-[#FFD200]" />
              <span className="uppercase text-[11px] font-black">{alertLanguage}</span>
            </button>

            {isLangMenuOpen && (
              <div className="absolute right-0 top-12 z-50 w-36 rounded-2xl bg-slate-900 border border-slate-700 p-1.5 shadow-2xl backdrop-blur-xl flex flex-col gap-1">
                {[
                  { code: 'en', label: 'English' },
                  { code: 'te', label: 'తెలుగు (Telugu)' },
                  { code: 'hi', label: 'हिन्दी (Hindi)' },
                  { code: 'ta', label: 'தமிழ் (Tamil)' },
                  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
                ].map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setAlertLanguage(item.code as SupportedLanguage);
                      setIsLangMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      alertLanguage === item.code
                        ? 'bg-[#FFD200] text-slate-950 font-bold'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bump Shock Radar Button */}
          <button
            type="button"
            onClick={() => void toggleBumpDetection()}
            title={
              isBumpDetectionActive
                ? '📳 Bump Shock Radar Active (Click to disable)'
                : '📳 Enable Hands-Free Bump Shock Detection'
            }
            className={`flex items-center gap-1 px-2.5 py-2 rounded-2xl text-xs font-bold shadow-2xl transition-all ${
              isBumpDetectionActive
                ? 'bg-amber-400 text-slate-950 font-black border border-amber-300 animate-pulse'
                : 'bg-slate-900/95 text-slate-300 border border-slate-700/80 hover:bg-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Shock Radar</span>
          </button>

          {/* Test Bump Button when Simulating */}
          {isSimulatingDrive && (
            <button
              type="button"
              onClick={simulateBumpImpact}
              title="Simulate hitting a pothole bump shock"
              className="flex items-center gap-1 px-2.5 py-2 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 text-xs font-black shadow-2xl transition-all"
            >
              <Zap className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden lg:inline">Bump!</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleSimulatedDrive}
            className={`flex items-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl font-black text-xs shadow-2xl transition-all cursor-pointer ${
              isSimulatingDrive
                ? 'bg-rose-600 text-white animate-pulse border border-rose-400'
                : 'bg-slate-900/95 text-[#FFD200] border border-amber-400/40 hover:bg-slate-800'
            }`}
          >
            {isSimulatingDrive ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Stop Sim</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Test Drive</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleVoiceAlerts}
            title={voiceAlertsEnabled ? 'Voice Alerts On' : 'Voice Alerts Muted'}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white shadow-2xl transition-all"
          >
            {voiceAlertsEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            title="Sign out"
            aria-label="Sign out of CivicLens"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 hover:bg-rose-950 flex items-center justify-center text-slate-300 hover:text-rose-200 shadow-2xl transition-all"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── 3. Driver Warning HUD ──────────────────────────────────────── */}
      <DriverWarningHUD />

      {/* ── 4. Rapido Bottom Sheet ─────────────────────────────────────── */}
      <RapidoBottomSheet />

      {/* ── 5. Snap & Pin Modal ────────────────────────────────────────── */}
      <SnapHazardModal />

      {/* ── 6. Hazard Detail Modal ─────────────────────────────────────── */}
      <HazardDetailModal />

      {/* ── 7. Toast Notifications ─────────────────────────────────────── */}
      {toastMessage && (
        <div
          className="
            fixed left-1/2 -translate-x-1/2 z-50
            bottom-[calc(9.5rem+env(safe-area-inset-bottom,0px))]
            sm:bottom-44
            bg-slate-950/95 text-white
            px-4 py-2.5 rounded-2xl
            border border-amber-400/50 shadow-2xl
            flex items-center gap-2 text-xs font-bold
            animate-slideUp backdrop-blur-md
            max-w-[90vw] sm:max-w-sm
          "
        >
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
