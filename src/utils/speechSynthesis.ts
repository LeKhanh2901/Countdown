// Hybrid Text-to-Speech (TTS) Engine: Studio Neural Audio + Browser SpeechSynthesis

export interface VoiceOption {
  id: string;
  name: string;
  lang: string;
  type: 'studio' | 'browser';
  voiceURI?: string;
  description: string;
}

class VoiceSynthesizer {
  private isSpeakingActive: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private voiceEnabled: boolean = true;
  private selectedVoiceId: string = 'studio_female'; // Default to Studio Natural Female Voice
  private rate: number = 1.25; // Default fast & lively speed
  private pitch: number = 1.0;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedEnabled = localStorage.getItem('mycountdown_ai_voice_enabled');
      if (savedEnabled !== null) {
        this.voiceEnabled = savedEnabled === 'true';
      }

      const savedVoiceId = localStorage.getItem('mycountdown_ai_voice_id');
      if (savedVoiceId) {
        this.selectedVoiceId = savedVoiceId;
      }

      const savedRate = localStorage.getItem('mycountdown_ai_voice_rate');
      if (savedRate) {
        this.rate = parseFloat(savedRate) || 1.25;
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

  public setSelectedVoiceId(id: string) {
    this.selectedVoiceId = id;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mycountdown_ai_voice_id', id);
    }
  }

  public getSelectedVoiceId(): string {
    return this.selectedVoiceId;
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

  /**
   * Get rich list of voice personas (Studio AI Voices + System Installed Voices)
   */
  public getAvailableVoices(): VoiceOption[] {
    const list: VoiceOption[] = [
      {
        id: 'studio_female',
        name: '🎙️ Studio AI Tự Nhiên (Nữ Chuẩn VTV / Truyền Cảm ⭐)',
        lang: 'vi-VN',
        type: 'studio',
        description: 'Giọng đọc AI phòng thu mượt mà, phát âm tiếng Việt chuẩn xác nhất',
      },
    ];

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const rawVoices = window.speechSynthesis.getVoices() || [];
      const viVoices = rawVoices.filter(
        (v) =>
          v.lang.startsWith('vi') ||
          v.lang === 'vi-VN' ||
          v.lang === 'vi_VN' ||
          v.name.toLowerCase().includes('vietnam') ||
          v.name.toLowerCase().includes('vietnamese')
      );

      const browserList = viVoices.length > 0 ? viVoices : rawVoices.slice(0, 5);

      browserList.forEach((v) => {
        list.push({
          id: `browser_${v.voiceURI}`,
          name: `💻 ${v.name} (${v.lang})`,
          lang: v.lang,
          type: 'browser',
          voiceURI: v.voiceURI,
          description: 'Giọng đọc cục bộ của hệ điều hành',
        });
      });
    }

    return list;
  }

  /**
   * Clean text for speech synthesis
   */
  private cleanTextForSpeech(rawText: string): string {
    return rawText
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_#`~]/g, '')
      .replace(/^[-*•]\s+/gm, '')
      .replace(/\n+/g, '. ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  /**
   * Speak using Natural Studio Neural Audio Stream
   */
  private speakStudio(
    text: string,
    rate: number,
    callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void }
  ) {
    this.stop();

    // Split long text into natural sentences (up to 200 chars each)
    const sentences = text
      .split(/(?<=[.!?,\n])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (sentences.length === 0) return;

    let currentIndex = 0;
    this.isSpeakingActive = true;
    callbacks?.onStart?.();

    const playNext = () => {
      if (!this.isSpeakingActive || currentIndex >= sentences.length) {
        this.isSpeakingActive = false;
        this.currentAudio = null;
        callbacks?.onEnd?.();
        return;
      }

      const sentence = sentences[currentIndex++];
      const audioUrl = `/api/tts?text=${encodeURIComponent(sentence)}&lang=vi`;
      const audio = new Audio(audioUrl);
      this.currentAudio = audio;
      audio.playbackRate = rate;

      audio.onended = () => {
        playNext();
      };

      audio.onerror = () => {
        // Fallback to browser TTS if server endpoint fails
        this.speakBrowser(sentence, rate, {
          onEnd: () => playNext(),
        });
      };

      audio.play().catch(() => {
        this.isSpeakingActive = false;
        callbacks?.onError?.();
      });
    };

    playNext();
  }

  /**
   * Speak using Browser Native SpeechSynthesis
   */
  private speakBrowser(
    text: string,
    rate: number,
    callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void },
    voiceURIOverride?: string
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      utterance.rate = rate;
      utterance.pitch = this.pitch;

      const voices = window.speechSynthesis.getVoices();
      const targetURI = voiceURIOverride || (this.selectedVoiceId.startsWith('browser_') ? this.selectedVoiceId.replace('browser_', '') : null);

      if (targetURI) {
        const found = voices.find((v) => v.voiceURI === targetURI);
        if (found) utterance.voice = found;
      } else {
        const viVoice = voices.find((v) => v.lang.startsWith('vi') || v.name.toLowerCase().includes('vietnam'));
        if (viVoice) utterance.voice = viVoice;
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
      console.warn('Browser TTS failed:', err);
    }
  }

  /**
   * Speak a text message using selected voice engine
   */
  public speak(
    text: string,
    callbacks?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: () => void;
      rateOverride?: number;
      voiceIdOverride?: string;
    }
  ) {
    if (!this.voiceEnabled) return;

    const cleaned = this.cleanTextForSpeech(text);
    if (!cleaned) return;

    const activeVoiceId = callbacks?.voiceIdOverride || this.selectedVoiceId;
    const activeRate = callbacks?.rateOverride ?? this.rate;

    if (activeVoiceId === 'studio_female') {
      this.speakStudio(cleaned, activeRate, callbacks);
    } else {
      const voiceURI = activeVoiceId.replace('browser_', '');
      this.speakBrowser(cleaned, activeRate, callbacks, voiceURI);
    }
  }

  public stop() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {}
      this.currentAudio = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    this.isSpeakingActive = false;
    this.currentUtterance = null;
  }

  public isSpeaking(): boolean {
    return this.isSpeakingActive;
  }
}

export const voiceSynthesizer = new VoiceSynthesizer();
