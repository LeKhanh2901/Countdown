'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Mic,
  MicOff,
  Send,
  Sparkles,
  RotateCcw,
  Activity,
  Radio,
  Settings2,
  Volume2,
} from 'lucide-react';
import { soundManager } from '../utils/soundEffects';
import { voiceSynthesizer } from '../utils/speechSynthesis';

interface VoiceAIModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCommandSubmit: (transcript: string) => void;
}

interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface ISpeechRecognitionErrorEvent {
  error: string;
}

interface ISpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => ISpeechRecognitionInstance;

interface IWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

export const VoiceAIModal: React.FC<VoiceAIModalProps> = React.memo(({
  isOpen,
  onClose,
  onCommandSubmit,
}) => {
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [systemStatus, setSystemStatus] = useState<string>('Khởi tạo hệ thống...');
  const [showVoiceSettings, setShowVoiceSettings] = useState<boolean>(false);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(() => voiceSynthesizer.getSelectedVoiceURI() || '');
  const [voiceRate, setVoiceRate] = useState<number>(() => voiceSynthesizer.getRate());
  const [availableVoices, setAvailableVoices] = useState<{ name: string; lang: string; voiceURI: string }[]>([]);

  useEffect(() => {
    function loadVoices() {
      const v = voiceSynthesizer.getAvailableVoices();
      setAvailableVoices(v);
    }
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const isOpenRef = useRef<boolean>(isOpen);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const isListeningRef = useRef<boolean>(false);
  const recognitionRef = useRef<ISpeechRecognitionInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Direct DOM Refs for 60fps audio visualizer (0 React Re-renders)
  const energyRingRef = useRef<HTMLDivElement>(null);
  const coreSphereRef = useRef<HTMLDivElement>(null);
  const eqBarsRef = useRef<(HTMLSpanElement | null)[]>([]);

  const applyAudioLevelToDOM = useCallback((level: number) => {
    if (energyRingRef.current) {
      energyRingRef.current.style.transform = `scale(${1 + level * 0.45})`;
    }
    if (coreSphereRef.current) {
      coreSphereRef.current.style.transform = `scale(${1 + level * 0.25})`;
    }
    const bars = eqBarsRef.current;
    if (bars && bars.length > 0) {
      for (let i = 0; i < 18; i++) {
        const bar = bars[i];
        if (bar) {
          const distance = Math.abs(i - 8.5);
          const heightMultiplier = Math.max(0.2, 1 - distance * 0.09);
          const barHeight = Math.max(
            4,
            Math.round(24 * (level * 1.6 + 0.15) * heightMultiplier)
          );
          bar.style.height = `${Math.min(24, barHeight)}px`;
        }
      }
    }
  }, []);

  const cleanupAudioAndSpeech = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
    isListeningRef.current = false;
    setIsListening(false);
    applyAudioLevelToDOM(0);
  }, [applyAudioLevelToDOM]);

  const startAudioStream = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const win = window as unknown as IWindow;
      const AudioCtx = win.AudioContext || win.webkitAudioContext || AudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        const normalized = Math.min(1, avg / 120);
        applyAudioLevelToDOM(normalized);

        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (err) {
      console.warn('Microphone stream for audio visualizer not available:', err);
      let angle = 0;
      const simulateLevel = () => {
        angle += 0.08;
        const fakeLevel = Math.abs(Math.sin(angle) * 0.4) + 0.1;
        applyAudioLevelToDOM(fakeLevel);
        animationFrameRef.current = requestAnimationFrame(simulateLevel);
      };
      simulateLevel();
    }
  }, [applyAudioLevelToDOM]);

  const startSpeechRecognition = useCallback((SpeechRecognitionClass: SpeechRecognitionConstructor) => {
    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = 'vi-VN';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
        setSystemStatus('VOICE AI ONLINE • ĐANG LẮNG NGHE...');
      };

      recognition.onresult = (event: ISpeechRecognitionEvent) => {
        let finalStr = '';
        let interimStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalStr += event.results[i][0].transcript;
          } else {
            interimStr += event.results[i][0].transcript;
          }
        }

        if (finalStr) {
          setTranscript((prev) => {
            const combined = prev ? `${prev} ${finalStr.trim()}` : finalStr.trim();
            return combined;
          });
        }
        setInterimTranscript(interimStr);

        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      };

      recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setSystemStatus('Chưa được cấp quyền truy cập Micro.');
          isListeningRef.current = false;
          setIsListening(false);
        } else if (event.error !== 'no-speech') {
          setSystemStatus(`Lỗi nhận diện: ${event.error}`);
        }
      };

      recognition.onend = () => {
        if (isOpenRef.current && isListeningRef.current) {
          try {
            recognition.start();
          } catch {
            isListeningRef.current = false;
            setIsListening(false);
          }
        } else {
          isListeningRef.current = false;
          setIsListening(false);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.error('Failed to start SpeechRecognition:', e);
      setSystemStatus('Không thể khởi chạy nhận diện giọng nói.');
    }
  }, []);

  // Initialize Speech Recognition and Audio Visualizer on Open (Only runs once when opened)
  useEffect(() => {
    if (!isOpen) return;

    voiceSynthesizer.stop();
    soundManager.playVoiceActivate();

    if (typeof window === 'undefined') return;

    const win = window as unknown as IWindow;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setTimeout(() => setSystemStatus('Trình duyệt không hỗ trợ Web Speech API.'), 0);
      return;
    }

    const timer = setTimeout(() => {
      startAudioStream();
      startSpeechRecognition(SpeechRecognition);
    }, 0);

    return () => {
      clearTimeout(timer);
      cleanupAudioAndSpeech();
    };
  }, [isOpen, cleanupAudioAndSpeech, startAudioStream, startSpeechRecognition]);

  const handleToggleMic = () => {
    soundManager.playClick();
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      isListeningRef.current = false;
      setIsListening(false);
      setSystemStatus('ĐÃ TẠM DỪNG THU ÂM');
    } else {
      const win = window as unknown as IWindow;
      const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRecognition) {
        startSpeechRecognition(SpeechRecognition);
      }
    }
  };

  const handleClear = () => {
    soundManager.playClick();
    setTranscript('');
    setInterimTranscript('');
    setSystemStatus('VOICE AI ONLINE • ĐANG LẮNG NGHE...');
  };

  const handleSubmit = (overrideText?: string) => {
    const finalCommand = (overrideText || `${transcript} ${interimTranscript}`).trim();
    if (!finalCommand) return;

    soundManager.playVoiceExecute();
    cleanupAudioAndSpeech();
    onCommandSubmit(finalCommand);
    onClose();
  };

  if (!isOpen) return null;

  const fullText = `${transcript} ${interimTranscript}`.trim();

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center px-2.5 py-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      {/* Sci-Fi Voice Command HUD Panel */}
      <div className="relative w-full max-w-full sm:max-w-2xl lg:max-w-3xl bg-white dark:bg-gray-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-sky-200 dark:border-sky-900/50 flex flex-col overflow-hidden max-h-[94vh] animate-scaleUp">
        {/* Header HUD Bar */}
        <div className="px-3.5 sm:px-6 py-3 sm:py-4 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-sky-500/10 via-indigo-500/5 to-transparent shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
              <Radio className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="text-xs sm:text-base font-black text-slate-900 dark:text-white tracking-wide uppercase font-mono truncate">
                  VOICE AI ASSISTANT
                </h2>
                <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 shrink-0">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                Lên lịch & điều khiển bằng giọng nói tiếng Việt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
            <button
              onClick={() => setShowVoiceSettings((prev) => !prev)}
              className={`p-1.5 sm:p-2 rounded-xl sm:rounded-2xl transition-colors ${
                showVoiceSettings
                  ? 'text-sky-600 dark:text-sky-300 bg-sky-100 dark:bg-sky-900/60'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800'
              }`}
              title="Đổi giọng đọc & Tốc độ phát"
            >
              <Settings2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Voice Settings HUD Popover */}
            {showVoiceSettings && (
              <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-gray-900 border border-sky-200 dark:border-sky-800 shadow-2xl p-3.5 z-50 animate-scaleUp text-slate-800 dark:text-gray-100">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-gray-800">
                  <span className="text-xs font-bold font-mono uppercase tracking-wide text-sky-600 dark:text-sky-400">
                    🎙️ CÀI ĐẶT GIỌNG ĐỌC AI
                  </span>
                  <button
                    onClick={() => setShowVoiceSettings(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Voice Selection */}
                <div className="mt-2.5">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    CHỌN GIỌNG NÓI ({availableVoices.length} giọng):
                  </label>
                  <select
                    value={selectedVoiceURI}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedVoiceURI(val);
                      voiceSynthesizer.setSelectedVoiceURI(val);
                    }}
                    className="w-full text-xs font-medium bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="">Tự động chọn giọng chuẩn nhất</option>
                    {availableVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Speed Selection */}
                <div className="mt-2.5">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    TỐC ĐỘ ĐỌC:
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {[
                      { val: 1.0, label: '1.0x' },
                      { val: 1.25, label: '1.25x' },
                      { val: 1.35, label: '1.35x' },
                      { val: 1.5, label: '1.5x ⚡' },
                      { val: 1.75, label: '1.75x' },
                    ].map((item) => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => {
                          setVoiceRate(item.val);
                          voiceSynthesizer.setRate(item.val);
                          voiceSynthesizer.speak(`Tốc độ ${item.val}x`);
                        }}
                        className={`py-1 rounded-lg text-[10px] font-bold transition-all text-center ${
                          voiceRate === item.val
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-300 hover:bg-sky-50'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Test Voice Button */}
                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-gray-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      voiceSynthesizer.speak(
                        'Voice AI đã sẵn sàng lắng nghe và thực thi mọi yêu cầu của bạn!'
                      );
                    }}
                    className="w-full py-1.5 px-3 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/80 text-sky-600 dark:text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe thử giọng này 🔊</span>
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors shrink-0"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Center Reactor Hologram Sphere Visualizer */}
        <div className="relative py-4 sm:py-8 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-transparent via-sky-50/30 dark:via-sky-950/20 to-transparent shrink-0">
          {/* Futuristic Concentric Rings */}
          <div className="relative w-44 h-44 sm:w-64 sm:h-64 flex items-center justify-center">
            {/* 1. Radar Sonar Expanding Ripple Waves */}
            <div className="absolute inset-0 rounded-full border border-sky-400/30 animate-voice-sonar-1 pointer-events-none" />
            <div className="absolute inset-0 rounded-full border border-sky-400/30 animate-voice-sonar-2 pointer-events-none" />
            <div className="absolute inset-0 rounded-full border border-sky-400/30 animate-voice-sonar-3 pointer-events-none" />

            {/* 2. Outermost Segmented HUD Compass Ring */}
            <div className="absolute inset-0 rounded-full border border-dashed border-sky-400/40 animate-voice-spin-slow" />

            {/* 3. Outer Rotating Dashed Ring */}
            <div className="absolute inset-2.5 sm:inset-3 rounded-full border-2 border-dashed border-sky-500/50 animate-voice-spin-rev-slow" />

            {/* 4. Planetary Orbiting Gyro Ellipses */}
            <div className="absolute inset-5 sm:inset-6 rounded-full border border-sky-400/60 animate-voice-orbit-tilt-1 pointer-events-none">
              <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-sky-500 shadow-sm" />
            </div>
            <div className="absolute inset-5 sm:inset-6 rounded-full border border-sky-500/50 animate-voice-orbit-tilt-2 pointer-events-none">
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-indigo-500 shadow-sm" />
            </div>

            {/* 5. Middle Segmented Gear Ring */}
            <div className="absolute inset-7 sm:inset-9 rounded-full border-2 border-sky-400/60 border-t-transparent border-b-transparent animate-voice-spin-medium" />

            {/* 6. Sound-Reactive Expanding Energy Wave Ring (Direct Ref) */}
            <div
              ref={energyRingRef}
              className="absolute inset-9 sm:inset-12 rounded-full border-2 border-sky-400/80 transition-transform duration-75 ease-out pointer-events-none"
            />

            {/* 7. Inner High-Speed Laser Ring */}
            <div className="absolute inset-11 sm:inset-14 rounded-full border border-sky-400/50 border-r-transparent border-l-transparent animate-voice-spin-fast pointer-events-none" />

            {/* 8. Core Interactive Sphere (Direct Ref) */}
            <div
              ref={coreSphereRef}
              className={`relative w-20 h-20 sm:w-28 sm:h-28 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-150 cursor-pointer ${
                isListening
                  ? 'bg-gradient-to-tr from-sky-600 via-indigo-600 to-sky-500 hover:from-sky-500 hover:to-indigo-500'
                  : 'bg-gradient-to-tr from-gray-500 to-slate-600'
              }`}
              onClick={handleToggleMic}
              title={isListening ? 'Nhấn để tạm dừng' : 'Nhấn để tiếp tục nghe'}
            >
              {/* Inner Reactor Grid Pattern */}
              <div className="absolute inset-1.5 sm:inset-2 rounded-full border border-white/30 bg-sky-500/30 flex items-center justify-center backdrop-blur-xs">
                {isListening ? (
                  <Activity className="w-6 h-6 sm:w-10 sm:h-10 text-white animate-pulse" />
                ) : (
                  <MicOff className="w-6 h-6 sm:w-9 sm:h-9 text-white/90" />
                )}
              </div>

              {/* Orbiting Photon on Core */}
              <div className="absolute inset-0 rounded-full animate-voice-spin-fast">
                <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full bg-white shadow-md" />
              </div>
            </div>
          </div>

          {/* Equalizer Frequency Spectrum Bars (Direct Ref) */}
          <div className="flex items-center justify-center gap-1 sm:gap-1.5 h-6 sm:h-8 mt-3 sm:mt-5 px-3 sm:px-4 py-1 rounded-2xl bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
            {Array.from({ length: 18 }).map((_, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  eqBarsRef.current[idx] = el;
                }}
                className="w-1 sm:w-1.5 rounded-full bg-sky-500 dark:bg-sky-400 transition-all duration-75"
                style={{ height: '4px' }}
              />
            ))}
          </div>

          {/* System Status Readout Badge */}
          <div className="mt-2 sm:mt-3 flex items-center gap-1.5 sm:gap-2 font-mono text-[10px] sm:text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 font-bold bg-slate-100 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full max-w-[90%] truncate">
            <span className={`w-2 h-2 rounded-full shrink-0 ${isListening ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
            <span className="truncate">{systemStatus}</span>
          </div>
        </div>

        {/* Live Transcript Display Box */}
        <div className="px-3.5 sm:px-6 pb-2 sm:pb-3 flex-1 overflow-y-auto min-h-0">
          <div className="w-full min-h-[72px] sm:min-h-[100px] max-h-[110px] sm:max-h-[150px] overflow-y-auto rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-gray-800/70 border border-slate-200 dark:border-gray-700 p-3 sm:p-4 font-mono text-xs sm:text-sm leading-relaxed custom-scrollbar">
            {fullText ? (
              <p className="text-slate-800 dark:text-gray-100 font-medium whitespace-pre-wrap break-words">
                {transcript}
                {interimTranscript && (
                  <span className="text-sky-600 dark:text-sky-400 italic"> {interimTranscript}</span>
                )}
                <span className="inline-block w-1.5 sm:w-2 h-3.5 sm:h-4 bg-sky-500 ml-1.5 animate-pulse" />
              </p>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-1 sm:py-2 text-slate-500 dark:text-slate-400 text-[11px] sm:text-sm">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 mb-0.5 sm:mb-1 text-sky-500" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">Hãy nói yêu cầu của bạn bằng tiếng Việt...</p>
                <p className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-full">
                  Ví dụ: &quot;Ghi cân nặng hôm nay 65.2kg&quot; hoặc &quot;Thêm việc chạy bộ 30p&quot;
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Voice Command Samples */}
        <div className="px-3.5 sm:px-6 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none shrink-0 bg-slate-50/50 dark:bg-gray-800/40">
          <span className="text-[9px] sm:text-xs font-mono uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider whitespace-nowrap shrink-0">
            MẪU LỆNH:
          </span>
          {[
            'Ghi cân 65.5kg sáng nay',
            'Thêm việc chạy bộ 30p lúc 06:30',
            'Tạo checklist 5 bước skincare',
            'Đổi mục tiêu sang 31/12/2026',
          ].map((cmd, cIdx) => (
            <button
              key={cIdx}
              onClick={() => handleSubmit(cmd)}
              className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-gray-700 text-[10px] sm:text-xs font-mono font-medium whitespace-nowrap transition-all flex items-center gap-1 shrink-0 active:scale-95 shadow-2xs"
            >
              <span className="text-sky-600 dark:text-sky-400 font-bold">⚡</span>
              <span>{cmd}</span>
            </button>
          ))}
        </div>

        {/* Bottom Control Actions Bar */}
        <div className="p-3 sm:px-6 bg-slate-50/90 dark:bg-gray-900/95 border-t border-slate-100 dark:border-gray-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleToggleMic}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl border transition-all flex items-center gap-1.5 text-[11px] sm:text-xs font-mono font-bold ${
                isListening
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100'
                  : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 hover:bg-sky-100'
              }`}
              title={isListening ? 'Tạm dừng nghe' : 'Tiếp tục nghe'}
            >
              {isListening ? <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600 dark:text-rose-400" /> : <MicOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 dark:text-sky-400" />}
              <span className="hidden sm:inline">{isListening ? 'TẠM DỪNG' : 'TIẾP TỤC'}</span>
            </button>

            <button
              onClick={handleClear}
              disabled={!fullText}
              className="p-2 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 disabled:opacity-40 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-slate-200 text-[11px] sm:text-xs font-mono font-bold transition-all flex items-center gap-1.5"
              title="Nói lại từ đầu"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">NÓI LẠI</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={onClose}
              className="px-3 py-2 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-slate-200 text-[11px] sm:text-xs font-mono font-bold transition-all"
            >
              HỦY
            </button>

            <button
              onClick={() => handleSubmit()}
              disabled={!fullText.trim()}
              className="px-3.5 py-2 sm:px-5 sm:py-2 rounded-xl sm:rounded-2xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-mono font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-md shadow-sky-500/20 transition-all flex items-center gap-1.5 active:scale-95"
            >
              <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>THỰC THI</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

VoiceAIModal.displayName = 'VoiceAIModal';
