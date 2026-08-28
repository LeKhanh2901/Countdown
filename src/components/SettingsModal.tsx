import React, { useState } from 'react';
import { X, Volume2, VolumeX, Moon, Sun, RotateCcw, Heart, Sparkles } from 'lucide-react';
import { soundManager } from '../utils/soundEffects';
import { voiceSynthesizer } from '../utils/speechSynthesis';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleDarkMode,
  onResetData,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        id="settings-modal"
        className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-gray-700 overflow-hidden relative select-none"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
            ⚙️
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Cài đặt ứng dụng
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tùy chỉnh giao diện và trải nghiệm của bạn
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Theme Option */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Giao diện tối (Dark Mode)</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">Bảo vệ mắt vào ban đêm</div>
              </div>
            </div>
            <button
              onClick={onToggleDarkMode}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                darkMode ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-gray-600 justify-start'
              }`}
            >
              <span className="bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform" />
            </button>
          </div>

          {/* Sound Effects Option */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => soundManager.playCelebration()}
                className="p-1 rounded-xl text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-all hover:scale-110 active:scale-95 shrink-0"
                title="Bấm vào loa để nghe thử âm thanh"
              >
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-gray-400" />}
              </button>
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Âm thanh tương tác</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">Âm thanh vui tai khi hoàn thành việc</div>
              </div>
            </div>
            <button
              onClick={() => {
                onToggleSound();
                soundManager.setSoundEnabled(!soundEnabled);
              }}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ${
                soundEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-gray-600 justify-start'
              }`}
              title={soundEnabled ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              <span className="bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform" />
            </button>
          </div>

          {/* AI Voice Output Option */}
          <AIVoiceOutputSetting />

          {/* Web Push Notification Option */}
          <PushNotificationSetting />

          {/* Reset sample data */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RotateCcw className="w-5 h-5 text-red-500" />
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Khôi phục dữ liệu gốc</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">Đặt lại danh sách mẫu như hình ảnh</div>
              </div>
            </div>
            <button
              onClick={() => {
                if (window.confirm('Bạn có chắc muốn đặt lại dữ liệu về mặc định ban đầu?')) {
                  onResetData();
                  onClose();
                }
              }}
              className="px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900 transition-colors"
            >
              Đặt lại
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-gray-700/60 text-center">
          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1">
            MyCountdown v1.0 • Xây dựng với <Heart className="w-3 h-3 text-red-500 fill-red-500" /> & TypeScript
          </p>
        </div>
      </div>
    </div>
  );
};

const AIVoiceOutputSetting: React.FC = () => {
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => voiceSynthesizer.getVoiceEnabled());
  const [selectedVoice, setSelectedVoice] = useState<string>(() => voiceSynthesizer.getSelectedVoiceURI() || '');
  const [rate, setRate] = useState<number>(() => voiceSynthesizer.getRate());
  const [availableVoices, setAvailableVoices] = useState<{ name: string; lang: string; voiceURI: string }[]>([]);
  const [showDetails, setShowDetails] = useState<boolean>(false);

  React.useEffect(() => {
    function loadVoices() {
      const v = voiceSynthesizer.getAvailableVoices();
      setAvailableVoices(v);
    }
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const handleToggle = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceSynthesizer.setVoiceEnabled(next);
    if (next) {
      voiceSynthesizer.speak('Giọng nói AI Assistant đã sẵn sàng!');
    }
  };

  const handleVoiceChange = (uri: string) => {
    setSelectedVoice(uri);
    voiceSynthesizer.setSelectedVoiceURI(uri);
  };

  const handleRateChange = (newRate: number) => {
    setRate(newRate);
    voiceSynthesizer.setRate(newRate);
  };

  const handleTestVoice = (customText?: string) => {
    const text = customText || 'Xin chào! Tôi là trợ lý AI, luôn sẵn sàng giúp bạn hoàn thành mọi mục tiêu!';
    voiceSynthesizer.speak(text);
  };

  return (
    <div className="rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600 overflow-hidden transition-all">
      {/* Main Row */}
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleTestVoice()}
            className="p-1.5 rounded-xl text-violet-500 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/50 transition-all hover:scale-110 active:scale-95 shrink-0"
            title="Bấm để nghe thử giọng nói AI"
          >
            <Sparkles className="w-5 h-5" />
          </button>
          <div>
            <div className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <span>Giọng nói phản hồi của AI</span>
              {voiceEnabled && (
                <button
                  type="button"
                  onClick={() => setShowDetails((v) => !v)}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                >
                  {showDetails ? '(Ẩn tùy chỉnh)' : '(Đổi giọng / Tốc độ ⚙️)'}
                </button>
              )}
            </div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              AI tự động cất giọng tiếng Việt khi trả lời ({rate}x tốc độ)
            </div>
          </div>
        </div>
        <button
          onClick={handleToggle}
          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ${
            voiceEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-gray-600 justify-start'
          }`}
          title={voiceEnabled ? 'Tắt giọng nói AI' : 'Bật giọng nói AI'}
        >
          <span className="bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform" />
        </button>
      </div>

      {/* Expanded Voice & Speed Customization Panel */}
      {voiceEnabled && (showDetails || true) && (
        <div className="px-3.5 pb-3 pt-1 border-t border-slate-200/60 dark:border-gray-600/60 space-y-2.5 bg-slate-100/40 dark:bg-gray-800/30">
          {/* Voice Selector */}
          {availableVoices.length > 1 && (
            <div>
              <label className="text-[10px] font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider block mb-1">
                CHỌN GIỌNG ĐỌC ({availableVoices.length} giọng có sẵn):
              </label>
              <select
                value={selectedVoice}
                onChange={(e) => handleVoiceChange(e.target.value)}
                className="w-full text-xs font-medium bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-600 rounded-xl px-2.5 py-1.5 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">Tự động chọn giọng chuẩn nhất (Mặc định)</option>
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Speed / Rate Selector */}
          <div className="flex items-center justify-between flex-wrap gap-1.5 pt-0.5">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                TỐC ĐỘ:
              </span>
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
                    handleRateChange(item.val);
                    handleTestVoice(`Đã đổi sang tốc độ ${item.val}x!`);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                    rate === item.val
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-indigo-50 border border-slate-200 dark:border-gray-600'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Test Voice Button */}
            <button
              type="button"
              onClick={() => handleTestVoice()}
              className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold transition-all flex items-center gap-1 active:scale-95"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Nghe thử 🔊</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const PushNotificationSetting: React.FC = () => {
  const [isSubscribed, setIsSubscribed] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [testSending, setTestSending] = React.useState<boolean>(false);
  const [statusMsg, setStatusMsg] = React.useState<string>('');

  React.useEffect(() => {
    async function checkSub() {
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          setIsSubscribed(!!sub);
        } catch {}
      }
    }
    checkSub();
  }, []);

  const handleTogglePush = async () => {
    setLoading(true);
    setStatusMsg('');
    try {
      if (isSubscribed) {
        const { unsubscribeFromPush } = await import('../utils/pushNotification');
        await unsubscribeFromPush();
        setIsSubscribed(false);
        setStatusMsg('Đã tắt thông báo đẩy.');
      } else {
        const { subscribeToPush } = await import('../utils/pushNotification');
        const sub = await subscribeToPush();
        if (sub) {
          setIsSubscribed(true);
          setStatusMsg('Đã bật thông báo đẩy thành công! 🔔');
        } else {
          setStatusMsg('Không thể kích hoạt. Vui lòng cấp quyền thông báo trên trình duyệt.');
        }
      }
    } catch {
      setStatusMsg('Có lỗi xảy ra khi bật/tắt thông báo.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendTestPush = async () => {
    setTestSending(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/push/test', { method: 'POST' });
      const data = await res.json();
      if (data.sent > 0) {
        setStatusMsg('✅ Đã bắn thông báo thử nghiệm thành công!');
      } else {
        setStatusMsg(data.message || 'Chưa gửi được. Hãy bật thông báo trước.');
      }
    } catch {
      setStatusMsg('Không thể kết nối máy chủ gửi thông báo.');
    } finally {
      setTestSending(false);
    }
  };

  return (
    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-sm">
            🔔
          </div>
          <div>
            <div className="text-xs font-bold text-gray-900 dark:text-white">Thông báo đẩy (Web Push)</div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              Nhắc nhở lúc 5:00 sáng & 20:00 tối hàng ngày
            </div>
          </div>
        </div>

        <button
          onClick={handleTogglePush}
          disabled={loading}
          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
            isSubscribed ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-gray-600 justify-start'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <span className="bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform" />
        </button>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 dark:border-gray-600/50">
        <span className="text-[10px] text-gray-500 dark:text-gray-400">
          {isSubscribed ? 'Đang nhận thông báo định kì' : 'Chưa kích hoạt trên trình duyệt này'}
        </span>

        {isSubscribed && (
          <button
            onClick={handleSendTestPush}
            disabled={testSending}
            className="px-2.5 py-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors"
          >
            {testSending ? 'Đang bắn...' : 'Bắn thông báo thử'}
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40 p-2 rounded-xl border border-indigo-100 dark:border-indigo-800/60">
          {statusMsg}
        </div>
      )}
    </div>
  );
};
