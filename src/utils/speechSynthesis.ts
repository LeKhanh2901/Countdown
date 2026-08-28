// Text-to-Speech (TTS) Voice Synthesizer for Vietnamese AI Assistant

class VoiceSynthesizer {
  private isSpeakingActive: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voiceEnabled: boolean = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mycountdown_ai_voice_enabled');
      if (saved !== null) {
        this.voiceEnabled = saved === 'true';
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
   * Find best matching Vietnamese voice in the browser
   */
  private getVietnameseVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    // 1. Exact vi-VN match
    const viVoice = voices.find((v) => v.lang === 'vi-VN' || v.lang === 'vi_VN' || v.lang.startsWith('vi'));
    if (viVoice) return viVoice;

    // 2. Name contains Vietnamese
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
      utterance.rate = 1.05; // Slightly lively speaking speed
      utterance.pitch = 1.0;

      const voice = this.getVietnameseVoice();
      if (voice) {
        utterance.voice = voice;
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
        // Ignore canceled errors from user interrupt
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
