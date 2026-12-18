import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { AIService } from '../services/aiService';
import {
  X,
  Camera,
  Upload,
  Sparkles,
  MapPin,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  Navigation,
  RefreshCw,
} from 'lucide-react';

import deepPotholeImg from '../assets/images/deep_pothole_road.jpg';
import openManholeImg from '../assets/images/open_manhole.jpg';
import roadPotholesImg from '../assets/images/road_potholes.jpg';

const QUICK_PRESETS = [
  { label: '🕳️ Deep Crater Pothole', url: deepPotholeImg, category: 'Pothole', title: 'Severe Road Crater' },
  { label: '⚠️ Open Manhole Cover', url: openManholeImg, category: 'Open Manhole', title: 'Exposed Deep Manhole' },
  { label: '🌊 Flooded Road Dip', url: roadPotholesImg, category: 'Pothole', title: 'Waterlogged Pothole Cluster' },
];

type ReportLocationSource = 'live' | 'last-known' | 'demo' | 'simulation' | 'manual';

export const SnapHazardModal: React.FC = () => {
  const {
    isReportingModalOpen,
    setIsReportingModalOpen,
    userLocation,
    locationStatus,
    hasLiveLocation,
    isSimulatingDrive,
    pinNewHazard,
    issues,
    showToast,
  } = useStore();

  const [selectedImage, setSelectedImage] = useState<string>('');
  const [isNoPhotoReport, setIsNoPhotoReport] = useState(false);
  const [noPhotoReason, setNoPhotoReason] = useState('');
  const [category, setCategory] = useState<string>('Pothole');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [severity, setSeverity] = useState<number>(75);
  const [latitude, setLatitude] = useState<number>(userLocation.latitude);
  const [longitude, setLongitude] = useState<number>(userLocation.longitude);
  const [reportLocationSource, setReportLocationSource] = useState<ReportLocationSource>('demo');
  const [address, setAddress] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live Camera state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  // Stop camera tracks when modal closes or unmounts
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    const justOpened = isReportingModalOpen && !wasOpenRef.current;
    wasOpenRef.current = isReportingModalOpen;
    if (!justOpened) return;

    setLatitude(userLocation.latitude);
    setLongitude(userLocation.longitude);
    const initialSource = locationStatus === 'live'
      ? 'live'
      : locationStatus === 'simulation'
      ? 'simulation'
      : hasLiveLocation
      ? 'last-known'
      : 'demo';
    setReportLocationSource(initialSource);

    if (isSimulatingDrive) {
      setSelectedImage(QUICK_PRESETS[0].url);
      setTitle('Severe Road Crater (Simulation)');
      setDescription('Test drive simulated hazard.');
      setAddress('Simulation Corridor · Bhimavaram');
    } else {
      setSelectedImage('');
      setIsNoPhotoReport(false);
      setTitle('');
      setDescription('');
      setAddress(locationStatus === 'live'
        ? `GPS: ${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}`
        : hasLiveLocation
        ? 'Last known GPS location · verify before submitting'
        : '');
    }
  }, [isReportingModalOpen, userLocation.latitude, userLocation.longitude, locationStatus, hasLiveLocation, isSimulatingDrive]);

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setIsCameraActive(true);
      } else {
        showToast('Camera access is not supported on this device/browser.');
      }
    } catch (err) {
      showToast('Could not access device camera. Please upload an image.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setSelectedImage(dataUrl);
      stopCamera();
      runAIAnalysis(dataUrl);
      showToast('📸 Photo captured! AI analyzing pothole depth...');
    }
  };

  if (!isReportingModalOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      stopCamera();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setSelectedImage(reader.result);
          runAIAnalysis(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const runAIAnalysis = async (img: string) => {
    setIsAnalyzing(true);
    try {
      const res = await AIService.analyzeIssue(img, description, latitude, longitude, issues);
      if (res) {
        setCategory(res.category || (res.suggestedTitle.toLowerCase().includes('manhole') ? 'Open Manhole' : 'Pothole'));
        setTitle(res.suggestedTitle || 'Detected Road Hazard');
        setSeverity(res.severityScore || 85);
      }
    } catch {
      // Fallback
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectPreset = (preset: typeof QUICK_PRESETS[0]) => {
    stopCamera();
    setSelectedImage(preset.url);
    setCategory(preset.category);
    setTitle(preset.title);
    setSeverity(preset.category === 'Open Manhole' ? 95 : 85);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSimulatingDrive) {
      if (!selectedImage && !isNoPhotoReport) {
        showToast('📸 Take a photo, upload an image, or check Report without photo.');
        return;
      }
      if (reportLocationSource === 'demo') {
        showToast('📍 Live GPS or confirmed coordinates required. Click "Use My Live GPS".');
        return;
      }
      if (!title.trim() || !description.trim()) {
        showToast('Please enter a hazard title and description.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const finalImage = selectedImage || '';
      const finalDesc = isNoPhotoReport && noPhotoReason
        ? `${description} (Reported without photo: ${noPhotoReason})`
        : description;

      await pinNewHazard({
        category,
        title: title.trim() || 'Reported Road Defect',
        description: finalDesc.trim() || 'Hazard reported by commuter.',
        image: finalImage,
        severity,
        priority: severity >= 85 ? 'Critical' : 'High',
        latitude,
        longitude,
        address: address.trim() || `GPS: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        damageLevel: severity >= 85 ? 'Severe' : 'Danger',
        damageColor: severity >= 85 ? 'red' : 'orange',
      });
      stopCamera();
    } catch (err) {
      showToast('Could not pin hazard. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const useCurrentGps = () => {
    if (!navigator.geolocation) {
      showToast('GPS is not available in this browser. Enter the location manually.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setReportLocationSource('live');
        setAddress(`GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        showToast('📍 Updated to live GPS coordinates!');
      },
      (error) => {
        showToast(error.code === 1
          ? 'Location permission is off. Enter the hazard location manually.'
          : 'Could not get GPS. Enter the hazard location manually.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-labelledby="report-hazard-title" className="relative w-full max-w-lg bg-slate-900 text-white rounded-3xl border-2 border-slate-700 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 to-slate-800 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FFD200] text-slate-950 flex items-center justify-center font-extrabold shadow-md">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 id="report-hazard-title" className="text-base sm:text-lg font-black tracking-tight text-white">
                Snap & Pin Road Hazard
              </h2>
              <p className="text-xs text-slate-400">
                Warn other drivers and bikers in real-time
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close hazard report"
            onClick={() => {
              stopCamera();
              setIsReportingModalOpen(false);
            }}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handlePinSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Photo Preview & Live Camera Viewfinder */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                1. Hazard Photo
              </label>
              <div className="flex items-center gap-2">
                {!isCameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-[#FFD200] text-[11px] font-bold border border-amber-400/30 flex items-center gap-1 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Open Live Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-700 transition-colors"
                  >
                    <span>Cancel Camera</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative w-full h-52 rounded-2xl overflow-hidden border-2 border-slate-700 bg-slate-950 group">
              {isCameraActive ? (
                <div className="relative w-full h-full bg-black flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Targeting crosshair reticle */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-32 h-32 rounded-2xl border-2 border-[#FFD200]/80 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-[#FFD200]" />
                    </div>
                  </div>

                  {/* Shutter Button */}
                  <div className="absolute bottom-3 inset-x-0 flex justify-center">
                    <button
                      type="button"
                      onClick={captureCameraFrame}
                      className="px-5 py-2.5 rounded-full bg-[#FFD200] hover:bg-[#ffc200] active:scale-95 text-slate-950 font-black text-xs shadow-2xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>CAPTURE PHOTO</span>
                    </button>
                  </div>
                </div>
              ) : selectedImage ? (
                <>
                  <img
                    src={selectedImage}
                    alt="Hazard Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-[#FFD200] text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Change Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg border border-slate-700"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-400" />
                      <span>Retake with Camera</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-900/50">
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                    <Camera className="w-6 h-6 text-amber-400" />
                  </div>
                  <p className="text-xs font-bold text-white mb-1">Real Photo Evidence Required</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mb-3">
                    Snap an actual picture of the road crater or upload from your device to alert drivers.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl bg-[#FFD200] hover:bg-[#ffc200] text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition-all"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Open Camera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 border border-slate-700"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File</span>
                    </button>
                  </div>
                </div>
              )}

              {isAnalyzing && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Analyzing Pothole Depth & Hazard...
                  </span>
                </div>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />

            {/* No photo reporting exception */}
            {!selectedImage && !isCameraActive && (
              <div className="mt-2.5 p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNoPhotoReport}
                    onChange={(e) => setIsNoPhotoReport(e.target.checked)}
                    className="mt-0.5 rounded border-slate-600 text-amber-400 focus:ring-amber-400"
                  />
                  <div className="text-[11px] leading-tight">
                    <span className="font-bold text-white">Report without photo</span>
                    <span className="block text-slate-400 mt-0.5">
                      Check this only if you cannot safely photograph the road while riding/driving. A detailed description is mandatory.
                    </span>
                  </div>
                </label>
                {isNoPhotoReport && (
                  <input
                    type="text"
                    value={noPhotoReason}
                    onChange={(e) => setNoPhotoReason(e.target.value)}
                    placeholder="Reason (e.g., Heavy highway traffic, driving solo)"
                    className="mt-2 w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500"
                  />
                )}
              </div>
            )}

            {/* Quick Test Presets: STRICTLY ISOLATED TO SIMULATION MODE */}
            {isSimulatingDrive && (
              <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none bg-amber-400/10 p-2 rounded-xl border border-amber-400/20">
                <span className="text-[10px] font-black text-amber-300 uppercase tracking-wider shrink-0">Sim Presets:</span>
                {QUICK_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all ${
                      selectedImage === p.url && !isCameraActive
                        ? 'bg-[#FFD200] text-slate-950 border-[#FFD200]'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Hazard Type Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              2. Hazard Category
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setCategory('Pothole');
                  setTitle('Severe Deep Pothole');
                  setSeverity(85);
                }}
                className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                  category === 'Pothole'
                    ? 'bg-amber-400/20 border-amber-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                }`}
              >
                <AlertTriangle className={`w-6 h-6 ${category === 'Pothole' ? 'text-amber-400' : 'text-slate-400'}`} />
                <div>
                  <div className="text-xs font-black">🕳️ POTHOLE</div>
                  <div className="text-[10px] text-slate-400">Road crater, tire damage</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory('Open Manhole');
                  setTitle('Exposed Open Manhole Cover');
                  setSeverity(95);
                }}
                className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                  category === 'Open Manhole'
                    ? 'bg-red-500/20 border-red-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                }`}
              >
                <ShieldAlert className={`w-6 h-6 ${category === 'Open Manhole' ? 'text-red-500' : 'text-slate-400'}`} />
                <div>
                  <div className="text-xs font-black">⚠️ OPEN MANHOLE</div>
                  <div className="text-[10px] text-slate-400">Missing cover, fatal drop</div>
                </div>
              </button>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Hazard Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-bold focus:outline-none focus:border-amber-400"
                placeholder="e.g., Deep 8-inch Crater near 5th St"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Location Coordinates
                </label>
                <button
                  type="button"
                  onClick={useCurrentGps}
                  className="text-[11px] font-bold text-amber-400 hover:underline flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Use My Live GPS</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => {
                    setLatitude(parseFloat(e.target.value) || 0);
                    setReportLocationSource('manual');
                    setAddress('Manually entered location');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono"
                  placeholder="Latitude"
                />
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => {
                    setLongitude(parseFloat(e.target.value) || 0);
                    setReportLocationSource('manual');
                    setAddress('Manually entered location');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono"
                  placeholder="Longitude"
                />
              </div>
              <label className="block mt-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Street or nearby landmark (optional)
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-medium normal-case tracking-normal"
                  placeholder="Street, intersection, or landmark"
                />
              </label>
              <p className={`mt-2 text-[11px] leading-relaxed ${
                reportLocationSource === 'live' ? 'text-emerald-300' : 'text-amber-300'
              }`} role="status" aria-live="polite">
                {reportLocationSource === 'live'
                  ? 'Using live GPS. Check that the coordinates match the hazard.'
                  : reportLocationSource === 'simulation'
                  ? 'Test drive coordinates are shown. Update the location before reporting a real hazard.'
                  : reportLocationSource === 'last-known'
                  ? 'Showing your last known GPS location. Confirm or update it before reporting.'
                  : reportLocationSource === 'manual'
                  ? 'Using manually entered coordinates. Check that they identify the hazard location.'
                  : 'Showing a Bhimavaram demo location. Update the coordinates or use GPS before reporting.'}
              </p>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 px-6 rounded-2xl bg-[#FFD200] hover:bg-[#ffc200] text-slate-950 font-black text-sm tracking-tight shadow-xl shadow-amber-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>SAVING REPORT...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 text-slate-950" />
                  <span>PIN HAZARD REPORT</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-center text-slate-400 mt-2">
              Broadcasting instantly to all drivers within 5 km radar range.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
