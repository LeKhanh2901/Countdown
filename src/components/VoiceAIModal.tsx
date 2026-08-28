'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Mic,
  MicOff,
  Send,
  RotateCcw,
  Activity,
  Radio,
  Settings2,
  Volume2,
  Loader2,
  Bot,
  User,
  CheckCircle2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Goal, MasterCategoryItem, WeightLog, WeightGoalProfile } from '../types';
import { soundManager } from '../utils/soundEffects';
import { voiceSynthesizer } from '../utils/speechSynthesis';
import { createClient } from '@/utils/supabase/client';

const supabase = createClient();

export interface VoiceAIModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal;
  weightProfile: WeightGoalProfile;
  weightLogs: WeightLog[];
  masterCategories: MasterCategoryItem[];
  selectedDateStr: string;
  onAddWeightLog: (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteAllWeightLogs?: () => void;
  onDeleteWeightLog?: (id: string) => void;
  onAddDailyTasks: (tasks: { title: string; time?: string; icon?: string; category?: string }[], date?: string) => void;
  onDeleteDailyTasks?: (date?: string) => void;
  onAddNotionTasks: (categoryIdentifier: string, tasks: { text: string; tag?: string; icon?: string }[]) => void;
  onDeleteNotionTask?: (categoryIdentifier: string, taskText: string) => void;
  onAddNotionLink: (categoryIdentifier: string, link: { title: string; url: string; type: string; description?: string }) => void;
  onCreateNotionCategory: (title: string, subtitle: string, icon: string, tasks: string[], notes?: string) => void;
  onUpdateGoal: (updates: { title?: string; targetDate?: string; quote?: string }) => void;
  onUpdateWeightProfile: (updates: { targetWeight?: number; currentWeight?: number; heightCm?: number }) => void;
  onOpenCategoryById?: (categoryId: string) => void;
}

interface DialogueTurn {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  actionSummary?: string;
  timestamp: number;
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

type VoiceState = 'listening' | 'thinking' | 'speaking' | 'paused';

export const VoiceAIModal: React.FC<VoiceAIModalProps> = React.memo(({
  isOpen,
  onClose,
  goal,
  weightProfile,
  weightLogs,
  masterCategories,
  selectedDateStr,
  onAddWeightLog,
  onDeleteAllWeightLogs,
  onDeleteWeightLog,
  onAddDailyTasks,
  onDeleteDailyTasks,
  onAddNotionTasks,
  onDeleteNotionTask,
  onAddNotionLink,
  onCreateNotionCategory,
  onUpdateGoal,
  onUpdateWeightProfile,
}) => {
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [voiceState, setVoiceState] = useState<VoiceState>('listening');
  const [systemStatus, setSystemStatus] = useState<string>('Khởi tạo hệ thống...');
  const [dialogueHistory, setDialogueHistory] = useState<DialogueTurn[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Chào bạn! Tôi là Voice AI. Hãy nói yêu cầu của bạn bằng tiếng Việt, tôi sẽ lắng nghe và phản hồi trực tiếp ngay tại đây.',
      timestamp: Date.now(),
    },
  ]);
  const [autoContinue, setAutoContinue] = useState<boolean>(true);
  const [showVoiceSettings, setShowVoiceSettings] = useState<boolean>(false);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(() => voiceSynthesizer.getSelectedVoiceId());
  const [voiceRate, setVoiceRate] = useState<number>(() => voiceSynthesizer.getRate());
  const [availableVoices, setAvailableVoices] = useState<{ id: string; name: string; type: string }[]>([]);

  const isOpenRef = useRef<boolean>(isOpen);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const dialogueEndRef = useRef<HTMLDivElement>(null);
  const isListeningRef = useRef<boolean>(false);
  const isProcessingRef = useRef<boolean>(false);
  const accumulatedSpeechRef = useRef<string>('');
  const recognitionRef = useRef<ISpeechRecognitionInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSendTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Direct DOM Refs for 60fps audio visualizer (0 React Re-renders)
  const energyRingRef = useRef<HTMLDivElement>(null);
  const coreSphereRef = useRef<HTMLDivElement>(null);
  const eqBarsRef = useRef<(HTMLSpanElement | null)[]>([]);

  // Load available voices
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

  // Scroll dialogue box
  useEffect(() => {
    dialogueEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dialogueHistory, interimTranscript]);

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
    if (autoSendTimerRef.current) {
      clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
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
    voiceSynthesizer.stop();
    isListeningRef.current = false;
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

  // Forward declaration for execution
  const executeUserQuery = useRef<(userQuery: string) => Promise<void>>(async () => {});

  const startSpeechRecognition = useCallback((SpeechRecognitionClass: SpeechRecognitionConstructor) => {
    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }

      const recognition = new SpeechRecognitionClass();
      recognition.lang = 'vi-VN';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListeningRef.current = true;
        setVoiceState('listening');
        setSystemStatus('VOICE AI ONLINE • ĐANG LẮNG NGHE...');
      };

      recognition.onresult = (event: ISpeechRecognitionEvent) => {
        if (isProcessingRef.current) return;

        let finalStr = '';
        let interimStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalStr += event.results[i][0].transcript;
          } else {
            interimStr += event.results[i][0].transcript;
          }
        }

        if (finalStr.trim()) {
          const prev = accumulatedSpeechRef.current;
          accumulatedSpeechRef.current = prev ? `${prev} ${finalStr.trim()}` : finalStr.trim();
          setTranscript(accumulatedSpeechRef.current);
        }
        setInterimTranscript(interimStr);

        // Single clean auto-send debounce timer after user finishes speaking (1.5s silence)
        if (autoSendTimerRef.current) {
          clearTimeout(autoSendTimerRef.current);
          autoSendTimerRef.current = null;
        }

        const candidate = `${accumulatedSpeechRef.current} ${interimStr}`.trim();
        if (candidate.length > 0) {
          autoSendTimerRef.current = setTimeout(() => {
            if (isProcessingRef.current) return;
            const fullCommand = `${accumulatedSpeechRef.current} ${interimStr}`.trim();
            if (fullCommand) {
              accumulatedSpeechRef.current = '';
              setTranscript('');
              setInterimTranscript('');
              executeUserQuery.current(fullCommand);
            }
          }, 1500);
        }
      };

      recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
        if (event.error === 'not-allowed') {
          setSystemStatus('Chưa cấp quyền Micro.');
          isListeningRef.current = false;
          setVoiceState('paused');
        } else if (event.error !== 'no-speech') {
          setSystemStatus(`Nhận diện giọng nói: ${event.error}`);
        }
      };

      recognition.onend = () => {
        if (isOpenRef.current && isListeningRef.current && !isProcessingRef.current) {
          try {
            recognition.start();
          } catch {
            isListeningRef.current = false;
          }
        } else {
          isListeningRef.current = false;
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.error('Failed to start SpeechRecognition:', e);
      setSystemStatus('Không thể khởi chạy nhận diện giọng nói.');
    }
  }, []);

  const startListeningSession = useCallback(() => {
    voiceSynthesizer.stop();
    isProcessingRef.current = false;
    accumulatedSpeechRef.current = '';
    if (autoSendTimerRef.current) {
      clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    setVoiceState('listening');
    setTranscript('');
    setInterimTranscript('');
    const win = window as unknown as IWindow;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRecognition) {
      startSpeechRecognition(SpeechRecognition);
    }
  }, [startSpeechRecognition]);

  // Execute full conversational query directly on Voice AI modal
  executeUserQuery.current = async (queryText: string) => {
    if (isProcessingRef.current) return;
    const cleanQuery = queryText.trim();
    if (!cleanQuery) return;

    isProcessingRef.current = true;
    if (autoSendTimerRef.current) {
      clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    accumulatedSpeechRef.current = '';
    soundManager.playVoiceExecute();

    // Pause mic while AI processes
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    isListeningRef.current = false;

    // Add user utterance to dialogue
    const userTurn: DialogueTurn = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: cleanQuery,
      timestamp: Date.now(),
    };
    setDialogueHistory((prev) => [...prev, userTurn]);
    setTranscript('');
    setInterimTranscript('');

    // Sync user message to Supabase ai_messages
    try {
      supabase.from('ai_messages').insert({
        id: userTurn.id,
        role: 'user',
        content: cleanQuery,
      }).then();
    } catch {}

    setVoiceState('thinking');
    setSystemStatus('VOICE AI ĐANG XỬ LÝ & THỰC THI...');

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...dialogueHistory
              .filter((d) => d.id !== 'welcome' && !d.id.startsWith('err_') && !d.text.startsWith('❌'))
              .map((d) => ({
                role: d.sender === 'user' ? 'user' : 'assistant',
                content: d.text,
              })),
            { role: 'user', content: cleanQuery },
          ],
          appContext: {
            goal,
            weightProfile,
            weightLogs,
            masterCategories,
            selectedDateStr,
            currentDate: new Date().toISOString().split('T')[0],
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Lỗi máy chủ`);
      }

      const data = await response.json();
      const executedActionsList: string[] = [];

      // Execute tool actions in real-time
      if (data.functionCalls && Array.isArray(data.functionCalls)) {
        for (const fc of data.functionCalls) {
          const args = (fc.args || {}) as Record<string, unknown>;

          if (fc.name === 'add_weight_log' || fc.name === 'log_weight') {
            const weightVal = Number(args.weight);
            const dateVal = (args.date as string) || selectedDateStr || new Date().toISOString().split('T')[0];
            if (!isNaN(weightVal) && weightVal > 0) {
              onAddWeightLog({
                weight: weightVal,
                date: dateVal,
                notes: args.notes ? String(args.notes) : undefined,
                waist: args.waist ? Number(args.waist) : undefined,
                bodyFat: args.bodyFat ? Number(args.bodyFat) : undefined,
              });
              executedActionsList.push(`⚖️ Đã ghi cân nặng ${weightVal}kg (${dateVal})`);
            }
          } else if (fc.name === 'delete_all_weight_logs') {
            if (onDeleteAllWeightLogs) {
              onDeleteAllWeightLogs();
              executedActionsList.push('🗑️ Đã xoá toàn bộ lịch sử cân nặng');
            }
          } else if (fc.name === 'delete_weight_log') {
            const idOrDate = args.id || args.date || args.idOrDate;
            if (onDeleteWeightLog && idOrDate) {
              onDeleteWeightLog(String(idOrDate));
              executedActionsList.push(`🗑️ Đã xoá nhật ký cân nặng ${idOrDate}`);
            }
          } else if (fc.name === 'add_daily_tasks') {
            const rawTasks = args.tasks as { title: string; time?: string; icon?: string; category?: string }[];
            if (Array.isArray(rawTasks) && rawTasks.length > 0) {
              const targetDate = (args.date as string) || selectedDateStr || new Date().toISOString().split('T')[0];
              onAddDailyTasks(rawTasks, targetDate);
              executedActionsList.push(`📝 Đã thêm ${rawTasks.length} việc vào Checklist (${targetDate})`);
            }
          } else if (fc.name === 'delete_daily_tasks') {
            if (onDeleteDailyTasks) {
              const targetDate = (args.date as string) || selectedDateStr;
              onDeleteDailyTasks(targetDate);
              executedActionsList.push(`🗑️ Đã xoá các đầu việc ngày ${targetDate}`);
            }
          } else if (fc.name === 'add_notion_tasks' || fc.name === 'add_notion_subtasks') {
            const rawTasks = args.tasks as { text: string; tag?: string; icon?: string }[];
            const catId = String(args.categoryIdentifier || '');
            if (catId && Array.isArray(rawTasks) && rawTasks.length > 0) {
              onAddNotionTasks(catId, rawTasks);
              executedActionsList.push(`✨ Đã thêm ${rawTasks.length} đầu việc vào "${catId}"`);
            }
          } else if (fc.name === 'delete_notion_task') {
            const catId = String(args.categoryIdentifier || '');
            const taskText = String(args.taskText || '');
            if (onDeleteNotionTask && catId && taskText) {
              onDeleteNotionTask(catId, taskText);
              executedActionsList.push(`🗑️ Đã xoá việc "${taskText}" khỏi "${catId}"`);
            }
          } else if (fc.name === 'add_notion_link') {
            const catId = String(args.categoryIdentifier || '');
            if (catId && args.title && args.url) {
              onAddNotionLink(catId, {
                title: String(args.title),
                url: String(args.url),
                type: String(args.type || 'website'),
                description: args.description ? String(args.description) : undefined,
              });
              executedActionsList.push(`🔗 Đã lưu link "${args.title}" vào "${catId}"`);
            }
          } else if (fc.name === 'create_notion_category') {
            if (args.title) {
              const taskList = Array.isArray(args.tasks) ? (args.tasks as string[]) : [];
              onCreateNotionCategory(
                String(args.title),
                String(args.subtitle || ''),
                String(args.icon || '🌟'),
                taskList,
                args.notes ? String(args.notes) : undefined
              );
              executedActionsList.push(`🌟 Đã tạo danh mục mới "${args.title}"`);
            }
          } else if (fc.name === 'update_countdown_goal') {
            onUpdateGoal({
              title: args.title ? String(args.title) : undefined,
              targetDate: args.targetDate ? String(args.targetDate) : undefined,
              quote: args.quote ? String(args.quote) : undefined,
            });
            executedActionsList.push(`🎯 Đã cập nhật mục tiêu: "${args.title || goal.title}"`);
          } else if (fc.name === 'update_weight_target' || fc.name === 'update_weight_profile') {
            onUpdateWeightProfile({
              targetWeight: args.targetWeight ? Number(args.targetWeight) : undefined,
              currentWeight: args.currentWeight ? Number(args.currentWeight) : undefined,
              heightCm: args.heightCm ? Number(args.heightCm) : undefined,
            });
            executedActionsList.push(`⚖️ Đã cập nhật hồ sơ cân nặng`);
          }
        }
      }

      const aiText =
        data.text ||
        data.content ||
        (executedActionsList.length > 0
          ? `Tuyệt vời! ${executedActionsList.join('. ')}. Chúc bạn luôn giữ vững kỷ luật và tràn đầy năng lượng nhé! ✨`
          : 'Tôi luôn sẵn sàng lắng nghe và hỗ trợ bạn!');

      if (executedActionsList.length > 0) {
        soundManager.playCelebration();
        confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
      }

      // Add AI turn to dialogue
      const aiTurn: DialogueTurn = {
        id: `ai_${Date.now()}`,
        sender: 'ai',
        text: aiText,
        actionSummary: executedActionsList.length > 0 ? executedActionsList.join(' • ') : undefined,
        timestamp: Date.now(),
      };
      setDialogueHistory((prev) => [...prev, aiTurn]);

      // Sync AI response to Supabase ai_messages
      try {
        supabase.from('ai_messages').insert({
          id: aiTurn.id,
          role: 'assistant',
          content: aiText,
          executed_actions: executedActionsList.length > 0
            ? executedActionsList.map((desc) => ({ type: 'voice_action', description: desc, icon: '🎙️' }))
            : null,
        }).then();
      } catch {}

      // Speak back the response
      setVoiceState('speaking');
      setSystemStatus('VOICE AI ĐANG TRẢ LỜI...');

      voiceSynthesizer.speak(aiText, {
        onEnd: () => {
          isProcessingRef.current = false;
          if (isOpenRef.current && autoContinue) {
            startListeningSession();
          } else {
            setVoiceState('paused');
            setSystemStatus('ĐÃ HOÀN TẤT • NHẤN ĐỂ TIẾP TỤC NÓI');
          }
        },
        onError: () => {
          isProcessingRef.current = false;
          if (isOpenRef.current && autoContinue) {
            startListeningSession();
          }
        },
      });
    } catch (err: unknown) {
      isProcessingRef.current = false;
      const errMsg = err instanceof Error ? err.message : 'Lỗi kết nối';
      const errorTurn: DialogueTurn = {
        id: `err_${Date.now()}`,
        sender: 'ai',
        text: `❌ Lỗi: ${errMsg}. Vui lòng thử lại.`,
        timestamp: Date.now(),
      };
      setDialogueHistory((prev) => [...prev, errorTurn]);
      setVoiceState('paused');
      setSystemStatus('LỖI KẾT NỐI • NHẤN ĐỂ THỬ LẠI');
    }
  };

  // Initialize Voice Session on Open
  useEffect(() => {
    if (!isOpen) return;

    voiceSynthesizer.stop();
    soundManager.playVoiceActivate();

    if (typeof window === 'undefined') return;

    const timer = setTimeout(() => {
      startAudioStream();
      startListeningSession();
    }, 100);

    return () => {
      clearTimeout(timer);
      cleanupAudioAndSpeech();
    };
  }, [isOpen, cleanupAudioAndSpeech, startAudioStream, startListeningSession]);

  const handleToggleMic = () => {
    soundManager.playClick();
    if (voiceState === 'listening') {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      isListeningRef.current = false;
      setVoiceState('paused');
      setSystemStatus('ĐÃ TẠM DỪNG • NHẤN ĐỂ NÓI TIẾP');
    } else {
      startListeningSession();
    }
  };

  const handleClear = () => {
    soundManager.playClick();
    setTranscript('');
    setInterimTranscript('');
    setSystemStatus('VOICE AI ONLINE • ĐANG LẮNG NGHE...');
  };

  const handleManualSubmit = (overrideText?: string) => {
    const fullText = (overrideText || `${transcript} ${interimTranscript}`).trim();
    if (fullText) {
      executeUserQuery.current(fullText);
    }
  };

  if (!isOpen) return null;

  const currentSpeechText = `${transcript} ${interimTranscript}`.trim();

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center px-2.5 py-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-fadeIn overscroll-contain">
      {/* Sci-Fi Voice Command HUD Panel */}
      <div className="relative w-full max-w-full sm:max-w-2xl lg:max-w-3xl bg-white dark:bg-gray-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-sky-200 dark:border-sky-900/50 flex flex-col overflow-hidden max-h-[92dvh] animate-scaleUp">
        {/* Header HUD Bar */}
        <div className="px-3.5 sm:px-6 py-3 sm:py-3.5 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-sky-500/10 via-indigo-500/5 to-transparent shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
              <Radio className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="text-xs sm:text-base font-black text-slate-900 dark:text-white tracking-wide uppercase font-mono truncate">
                  VOICE AI ASSISTANT
                </h2>
                <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold shrink-0 ${
                  voiceState === 'listening'
                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300'
                    : voiceState === 'thinking'
                    ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-300 animate-pulse'
                    : voiceState === 'speaking'
                    ? 'bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border border-sky-300'
                    : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-400'
                }`}>
                  {voiceState === 'listening' ? 'LISTENING' : voiceState === 'thinking' ? 'THINKING' : voiceState === 'speaking' ? 'SPEAKING' : 'PAUSED'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                Đối thoại 2 chiều trực tiếp bằng giọng nói tiếng Việt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
            {/* Auto Continue Hands-Free Mode Toggle */}
            <button
              onClick={() => setAutoContinue((prev) => !prev)}
              className={`px-2 py-1 rounded-xl text-[10px] font-mono font-bold transition-all flex items-center gap-1 ${
                autoContinue
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-slate-100 dark:bg-gray-800 text-slate-500'
              }`}
              title="Chế độ rảnh tay: Tự động đàm thoại qua lại liên tục"
            >
              <span>{autoContinue ? '⚡ RẢNH TAY' : 'TỰ BẤM'}</span>
            </button>

            {/* Voice Settings Trigger */}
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
                    CHỌN LOẠI GIỌNG NÓI ({availableVoices.length} loại giọng):
                  </label>
                  <select
                    value={selectedVoiceId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedVoiceId(val);
                      voiceSynthesizer.setSelectedVoiceId(val);
                      voiceSynthesizer.speak('Đã đổi sang giọng này!');
                    }}
                    className="w-full text-xs font-semibold bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-sky-500 text-sky-700 dark:text-sky-300"
                  >
                    {availableVoices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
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
                        'Voice AI đã sẵn sàng lắng nghe và trả lời bạn trực tiếp!'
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
        <div className="relative py-3 sm:py-5 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-transparent via-sky-50/30 dark:via-sky-950/20 to-transparent shrink-0">
          {/* Concentric Rings */}
          <div className="relative w-36 h-36 sm:w-48 sm:h-48 flex items-center justify-center">
            {/* Radar Sonar Ripple */}
            <div className="absolute inset-0 rounded-full border border-sky-400/30 animate-voice-sonar-1 pointer-events-none" />
            <div className="absolute inset-0 rounded-full border border-sky-400/30 animate-voice-sonar-2 pointer-events-none" />

            {/* Outermost Segmented HUD Ring */}
            <div className="absolute inset-0 rounded-full border border-dashed border-sky-400/40 animate-voice-spin-slow" />

            {/* Orbiting Gyros */}
            <div className="absolute inset-3 sm:inset-4 rounded-full border border-sky-400/60 animate-voice-orbit-tilt-1 pointer-events-none">
              <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-sky-500 shadow-sm" />
            </div>

            {/* Sound-Reactive Expanding Energy Wave Ring */}
            <div
              ref={energyRingRef}
              className="absolute inset-6 sm:inset-8 rounded-full border-2 border-sky-400/80 transition-transform duration-75 ease-out pointer-events-none"
            />

            {/* Core Interactive Sphere */}
            <div
              ref={coreSphereRef}
              className={`relative w-16 h-16 sm:w-22 sm:h-22 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-150 cursor-pointer ${
                voiceState === 'listening'
                  ? 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-sky-500 shadow-emerald-500/30'
                  : voiceState === 'thinking'
                  ? 'bg-gradient-to-tr from-purple-600 via-indigo-600 to-violet-500 animate-pulse shadow-purple-500/30'
                  : voiceState === 'speaking'
                  ? 'bg-gradient-to-tr from-sky-600 via-indigo-600 to-sky-400 shadow-sky-500/30'
                  : 'bg-gradient-to-tr from-gray-500 to-slate-600'
              }`}
              onClick={handleToggleMic}
              title={voiceState === 'listening' ? 'Nhấn để tạm dừng' : 'Nhấn để tiếp tục nói'}
            >
              <div className="absolute inset-1.5 rounded-full border border-white/30 bg-white/10 flex items-center justify-center backdrop-blur-xs">
                {voiceState === 'thinking' ? (
                  <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-spin" />
                ) : voiceState === 'speaking' ? (
                  <Volume2 className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-pulse" />
                ) : voiceState === 'listening' ? (
                  <Activity className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-pulse" />
                ) : (
                  <MicOff className="w-6 h-6 sm:w-8 sm:h-8 text-white/90" />
                )}
              </div>
            </div>
          </div>

          {/* Equalizer Frequency Spectrum Bars */}
          <div className="flex items-center justify-center gap-1 sm:gap-1.5 h-5 sm:h-6 mt-2 sm:mt-3 px-3 py-1 rounded-2xl bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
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
          <div className="mt-2 flex items-center gap-1.5 sm:gap-2 font-mono text-[10px] sm:text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 font-bold bg-slate-100 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 px-3 py-0.5 rounded-full max-w-[90%] truncate">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                voiceState === 'listening'
                  ? 'bg-emerald-500 animate-ping'
                  : voiceState === 'thinking'
                  ? 'bg-purple-500 animate-pulse'
                  : voiceState === 'speaking'
                  ? 'bg-sky-500 animate-ping'
                  : 'bg-amber-500'
              }`}
            />
            <span className="truncate">{systemStatus}</span>
          </div>
        </div>

        {/* Live Interactive Dialogue Screen */}
        <div className="px-3.5 sm:px-6 pb-2 flex-1 overflow-y-auto min-h-0 space-y-2.5 custom-scrollbar">
          {dialogueHistory.map((turn) => {
            const isUser = turn.sender === 'user';
            return (
              <div
                key={turn.id}
                className={`flex gap-2 sm:gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-2.5 sm:p-3 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-sky-600 text-white rounded-br-xs font-mono'
                      : 'bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-100 rounded-bl-xs border border-slate-200/80 dark:border-gray-700'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{turn.text}</p>

                  {/* Action tags confirmation badge */}
                  {turn.actionSummary && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-200 dark:border-gray-700 flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{turn.actionSummary}</span>
                    </div>
                  )}

                  {!isUser && (
                    <div className="mt-1 flex justify-end">
                      <button
                        onClick={() => voiceSynthesizer.speak(turn.text)}
                        className="text-[10px] text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-0.5"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>Nghe lại</span>
                      </button>
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-slate-200 dark:bg-gray-700 text-slate-700 dark:text-gray-200 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Live speech interim stream bubble */}
          {currentSpeechText && voiceState === 'listening' && (
            <div className="flex gap-2 justify-end animate-fadeIn">
              <div className="max-w-[85%] rounded-2xl p-2.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-mono">
                <span>{transcript}</span>
                {interimTranscript && <span className="italic font-normal"> {interimTranscript}</span>}
                <span className="inline-block w-1.5 h-3 bg-sky-500 ml-1 animate-pulse" />
              </div>
            </div>
          )}

          <div ref={dialogueEndRef} />
        </div>

        {/* Quick Voice Command Samples */}
        <div className="px-3.5 sm:px-6 py-1.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0 bg-slate-50/50 dark:bg-gray-800/40">
          <span className="text-[9px] sm:text-xs font-mono uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider whitespace-nowrap shrink-0">
            MẪU LỆNH:
          </span>
          {[
            'Ghi cân 56.5kg hôm nay',
            'Thêm việc chạy bộ 30p lúc 06:30',
            'Đổi mục tiêu sang 31/12/2026',
            'Chào bạn, hôm nay tôi có những việc gì?',
          ].map((cmd, cIdx) => (
            <button
              key={cIdx}
              onClick={() => handleManualSubmit(cmd)}
              className="px-2 sm:px-3 py-1 rounded-lg sm:rounded-xl bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-gray-700 text-[10px] sm:text-xs font-mono font-medium whitespace-nowrap transition-all flex items-center gap-1 shrink-0 active:scale-95 shadow-2xs"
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
              className={`p-2 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl border transition-all flex items-center gap-1.5 text-[11px] sm:text-xs font-mono font-bold ${
                voiceState === 'listening'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100'
              }`}
              title={voiceState === 'listening' ? 'Tạm dừng nghe' : 'Tiếp tục nói'}
            >
              {voiceState === 'listening' ? (
                <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600 dark:text-rose-400 animate-pulse" />
              ) : (
                <MicOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="hidden sm:inline">{voiceState === 'listening' ? 'TẠM DỪNG' : 'BẬT MIC'}</span>
            </button>

            <button
              onClick={handleClear}
              disabled={!currentSpeechText}
              className="p-2 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 disabled:opacity-40 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-slate-200 text-[11px] sm:text-xs font-mono font-bold transition-all flex items-center gap-1.5"
              title="Nói lại từ đầu"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">XÓA CÂU</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={onClose}
              className="px-3 py-2 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-slate-200 text-[11px] sm:text-xs font-mono font-bold transition-all"
            >
              ĐÓNG
            </button>

            <button
              onClick={() => handleManualSubmit()}
              disabled={!currentSpeechText.trim() || voiceState === 'thinking'}
              className="px-3.5 py-2 sm:px-5 sm:py-2 rounded-xl sm:rounded-2xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-mono font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-md shadow-sky-500/20 transition-all flex items-center gap-1.5 active:scale-95"
            >
              {voiceState === 'thinking' ? (
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
              <span>GỬI LỆNH</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

VoiceAIModal.displayName = 'VoiceAIModal';
