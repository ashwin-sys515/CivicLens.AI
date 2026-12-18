# 🛣️ RoadRadar (CivicLens.AI)

Real-time crowd-sourced **Road Hazard Radar & Driver Proximity Warning Platform** (Potholes, Open Manholes, Road Craters, Submerged Dips) with **Rapido-style navigation UI/UX**.

---

## ⚡ Key Highlights
* **Rapido-Style Navigation UI:** Fullscreen interactive map with Rapido Electric Yellow (`#FFD200`) and high-contrast dark theme.
* **Proximity Hazard Radar:** Continuous distance calculation to nearby road hazards.
  * **250m – 150m (Caution Zone):** Amber notification and chime.
  * **< 120m (Danger Zone):** High-visibility red/yellow flashing Heads-Up Display (HUD) banner with live distance countdown.
* **Audio & Voice Warning Engine:**
  * Procedural Web Audio radar chimes (higher pitch & faster tempo near hazards).
  * Native SpeechSynthesis voice alerts: *"Warning! Open manhole ahead in 85 meters. Slow down!"*
* **Interactive Test Drive Simulator:** Built-in simulation ride mode lets you test vehicle movement, distance countdowns, and voice warnings in real time without stepping outside.
* **Snap & Pin Hazard Modal:** Real-time camera viewfinder or photo snapshot with instant Gemini Vision hazard classification and GPS lock.
* **Dual-Engine Map:** Google Maps JavaScript API with custom dark styling, or automatic interactive Rapido Vector City Canvas when running offline / without an API key.

---

## 🚀 Run Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `.env`:
* Add `GEMINI_API_KEY` for server-side Gemini Vision analysis.
* Add `VITE_GOOGLE_MAPS_API_KEY` for Google Maps (otherwise the interactive Rapido Vector City Map is used automatically).

### 3. Start Backend & AI Server (Terminal 1)
```bash
npm run dev:ai
```
Runs Express + SQLite (`data/civiclens.sqlite`) on port `8787`.

### 4. Start Vite Frontend (Terminal 2)
```bash
npm run dev
```
Open `http://localhost:3000/`.

---

## Secure Account Access

CivicLens uses Firebase Authentication with Email/Password sign-in and verified email, and Cloud Firestore as the primary cloud store for profiles, issues, and verifications. The signed-in Firebase ID token is also sent to the optional SQLite API for AI analysis and as a persistence fallback. Local issue data remains cached in the browser for resilient loading.

The Express + SQLite API on port 8787 requires a verified email for app data. It fails closed when Firebase token verification is unavailable. Configure Google Application Default Credentials for local development; do not commit a service-account key.

Before opening the app to users:

1. In Firebase Authentication, enable Email/Password, require email verification, keep email-enumeration protection enabled, and set the enforced password policy to a minimum of 11 and a maximum of 12 characters.
2. Deploy the rules in firestore.rules. They require a verified email and prevent users from assigning themselves the authority role.
3. Configure the SQLite server with Google Application Default Credentials. In production, give its service identity permission to verify Firebase Authentication users and tokens. Local developers can use their approved Google Cloud ADC setup; never place service-account credentials in browser variables or source control.
4. Grant authority access only from a trusted Admin SDK environment by setting the Firebase custom claim role="authority" for the approved user. Public account registration always creates commuter accounts.

Users register with an email and a unique 11–12 character password, verify their email, then sign in with Email/Password. Password reset responses do not reveal whether an email address has an account.

The web client and API use the Firebase project configured in `firebase-applet-config.json` (`roadradar-96e48`). The Firebase web app configuration is public client configuration, not an Admin SDK credential. If `FIREBASE_PROJECT_ID` is set in the server environment, it must also be `roadradar-96e48`; otherwise the server reads the project ID from that config.

The repository contains the rules and app-side enforcement; Firebase Authentication provider settings, trusted authority claims, ADC permissions, and deployment of the rules are project operations that must be completed in the Firebase/Google Cloud project. In the `roadradar-96e48` Firebase Console, enable Email/Password sign-in, create/enable the default Firestore database, and deploy `firestore.rules`. The signed-in app flow requires a verified email before accessing the radar or Firestore data.

## 📑 AI Documentation
For AI coding assistants (Claude, GPT, Gemini), review the complete architectural specification in [AI_ROADMAP_ARCHITECTURE.md](./AI_ROADMAP_ARCHITECTURE.md).
