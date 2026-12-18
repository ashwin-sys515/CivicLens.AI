export type SupportedLanguage = 'en' | 'te' | 'hi' | 'ta' | 'kn';

interface LocalizedHazardNames {
  pothole: string;
  manhole: string;
  crater: string;
  flood: string;
  general: string;
}

const HAZARD_TRANSLATIONS: Record<SupportedLanguage, LocalizedHazardNames> = {
  en: {
    pothole: 'Deep Pothole',
    manhole: 'Open Manhole',
    crater: 'Severe Road Crater',
    flood: 'Waterlogged Dip',
    general: 'Road Hazard',
  },
  te: {
    pothole: 'రోడ్డు గుంత',
    manhole: 'తెరిచి ఉన్న మ్యాన్‌హోల్',
    crater: 'తీవ్రమైన రోడ్డు గుంత',
    flood: 'నీటితో నిండిన రోడ్డు',
    general: 'ప్రమాదకర ప్రాంతం',
  },
  hi: {
    pothole: 'गहरा गड्ढा',
    manhole: 'खुला मैनहोल',
    crater: 'बड़ा रोड क्रेटर',
    flood: 'जलभराव वाली सड़क',
    general: 'सड़क खतरा',
  },
  ta: {
    pothole: 'ஆபத்தான பள்ளம்',
    manhole: 'திறந்த மேன்ஹோல்',
    crater: 'பெரிய சாலை பள்ளம்',
    flood: 'தேங்கிய வெள்ள நீர்',
    general: 'சாலை ஆபத்து',
  },
  kn: {
    pothole: 'ರಸ್ತೆ ಗುಂಡಿ',
    manhole: 'ತೆರೆದ ಮ್ಯಾನ್‌ಹೋಲ್',
    crater: 'ದೊಡ್ಡ ರಸ್ತೆ ಹೊಂಡ',
    flood: 'ನೀರು ತುಂಬಿದ ರಸ್ತೆ',
    general: 'ರಸ್ತೆ ಅಪಾಯ',
  },
};

// Web Audio & Speech Synthesis Service for Road Hazard Radar
class AlertSoundService {
  private audioCtx: AudioContext | null = null;
  private lastSpokenText: string = '';
  private lastSpokenTime: number = 0;
  private currentLanguage: SupportedLanguage = 'en';

  public setLanguage(lang: SupportedLanguage) {
    this.currentLanguage = lang;
  }

  public getLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  public formatHazardName(category: string, lang: SupportedLanguage = this.currentLanguage): string {
    const dict = HAZARD_TRANSLATIONS[lang] || HAZARD_TRANSLATIONS.en;
    const cat = category.toLowerCase();
    if (cat.includes('manhole')) return dict.manhole;
    if (cat.includes('crater')) return dict.crater;
    if (cat.includes('water') || cat.includes('flood')) return dict.flood;
    if (cat.includes('pothole')) return dict.pothole;
    return dict.general;
  }

  public buildSpokenAlert(
    category: string,
    distanceMeters: number,
    urgency: 'danger' | 'caution',
    lang: SupportedLanguage = this.currentLanguage
  ): string {
    const name = this.formatHazardName(category, lang);
    const d = distanceMeters;

    if (lang === 'te') {
      return urgency === 'danger'
        ? `హెచ్చరిక! ${d} మీటర్లలో ${name} ఉంది. నెమ్మదిగా వెళ్ళండి!`
        : `జాగ్రత్త! ${d} మీటర్లలో ${name} ఉంది.`;
    }

    if (lang === 'hi') {
      return urgency === 'danger'
        ? `सावधान! आगे ${d} मीटर में ${name} है. गति धीमी करें!`
        : `ध्यान दें! ${d} मीटर में ${name} आ रहा है.`;
    }

    if (lang === 'ta') {
      return urgency === 'danger'
        ? `எச்சரிக்கை! ${d} மீட்டரில் ${name} உள்ளது. மெதுவாக செல்லவும்!`
        : `கவனம்! ${d} மீட்டரில் ${name} உள்ளது.`;
    }

    if (lang === 'kn') {
      return urgency === 'danger'
        ? `ಎಚ್ಚರಿಕೆ! ${d} ಮೀಟರ್‌ನಲ್ಲಿ ${name} ಇದೆ. ವಾಹನ ನಿಧಾನ ಮಾಡಿ!`
        : `ಗಮನಿಸಿ! ${d} ಮೀಟರ್‌ನಲ್ಲಿ ${name} ಸಮೀಪಿಸುತ್ತಿದೆ.`;
    }

    // Default English
    return urgency === 'danger'
      ? `Warning! ${name} ahead in ${d} meters. Slow down!`
      : `Caution! Approaching ${name} in ${d} meters.`;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    return this.audioCtx;
  }

  // Unlock audio context on initial user click
  unlockAudio() {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.01);
    } catch {
      // Ignore
    }
  }

  // Play warning beep sequence (urgency determines pitch and tempo)
  playWarningBeep(urgency: 'danger' | 'caution' | 'notice' = 'danger') {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (urgency === 'danger') {
        // High-pitched rapid double warning tone
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, now); // A5
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.12);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

        osc.start(now);
        osc.stop(now + 0.2);

        // Second chirp
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(980, now + 0.15);
        osc2.frequency.exponentialRampToValueAtTime(520, now + 0.3);
        gain2.gain.setValueAtTime(0.25, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.32);

        osc2.start(now + 0.15);
        osc2.stop(now + 0.35);
      } else {
        // Softer caution chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // Audio autoplay policy may block before user interaction
    }
  }

  // Voice alert using SpeechSynthesis
  speakAlert(text: string, force = false, lang: SupportedLanguage = this.currentLanguage) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const now = Date.now();
    // Throttle duplicate phrases within 6 seconds
    if (!force && this.lastSpokenText === text && now - this.lastSpokenTime < 6000) {
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Cancel ongoing utterances
      const utterance = new SpeechSynthesisUtterance(text);
      
      const localeMap: Record<SupportedLanguage, string> = {
        en: 'en-IN',
        te: 'te-IN',
        hi: 'hi-IN',
        ta: 'ta-IN',
        kn: 'kn-IN',
      };
      const targetLocale = localeMap[lang] || 'en-IN';
      utterance.lang = targetLocale;

      // Try finding a native voice for target locale
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = voices.find((v) => v.lang.toLowerCase().startsWith(lang) || v.lang.toLowerCase() === targetLocale.toLowerCase());
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      window.speechSynthesis.speak(utterance);

      this.lastSpokenText = text;
      this.lastSpokenTime = now;
    } catch {
      // Ignore synthesis errors
    }
  }
}

export const alertSoundService = new AlertSoundService();
