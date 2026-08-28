// Text-to-Speech (TTS) Voice Synthesizer for Vietnamese AI Assistant

export interface VoiceOption {
  name: string;
  lang: string;
  voiceURI: string;
  isDefault: boolean;
}

class VoiceSynthesizer {
  private isSpeakingActive: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voiceEnabled: boolean = true;
  private selectedVoiceURI: string | null = null;
  private rate: number = 1.2; // Default natural lively Vietnamese speed
  private pitch: number = 1.0;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedEnabled = localStorage.getItem('mycountdown_ai_voice_enabled');
      if (savedEnabled !== null) {
        this.voiceEnabled = savedEnabled === 'true';
      }

      const savedVoice = localStorage.getItem('mycountdown_ai_voice_uri');
      if (savedVoice) {
        this.selectedVoiceURI = savedVoice;
      }

      const savedRate = localStorage.getItem('mycountdown_ai_voice_rate');
      if (savedRate) {
        this.rate = parseFloat(savedRate) || 1.2;
      }

      const savedPitch = localStorage.getItem('mycountdown_ai_voice_pitch');
      if (savedPitch) {
        this.pitch = parseFloat(savedPitch) || 1.0;
      }
    }
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mycountdown_ai_voice_enabled', String(enabled));
      if (!enabled) {
        this.stop();
      }
    }
  }

  public getVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public setSelectedVoiceURI(voiceURI: string) {
    this.selectedVoiceURI = voiceURI;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mycountdown_ai_voice_uri', voiceURI);
    }
  }

  public getSelectedVoiceURI(): string | null {
    return this.selectedVoiceURI;
  }

  public setRate(rate: number) {
    this.rate = rate;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mycountdown_ai_voice_rate', String(rate));
    }
  }

  public getRate(): number {
    return this.rate;
  }

  public setPitch(pitch: number) {
    this.pitch = pitch;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mycountdown_ai_voice_pitch', String(pitch));
    }
  }

  public getPitch(): number {
    return this.pitch;
  }

  /**
   * Get all available voices suitable for Vietnamese or installed on system
   */
  public getAvailableVoices(): VoiceOption[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const rawVoices = window.speechSynthesis.getVoices();
    if (!rawVoices || rawVoices.length === 0) return [];

    // Filter Vietnamese voices first, then include high-quality natural voices
    const viVoices = rawVoices.filter(
      (v) =>
        v.lang.startsWith('vi') ||
        v.lang === 'vi-VN' ||
        v.lang === 'vi_VN' ||
        v.name.toLowerCase().includes('vietnam') ||
        v.name.toLowerCase().includes('vietnamese')
    );

    const targetList = viVoices.length > 0 ? viVoices : rawVoices;

    return targetList.map((v) => ({
      name: v.name,
      lang: v.lang,
      voiceURI: v.voiceURI,
      isDefault: v.default,
    }));
  }

  /**
   * Clean markdown symbols, bullets, asterisks, URLs, and emojis for natural TTS reading
   */
  private cleanTextForSpeech(rawText: string): string {
    return rawText
      // Remove URLs
      .replace(/https?:\/\/\S+/gi, '')
      // Remove Markdown links [text](url) -> text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // Remove Bold/Italic asterisks and underscores
      .replace(/[*_#`~]/g, '')
      // Remove markdown list bullets and dashes
      .replace(/^[-*•]\s+/gm, '')
      // Remove excess whitespace and newlines
      .replace(/\n+/g, '. ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  /**
   * Find best matching Vietnamese voice in the browser or user's selected voice
   */
  private getVietnameseVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    // 1. User selected voice
    if (this.selectedVoiceURI) {
      const matched = voices.find((v) => v.voiceURI === this.selectedVoiceURI);
      if (matched) return matched;
    }

    // 2. Exact vi-VN match
    const viVoice = voices.find((v) => v.lang === 'vi-VN' || v.lang === 'vi_VN' || v.lang.startsWith('vi'));
    if (viVoice) return viVoice;

    // 3. Name contains Vietnamese
    const namedViVoice = voices.find((v) => v.name.toLowerCase().includes('vietnam') || v.name.toLowerCase().includes('vietnamese'));
    if (namedViVoice) return namedViVoice;

    return null;
  }

  /**
   * Speak a text message using native browser speech synthesis
   */
  public speak(
    text: string,
    callbacks?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: () => void;
      rateOverride?: number;
      pitchOverride?: number;
      voiceURIOverride?: string;
    }
  ) {
    if (!this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const cleaned = this.cleanTextForSpeech(text);
    if (!cleaned) return;

    try {
      // Cancel previous ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'vi-VN';
      utterance.rate = callbacks?.rateOverride ?? this.rate;
      utterance.pitch = callbacks?.pitchOverride ?? this.pitch;

      const voices = window.speechSynthesis.getVoices();
      if (callbacks?.voiceURIOverride) {
        const found = voices.find((v) => v.voiceURI === callbacks.voiceURIOverride);
        if (found) utterance.voice = found;
      } else {
        const voice = this.getVietnameseVoice();
        if (voice) {
          utterance.voice = voice;
        }
      }

      utterance.onstart = () => {
        this.isSpeakingActive = true;
        this.currentUtterance = utterance;
        callbacks?.onStart?.();
      };

      utterance.onend = () => {
        this.isSpeakingActive = false;
        this.currentUtterance = null;
        callbacks?.onEnd?.();
      };

      utterance.onerror = (e) => {
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          console.warn('Speech synthesis error:', e);
        }
        this.isSpeakingActive = false;
        this.currentUtterance = null;
        callbacks?.onError?.();
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis not permitted or failed:', err);
    }
  }

  public stop() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignored
      }
    }
    this.isSpeakingActive = false;
    this.currentUtterance = null;
  }

  public isSpeaking(): boolean {
    return this.isSpeakingActive;
  }
}

export const voiceSynthesizer = new VoiceSynthesizer();
