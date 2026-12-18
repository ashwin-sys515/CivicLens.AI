import {
  AIAnalysisResult,
  DamageColor,
  DamageLevel,
  ImageAuthenticityResult,
  Issue,
  IssuePriority,
  RepairVerificationResult,
} from '../types';
import { auth } from '../firebase';

const SEVERE_ALERT_DEADLINE_SECONDS = 48 * 60 * 60;

// Distance calculation between 2 coordinates in meters
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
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

export const AIService = {
  async requestGeminiAnalysis(
    imageSource: string,
    description: string
  ): Promise<{
    is_real_photo: boolean;
    deepfake_probability: number;
    is_road_damage: boolean;
    category: string;
    suggested_title: string;
    damage_level: DamageLevel;
    damage_color: DamageColor;
    damage_score: number;
    confidence: number;
    detected_issues: string[];
    damage_signals: string[];
    recommended_action: string;
  } | null> {
    try {
      const imageResponse = await fetch(imageSource);
      const imageBlob = await imageResponse.blob();
      const imageData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not prepare image for Gemini.'));
        reader.readAsDataURL(imageBlob);
      });
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) return null;
      const response = await fetch('/api/analyze-issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + idToken,
        },
        body: JSON.stringify({ image: imageData, description }),
      });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  },

  async verifyRoadRepair(
    originalImageSource: string,
    repairImageSource: string
  ): Promise<RepairVerificationResult> {
    try {
      const toBase64 = async (src: string) => {
        const res = await fetch(src);
        const blob = await res.blob();
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed reading image'));
          reader.readAsDataURL(blob);
        });
      };

      const [originalData, repairData] = await Promise.all([
        toBase64(originalImageSource),
        toBase64(repairImageSource),
      ]);

      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('Not authenticated');

      const response = await fetch('/api/verify-repair', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + idToken,
        },
        body: JSON.stringify({
          originalImage: originalData,
          repairImage: repairData,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Verification request failed');
      }
      return (await response.json()) as RepairVerificationResult;
    } catch (err: unknown) {
      // Fail Closed: NEVER return synthetic positive verification on failure!
      const errorMsg = err instanceof Error ? err.message : 'AI verification failed or service is unavailable.';
      return {
        isSameLocation: false,
        isRepaired: false,
        confidenceScore: 0,
        repairQuality: 'Unresolved',
        explanation: `Verification incomplete: ${errorMsg}`,
      };
    }
  },

  composeEmergencyEmail(
    result: AIAnalysisResult,
    address: string,
    ward: string,
    reporterName: string
  ): string {
    const subject = `[URGENT] Severe civic hazard notification - ${address}`;
    const body = [
      'CIVIC INFRASTRUCTURE SAFETY NOTICE (CivicLens Pilot)',
      'NOTE: This is a citizen-generated alert draft. Confirm contacts with local municipal body before dispatch.',
      '',
      `Reported by: ${reporterName}`,
      `Location: ${address}`,
      `Jurisdiction: ${ward}`,
      `Damage level: ${result.damageLevel} (${result.severityScore}/100)`,
      `Detected category: ${result.category}`,
      '',
      `Recommended action: ${result.recommendedAction}`,
      `Evidence signals: ${result.damageSignals.join('; ')}`,
      '',
      'Automated CivicLens triage. Coordinate inspection with authorized engineering staff.',
    ].join('\n');
    const recipients = 'reports@civiclens.local';
    return `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  async analyzeSurfaceEvidence(imageSource: string): Promise<{ score: number; signals: string[] }> {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('The image could not be analyzed.'));
      image.src = imageSource;
    });

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('The image could not be analyzed.');
    context.drawImage(image, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size).data;
    let localContrast = 0;
    let darkIrregularPatches = 0;
    let sampleCount = 0;

    for (let y = 16; y < size; y += 4) {
      for (let x = 8; x < size; x += 4) {
        const index = (y * size + x) * 4;
        const rightIndex = (y * size + Math.min(x + 4, size - 1)) * 4;
        const belowIndex = (Math.min(y + 4, size - 1) * size + x) * 4;
        const luminance = (pixels[index] + pixels[index + 1] + pixels[index + 2]) / 3;
        const rightLuminance = (pixels[rightIndex] + pixels[rightIndex + 1] + pixels[rightIndex + 2]) / 3;
        const belowLuminance = (pixels[belowIndex] + pixels[belowIndex + 1] + pixels[belowIndex + 2]) / 3;
        localContrast += Math.abs(luminance - rightLuminance) + Math.abs(luminance - belowLuminance);
        if (luminance < 55 && Math.abs(luminance - rightLuminance) > 18) darkIrregularPatches += 1;
        sampleCount += 1;
      }
    }

    const contrast = localContrast / sampleCount;
    const patchRatio = darkIrregularPatches / sampleCount;
    const score = Math.min(100, Math.round(Math.max(0, (contrast - 20) * 1.25 + patchRatio * 90)));
    const signals: string[] = [];
    if (score < 25) signals.push('Road surface appears visually continuous with no strong damage pattern.');
    if (score >= 25) signals.push('Uneven local contrast suggests cracks, broken aggregate, or a surface depression.');
    if (patchRatio > 0.12) signals.push('Dark irregular patches may indicate holes, exposed sub-base, or standing water.');
    if (contrast > 55) signals.push('High edge variation indicates a disrupted or hazardous surface.');
    return { score, signals };
  },

  async analyzeImageAuthenticity(imageSource: string): Promise<ImageAuthenticityResult> {
    const image = new Image();
    image.crossOrigin = 'anonymous';

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('The image could not be decoded for authenticity screening.'));
      image.src = imageSource;
    });

    const canvas = document.createElement('canvas');
    const sampleSize = 96;
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context || image.naturalWidth === 0 || image.naturalHeight === 0) {
      throw new Error('The image could not be inspected.');
    }

    context.drawImage(image, 0, 0, sampleSize, sampleSize);
    const pixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
    let luminanceTotal = 0;
    let luminanceSquaredTotal = 0;
    let transparentPixels = 0;
    let edgeChanges = 0;
    let samples = 0;

    for (let y = 0; y < sampleSize; y += 2) {
      for (let x = 0; x < sampleSize; x += 2) {
        const index = (y * sampleSize + x) * 4;
        const luminance = 0.2126 * pixels[index] + 0.7152 * pixels[index + 1] + 0.0722 * pixels[index + 2];
        const rightIndex = (y * sampleSize + Math.min(x + 2, sampleSize - 1)) * 4;
        const rightLuminance = 0.2126 * pixels[rightIndex] + 0.7152 * pixels[rightIndex + 1] + 0.0722 * pixels[rightIndex + 2];

        luminanceTotal += luminance;
        luminanceSquaredTotal += luminance * luminance;
        transparentPixels += pixels[index + 3] < 245 ? 1 : 0;
        edgeChanges += Math.abs(luminance - rightLuminance);
        samples += 1;
      }
    }

    const averageLuminance = luminanceTotal / samples;
    const luminanceVariance = luminanceSquaredTotal / samples - averageLuminance ** 2;
    const averageEdgeChange = edgeChanges / samples;
    const signals: string[] = [];
    let reviewScore = 0;

    if (image.naturalWidth < 320 || image.naturalHeight < 240) {
      signals.push('Low source resolution limits visual verification.');
      reviewScore += 12;
    }
    if (luminanceVariance < 180 || averageEdgeChange < 7) {
      signals.push('The image has unusually flat texture or low local detail.');
      reviewScore += 18;
    }
    if (transparentPixels > samples * 0.08) {
      signals.push('Significant transparency or compositing was detected.');
      reviewScore += 15;
    }
    if (averageLuminance < 18 || averageLuminance > 242) {
      signals.push('Extreme exposure reduces confidence in the visual evidence.');
      reviewScore += 10;
    }

    const isLikelySynthetic = reviewScore >= 25;
    return {
      label: isLikelySynthetic ? 'Review Recommended' : 'Likely Real',
      confidence: Math.min(98, Math.max(58, 92 - reviewScore)),
      isLikelySynthetic,
      signals: signals.length > 0 ? signals : ['Natural image texture and decoded pixels passed the initial screen.'],
    };
  },

  /**
   * AI Vision API
   * Analyzes photo & text to detect category, severity, confidence, and recommended title.
   */
  async analyzeIssue(
    imagePreview: string,
    description: string,
    lat: number,
    lng: number,
    existingIssues: Issue[]
  ): Promise<AIAnalysisResult> {
    await new Promise((resolve) => setTimeout(resolve, 700));

    const lowerDesc = description.toLowerCase();
    const visualEvidence = await this.analyzeSurfaceEvidence(imagePreview);
    const geminiResult = await this.requestGeminiAnalysis(imagePreview, description);
    const damageWords = ['pothole', 'crack', 'broken', 'damaged', 'depression', 'uneven', 'sink', 'erosion', 'hole', 'collapse', 'missing', 'flood', 'blocked'];
    const dangerWords = ['danger', 'urgent', 'hazard', 'accident', 'traffic', 'cyclist', 'pedestrian', 'injury', 'blocked', 'exposed', 'deep', 'crater', 'open'];
    const plainRoadWords = ['plain road', 'normal road', 'smooth road', 'no damage', 'undamaged', 'intact', 'clean road', 'no issue'];
    const damageWordScore = damageWords.reduce((score, word) => score + (lowerDesc.includes(word) ? 8 : 0), 0);
    const dangerWordScore = dangerWords.reduce((score, word) => score + (lowerDesc.includes(word) ? 7 : 0), 0);
    const plainRoadPenalty = plainRoadWords.some((word) => lowerDesc.includes(word)) ? 45 : 0;
    const hasExplicitDamageDescription = damageWordScore > 0 || dangerWordScore > 0;
    const combinedDamageScore = hasExplicitDamageDescription
      ? Math.min(100, Math.max(0, Math.round(visualEvidence.score * 0.35) + damageWordScore + dangerWordScore - plainRoadPenalty))
      : 0;
    let damageLevel: DamageLevel = 'Low';
    let damageColor: DamageColor = 'green';
    let priority: IssuePriority = 'Low';
    if (combinedDamageScore >= 75) {
      damageLevel = 'Severe'; damageColor = 'red'; priority = 'Critical';
    } else if (combinedDamageScore >= 50) {
      damageLevel = 'Danger'; damageColor = 'orange'; priority = 'High';
    } else if (combinedDamageScore >= 25) {
      damageLevel = 'Medium'; damageColor = 'yellow'; priority = 'Medium';
    }

    // Default classification
    let category = hasExplicitDamageDescription ? 'Pothole' : 'No confirmed infrastructure defect';
    let suggestedTitle = hasExplicitDamageDescription ? 'Road Surface Depression & Asphalt Damage' : 'No confirmed infrastructure defect';
    let severityScore = combinedDamageScore;
    let confidence = 94;
    let detectedIssues = hasExplicitDamageDescription ? ['Surface damage requires field confirmation'] : ['No clear visible infrastructure defect'];
    let recommendedAction = hasExplicitDamageDescription ? 'Dispatch Road Maintenance Division for field inspection.' : 'No municipal dispatch recommended until visible damage is confirmed.';

    if (
      lowerDesc.includes('garbage') ||
      lowerDesc.includes('trash') ||
      lowerDesc.includes('waste') ||
      lowerDesc.includes('dump') ||
      lowerDesc.includes('bin')
    ) {
      category = 'Garbage & Waste';
      suggestedTitle = 'Accumulated Uncollected Waste & Sidewalk Obstruction';
      severityScore = Math.max(combinedDamageScore, 55);
      confidence = 96;
      detectedIssues = ['Overflowing Bin', 'Biohazard Risk', 'Pedestrian Encroachment'];
      recommendedAction = 'Alert Ward Sanitation Officer and dispatch compactor vehicle.';
    } else if (
      lowerDesc.includes('water') ||
      lowerDesc.includes('flood') ||
      lowerDesc.includes('drain') ||
      lowerDesc.includes('clog') ||
      lowerDesc.includes('leak')
    ) {
      category = 'Waterlogging & Flooding';
      suggestedTitle = 'Storm Drain Blockage Causing Surface Waterlogging';
      severityScore = Math.max(combinedDamageScore, 80);
      confidence = 98;
      detectedIssues = ['Sediment Clogging', 'Standing Water > 1ft', 'Roadway Inundation'];
      recommendedAction = 'Deploy mobile de-watering suction truck and unblock culvert intake.';
    } else if (
      lowerDesc.includes('light') ||
      lowerDesc.includes('lamp') ||
      lowerDesc.includes('dark') ||
      lowerDesc.includes('pole')
    ) {
      category = 'Broken Streetlight';
      suggestedTitle = 'Inoperative Street Luminaire / Public Lighting Fault';
      severityScore = Math.max(combinedDamageScore, 35);
      confidence = 93;
      detectedIssues = ['Luminaire Burnout', 'Public Safety Risk in Night Hours'];
      recommendedAction = 'Schedule Electrical Grid Lineman for LED fixture replacement.';
    } else if (
      lowerDesc.includes('sidewalk') ||
      lowerDesc.includes('pavement') ||
      lowerDesc.includes('curb') ||
      lowerDesc.includes('walk')
    ) {
      category = 'Damaged Road & Sidewalk';
      suggestedTitle = 'Cracked Footpath & Buckled Pedestrian Curb';
      severityScore = Math.max(combinedDamageScore, 45);
      confidence = 91;
      detectedIssues = ['Trip Hazard', 'ADA Accessibility Impediment'];
      recommendedAction = 'Assign Masonry & Pavement Squad for leveling.';
    } else if (lowerDesc.includes('manhole') || lowerDesc.includes('sewer') || lowerDesc.includes('open drain')) {
      category = 'Drainage Problem';
      suggestedTitle = 'Compromised Drainage Cover & Fall Hazard';
      severityScore = Math.max(combinedDamageScore, 85);
      confidence = 97;
      detectedIssues = ['Open Sump/Manhole', 'Severe Cyclist Hazard'];
      recommendedAction = 'Immediate perimeter barricade and replacement cast iron lid installation.';
    } else if (lowerDesc.includes('danger') || lowerDesc.includes('urgent') || lowerDesc.includes('hole') || lowerDesc.includes('crater')) {
      category = 'Pothole';
      suggestedTitle = 'Severe Road Surface Crater and Traffic Hazard';
      severityScore = Math.max(combinedDamageScore, 75);
      confidence = 95;
      detectedIssues = ['Roadway crater', 'Vehicle damage risk', 'Traffic hazard'];
      recommendedAction = 'Install warning barriers and dispatch the emergency road repair crew.';
    }

    // Run Duplicate Detection API against existing issues within 800 meters
    let duplicateMatch = null;
    let highestSim = 0;

    for (const existing of existingIssues) {
      const dist = calculateDistanceMeters(lat, lng, existing.latitude, existing.longitude);

      // Category matches or keywords overlap
      let sim = 0;
      if (existing.category === category) {
        sim += 50;
      }
      if (dist < 150) {
        sim += 45;
      } else if (dist < 400) {
        sim += 30;
      } else if (dist < 800) {
        sim += 15;
      }

      // Check text token similarity
      const wordsDesc = lowerDesc.split(/\s+/).filter((w) => w.length > 3);
      const existingWords = existing.description.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      const commonWords = wordsDesc.filter((w) => existingWords.includes(w));
      if (commonWords.length > 0) {
        sim += Math.min(20, commonWords.length * 5);
      }

      // Cap at 98%
      const finalScore = Math.min(98, sim);
      if (finalScore >= 75 && finalScore > highestSim) {
        highestSim = finalScore;
        duplicateMatch = {
          matchedIssueId: existing.id,
          similarityScore: finalScore,
          issueTitle: existing.title,
          distanceMeters: dist,
        };
      }
    }

    const geminiScore = geminiResult?.is_road_damage === false
      ? 0
      : Math.min(100, Math.max(0, Number(geminiResult?.damage_score ?? severityScore)));
    const finalScore = geminiResult ? geminiScore : Math.min(100, severityScore);
    const finalDamageLevel: DamageLevel = geminiResult && !geminiResult.is_road_damage
      ? 'Low'
      : finalScore >= 75
      ? 'Severe'
      : finalScore >= 50
      ? 'Danger'
      : finalScore >= 25
      ? 'Medium'
      : 'Low';
    const finalDamageColor: DamageColor = finalDamageLevel === 'Severe'
      ? 'red'
      : finalDamageLevel === 'Danger'
      ? 'orange'
      : finalDamageLevel === 'Medium'
      ? 'yellow'
      : 'green';
    if (finalScore >= 75) {
      damageLevel = 'Severe'; damageColor = 'red'; priority = 'Critical';
    } else if (finalScore >= 50) {
      damageLevel = 'Danger'; damageColor = 'orange'; priority = 'High';
    } else if (finalScore >= 25) {
      damageLevel = 'Medium'; damageColor = 'yellow'; priority = 'Medium';
    } else {
      damageLevel = 'Low'; damageColor = 'green'; priority = 'Low';
    }

    return {
      category: geminiResult?.is_road_damage === false ? 'No confirmed infrastructure defect' : geminiResult?.category || category,
      suggestedTitle: geminiResult?.suggested_title || suggestedTitle,
      severityScore: finalScore,
      priority: finalDamageLevel === 'Severe' ? 'Critical' : finalDamageLevel === 'Danger' ? 'High' : finalDamageLevel === 'Medium' ? 'Medium' : 'Low',
      confidence: geminiResult?.confidence ?? confidence,
      detectedIssues: geminiResult?.detected_issues || detectedIssues,
      recommendedAction: geminiResult?.recommended_action || recommendedAction,
      damageLevel: finalDamageLevel,
      damageColor: finalDamageColor,
      visualEvidenceScore: visualEvidence.score,
      damageSignals: geminiResult?.damage_signals || [...visualEvidence.signals, ...(plainRoadPenalty > 0 ? ['Description indicates an intact or normal road surface.'] : [])],
      emergencyRequired: finalDamageLevel === 'Severe' && finalScore >= 75,
      emergencyDeadlineSeconds:
        finalDamageLevel === 'Severe' && finalScore >= 75 ? SEVERE_ALERT_DEADLINE_SECONDS : 0,
      isRealPhoto: geminiResult?.is_real_photo,
      deepfakeProbability: geminiResult?.deepfake_probability,
      duplicateMatch,
    };
  },
};
