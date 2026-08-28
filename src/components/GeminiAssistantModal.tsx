'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  X,
  Trash2,
  CheckCircle2,
  Zap,
  ArrowRight,
  Maximize2,
  Minimize2,
  Mic,
  ChevronUp,
  Loader2,
  Volume2,
  VolumeX,
  Settings2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Goal, MasterCategoryItem, WeightLog, WeightGoalProfile } from '@/types';
import { soundManager } from '@/utils/soundEffects';
import { voiceSynthesizer } from '@/utils/speechSynthesis';
import { createClient } from '@/utils/supabase/client';
import { VoiceAIModal } from './VoiceAIModal';

const supabase = createClient();
const PAGE_SIZE = 20;

interface GeminiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal;
  weightProfile: WeightGoalProfile;
  weightLogs: WeightLog[];
  masterCategories: MasterCategoryItem[];
  selectedDateStr: string;
  onAddWeightLog: (log: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteAllWeightLogs?: () => void;
  onDeleteWeightLog?: (idOrDate: string) => void;
  onAddDailyTasks: (tasks: { title: string; time?: string; icon?: string; category?: string }[], date?: string) => void;
  onDeleteDailyTasks?: (date?: string) => void;
  onAddNotionTasks: (categoryIdentifier: string, tasks: { text: string; tag?: string; icon?: string }[]) => void;
  onDeleteNotionTask?: (categoryIdentifier: string, taskText: string) => void;
  onAddNotionLink: (categoryIdentifier: string, link: { title: string; url: string; type: string; description?: string }) => void;
  onCreateNotionCategory: (title: string, subtitle: string, icon: string, tasks: string[], notes?: string) => void;
  onUpdateGoal: (updates: { title?: string; targetDate?: string; quote?: string }) => void;
  onUpdateWeightProfile: (updates: { targetWeight?: number; currentWeight?: number; heightCm?: number }) => void;
  onOpenCategoryById?: (categoryId: string) => void;
  initialCommand?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  executedActions?: {
    type: string;
    description: string;
    icon: string;
    linkId?: string;
  }[];
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'msg_welcome',
  role: 'assistant',
  content: `Xin chào! Tôi là **AI Assistant** đồng hành cùng bạn.\n\nTôi có thể giúp bạn:\n- ⚖️ **Ghi nhận cân nặng & chỉ số** vào biểu đồ ngay lập tức\n- 📝 **Tự động lên lịch & thêm việc** vào Daily Checklist\n- 🌟 **Tạo lộ trình & checklist** cho 6 danh mục Notion Glow-up Hub\n- 🎯 **Tư vấn dinh dưỡng, thói quen & phân tích tiến độ** đạt mục tiêu\n\nBạn muốn tôi hỗ trợ điều gì hôm nay?`,
  timestamp: Date.now(),
};

const PROMPT_SUGGESTIONS = [
  { icon: '⚖️', label: 'Ghi cân nặng', prompt: 'Ghi nhận cân nặng hôm nay là 62.5kg, bụng đói buổi sáng' },
  { icon: '🏃‍♂️', label: 'Thêm việc hôm nay', prompt: 'Thêm vào hôm nay: Chạy bộ 30p lúc 06:30, Uống 2.5L nước, Đọc sách 21:00' },
  { icon: '✨', label: 'Checklist Skincare', prompt: 'Tạo checklist 5 bước skincare ban đêm vào danh mục Skincare' },
  { icon: '🥗', label: 'Thực đơn giảm mỡ', prompt: 'Gợi ý thực đơn 1500 calo giàu protein và thêm vào Daily Checklist' },
  { icon: '📊', label: 'Đánh giá tiến độ', prompt: 'Phân tích cân nặng và tiến độ mục tiêu, cho lời khuyên cải thiện' },
  { icon: '🎯', label: 'Tạo chuyên mục mới', prompt: 'Tạo danh mục Notion mới: "Học Tiếng Anh Mỗi Ngày" với 4 thói quen cốt lõi' },
];

function generateMsgId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}`;
}

function dbRowToMessage(row: Record<string, unknown>): ChatMessage {
  return {
    id: row.id as string,
    role: row.role as 'user' | 'assistant',
    content: row.content as string,
    timestamp: new Date(row.created_at as string).getTime(),
    executedActions: (row.executed_actions as ChatMessage['executedActions']) ?? undefined,
  };
}

export const GeminiAssistantModal: React.FC<GeminiAssistantModalProps> = React.memo(({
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
  onOpenCategoryById,
  initialCommand,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isFetchingOlder, setIsFetchingOlder] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [oldestTimestamp, setOldestTimestamp] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState<boolean>(false);
  const [isVoiceOutput, setIsVoiceOutput] = useState<boolean>(() => voiceSynthesizer.getVoiceEnabled());
  const [showVoiceSettings, setShowVoiceSettings] = useState<boolean>(false);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(() => voiceSynthesizer.getSelectedVoiceId());
  const [voiceRate, setVoiceRate] = useState<number>(() => voiceSynthesizer.getRate());
  const [availableVoices, setAvailableVoices] = useState<{ id: string; name: string; type: string }[]>([]);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const initialCommandExecutedRef = useRef<string | null>(null);
  const isInitialLoadDoneRef = useRef<boolean>(false);

  // Load available voices (Studio Neural + Browser)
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

  // ============= Supabase: Load initial messages & Speech Cleanup =============
  useEffect(() => {
    if (!isOpen) {
      isInitialLoadDoneRef.current = false;
      voiceSynthesizer.stop();
      return;
    }

    async function loadInitial() {
      const { data, error } = await supabase
        .from('ai_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);

      if (error) {
        setDbReady(false);
      } else {
        setDbReady(true);

        if (!data || data.length === 0) {
          setMessages([WELCOME_MESSAGE]);
          setHasMore(false);
        } else {
          const loaded: ChatMessage[] = data.reverse().map(dbRowToMessage);
          setMessages(loaded);
          setHasMore(data.length === PAGE_SIZE);
          setOldestTimestamp(data[0]?.created_at ?? null);
        }
      }

      requestAnimationFrame(() => {
        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
        isInitialLoadDoneRef.current = true;
        inputRef.current?.focus();
      });
    }

    loadInitial();
  }, [isOpen]);

  // Scroll to bottom on new message or loading state
  useEffect(() => {
    if (!isOpen) return;

    if (!isInitialLoadDoneRef.current) {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
      }
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length, isLoading]);

  const saveMessageToDB = useCallback(async (msg: ChatMessage): Promise<void> => {
    if (!dbReady) return;
    await supabase.from('ai_messages').insert({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      executed_actions: msg.executedActions ?? null,
    });
  }, [dbReady]);

  // ============= Load More (older messages upwards) =============
  const handleLoadMore = async () => {
    if (!oldestTimestamp || isFetchingOlder) return;
    setIsFetchingOlder(true);
    const container = messagesContainerRef.current;
    const prevScrollHeight = container?.scrollHeight || 0;

    try {
      const { data, error } = await supabase
        .from('ai_messages')
        .select('*')
        .lt('created_at', oldestTimestamp)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);

      if (error || !data || data.length === 0) {
        setHasMore(false);
        return;
      }

      const older: ChatMessage[] = data.reverse().map(dbRowToMessage);
      setMessages((prev) => [...older, ...prev]);
      setHasMore(data.length === PAGE_SIZE);
      setOldestTimestamp(data[0]?.created_at ?? null);

      requestAnimationFrame(() => {
        if (container) {
          container.scrollTop = container.scrollHeight - prevScrollHeight;
        }
      });
    } finally {
      setIsFetchingOlder(false);
    }
  };

  // ============= Clear History =============
  const handleClearHistory = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa toàn bộ lịch sử trò chuyện?')) return;
    if (dbReady) {
      await supabase.from('ai_messages').delete().neq('id', 'never');
    }
    setMessages([WELCOME_MESSAGE]);
    setHasMore(false);
    setOldestTimestamp(null);
  };


  // ============= Reset textarea height helper =============
  const resetTextarea = () => {
    setInputPrompt('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  };

  // ============= Send Message =============
  const handleSendMessage = useCallback(async (textToSend?: string) => {
    const prompt = (textToSend ?? inputPrompt).trim();
    if (!prompt || isLoading) return;

    soundManager.playClick();
    const now = Date.now();

    const userMessage: ChatMessage = {
      id: generateMsgId('msg_user'),
      role: 'user',
      content: prompt,
      timestamp: now,
    };

    // Clear input IMMEDIATELY before anything else
    resetTextarea();

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    await saveMessageToDB(userMessage);

    try {
      const appContext = {
        currentDate: new Date().toISOString().split('T')[0],
        selectedDateStr,
        goal,
        weightProfile,
        recentWeightLogs: weightLogs.slice(-5),
        masterCategories: masterCategories.map((c) => ({
          id: c.id,
          title: c.title,
          subtasksCount: c.subtasks.length,
          completedCount: c.subtasks.filter((s) => s.completed).length,
          linksCount: c.links.length,
        })),
      };

      // Build messages for API (last 10 for context window)
      const historyForApi = [...messages.slice(-10), userMessage];

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi.map((m) => ({ role: m.role, content: m.content })),
          appContext,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error((errData as { error?: string }).error || `HTTP ${res.status}`);
      }

      const data = await res.json() as {
        text: string;
        functionCalls?: { name: string; args: Record<string, unknown> }[];
      };

      const executedActions: ChatMessage['executedActions'] = [];

      // Process Function Calls
      if (data.functionCalls && Array.isArray(data.functionCalls)) {
        for (const fc of data.functionCalls) {
          const args = fc.args || {};

          if (fc.name === 'add_weight_log') {
            const weightVal = Number(args.weight);
            if (!isNaN(weightVal) && weightVal > 0) {
              onAddWeightLog({
                weight: weightVal,
                date: (args.date as string) || selectedDateStr || new Date().toISOString().split('T')[0],
                notes: args.notes as string | undefined,
                waist: args.waist ? Number(args.waist) : undefined,
                bodyFat: args.bodyFat ? Number(args.bodyFat) : undefined,
              });
              executedActions.push({
                type: 'weight_log',
                description: `Đã ghi nhận cân nặng: ${weightVal} kg${args.notes ? ` (${args.notes})` : ''}`,
                icon: '⚖️',
              });
            }
          } else if (fc.name === 'delete_all_weight_logs') {
            if (onDeleteAllWeightLogs) {
              onDeleteAllWeightLogs();
              executedActions.push({
                type: 'delete_all_weight',
                description: 'Đã xoá toàn bộ lịch sử cân nặng và đặt lại về 0 kg',
                icon: '🗑️',
              });
            }
          } else if (fc.name === 'delete_weight_log') {
            if (onDeleteWeightLog && args.idOrDate) {
              onDeleteWeightLog(String(args.idOrDate));
              executedActions.push({
                type: 'delete_weight',
                description: `Đã xoá bản ghi cân nặng ngày ${args.idOrDate}`,
                icon: '🗑️',
              });
            }
          } else if (fc.name === 'add_daily_tasks') {
            const rawTasks = args.tasks as { title: string; time?: string; icon?: string; category?: string }[];
            if (Array.isArray(rawTasks) && rawTasks.length > 0) {
              const targetDate = (args.date as string) || selectedDateStr || new Date().toISOString().split('T')[0];
              onAddDailyTasks(rawTasks, targetDate);
              executedActions.push({
                type: 'daily_tasks',
                description: `Đã thêm ${rawTasks.length} việc vào Checklist ngày ${targetDate}`,
                icon: '📝',
              });
            }
          } else if (fc.name === 'delete_daily_tasks') {
            if (onDeleteDailyTasks) {
              const targetDate = (args.date as string) || selectedDateStr;
              onDeleteDailyTasks(targetDate);
              executedActions.push({
                type: 'delete_daily_tasks',
                description: `Đã xoá các đầu việc trong Checklist ngày ${targetDate}`,
                icon: '🗑️',
              });
            }
          } else if (fc.name === 'add_notion_subtasks') {
            const rawTasks = args.tasks as { text: string; tag?: string; icon?: string }[];
            const catId = String(args.categoryIdentifier || '');
            if (catId && Array.isArray(rawTasks) && rawTasks.length > 0) {
              onAddNotionTasks(catId, rawTasks);
              executedActions.push({
                type: 'notion_tasks',
                description: `Đã thêm ${rawTasks.length} đầu việc vào danh mục "${catId}"`,
                icon: '✨',
                linkId: catId,
              });
            }
          } else if (fc.name === 'delete_notion_task') {
            const catId = String(args.categoryIdentifier || '');
            const taskText = String(args.taskText || '');
            if (onDeleteNotionTask && catId && taskText) {
              onDeleteNotionTask(catId, taskText);
              executedActions.push({
                type: 'delete_notion_task',
                description: `Đã xoá việc "${taskText}" khỏi danh mục "${catId}"`,
                icon: '🗑️',
                linkId: catId,
              });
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
              executedActions.push({
                type: 'notion_link',
                description: `Đã lưu link: "${args.title}" vào danh mục "${catId}"`,
                icon: '🔗',
                linkId: catId,
              });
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
              executedActions.push({
                type: 'create_category',
                description: `Đã tạo danh mục mới: "${args.title}" với ${taskList.length} đầu việc`,
                icon: '🌟',
              });
            }
          } else if (fc.name === 'update_countdown_goal') {
            onUpdateGoal({
              title: args.title ? String(args.title) : undefined,
              targetDate: args.targetDate ? String(args.targetDate) : undefined,
              quote: args.quote ? String(args.quote) : undefined,
            });
            executedActions.push({
              type: 'goal_update',
              description: `Đã cập nhật mục tiêu chính: "${args.title || goal.title}"`,
              icon: '🎯',
            });
          } else if (fc.name === 'update_weight_profile') {
            onUpdateWeightProfile({
              targetWeight: args.targetWeight ? Number(args.targetWeight) : undefined,
              currentWeight: args.currentWeight ? Number(args.currentWeight) : undefined,
              heightCm: args.heightCm ? Number(args.heightCm) : undefined,
            });
            executedActions.push({
              type: 'weight_profile_update',
              description: `Đã cập nhật hồ sơ cân nặng (Mục tiêu: ${args.targetWeight || weightProfile.targetWeight} kg)`,
              icon: '⚖️',
            });
          }
        }
      }

      if (executedActions.length > 0) {
        soundManager.playCelebration();
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      }

      const aiMessage: ChatMessage = {
        id: generateMsgId('msg_ai'),
        role: 'assistant',
        content: data.text || (executedActions.length > 0 ? 'Đã thực hiện xong! 🎉' : 'Xin lỗi, bạn có thể nói rõ hơn không?'),
        timestamp: Date.now(),
        executedActions: executedActions.length > 0 ? executedActions : undefined,
      };

      setMessages((prev) => [...prev, aiMessage]);
      await saveMessageToDB(aiMessage);

      // Auto-speak AI Response
      voiceSynthesizer.speak(aiMessage.content);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
      const errMsg: ChatMessage = {
        id: generateMsgId('msg_err'),
        role: 'assistant',
        content: `❌ Lỗi: ${message}\n\nVui lòng kiểm tra kết nối mạng và thử lại.`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [
    inputPrompt,
    isLoading,
    selectedDateStr,
    goal,
    weightProfile,
    weightLogs,
    masterCategories,
    messages,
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
    saveMessageToDB,
  ]);

  // Auto-execute initial command from Voice AI when modal opens
  useEffect(() => {
    if (isOpen && initialCommand && initialCommandExecutedRef.current !== initialCommand) {
      initialCommandExecutedRef.current = initialCommand;
      handleSendMessage(initialCommand);
    }
  }, [isOpen, initialCommand, handleSendMessage]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center px-2 pb-2 pt-3 sm:p-4 overscroll-contain">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div
        className={`relative z-10 w-full rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 transition-all duration-300 overflow-hidden ${
          isExpanded
            ? 'sm:w-full sm:max-w-4xl sm:h-[90dvh] h-[92dvh]'
            : 'sm:w-full sm:max-w-xl sm:h-[75dvh] h-[85dvh]'
        }`}
      >
        {/* Header */}
        <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-600 to-violet-600 shrink-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-white leading-tight truncate">AI Assistant</h2>
            <p className="text-[11px] sm:text-xs text-indigo-200 font-medium truncate">Trợ lý thông minh · Đồng hành mỗi ngày</p>
          </div>
          <div className="flex items-center gap-1 shrink-0 relative">
            {/* Voice Speech Output Toggle */}
            <button
              onClick={() => {
                const next = !isVoiceOutput;
                setIsVoiceOutput(next);
                voiceSynthesizer.setVoiceEnabled(next);
              }}
              className={`p-1.5 sm:p-2 rounded-xl transition-colors ${
                isVoiceOutput ? 'text-white bg-white/20 shadow-2xs' : 'text-white/50 hover:text-white hover:bg-white/10'
              }`}
              title={isVoiceOutput ? 'Đang bật giọng đọc AI (Bấm để tắt)' : 'Đang tắt giọng đọc AI (Bấm để bật)'}
            >
              {isVoiceOutput ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Voice Settings Popover Trigger */}
            <button
              onClick={() => setShowVoiceSettings((prev) => !prev)}
              className={`p-1.5 sm:p-2 rounded-xl transition-colors ${
                showVoiceSettings ? 'text-amber-300 bg-white/30 shadow-2xs' : 'text-white/70 hover:text-white hover:bg-white/20'
              }`}
              title="Đổi giọng đọc & Tốc độ phát"
            >
              <Settings2 className="w-4 h-4" />
            </button>

            {/* Voice Settings Floating Popover */}
            {showVoiceSettings && (
              <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 shadow-2xl p-3.5 z-50 animate-scaleUp text-slate-800 dark:text-gray-100">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-gray-800">
                  <span className="text-xs font-bold font-mono uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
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
                    CHỌN GIỌNG NÓI ({availableVoices.length} loại giọng):
                  </label>
                  <select
                    value={selectedVoiceId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedVoiceId(val);
                      voiceSynthesizer.setSelectedVoiceId(val);
                      voiceSynthesizer.speak('Đã đổi sang giọng này!');
                    }}
                    className="w-full text-xs font-semibold bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-indigo-700 dark:text-indigo-300"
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
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50'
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
                        'Xin chào! Tôi là trợ lý AI, luôn sẵn sàng giúp bạn hoàn thành mọi mục tiêu mỗi ngày!'
                      );
                    }}
                    className="w-full py-1.5 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-indigo-600 dark:text-indigo-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe thử giọng này 🔊</span>
                  </button>
                </div>
              </div>
            )}

            <button onClick={handleClearHistory} className="p-1.5 sm:p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/20 transition-colors" title="Xóa lịch sử">
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={() => setIsExpanded((v) => !v)} className="p-1.5 sm:p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/20 transition-colors hidden sm:flex" title={isExpanded ? 'Thu nhỏ' : 'Mở rộng'}>
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button onClick={onClose} className="p-1.5 sm:p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/20 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages Body */}
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 space-y-3.5 sm:space-y-4 bg-slate-50/60 dark:bg-gray-900/60 custom-scrollbar"
        >

          {/* Load More Button */}
          {hasMore && (
            <div className="flex justify-center">
              <button
                onClick={handleLoadMore}
                disabled={isFetchingOlder}
                className="flex items-center gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-[11px] sm:text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 transition-all shadow-sm disabled:opacity-50"
              >
                {isFetchingOlder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ChevronUp className="w-3.5 h-3.5" />}
                {isFetchingOlder ? 'Đang tải...' : 'Tải tin nhắn cũ hơn'}
              </button>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-2 sm:gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              )}
              <div className={`max-w-[88%] sm:max-w-[78%] rounded-2xl p-3 sm:p-4 text-xs sm:text-sm leading-relaxed shadow-xs break-words [word-break:break-word] ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-none font-medium'
                  : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-none border border-gray-100 dark:border-gray-700/70'
              }`}>
                {/* Simple markdown rendering */}
                <div className="whitespace-pre-wrap space-y-1">
                  {msg.content.split('\n').map((line, idx) => {
                    if (!line.trim()) return <div key={idx} className="h-1" />;
                    const parts = line.split(/(\*\*[^*]+\*\*)/g);
                    return (
                      <p key={idx} className={line.startsWith('- ') ? 'pl-2 text-xs sm:text-sm' : ''}>
                        {parts.map((part, pIdx) =>
                          part.startsWith('**') && part.endsWith('**')
                            ? <strong key={pIdx}>{part.slice(2, -2)}</strong>
                            : part
                        )}
                      </p>
                    );
                  })}
                </div>

                {/* Speaker button to replay AI response */}
                {msg.role === 'assistant' && msg.id !== 'msg_welcome' && (
                  <div className="flex items-center justify-end mt-2 pt-1.5 border-t border-gray-100 dark:border-gray-700/50">
                    <button
                      type="button"
                      onClick={() => voiceSynthesizer.speak(msg.content)}
                      className="px-2 py-0.5 rounded-lg text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center gap-1 transition-colors active:scale-95"
                      title="Bấm để nghe đọc lại câu trả lời này"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Nghe giọng đọc</span>
                    </button>
                  </div>
                )}

                {/* Executed Action Pills */}
                {msg.executedActions && msg.executedActions.length > 0 && (
                  <div className="mt-2.5 pt-2.5 border-t border-gray-100 dark:border-gray-700/80 space-y-1.5">
                    <div className="text-[10px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Hành động đã thực hiện:</span>
                    </div>
                    {msg.executedActions.map((action, aIdx) => (
                      <div key={aIdx} className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 rounded-xl p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-1.5 text-xs text-emerald-800 dark:text-emerald-200">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm sm:text-base shrink-0">{action.icon}</span>
                          <span className="font-semibold break-words">{action.description}</span>
                        </div>
                        {action.linkId && onOpenCategoryById && (
                          <button
                            onClick={() => { onClose(); onOpenCategoryById(action.linkId!); }}
                            className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-700 transition-colors flex items-center gap-1 shrink-0 ml-auto"
                          >
                            <span>Xem ngay</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-2 sm:gap-3 justify-start">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-tl-none p-3 sm:p-4 shadow-xs flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:-0.3s]" />
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:-0.15s]" />
                <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" />
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 font-medium">AI đang xử lý...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="px-2.5 sm:px-4 py-2 bg-gray-50/90 dark:bg-gray-800/90 border-t border-gray-200/80 dark:border-gray-700/60 overflow-x-auto scrollbar-none flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="text-[10px] sm:text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider whitespace-nowrap flex items-center gap-1 shrink-0">
            <Zap className="w-3 h-3 text-amber-500 shrink-0" />
            Gợi ý:
          </span>
          {PROMPT_SUGGESTIONS.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(s.prompt)}
              disabled={isLoading}
              className="px-2 sm:px-2.5 py-1 rounded-xl bg-white dark:bg-gray-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-300 text-[11px] sm:text-xs font-semibold whitespace-nowrap border border-gray-200 dark:border-gray-600 shadow-xs transition-all flex items-center gap-1 sm:gap-1.5 shrink-0 disabled:opacity-50"
            >
              <span>{s.icon}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        {/* Input Footer */}
        <div className="p-2.5 sm:p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700/80 shrink-0">
          <form
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
            className="flex items-end gap-1.5 sm:gap-2"
          >
            <div className="relative flex-1 min-w-0">
              <textarea
                ref={inputRef}
                value={inputPrompt}
                onChange={(e) => {
                  setInputPrompt(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Nhập yêu cầu... (Enter để gửi)"
                rows={1}
                className="w-full resize-none rounded-xl sm:rounded-2xl bg-gray-100 dark:bg-gray-800 border-0 focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500 transition-all outline-none block"
                style={{ minHeight: '44px', maxHeight: '120px' }}
              />
            </div>

            {/* Voice AI Button */}
            <button
              type="button"
              onClick={() => setIsVoiceModalOpen(true)}
              className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 transition-colors shrink-0"
              title="Mở Trợ lý Giọng nói Voice AI"
            >
              <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Send */}
            <button
              type="submit"
              disabled={!inputPrompt.trim() || isLoading}
              className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold transition-all shadow-md shadow-indigo-600/30 flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </form>
        </div>
      </div>

      {/* Voice AI Hologram Reactor Modal */}
      {isVoiceModalOpen && (
        <VoiceAIModal
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          goal={goal}
          weightProfile={weightProfile}
          weightLogs={weightLogs}
          masterCategories={masterCategories}
          selectedDateStr={selectedDateStr}
          onAddWeightLog={onAddWeightLog}
          onDeleteAllWeightLogs={onDeleteAllWeightLogs}
          onDeleteWeightLog={onDeleteWeightLog}
          onAddDailyTasks={onAddDailyTasks}
          onDeleteDailyTasks={onDeleteDailyTasks}
          onAddNotionTasks={onAddNotionTasks}
          onDeleteNotionTask={onDeleteNotionTask}
          onAddNotionLink={onAddNotionLink}
          onCreateNotionCategory={onCreateNotionCategory}
          onUpdateGoal={onUpdateGoal}
          onUpdateWeightProfile={onUpdateWeightProfile}
          onOpenCategoryById={onOpenCategoryById}
        />
      )}
    </div>
  );
});

GeminiAssistantModal.displayName = 'GeminiAssistantModal';
