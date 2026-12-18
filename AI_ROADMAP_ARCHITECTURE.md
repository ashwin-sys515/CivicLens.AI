# 🛣️ CivicLens: RoadRadar — System Blueprint & AI Handoff Document

> **Target Audience:** Future AI coding assistants (Claude 3.7 Sonnet, Claude 3.5 Sonnet, GPT-4o, Gemini 2.5/3.0, etc.) and human engineering teams.  
> **Repository:** `CivicLens.AI`  
> **Primary Purpose:** Real-time road hazard radar & driver proximity warning platform (Potholes, Open Manholes, Road Craters, Submerged Dips) with **Rapido-style navigation UI/UX**.

---

## 1. 🎯 Product Overview & The Paradigm Shift

### What This Platform IS:
A **unified, crowd-sourced road safety & hazard navigation radar**. Drivers and motorcyclists:
1. **Spot & Pin:** Click a photo of a dangerous pothole or missing manhole cover; AI analyzes severity and pins it on the live map.
2. **Drive Mode & Radar Alerts:** While driving, the app monitors proximity to all pinned hazards and delivers **visual Heads-Up Display (HUD) warnings, procedural radar chimes, and spoken voice announcements** before impact.
3. **Rapido UI/UX Aesthetic:** Edge-to-edge dark navigation map, signature Rapido Electric Yellow (`#FFD200`), floating glassmorphic pills, and a slide-up bottom drawer.

### What This Platform IS NOT (Legacy Architecture Shift):
* **No longer a bureaucratic dual-role app:** The older architecture had separate "Authority Command vs. Citizen" work orders and resolution workflows. That bureaucracy has been replaced by a single, commuter-centric driver experience.
* **Legacy Compatibility:** Legacy pages (`AuthorityDashboardPage`, `CitizenHomePage`, etc.) remain in the codebase with backward-compatible stubs in `useStore.ts` so older references never cause compiler breaks, but the active application entrypoint (`src/App.tsx`) is 100% focused on the **RoadRadar** driver experience.

---

## 2. 🎨 UI/UX Design System (Rapido Signature Style)

| Design Element | Specification | Implementation in Code |
| :--- | :--- | :--- |
| **Primary Color** | Rapido Electric Yellow (`#FFD200` / `#FFC200`) | Accent buttons, vehicle radar disc, distance pills, CTA |
| **Background / Canvas** | Midnight Slate (`#111622` / `#0F172A`) | Dark mode navigation map, backdrop blur modals |
| **Alert Red** | Crimson Warning (`#EF4444` / `#DC2626`) | Open Manholes, severe hazards, danger HUD |
| **Typography** | Bold, tight tracking (`font-black`, `tracking-tight`) | High readability for moving drivers |
| **Layout** | Fullscreen 100vh map + Floating HUD + Bottom Sheet | `src/App.tsx`, `InteractiveMap.tsx`, `DriverWarningHUD.tsx` |

---

## 3. 🚨 Core Architecture & Key Subsystems

```
┌────────────────────────────────────────────────────────┐
│                   src/App.tsx                          │
│   (Fullscreen Viewport + Floating Navigation Controls) │
├───────────────┬────────────────────────┬───────────────┤
│ InteractiveMap│    DriverWarningHUD    │RapidoBottomSh.│
│ (Google Maps +│ (Proximity Radar Count-│(Nearby Hazards│
│  Vector City) │ down + Voice Warnings) │ Drawer & CTA) │
└───────▲───────┴───────────▲────────────┴───────▲───────┘
        │                   │                    │
        └───────────────────┼────────────────────┘
                            │
               ┌────────────┴────────────┐
               │    src/store/useStore   │
               │  (Zustand State Hub)    │
               └────────────▲────────────┘
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
┌───────┴──────────┐                  ┌─────────┴─────────┐
│alertSoundService │                  │   Repositories    │
│(Web Audio Beeps +│                  │(SQLite / Firebase/│
│SpeechSynthesis)  │                  │  Local Seed Cache)│
└──────────────────┘                  └───────────────────┘
```

### Subsystem A: Real-Time Proximity Hazard Radar
* **Distance Calculation:** Haversine formula implemented in `getDistanceMeters(lat1, lon1, lat2, lon2)` inside `useStore.ts`.
* **Warning Zones:**
  * **250m – 150m (Caution Zone):** Subtle warning chime + yellow HUD indication.
  * **< 120m (Danger Zone):** High-visibility red/yellow flashing HUD + rapid dual-tone warning beep + loud voice announcement (*"Warning! Open manhole ahead in 85 meters. Slow down!"*).
* **Audio Engine (`src/services/alertSoundService.ts`):**
  * **Web Audio API (`AudioContext`):** Generates procedural synthesizers (A5/E5 dual-chirp) without requiring external audio MP3 files.
  * **SpeechSynthesis API:** Speaks native voice alerts with automatic 6-second phrase de-duplication to prevent spam.

### Subsystem B: Test Drive Simulator ("Simulate Ride")
* **Purpose:** Allows instant testing of radar and audio alerts in any browser without requiring the user to physically drive on a road.
* **Mechanism:** Iterates through `SIMULATION_WAYPOINTS` along the hazard corridor in `src/store/useStore.ts`, updating vehicle position every 2.5 seconds and triggering live proximity calculations.

### Subsystem C: Dual-Engine Interactive Map (`src/components/InteractiveMap.tsx`)
1. **Google Maps Engine (`@vis.gl/react-google-maps`):**
   * Activated when `VITE_GOOGLE_MAPS_API_KEY` is present.
   * Renders `AdvancedMarker` with custom Rapido vehicle indicator, radar pulse waves, and hazard category pins.
2. **Rapido Vector City Engine (Zero-Config Fallback):**
   * Activated automatically when no Google API key is supplied.
   * Pure SVG high-contrast city grid, illuminated highways, dynamic marker coordinate projection, animated vehicle marker, zoom in/out, and click-to-focus.

### Subsystem D: "Snap & Pin" Hazard Reporting (`src/components/SnapHazardModal.tsx`)
* User captures/uploads a photo of a pothole or open manhole (or selects quick test presets).
* Current GPS position is captured (or customized via coordinate inputs).
* **Gemini Vision Integration (`server.ts` & `src/services/aiService.ts`):**
  * Auto-classifies defect type (*Pothole* vs. *Open Manhole*).
  * Estimates damage depth score (1–100) and severity rating (*Severe*, *Danger*, *Moderate*).
* Instantly persists the record to SQLite and updates all driver radars.

### Subsystem E: Hands-Free "BumpShock" Telemetry (`src/services/sensorService.ts`)
* Uses native `DeviceMotionEvent` (accelerometer & gyroscope) to continuously listen for high-G mechanical impacts ($|a_z| \ge 17.5\text{ m/s}^2$).
* Speed-gated at $>12\text{ km/h}$ to eliminate false positives while parked or walking.
* Auto-pins suspected craters or auto-confirms existing pinned hazards without requiring drivers to touch the screen.

### Subsystem F: Multilingual Regional Voice Engine & Velocity-Scaled Horizon
* **Dynamic Warning Distance:** `getAdaptiveWarningDistances(speedKmh)` dynamically scales danger horizon from $60\text{m}$ (city crawl) up to $220\text{m}$ (highway speeds).
* **Forward Heading Cone Filter:** Filters out hazards behind or on parallel opposite streets ($\Delta\theta \le 50^\circ-75^\circ$).
* **Speech Synthesis Localization:** Native voice warning synthesis in **Telugu (`te`), Hindi (`hi`), English (`en`), Tamil (`ta`), and Kannada (`kn`)** with instant in-app selector.
* **1-Tap Quick Community HUD:** One-thumb verification buttons directly inside `DriverWarningHUD.tsx` (*"Still There ⚠️"*, *"Fixed ✨"*, *"Passed ✓"*).

### Subsystem G: Gemini Vision "Before vs. After" Road Repair Audit
* **Endpoint (`/api/verify-repair`):** Takes the original hazard photo and the municipal resolution photo.
* Uses Gemini Vision to evaluate physical landmark alignment, asphalt leveling, and permanent bitumen patch quality vs. temporary cover-ups.
* Interactive audit card integrated into `HazardDetailModal.tsx`.

---

## 4. 📂 File Map & Key Locations

```
CivicLens.AI/
├── server.ts                             # Express server: Gemini API proxy & SQLite persistence
├── package.json                          # Vite, React 19, Tailwind 4, Zustand, @google/genai
├── AI_ROADMAP_ARCHITECTURE.md           # [THIS FILE] AI Agent Context & Specifications
│
├── src/
│   ├── App.tsx                          # Root application: Rapido fullscreen radar shell
│   ├── types.ts                         # Type contracts: Issue, UserLocation, ProximityAlert
│   │
│   ├── store/
│   │   └── useStore.ts                  # Central Zustand store (Radar engine + GPS tracking)
│   │
│   ├── services/
│   │   ├── sensorService.ts             # Accelerometer/gyro BumpShock zero-touch detector
│   │   ├── alertSoundService.ts         # Multilingual Web Audio & SpeechSynthesis announcer
│   │   ├── aiService.ts                 # Gemini Vision analysis & repair verification
│   │   ├── dataService.ts               # Local cache, SQLite API, and Firestore fallbacks
│   │   └── authService.ts               # Demo & Firebase Auth handler
│   │
│   ├── components/
│   │   ├── InteractiveMap.tsx           # Fullscreen Google Map + Rapido Vector Map fallback
│   │   ├── DriverWarningHUD.tsx         # Floating proximity countdown banner
│   │   ├── RapidoBottomSheet.tsx        # Bottom drawer: Nearby hazards & "Spot & Pin" CTA
│   │   ├── SnapHazardModal.tsx          # Camera snapshot & AI hazard pinning dialog
│   │   ├── HazardDetailModal.tsx        # Inspection & community verification modal
│   │   └── (Legacy modals)              # Sidebar, BottomNav, etc. preserved for compatibility
│   │
│   └── data/
│       └── seedData.ts                  # Realistic road potholes & open manhole seed records
```

---

## 5. 🔐 Authentication and Hybrid Data Security

The active RoadRadar application requires a verified Firebase Authentication account before mounting the app shell. It does not enforce a second-factor challenge.

* Firebase Authentication is the identity provider. Sign-in uses browser-session persistence, email verification, an 11–12 character registration password, and generic password-reset responses. Sign-in uses Email/Password without an app-enforced authenticator challenge.
* Authority access is never selected by the user or inferred from an email address. It is derived from a trusted Firebase custom claim set through an Admin SDK environment.
* SQLite is the optional app-data API. The Express server verifies Firebase ID tokens, checks revocation and email verification before serving app data or accepting writes.
* Firestore is the primary cloud data store. firestore.rules requires a verified email and prevents users from changing their own role.
* Browser local storage remains a cache only. It does not establish an authenticated identity or unlock the application.

Project setup is required before deployment: enable Firebase Email/Password, require email verification, enforce an 11–12 character password policy, retain email-enumeration protection, deploy firestore.rules, and configure the server's Google Application Default Credentials. If Firebase Authentication has MFA enforcement enabled, disable it there as well; app code cannot override a project-level or account-level MFA requirement. Only trusted server-side tooling may grant the authority custom claim.

## 6. 🤖 Guidelines for Future AI Models Modifying This Codebase

When continuing development or adding features, follow these core principles:

1. **Maintain Rapido Aesthetics:**
   * Always prioritize high-contrast, energetic styling. Use `#FFD200` for primary interactive elements, dark charcoal for cards, and high-visibility status badges.
   * Avoid desktop-heavy layouts or enterprise tables. Keep the experience **mobile-first, driver-centric, and map-dominant**.

2. **Zero-Dependency Fallbacks:**
   * Never assume the user has a valid Google Maps API Key or Gemini API Key configured. Always ensure the **RapidoVectorMap** and local AI heuristics function seamlessly as zero-config fallbacks.
   * Do not rely on external MP3 asset links for sounds. Use the procedural Web Audio API in `alertSoundService.ts`.

3. **Compiler & Type Safety:**
   * Keep `npm run lint` (`tsc --noEmit`) and `npm run build` passing with **0 errors**.
   * If adding new state properties to `useStore.ts`, make sure legacy stubs are maintained so unrendered legacy files do not trigger TypeScript errors.

4. **Testing Instructions:**
   * To test compilation: `npm run lint`
   * To build production bundle: `npm run build`
   * To run local development servers:
     * AI/SQLite backend: `npm run dev:ai` (Port 8787)
     * Vite frontend: `npm run dev` (Port 3000)
