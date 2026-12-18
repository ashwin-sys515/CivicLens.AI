import React, { useState, useRef, useEffect } from 'react';
import { Issue, User, AIAnalysisResult, ImageAuthenticityResult } from '../types';
import { AIService } from '../services/aiService';
import { InteractiveMap } from '../components/InteractiveMap';
import { StatusChip } from '../components/StatusChip';
import { useStore } from '../store/useStore';
import deepPotholeImg from '../assets/images/deep_pothole_road.jpg';
import roadPotholesImg from '../assets/images/road_potholes.jpg';
import brokenStreetlightImg from '../assets/images/broken_street_light.jpg';
import openManholeImg from '../assets/images/open_manhole.jpg';
import overflowingGarbageImg from '../assets/images/overflowing_garbage.jpg';
import streetWaterloggingImg from '../assets/images/street_waterlogging.jpg';
import {
  Upload,
  Camera,
  MapPin,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Layers,
  ShieldAlert,
  Loader2,
  RefreshCw,
  Clock3,
  Mail,
} from 'lucide-react';

const PRESET_PHOTOS = [
  {
    label: 'Deep Crater',
    url: deepPotholeImg,
    category: 'Pothole',
    desc: 'Severe deep asphalt crater with exposed rubble in traffic lane',
  },
  {
    label: 'Road Potholes',
    url: roadPotholesImg,
    category: 'Damaged Road & Sidewalk',
    desc: 'Multiple water-filled potholes and buckled road surface',
  },
  {
    label: 'Broken Streetlight',
    url: brokenStreetlightImg,
    category: 'Broken Streetlight',
    desc: 'Bent municipal street lamp with cracked luminaire & exposed wiring',
  },
  {
    label: 'Open Manhole',
    url: openManholeImg,
    category: 'Drainage Problem',
    desc: 'Displaced storm drain cover exposing open sewer shaft & ladder',
  },
  {
    label: 'Overflowing Waste',
    url: overflowingGarbageImg,
    category: 'Garbage & Waste',
    desc: 'Overflowing municipal dumpster spilling bags onto sidewalk',
  },
  {
    label: 'Street Flood',
    url: streetWaterloggingImg,
    category: 'Waterlogging & Flooding',
    desc: 'Severe stagnant storm flood under railway underpass blocking traffic',
  },
];

export const ReportIssuePage: React.FC = () => {
  const {
    currentUser,
    issues,
    setCurrentTab,
    isAnalyzing,
    aiAnalysisResult,
    aiAuthenticityResult,
    analyzeIssueReport,
    submitIssueReport,
  } = useStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Image
  const [selectedImage, setSelectedImage] = useState<string>(PRESET_PHOTOS[0].url);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Step 2: Location
  const [latitude, setLatitude] = useState(28.6139);
  const [longitude, setLongitude] = useState(77.209);
  const [address, setAddress] = useState('New Delhi, India');
  const [ward, setWard] = useState('Ward 4 (Downtown Core)');
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  // Step 3: Description
  const [description, setDescription] = useState('');

  // Step 4: AI Analysis
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emergencySeconds, setEmergencySeconds] = useState(0);
  const [emergencyEmailComposed, setEmergencyEmailComposed] = useState(false);

  useEffect(() => {
    if (!aiAnalysisResult?.emergencyRequired) {
      setEmergencySeconds(0);
      setEmergencyEmailComposed(false);
      return;
    }

    setEmergencySeconds(aiAnalysisResult.emergencyDeadlineSeconds);
    setEmergencyEmailComposed(false);
    const timer = window.setInterval(() => {
      setEmergencySeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          setEmergencyEmailComposed(true);
          window.location.href = AIService.composeEmergencyEmail(
            aiAnalysisResult,
            address,
            ward,
            currentUser.name
          );
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [aiAnalysisResult, address, ward, currentUser.name]);

  // Handle local image file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setSelectedImage(uploadEvent.target.result as string);
          setDescription('');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const stopCamera = () => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    setIsCameraOpen(false);
  };

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setIsCameraOpen(true);
      requestAnimationFrame(() => {
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError('Camera permission was denied or the camera is unavailable. You can choose an image file instead.');
    }
  };

  const captureCameraImage = () => {
    const video = cameraVideoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    setSelectedImage(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
  };

  useEffect(() => () => stopCamera(), []);

  // Auto-detect GPS simulation
  const handleAutoDetectGPS = () => {
    setIsDetectingGps(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude);
          setLongitude(pos.coords.longitude);
          setAddress(`Near ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}, Ward 4`);
          setIsDetectingGps(false);
        },
        () => {
          setLatitude(37.7780);
          setLongitude(-122.4190);
          setAddress('350 Market Street, Ward 4');
          setIsDetectingGps(false);
        },
        { timeout: 4000 }
      );
    } else {
      setLatitude(37.7780);
      setLongitude(-122.4190);
      setAddress('350 Market Street, Ward 4');
      setIsDetectingGps(false);
    }
  };

  // Run AI when advancing from step 3 to step 4
  const triggerAIAnalysis = async () => {
    setStep(4);
    await analyzeIssueReport(selectedImage, description, latitude, longitude);
  };

  // Submit new report or join duplicate
  const handleFinalSubmit = async (asDuplicateJoin = false) => {
    setIsSubmitting(true);
    await submitIssueReport({
      description,
      latitude,
      longitude,
      address,
      ward,
      selectedImage,
    }, asDuplicateJoin);
    setIsSubmitting(false);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 px-4 sm:px-6 font-sans">
      {/* Top Flow Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Report Civic Infrastructure Issue
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Step {step} of 4: {step === 1 ? 'Upload Photo' : step === 2 ? 'GPS Location' : step === 3 ? 'Description' : 'AI Inspection & Duplicate Check'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCurrentTab('home')}
          className="text-xs font-semibold text-slate-400 hover:text-slate-700 px-3 py-1.5 rounded-[12px] hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>

      {/* Stepper Indicator */}
      <div className="mb-8 grid grid-cols-4 gap-2">
        {[
          { num: 1, label: 'Photo' },
          { num: 2, label: 'Location' },
          { num: 3, label: 'Details' },
          { num: 4, label: 'AI Preview' },
        ].map((s) => (
          <div key={s.num} className="flex flex-col gap-1.5">
            <div
              className={`h-1.5 rounded-full transition-all ${
                s.num <= step ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            />
            <span
              className={`text-[11px] font-semibold ${
                s.num === step ? 'text-blue-600' : s.num < step ? 'text-slate-800' : 'text-slate-400'
              }`}
            >
              {s.num}. {s.label}
            </span>
          </div>
        ))}
      </div>

      {/* Step Container Card */}
      <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-100 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)]">
        {/* STEP 1: UPLOAD PHOTO */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                1. Upload Defect Photo
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Take a clear photo or select a sample image showing the infrastructure defect.
              </p>
            </div>

            {/* Drag & Drop / Preview Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="group relative border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-[20px] p-6 text-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/30 transition-all flex flex-col items-center justify-center min-h-[260px]"
            >
              {selectedImage ? (
                <div className="relative w-full max-w-md aspect-[16/10] rounded-[18px] overflow-hidden shadow-md">
                  <img
                    src={selectedImage}
                    alt="Selected preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-2">
                    <RefreshCw className="w-4 h-4" />
                    <span>Click to change photo</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-600 mx-auto flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      Click to upload or drag &amp; drop
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      JPG, PNG and WebP up to 10MB
                    </p>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={openCamera}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>Use camera</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-[14px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors border border-slate-200"
              >
                <Upload className="w-4 h-4" />
                <span>Choose from files</span>
              </button>
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            {isCameraOpen && (
              <div className="rounded-[18px] bg-slate-950 p-3 space-y-3">
                <video
                  ref={cameraVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full max-h-[360px] rounded-[14px] object-cover bg-black"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2 rounded-[12px] bg-slate-700 text-white text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={captureCameraImage}
                    className="px-4 py-2 rounded-[12px] bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capture photo
                  </button>
                </div>
              </div>
            )}

            {cameraError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-[12px] px-3 py-2">
                {cameraError}
              </p>
            )}

            {/* Sample Preset Photos for Instant Demo */}
            <div>
              <span className="text-xs font-bold text-slate-600 block mb-2">
                Or select a sample civic defect for demo:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {PRESET_PHOTOS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSelectedImage(preset.url);
                      setDescription(preset.desc);
                    }}
                    className={`p-2 rounded-[14px] text-left border transition-all ${
                      selectedImage === preset.url
                        ? 'bg-blue-50 border-blue-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="aspect-square rounded-[10px] overflow-hidden mb-1.5 bg-slate-200">
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 line-clamp-1">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-3 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <span>Continue to Location</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: LOCATION PICKER */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  2. Pick GPS Location
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click on the interactive map to place the issue pin or use auto-detect.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAutoDetectGPS}
                disabled={isDetectingGps}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 transition-colors"
              >
                <MapPin className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-bounce' : ''}`} />
                <span>{isDetectingGps ? 'Detecting GPS...' : 'Auto Detect My GPS'}</span>
              </button>
            </div>

            {/* Interactive Map in Picker Mode */}
            <div className="rounded-[20px] overflow-hidden border border-slate-200 shadow-sm">
              <InteractiveMap
                isPickerMode
                pickerLat={latitude}
                pickerLng={longitude}
                onPickLocation={(lat, lng, addr) => {
                  setLatitude(lat);
                  setLongitude(lng);
                  if (addr) setAddress(addr);
                }}
                height="h-80"
              />
            </div>

            {/* Editable Address Field */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Street Address / Landmark (Editable)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[16px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Municipal Ward / Jurisdiction
                </label>
                <input
                  type="text"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[16px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  required
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-[14px] text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-3 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <span>Continue to Description</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: DESCRIPTION */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                3. Describe the Infrastructure Defect
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Our AI model reads this description to cross-reference existing municipal tickets.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Description &amp; Impact on Neighborhood
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={400}
                placeholder="Describe the issue clearly (e.g. depth, hazards, when it started, pedestrian or vehicle impact)..."
                className="w-full px-4 py-3 rounded-[16px] bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 leading-relaxed"
                required
              />
              <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1 px-1">
                <span>Be specific about street intersections or severity.</span>
                <span>{description.length} / 400 characters</span>
              </div>
            </div>

            {/* Quick summary before AI scan */}
            <div className="p-4 bg-slate-50 rounded-[18px] border border-slate-200/70 flex items-center gap-4 text-xs">
              <div className="w-14 h-14 rounded-[12px] overflow-hidden bg-slate-200 shrink-0">
                <img
                  src={selectedImage}
                  alt="Defect"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 truncate">{address}</p>
                <p className="text-slate-500 text-[11px] truncate">{ward}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-[14px] text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={triggerAIAnalysis}
                className="px-6 py-3 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Run AI Analysis &amp; Scan</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: AI PREVIEW & DUPLICATE DETECTION */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Vision &amp; Geospatial Intelligence</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                AI Analysis &amp; Duplicate Check
              </h2>
            </div>

            {isAnalyzing ? (
              <div className="py-16 text-center space-y-4">
                <div className="relative w-16 h-16 mx-auto">
                  <div className="w-16 h-16 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
                  <Sparkles className="w-6 h-6 text-blue-600 absolute inset-0 m-auto animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Analyzing Infrastructure Defect...
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Classifying severity index, calculating optical depth, and scanning 800m neighborhood GIS cluster for duplicate reports.
                  </p>
                </div>
              </div>
            ) : aiAuthenticityResult?.isLikelySynthetic ? (
              <div className="space-y-5">
                <div className="bg-rose-50 border-2 border-rose-300 rounded-[20px] p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-rose-950">
                        Image authenticity review required
                      </h3>
                      <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                        The AI screening found signals that this image may be synthetic, edited, or too unclear to verify. A complaint cannot be published until you provide a clearer original photo.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-white border border-rose-200 text-[11px] font-bold text-rose-800">
                      {aiAuthenticityResult.label}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-rose-200 text-[11px] font-bold text-rose-800">
                      {aiAuthenticityResult.confidence}% screening confidence
                    </span>
                  </div>
                  <ul className="mt-4 space-y-1.5 text-xs text-rose-900">
                    {aiAuthenticityResult.signals.map((signal) => (
                      <li key={signal} className="flex items-start gap-2">
                        <span className="mt-1 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        <span>{signal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-[11px] text-slate-500">Use an unedited, well-lit photo taken at the location.</span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    Replace Image
                  </button>
                </div>
              </div>
            ) : aiAnalysisResult ? (
              <div className="space-y-6">
                <div className="bg-emerald-50 border border-emerald-200 rounded-[18px] p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="text-xs text-emerald-900">
                    <strong>Image authenticity screen passed:</strong> {aiAuthenticityResult?.label} with {aiAuthenticityResult?.confidence}% confidence. This is an automated screening signal, not a forensic guarantee.
                  </div>
                </div>
                <div className={`rounded-[20px] border-2 p-5 ${
                  aiAnalysisResult.damageColor === 'red'
                    ? 'bg-rose-50 border-rose-300'
                    : aiAnalysisResult.damageColor === 'orange'
                    ? 'bg-orange-50 border-orange-300'
                    : aiAnalysisResult.damageColor === 'yellow'
                    ? 'bg-yellow-50 border-yellow-300'
                    : 'bg-emerald-50 border-emerald-300'
                }`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block">
                        Road damage and danger level
                      </span>
                      <h3 className="text-lg font-black text-slate-900 mt-0.5">
                        {aiAnalysisResult.damageColor === 'green' ? 'GREEN - LOW' : aiAnalysisResult.damageColor === 'yellow' ? 'YELLOW - MEDIUM' : aiAnalysisResult.damageColor === 'orange' ? 'ORANGE - DANGER' : 'RED - SEVERE'}
                      </h3>
                    </div>
                    <span className="text-2xl font-black text-slate-900">{aiAnalysisResult.severityScore}/100</span>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-white/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${aiAnalysisResult.damageColor === 'red' ? 'bg-rose-600' : aiAnalysisResult.damageColor === 'orange' ? 'bg-orange-500' : aiAnalysisResult.damageColor === 'yellow' ? 'bg-yellow-500' : 'bg-emerald-500'}`}
                      style={{ width: `${aiAnalysisResult.severityScore}%` }}
                    />
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-slate-700">
                    {aiAnalysisResult.damageSignals.map((signal) => (
                      <p key={signal}>• {signal}</p>
                    ))}
                  </div>
                </div>
                {aiAnalysisResult.emergencyRequired && (
                  <div className="bg-rose-950 text-white rounded-[20px] p-5 border border-rose-800 shadow-lg">
                    <div className="flex items-start gap-3">
                      <Clock3 className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-extrabold">Emergency response deadline</h3>
                          <span className="text-2xl font-black tabular-nums">
                            {Math.floor(emergencySeconds / 60).toString().padStart(2, '0')}:{(emergencySeconds % 60).toString().padStart(2, '0')}
                          </span>
                        </div>
                        <p className="text-xs text-rose-200 mt-1 leading-relaxed">
                          Severe hazards should be secured, resolved, and citizen-verified immediately. When this timer expires, an emergency email draft will open automatically.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEmergencyEmailComposed(true);
                            window.location.href = AIService.composeEmergencyEmail(aiAnalysisResult, address, ward, currentUser.name);
                          }}
                          className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-[12px] bg-white text-rose-900 text-xs font-bold hover:bg-rose-100"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {emergencyEmailComposed ? 'Emergency Draft Opened' : 'Compose Emergency Email Now'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {/* AI Scorecard */}
                <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-[20px] p-6 shadow-xl border border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                    <div>
                      <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider block">
                        Detected Classification
                      </span>
                      <h3 className="text-xl font-black text-white mt-0.5">
                        {aiAnalysisResult.category}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">
                          AI Confidence
                        </span>
                        <span className="text-base font-extrabold text-emerald-400">
                          {aiAnalysisResult.confidence}%
                        </span>
                      </div>
                      <div className="text-right pl-3 border-l border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">
                          Severity Index
                        </span>
                        <span className="text-base font-extrabold text-rose-400">
                          {aiAnalysisResult.severityScore} / 100
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="py-4 space-y-2">
                    <div className="text-xs">
                      <span className="text-slate-400 font-medium">Suggested Title: </span>
                      <strong className="text-slate-100">{aiAnalysisResult.suggestedTitle}</strong>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {aiAnalysisResult.detectedIssues.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] border border-slate-700"
                        >
                          ✓ {tag}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 text-xs text-slate-400">
                      <strong className="text-blue-300">Recommended Dispatch: </strong>
                      {aiAnalysisResult.recommendedAction}
                    </div>
                  </div>
                </div>

                {/* DUPLICATE DETECTION ALERT (If duplicate found) */}
                {aiAnalysisResult.duplicateMatch ? (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-[20px] p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Copy className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-extrabold text-amber-950">
                            Duplicate Match Detected ({aiAnalysisResult.duplicateMatch.similarityScore}% Match)
                          </h4>
                          <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                            {aiAnalysisResult.duplicateMatch.distanceMeters}m away
                          </span>
                        </div>
                        <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                          This issue already exists nearby in our community ledger:
                        </p>
                        <p className="text-xs font-bold text-slate-900 mt-1 bg-white/80 p-2.5 rounded-[12px] border border-amber-200">
                          &ldquo;{aiAnalysisResult.duplicateMatch.issueTitle}&rdquo;
                        </p>
                        <p className="text-xs text-amber-900 font-medium mt-2">
                          Join the community report instead of creating a new complaint to boost its priority for municipal workers.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-amber-200">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleFinalSubmit(true)}
                        className="flex-1 py-3 px-4 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all"
                      >
                        <Copy className="w-4 h-4" />
                        <span>Join Existing Issue (+1 Community Priority)</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleFinalSubmit(false)}
                        className="py-3 px-4 rounded-[14px] bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 transition-all"
                      >
                        <span>Create Anyway as Separate Defect</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* No Duplicate Found: Clean Submit */
                  <div className="bg-emerald-50 border border-emerald-200 rounded-[18px] p-4 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="text-xs text-emerald-900">
                      <strong>Unique Issue:</strong> No duplicates found within 800m. This issue will be registered as a primary municipal ticket with Cluster ID.
                    </div>
                  </div>
                )}

                {/* Final Submit Actions if no duplicate match */}
                {!aiAnalysisResult.duplicateMatch && (
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-4 py-2.5 rounded-[14px] text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Edit Details</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleFinalSubmit(false)}
                      className="px-8 py-3.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-500/25 flex items-center gap-2 transition-all"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Publishing to Civic Ledger...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Publish Verified Issue</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
