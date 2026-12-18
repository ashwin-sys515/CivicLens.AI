import { create } from 'zustand';
import { User, Issue, ProximityAlert, UserLocation, LocationStatus, AIAnalysisResult, ImageAuthenticityResult, CitizenVerification, IssueComment, UserRole } from '../types';
import { repository } from '../repositories';
import { alertSoundService, SupportedLanguage } from '../services/alertSoundService';
import { sensorService, BumpShockEvent } from '../services/sensorService';
import { AIService } from '../services/aiService';
import { DEMO_CITIZEN } from '../services/dataService';
import { AuthService } from '../services/authService';

// Distance calculation between 2 coordinates in meters
export function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export function getBearingDegrees(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

export const NEARBY_HAZARD_RADIUS_METERS = 5000;
export const WARNING_RADIUS_METERS = 250;
export const DANGER_RADIUS_METERS = 120;
const ALERT_AUDIO_COOLDOWN_MS = 15000;

/**
 * Calculates adaptive radar horizon based on current vehicle velocity.
 * High speeds on bypass/highway expand warning distance to allow safe stopping time.
 * Low speeds in tight city streets contract warning distance to avoid false alarms.
 */
export function getAdaptiveWarningDistances(speedKmh?: number): {
  warningRadiusMeters: number;
  dangerRadiusMeters: number;
} {
  const speed = speedKmh ?? 30;
  if (speed < 15) {
    return { warningRadiusMeters: 140, dangerRadiusMeters: 60 };
  }
  if (speed < 35) {
    return { warningRadiusMeters: 220, dangerRadiusMeters: 90 };
  }
  if (speed < 60) {
    return { warningRadiusMeters: 320, dangerRadiusMeters: 150 };
  }
  return { warningRadiusMeters: 450, dangerRadiusMeters: 220 };
}

const DEMO_LOCATION: UserLocation = {
  latitude: 16.5520,
  longitude: 81.5280,
};

// Simulated path along coordinates where hazards are pinned — Bhimavaram, AP
const SIMULATION_WAYPOINTS: UserLocation[] = [
  { latitude: 16.5520, longitude: 81.5280, speedKmh: 35, heading: 210 }, // Start: Tanuku Rd
  { latitude: 16.5510, longitude: 81.5265, speedKmh: 30, heading: 200 }, // Near Tanuku Jn pothole
  { latitude: 16.5495, longitude: 81.5250, speedKmh: 28, heading: 195 }, // Approaching YSR Circle area
  { latitude: 16.5488, longitude: 81.5245, speedKmh: 22, heading: 190 }, // YSR Circle pothole cluster
  { latitude: 16.5476, longitude: 81.5235, speedKmh: 30, heading: 185 }, // Heading toward NH-16 Bypass
  { latitude: 16.5466, longitude: 81.5220, speedKmh: 38, heading: 175 }, // NH-16 Bypass severe crater
  { latitude: 16.5458, longitude: 81.5205, speedKmh: 25, heading: 165 }, // Approaching Tank Road
  { latitude: 16.5452, longitude: 81.5195, speedKmh: 15, heading: 160 }, // Tank Road open manhole!
  { latitude: 16.5440, longitude: 81.5185, speedKmh: 28, heading: 190 }, // Heading to railway station
  { latitude: 16.5430, longitude: 81.5175, speedKmh: 20, heading: 195 }, // Railway overbridge flood
  { latitude: 16.5420, longitude: 81.5250, speedKmh: 32, heading: 100 }, // Canal Road manhole
];

let simulationInterval: number | null = null;
let geoWatchId: number | null = null;
let lastLiveLocation: UserLocation | null = null;
let lastAnnouncedAlert: { issueId: string; urgency: 'danger' | 'caution'; timestamp: number } | null = null;

interface AppState {
  // Navigation & View
  currentView: 'app';
  selectedCategory: string; // 'All' | 'Pothole' | 'Open Manhole' | 'Critical'
  
  // Data State
  issues: Issue[];
  selectedIssue: Issue | null;
  
  // Driver Radar State
  userLocation: UserLocation;
  locationStatus: LocationStatus;
  hasLiveLocation: boolean;
  isDriveModeActive: boolean;
  isSimulatingDrive: boolean;
  simulationIndex: number;
  vehicleType: 'bike' | 'car';
  voiceAlertsEnabled: boolean;
  alertLanguage: SupportedLanguage;
  isBumpDetectionActive: boolean;
  activeAlert: ProximityAlert | null;
  dismissedAlertId: string | null;

  // Snap & Pin Modal State
  isReportingModalOpen: boolean;
  isAnalyzing: boolean;
  aiAnalysisResult: AIAnalysisResult | null;
  aiAuthenticityResult: ImageAuthenticityResult | null;

  // UI Toast
  toastMessage: string | null;
  
  // Basic Actions
  setSelectedCategory: (cat: string) => void;
  setIssues: (issues: Issue[]) => void;
  setAuthenticatedUser: (user: User) => void;
  setSelectedIssue: (issue: Issue | null) => void;
  setUserLocation: (loc: UserLocation) => void;
  setVehicleType: (type: 'bike' | 'car') => void;
  toggleVoiceAlerts: () => void;
  setAlertLanguage: (lang: SupportedLanguage) => void;
  toggleBumpDetection: () => Promise<void>;
  simulateBumpImpact: () => void;
  setIsReportingModalOpen: (open: boolean) => void;
  showToast: (msg: string) => void;
  dismissCurrentAlert: () => void;

  // Radar Proximity Engine
  checkProximityAlerts: (currentLoc: UserLocation) => void;
  startDriveMode: () => void;
  stopDriveMode: () => void;
  startSimulatedDrive: () => void;
  stopSimulatedDrive: () => void;
  toggleSimulatedDrive: () => void;

  // Hazard Reporting & Verification
  pinNewHazard: (newHazard: Partial<Issue>) => Promise<Issue>;
  confirmHazardStatus: (issueId: string, isStillPresent: boolean) => Promise<void>;

  // Backward compatibility fields for legacy views
  currentUser: User;
  currentRole: UserRole;
  currentTab: string;
  verifications: CitizenVerification[];
  comments: IssueComment[];
  isFirestoreConnected: boolean;
  resolvingIssue: Issue | null;
  setCurrentTab: (tab: string) => void;
  setCurrentRole: (role: UserRole) => void;
  handleToggleRole: () => Promise<void>;
  handleOpenLanding: () => void;
  handleSignOut: () => Promise<void>;
  handleOpenAdminLogin: (role?: any) => Promise<void>;
  handleOpenCitizenLogin: (role?: any) => Promise<void>;
  handleSelectIssue: (issue: Issue) => Promise<void>;
  handleSupportIssue: (issueId: string) => Promise<void>;
  handleVerifyResolution: (issueId: string, vote: any, feedback: any) => Promise<void>;
  handleSubmitResolution: (issueId: string, img: string, notes: string, assignedTo: string) => Promise<void>;
  handleQuickAssign: (issueId: string, squad: string) => Promise<void>;
  handleOpenResolution: (issue: Issue) => void;
  handleReportSubmitSuccess: (issue: Issue, isDup?: boolean) => Promise<void>;
  analyzeIssueReport: (img: string, desc: string, lat: number, lng: number) => Promise<void>;
  submitIssueReport: (data: any, isDup: boolean) => Promise<void>;
  setResolvingIssue: (issue: Issue | null) => void;
  setComments: (comments: IssueComment[]) => void;
  setVerifications: (verifs: CitizenVerification[]) => void;
}

export const useStore = create<AppState>((set, get) => ({
  currentUser: DEMO_CITIZEN,
  currentRole: 'citizen',
  currentTab: 'home',
  verifications: [],
  comments: [],
  isFirestoreConnected: true,
  resolvingIssue: null,
  setCurrentTab: (tab) => set({ currentTab: tab }),
  setCurrentRole: (role) => set({ currentRole: role }),
  handleToggleRole: async () => {},
  handleOpenLanding: () => {},
  handleSignOut: async () => { await AuthService.signOut(); },
  handleOpenAdminLogin: async () => {},
  handleOpenCitizenLogin: async () => {},
  handleSelectIssue: async (issue) => set({ selectedIssue: issue }),
  handleSupportIssue: async (id) => { await get().confirmHazardStatus(id, true); },
  handleVerifyResolution: async () => {},
  handleSubmitResolution: async () => {},
  handleQuickAssign: async () => {},
  handleOpenResolution: (issue) => set({ resolvingIssue: issue }),
  handleReportSubmitSuccess: async (issue) => { await get().pinNewHazard(issue); },
  analyzeIssueReport: async () => {},
  submitIssueReport: async () => {},
  setResolvingIssue: (issue) => set({ resolvingIssue: issue }),
  setComments: (comments) => set({ comments }),
  setVerifications: (verifs) => set({ verifications: verifs }),
  currentView: 'app',
  selectedCategory: 'All',

  issues: [],
  selectedIssue: null,

  userLocation: {
    ...DEMO_LOCATION,
  },
  locationStatus: 'paused',
  hasLiveLocation: false,
  isDriveModeActive: false,
  isSimulatingDrive: false,
  simulationIndex: 0,
  vehicleType: 'bike',
  voiceAlertsEnabled: true,
  alertLanguage: 'en',
  isBumpDetectionActive: false,
  activeAlert: null,
  dismissedAlertId: null,

  isReportingModalOpen: false,
  isAnalyzing: false,
  aiAnalysisResult: null,
  aiAuthenticityResult: null,

  toastMessage: null,

  setSelectedCategory: (cat) => set({ selectedCategory: cat }),
  setAuthenticatedUser: (user) => set({ currentUser: user, currentRole: user.role }),
  setIssues: (issues) => {
    set({ issues });
    const { locationStatus, userLocation } = get();
    if (locationStatus === 'live' || locationStatus === 'simulation') {
      get().checkProximityAlerts(userLocation);
    }
  },
  setSelectedIssue: (issue) => set({ selectedIssue: issue }),
  setUserLocation: (loc) => {
    set({ userLocation: loc });
    sensorService.updateLocation(loc.latitude, loc.longitude, loc.speedKmh ?? 0);
    get().checkProximityAlerts(loc);
  },
  setVehicleType: (type) => {
    set({ vehicleType: type });
    get().showToast(`Switched radar mode to ${type === 'bike' ? '🏍️ Motorbike' : '🚗 Car'}`);
  },
  toggleVoiceAlerts: () => {
    const next = !get().voiceAlertsEnabled;
    set({ voiceAlertsEnabled: next });
    get().showToast(next ? '🔊 Voice hazard alerts enabled' : '🔇 Voice hazard alerts muted');
  },
  setAlertLanguage: (lang) => {
    alertSoundService.setLanguage(lang);
    set({ alertLanguage: lang });
    const langNames: Record<SupportedLanguage, string> = {
      en: 'English',
      te: 'తెలుగు (Telugu)',
      hi: 'हिन्दी (Hindi)',
      ta: 'தமிழ் (Tamil)',
      kn: 'ಕನ್ನಡ (Kannada)',
    };
    get().showToast(`🗣️ Voice Alerts switched to ${langNames[lang]}`);
  },
  toggleBumpDetection: async () => {
    const currentlyActive = get().isBumpDetectionActive;
    if (currentlyActive) {
      sensorService.stop();
      set({ isBumpDetectionActive: false });
      get().showToast('📳 Bump Shock Radar deactivated');
      return;
    }

    const granted = await sensorService.requestPermissionAndStart();
    if (!granted) {
      get().showToast('⚠️ Motion sensors not available or permission denied.');
      return;
    }

    // Attach bump listener
    sensorService.subscribe(async (shock: BumpShockEvent) => {
      const { userLocation, issues, pinNewHazard, showToast } = get();
      alertSoundService.playWarningBeep('caution');

      // Check if there is an existing active hazard within 25 meters
      const existingNear = issues.find(
        (i) =>
          i.isStillActive !== false &&
          getDistanceMeters(shock.latitude, shock.longitude, i.latitude, i.longitude) <= 25
      );

      if (existingNear) {
        await get().confirmHazardStatus(existingNear.id, true);
        showToast(`📳 Road Shock (${shock.peakAccelerationZ} m/s²)! Auto-confirmed nearby hazard.`);
        return;
      }

      // Auto-pin new crater
      await pinNewHazard({
        category: 'Pothole',
        title: `Suspected Road Shock Crater (${shock.peakAccelerationZ} m/s²)`,
        description: `Auto-detected via onboard vehicle accelerometer at ${shock.speedKmh} km/h. Vertical impact: ${shock.peakAccelerationZ} m/s².`,
        latitude: shock.latitude,
        longitude: shock.longitude,
        severity: shock.severityEstimate,
        damageLevel: shock.severityEstimate > 80 ? 'Severe' : 'Danger',
        damageColor: shock.severityEstimate > 80 ? 'red' : 'orange',
        priority: shock.severityEstimate > 80 ? 'Critical' : 'High',
      });
      showToast(`📳 Road Shock Detected! Suspected crater pinned at current coordinates.`);
    });

    set({ isBumpDetectionActive: true });
    get().showToast('📳 Bump Shock Radar Active (Hands-Free Pothole Spotting)');
  },
  simulateBumpImpact: () => {
    sensorService.simulateBumpShock(88);
  },
  setIsReportingModalOpen: (open) => set({ isReportingModalOpen: open }),
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => set({ toastMessage: null }), 3800);
  },
  dismissCurrentAlert: () => {
    const { activeAlert } = get();
    if (activeAlert) {
      set({ dismissedAlertId: activeAlert.issue.id, activeAlert: null });
    }
  },

  // Proximity Radar Algorithm
  checkProximityAlerts: (currentLoc) => {
    const { issues, voiceAlertsEnabled, dismissedAlertId, alertLanguage } = get();
    if (!issues.length) {
      set({ activeAlert: null, dismissedAlertId: null });
      return;
    }

    const speed = currentLoc.speedKmh ?? 0;
    const { warningRadiusMeters, dangerRadiusMeters } = getAdaptiveWarningDistances(speed);

    const canUseHeading = currentLoc.heading !== undefined && speed >= 10;
    let closestHazard: Issue | null = null;
    let closestDistance = Infinity;

    for (const issue of issues) {
      if (issue.status === 'Resolved' || issue.status === 'Verified' || issue.isStillActive === false) continue;
      const d = getDistanceMeters(
        currentLoc.latitude,
        currentLoc.longitude,
        issue.latitude,
        issue.longitude
      );
      if (d > warningRadiusMeters) continue;

      if (canUseHeading) {
        const bearing = getBearingDegrees(
          currentLoc.latitude,
          currentLoc.longitude,
          issue.latitude,
          issue.longitude
        );
        const angularDifference = Math.abs(((bearing - currentLoc.heading! + 540) % 360) - 180);
        // Tighter forward cone at higher velocities (50°), wider cone when cruising (75°)
        const maxConeAngle = speed > 40 ? 50 : 75;
        if (angularDifference > maxConeAngle) continue;
      }

      if (d < closestDistance) {
        closestDistance = d;
        closestHazard = issue;
      }
    }

    if (closestHazard) {
      if (dismissedAlertId === closestHazard.id) {
        set({ activeAlert: null });
        return;
      }

      const urgency: 'danger' | 'caution' = closestDistance <= dangerRadiusMeters ? 'danger' : 'caution';
      
      const hazardName = closestHazard.category === 'Open Manhole'
        ? 'Open Manhole'
        : closestHazard.category === 'Pothole'
        ? 'Deep Pothole'
        : closestHazard.title;

      const isDanger = urgency === 'danger';
      const message = isDanger
        ? `⚠️ DANGER! ${hazardName.toUpperCase()} ${closestDistance}m AHEAD! SLOW DOWN!`
        : `Caution: ${hazardName} in ${closestDistance}m.`;

      const spokenMessage = alertSoundService.buildSpokenAlert(
        closestHazard.category,
        closestDistance,
        urgency,
        alertLanguage
      );

      const newAlert: ProximityAlert = {
        issue: closestHazard,
        distanceMeters: closestDistance,
        urgency,
        message,
        spokenMessage,
      };

      set({ activeAlert: newAlert });

      const now = Date.now();
      const shouldAnnounce =
        !lastAnnouncedAlert ||
        lastAnnouncedAlert.issueId !== closestHazard.id ||
        lastAnnouncedAlert.urgency !== urgency ||
        now - lastAnnouncedAlert.timestamp >= ALERT_AUDIO_COOLDOWN_MS;

      if (shouldAnnounce) {
        alertSoundService.playWarningBeep(urgency);
        if (voiceAlertsEnabled) alertSoundService.speakAlert(spokenMessage, false, alertLanguage);
        lastAnnouncedAlert = { issueId: closestHazard.id, urgency, timestamp: now };
      }
    } else {
      // Clear alert when outside warning zone
      set({ activeAlert: null, dismissedAlertId: null });
    }
  },

  startDriveMode: () => {
    set({ isDriveModeActive: true, locationStatus: 'locating' });
    get().showToast('🟢 Drive Radar Mode Activated');

    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      set({ locationStatus: 'unavailable' });
      return;
    }

    if (geoWatchId !== null) {
      navigator.geolocation.clearWatch(geoWatchId);
      geoWatchId = null;
    }
    try {
      geoWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          const loc: UserLocation = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speedKmh: pos.coords.speed == null ? undefined : Math.round(pos.coords.speed * 3.6),
            heading: pos.coords.heading ?? undefined,
            accuracy: pos.coords.accuracy,
          };
          lastLiveLocation = loc;
          if (get().isSimulatingDrive) {
            set({ hasLiveLocation: true });
            return;
          }
          set({ locationStatus: 'live', hasLiveLocation: true });
          get().setUserLocation(loc);
        },
        (err) => {
          if (get().isSimulatingDrive) return;
          console.warn('Geolocation radar notice:', err.message);
          set({ locationStatus: err.code === 1 ? 'denied' : 'unavailable' });
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    } catch (err) {
      console.warn('Geolocation radar notice:', err);
      set({ locationStatus: 'unavailable' });
    }
  },

  stopDriveMode: () => {
    if (geoWatchId !== null && typeof window !== 'undefined') {
      navigator.geolocation.clearWatch(geoWatchId);
      geoWatchId = null;
    }
    get().stopSimulatedDrive();
    set({ isDriveModeActive: false, activeAlert: null, locationStatus: 'paused' });
    get().showToast('Drive Radar Paused');
  },

  startSimulatedDrive: () => {
    if (simulationInterval) clearInterval(simulationInterval);
    set({
      isSimulatingDrive: true,
      isDriveModeActive: true,
      simulationIndex: 0,
      locationStatus: 'simulation',
      userLocation: SIMULATION_WAYPOINTS[0],
    });
    get().checkProximityAlerts(SIMULATION_WAYPOINTS[0]);
    get().showToast('🚗 Test Drive Simulation Started: Cruising along hazard corridor...');

    simulationInterval = window.setInterval(() => {
      const { simulationIndex } = get();
      const nextIndex = (simulationIndex + 1) % SIMULATION_WAYPOINTS.length;
      const nextLoc = SIMULATION_WAYPOINTS[nextIndex];

      set({ simulationIndex: nextIndex });
      get().setUserLocation(nextLoc);
    }, 2500);
  },

  stopSimulatedDrive: () => {
    const wasSimulating = get().isSimulatingDrive;
    if (simulationInterval) {
      clearInterval(simulationInterval);
      simulationInterval = null;
    }
    if (!wasSimulating) return;

    const restoredLocation = lastLiveLocation ?? DEMO_LOCATION;
    set({
      isSimulatingDrive: false,
      userLocation: restoredLocation,
      locationStatus: lastLiveLocation ? 'locating' : 'unavailable',
      activeAlert: null,
      dismissedAlertId: null,
    });
  },

  toggleSimulatedDrive: () => {
    if (get().isSimulatingDrive) {
      get().stopSimulatedDrive();
      get().showToast('Simulation Paused');
    } else {
      get().startSimulatedDrive();
    }
  },

  pinNewHazard: async (newHazard) => {
    const { issues, userLocation, currentUser } = get();
    const createdAt = new Date().toISOString();
    const hazard: Issue = {
      id: `hazard-${Date.now()}`,
      clusterId: `CLUST-${Math.floor(100 + Math.random() * 900)}`,
      category: newHazard.category || 'Pothole',
      title: newHazard.title || 'Reported Road Defect',
      description: newHazard.description || 'Pothole reported by commuter.',
      latitude: newHazard.latitude ?? userLocation.latitude,
      longitude: newHazard.longitude ?? userLocation.longitude,
      address: newHazard.address || 'Reported Location',
      ward: newHazard.ward || 'Central District',
      image: newHazard.image || 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=600&q=80',
      severity: newHazard.severity || 85,
      priority: newHazard.priority || 'Critical',
      status: 'Reported',
      duplicateCount: 1,
      createdBy: currentUser.id,
      createdByName: currentUser.name,
      createdAt,
      supporters: [currentUser.id],
      aiConfidence: newHazard.aiConfidence || 95,
      damageLevel: newHazard.damageLevel || 'Severe',
      damageColor: newHazard.damageColor || 'red',
      confirmationsCount: 1,
      isStillActive: true,
      lastConfirmedAt: createdAt,
      lastConfirmedPresent: true,
    };

    const saved = await repository.createIssue(hazard);
    set({
      issues: [saved, ...issues],
      selectedIssue: saved,
      isReportingModalOpen: false,
    });
    if (saved.syncStatus === 'pending') {
      get().showToast(`📍 New ${saved.category} saved locally (pending sync with server).`);
    } else {
      get().showToast(`📍 New ${saved.category} verified & published to public radar.`);
    }
    return saved;
  },

  confirmHazardStatus: async (issueId, isStillPresent) => {
    const { issues, selectedIssue, currentRole, currentUser } = get();
    const target = issues.find((i) => i.id === issueId);
    if (!target) return;

    const isAuthority = currentRole === 'authority' || currentUser?.role === 'authority';
    const userId = currentUser?.id || 'anonymous';

    const existingStill = Array.isArray(target.stillActiveVotes) ? target.stillActiveVotes : [];
    const existingRepaired = Array.isArray(target.repairedVotes) ? target.repairedVotes : [];

    let nextStill = existingStill;
    let nextRepaired = existingRepaired;

    if (isStillPresent) {
      if (!nextStill.includes(userId)) nextStill = [...nextStill, userId];
      nextRepaired = nextRepaired.filter((id) => id !== userId);
    } else {
      if (!nextRepaired.includes(userId)) nextRepaired = [...nextRepaired, userId];
      nextStill = nextStill.filter((id) => id !== userId);
    }

    const updated: Issue = {
      ...target,
      confirmationsCount: nextStill.length,
      stillActiveVotes: nextStill,
      repairedVotes: nextRepaired,
      // Status resolution is strictly reserved for authority accounts!
      status: isAuthority
        ? (isStillPresent ? 'In Progress' : 'Resolved')
        : target.status,
      isStillActive: isAuthority ? isStillPresent : target.isStillActive,
      lastConfirmedAt: new Date().toISOString(),
      lastConfirmedPresent: isStillPresent,
    };

    const saved = await repository.updateIssue(issueId, {
      status: updated.status,
      confirmationsCount: updated.confirmationsCount,
      isStillActive: updated.isStillActive,
      lastConfirmedAt: updated.lastConfirmedAt,
      lastConfirmedPresent: updated.lastConfirmedPresent,
      stillActiveVotes: updated.stillActiveVotes,
      repairedVotes: updated.repairedVotes,
    });

    const nextList = issues.map((i) => (i.id === issueId ? (saved || updated) : i));
    set({
      issues: nextList,
      selectedIssue: selectedIssue?.id === issueId ? (saved || updated) : selectedIssue,
    });

    if (isAuthority) {
      get().showToast(
        isStillPresent
          ? '🏛️ Authority status: Hazard marked In Progress.'
          : '✅ Authority sign-off: Hazard verified and marked Resolved.'
      );
    } else {
      get().showToast(
        isStillPresent
          ? '👍 Vote recorded: Hazard confirmed active on road.'
          : '🗳️ Vote recorded: Reported as repaired (awaiting municipal authority verification).'
      );
    }
  },
}));
