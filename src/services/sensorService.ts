// Accelerometer & Gyroscope Telemetry Service for Hands-Free Pothole Bump Detection

export interface BumpShockEvent {
  id: string;
  timestamp: number;
  latitude: number;
  longitude: number;
  speedKmh: number;
  peakAccelerationZ: number; // m/s^2
  severityEstimate: number; // 1-100
}

type BumpListener = (event: BumpShockEvent) => void;

class SensorService {
  private isListening = false;
  private listeners: Set<BumpListener> = new Set();
  private lastTriggerTime = 0;
  private debounceMs = 3000;
  private thresholdZ = 17.5; // ~1.8g spike (standard gravity is ~9.8 m/s^2)
  private speedGatingKmh = 12; // Minimum speed to avoid false bumps while standing or walking

  // Tracks current telemetry coordinates from useStore
  private currentLocation: { latitude: number; longitude: number; speedKmh: number } = {
    latitude: 16.552,
    longitude: 81.528,
    speedKmh: 30,
  };

  public updateLocation(lat: number, lon: number, speedKmh: number = 0) {
    this.currentLocation = { latitude: lat, longitude: lon, speedKmh };
  }

  public subscribe(listener: BumpListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public async requestPermissionAndStart(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    // Check if permission is needed (iOS Safari 13+)
    const DeviceOrientationAny = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceOrientationAny?.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationAny.requestPermission();
        if (permission !== 'granted') return false;
      } catch {
        return false;
      }
    }

    if ('DeviceMotionEvent' in window && !this.isListening) {
      window.addEventListener('devicemotion', this.handleMotion, { passive: true });
      this.isListening = true;
      return true;
    }

    return true;
  }

  public stop() {
    if (typeof window !== 'undefined' && this.isListening) {
      window.removeEventListener('devicemotion', this.handleMotion);
      this.isListening = false;
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  }

  private handleMotion = (event: DeviceMotionEvent) => {
    const now = Date.now();
    if (now - this.lastTriggerTime < this.debounceMs) return;

    // Only detect bumps if vehicle is moving at or above threshold speed
    if (this.currentLocation.speedKmh < this.speedGatingKmh) return;

    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc || acc.z === null) return;

    const zMagnitude = Math.abs(acc.z);
    if (zMagnitude >= this.thresholdZ) {
      this.lastTriggerTime = now;

      // Estimate severity score 60-95 based on shock force
      const extraG = Math.max(0, zMagnitude - 9.8);
      const severityEstimate = Math.min(98, Math.round(55 + extraG * 4.5));

      const shock: BumpShockEvent = {
        id: `shock-${now}`,
        timestamp: now,
        latitude: this.currentLocation.latitude,
        longitude: this.currentLocation.longitude,
        speedKmh: this.currentLocation.speedKmh,
        peakAccelerationZ: Math.round(zMagnitude * 10) / 10,
        severityEstimate,
      };

      this.notifyListeners(shock);
    }
  };

  // Test helper: manually simulate a road bump impact
  public simulateBumpShock(customSeverity = 85) {
    const now = Date.now();
    const shock: BumpShockEvent = {
      id: `sim-shock-${now}`,
      timestamp: now,
      latitude: this.currentLocation.latitude,
      longitude: this.currentLocation.longitude,
      speedKmh: Math.max(25, this.currentLocation.speedKmh),
      peakAccelerationZ: 21.4,
      severityEstimate: customSeverity,
    };
    this.notifyListeners(shock);
  }

  private notifyListeners(shock: BumpShockEvent) {
    for (const listener of this.listeners) {
      try {
        listener(shock);
      } catch (err) {
        console.error('Error in bump listener:', err);
      }
    }
  }
}

export const sensorService = new SensorService();

