import React, { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  TrendingDown,
  TrendingUp,
  Plus,
  Trash2,
  Sparkles,
  Scale,
  Edit2,
  Target,
  Activity,
  Maximize2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { WeightLog, WeightGoalProfile } from '../../types';
import { soundManager } from '../../utils/soundEffects';
import { WeightChartModal } from './WeightChartModal';

interface WeightChartSectionProps {
  logs: WeightLog[];
  profile: WeightGoalProfile;
  onAddLog: (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteLog: (id: string) => void;
  onUpdateProfile?: (profile: WeightGoalProfile) => void;
  isCompact?: boolean;
}

export const WeightChartSection: React.FC<WeightChartSectionProps> = React.memo(({
  logs,
  profile,
  onAddLog,
  onDeleteLog,
  onUpdateProfile,
  isCompact = false,
}) => {
  const [timeRange, setTimeRange] = useState<'all' | '30d' | '90d'>('all');
  const [isAddingLog, setIsAddingLog] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSectionCollapsed, setIsSectionCollapsed] = useState(false);

  // Form State for new log
  const todayStr = new Date().toISOString().split('T')[0];
  const [logDate, setLogDate] = useState(todayStr);
  const [logWeight, setLogWeight] = useState<string>('56.8');
  const [logNotes, setLogNotes] = useState<string>('');

  // Form State for editing goal profile
  const [targetWeightInput, setTargetWeightInput] = useState(profile.targetWeight.toString());
  const [startWeightInput, setStartWeightInput] = useState(profile.startWeight.toString());
  const [heightInput, setHeightInput] = useState(profile.heightCm.toString());

  // Sort logs by date ascending
  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [logs]);

  // Filter logs by selected time range
  const filteredLogs = useMemo(() => {
    if (timeRange === 'all') return sortedLogs;
    const now = new Date().getTime();
    const days = timeRange === '30d' ? 30 : 90;
    const cutoff = now - days * 24 * 60 * 60 * 1000;
    return sortedLogs.filter((l) => new Date(l.date).getTime() >= cutoff);
  }, [sortedLogs, timeRange]);

  // Chart data formatting
  const chartData = useMemo(() => {
    return filteredLogs.map((log) => {
      const d = new Date(log.date);
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      return {
        ...log,
        displayDate: label,
        targetWeight: profile.targetWeight,
      };
    });
  }, [filteredLogs, profile.targetWeight]);

  // Minimum width for smooth horizontal scrolling on mobile
  const chartMinWidth = useMemo(() => {
    if (timeRange === '30d') return Math.max(320, chartData.length * 38);
    if (timeRange === '90d') return Math.max(540, chartData.length * 30);
    return Math.max(680, chartData.length * 26);
  }, [timeRange, chartData.length]);

  // Key metrics calculation
  const hasLogs = sortedLogs.length > 0;
  const latestLog = hasLogs ? sortedLogs[sortedLogs.length - 1] : null;
  const firstLog = hasLogs ? sortedLogs[0] : null;
  const currentWeight = latestLog ? latestLog.weight : (profile.currentWeight || 0);
  const startWeight = firstLog ? firstLog.weight : (profile.startWeight || 0);
  const targetWeight = profile.targetWeight || 0;

  const isWeightDataEmpty = !hasLogs && currentWeight === 0;

  const totalDiff = (isWeightDataEmpty || startWeight === 0 || sortedLogs.length <= 1)
    ? 0
    : Math.round((currentWeight - startWeight) * 10) / 10;

  const remainingKg = (isWeightDataEmpty || targetWeight === 0)
    ? 0
    : Math.round(Math.abs(currentWeight - targetWeight) * 10) / 10;

  // Progress percentage
  const totalTargetDiff = Math.abs(startWeight - targetWeight);
  const progressToGoal = (isWeightDataEmpty || totalTargetDiff === 0 || startWeight === 0)
    ? 0
    : Math.min(100, Math.max(0, Math.round((Math.abs(startWeight - currentWeight) / totalTargetDiff) * 100)));

  // BMI Calculation
  const heightInMeters = profile.heightCm > 0 ? profile.heightCm / 100 : 1.65;
  const currentBMI = (heightInMeters > 0 && currentWeight > 0)
    ? (currentWeight / (heightInMeters * heightInMeters)).toFixed(1)
    : '--';

  const getBMILabel = (bmiStr: string) => {
    if (bmiStr === '--') {
      return { text: 'Chưa có số đo', color: 'text-gray-500 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700' };
    }
    const bmi = parseFloat(bmiStr);
    if (isNaN(bmi) || bmi <= 0) return { text: 'Chưa có số đo', color: 'text-gray-500 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700' };
    if (bmi < 18.5) return { text: 'Nhẹ cân', color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200' };
    if (bmi < 23) return { text: 'Chuẩn đẹp / Lý tưởng', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200' };
    if (bmi < 25) return { text: 'Thừa cân nhẹ', color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/40 border-orange-200' };
    return { text: 'Cần giảm cân', color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 border-rose-200' };
  };

  const bmiStatus = getBMILabel(currentBMI);

  // Min and Max for Y-Axis domain
  const weights = chartData.map((d) => d.weight).concat([profile.targetWeight]);
  const minW = Math.max(30, Math.floor(Math.min(...weights) - 1.5));
  const maxW = Math.ceil(Math.max(...weights) + 1.5);

  const handleSaveNewLog = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(logWeight);
    if (isNaN(w) || w <= 0) return;

    onAddLog({
      date: logDate,
      weight: w,
      notes: logNotes.trim() || undefined,
    });

    setIsAddingLog(false);
    setLogNotes('');
    soundManager.playClick();
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateProfile) return;
    const targetW = parseFloat(targetWeightInput);
    const startW = parseFloat(startWeightInput);
    const h = parseFloat(heightInput);

    if (isNaN(targetW) || isNaN(startW) || isNaN(h)) return;

    onUpdateProfile({
      ...profile,
      targetWeight: targetW,
      startWeight: startW,
      heightCm: h,
    });
    setIsEditingGoal(false);
    soundManager.playClick();
  };

  return (
    <div id="weight-chart-section" className="w-full space-y-4">
      {/* Top Stat Summary Header */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3.5">
        {/* Current Weight Card */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Hiện tại</span>
            <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {currentWeight > 0 ? currentWeight : 0} <span className="text-xs sm:text-sm font-medium text-gray-500">kg</span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium flex items-center gap-1 mt-0.5 truncate">
              <span>Gốc: {startWeight > 0 ? `${startWeight} kg` : 'Chưa đặt'}</span>
            </div>
          </div>
        </div>

        {/* Change / Progress Card */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-indigo-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Biến động</span>
            {totalDiff <= 0 ? <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" /> : <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 shrink-0" />}
          </div>
          <div className="mt-1">
            <div className={`text-xl sm:text-3xl font-black tracking-tight ${totalDiff < 0 ? 'text-emerald-600 dark:text-emerald-400' : totalDiff > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-gray-700 dark:text-gray-300'}`}>
              {totalDiff > 0 ? `+${totalDiff}` : totalDiff} <span className="text-xs sm:text-sm font-medium">kg</span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5 truncate">
              <span>{hasLogs && sortedLogs.length === 1 ? 'Mốc bắt đầu' : `Đạt ${progressToGoal}% 🔥`}</span>
            </div>
          </div>
        </div>

        {/* Target Card */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-purple-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-purple-600 dark:text-purple-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Mục tiêu</span>
            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {targetWeight > 0 ? targetWeight : 0} <span className="text-xs sm:text-sm font-medium text-gray-500">kg</span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-purple-600 dark:text-purple-400 font-medium flex items-center gap-1 mt-0.5 truncate">
              <span>{targetWeight > 0 ? `Còn ${remainingKg} kg` : 'Chưa đặt mục tiêu'}</span>
            </div>
          </div>
        </div>

        {/* BMI & Body Status */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-emerald-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">BMI</span>
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {currentBMI}
            </div>
            <div className={`text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md inline-block border mt-0.5 truncate max-w-full ${bmiStatus.color}`}>
              {bmiStatus.text}
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Weight Chart Card */}
      <div className="p-3.5 sm:p-6 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs space-y-3 sm:space-y-4">
        {/* Chart Header & Controls */}
        <div className="flex flex-col gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-1.5">
              <span>📈 Biểu đồ Cân nặng</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                Live
              </span>
            </h3>

            {/* Collapse toggle & popup toggle on mobile header */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-2 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-300/40 dark:border-amber-700/60 text-[11px] font-bold flex items-center gap-1 transition-colors"
                title="Phóng to biểu đồ trong popup toàn màn hình"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">Phóng to</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSectionCollapsed(!isSectionCollapsed)}
                className="p-1 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                title={isSectionCollapsed ? 'Mở rộng biểu đồ' : 'Thu gọn biểu đồ'}
              >
                {isSectionCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Time range filter buttons */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-700/80 p-0.5 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setTimeRange('30d')}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs transition-colors ${
                  timeRange === '30d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                30N
              </button>
              <button
                onClick={() => setTimeRange('90d')}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs transition-colors ${
                  timeRange === '90d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                90N
              </button>
              <button
                onClick={() => setTimeRange('all')}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs transition-colors ${
                  timeRange === 'all' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Tất cả ({sortedLogs.length})
              </button>
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              {/* Add Log Button */}
              <button
                onClick={() => setIsAddingLog(!isAddingLog)}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ghi cân</span>
              </button>

              {onUpdateProfile && (
                <button
                  onClick={() => setIsEditingGoal(!isEditingGoal)}
                  className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  title="Sửa thông số mục tiêu"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Collapsed mini view banner */}
        {isSectionCollapsed ? (
          <div className="py-2 flex items-center justify-between bg-amber-50/50 dark:bg-gray-750/50 p-3 rounded-2xl border border-amber-100 dark:border-gray-700">
            <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <Scale className="w-4 h-4 text-amber-500" />
              <span>Biểu đồ đang thu gọn (Cân hiện tại: <strong>{currentWeight} kg</strong> • Mục tiêu: <strong>{targetWeight} kg</strong>)</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 rounded-xl hover:bg-amber-200 transition-colors flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Mở Popup</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSectionCollapsed(false)}
                className="px-2.5 py-1 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white"
              >
                Mở rộng
              </button>
            </div>
          </div>
        ) : (
          <>

        {/* Modal / Form: Edit Goals */}
        {isEditingGoal && (
          <form
            onSubmit={handleSaveGoal}
            className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-3 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between text-xs font-bold text-purple-900 dark:text-purple-200">
              <span>Cập nhật Thông số Mục tiêu Thể hình</span>
              <button type="button" onClick={() => setIsEditingGoal(false)} className="text-gray-400 hover:text-gray-600">×</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">Cân khởi điểm (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={startWeightInput}
                  onChange={(e) => setStartWeightInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">Mục tiêu đích (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={targetWeightInput}
                  onChange={(e) => setTargetWeightInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">Chiều cao (cm)</label>
                <input
                  type="number"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingGoal(false)}
                className="px-3 py-1 text-xs text-gray-500 hover:bg-gray-200 rounded-lg"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="px-3.5 py-1 text-xs font-bold bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Lưu mục tiêu
              </button>
            </div>
          </form>
        )}

        {/* Add New Weight Log Form */}
        {isAddingLog && (
          <form
            onSubmit={handleSaveNewLog}
            className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/80 space-y-3 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-200">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Ghi nhận số đo cân nặng hôm nay
              </span>
              <button type="button" onClick={() => setIsAddingLog(false)} className="text-gray-400 hover:text-gray-600">×</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">Ngày ghi</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">Cân nặng (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  value={logWeight}
                  onChange={(e) => setLogWeight(e.target.value)}
                  placeholder="57.0"
                  className="w-full px-3 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-amber-600 dark:text-amber-400 focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">Ghi chú (Tùy chọn - Vd: Sau buổi cardio, ăn thâm hụt...)</label>
              <input
                type="text"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Vd: Sau buổi cardio dốc 30p, bụng nhẹ nhõm, uống đủ nước..."
                className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAddingLog(false)}
                className="px-3 py-1 text-xs text-gray-500 hover:bg-gray-200 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow-xs"
              >
                Lưu số cân
              </button>
            </div>
          </form>
        )}

        {/* Recharts Area Container with Horizontal Scroll on Mobile */}
        <div className="w-full">
          <div className="w-full overflow-x-auto pb-2 -mx-1 px-1 select-none scroll-smooth">
            <div style={{ minWidth: `${chartMinWidth}px` }} className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    {/* Gradient for Weight Curve */}
                    <linearGradient id="weightColorGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-gray-700" />

                  <XAxis
                    dataKey="displayDate"
                    stroke="#94a3b8"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    domain={[minW, maxW]}
                    stroke="#94a3b8"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    unit="kg"
                  />

                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as WeightLog & { displayDate: string };
                        return (
                          <div className="bg-gray-900 text-white p-3 rounded-2xl shadow-xl border border-gray-700 text-xs space-y-1 z-50">
                            <div className="font-bold text-amber-400 flex items-center justify-between gap-4">
                              <span>{data.date}</span>
                              <span className="text-base font-black text-white">{data.weight} kg</span>
                            </div>
                            {data.notes && (
                              <p className="text-[11px] text-gray-300 italic pt-1 border-t border-gray-800">
                                {`"${data.notes}"`}
                              </p>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {/* Target Weight Reference Line */}
                  <ReferenceLine
                    y={profile.targetWeight}
                    stroke="#a855f7"
                    strokeDasharray="4 4"
                    label={{
                      value: `Mục tiêu ${profile.targetWeight}kg`,
                      position: 'right',
                      fill: '#a855f7',
                      fontSize: 11,
                      fontWeight: 'bold',
                    }}
                  />

                  {/* Weight Curve Area */}
                  <Area
                    type="monotone"
                    dataKey="weight"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#weightColorGradient)"
                    activeDot={{ r: 6, fill: '#f59e0b', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Mobile Horizontal Scroll Indicator */}
          <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-gray-700/60 mt-1">
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold sm:hidden">
              <span>👈</span> Vuốt ngang xem toàn bộ các mốc cân <span>👉</span>
            </span>
            <span className="hidden sm:inline-block">
              Hiển thị {chartData.length} mốc cân ({timeRange === '30d' ? '30 ngày' : timeRange === '90d' ? '3 tháng' : 'Tất cả'})
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Cân thực tế
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 border-b border-dashed border-purple-500 inline-block" /> Mục tiêu ({profile.targetWeight}kg)
              </span>
            </div>
          </div>
        </div>

        {/* Recent Weight Logs Table / Chips */}
        {!isCompact && (
          <div className="pt-2">
            <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2.5 flex items-center justify-between">
              <span>Lịch sử các lần cân ({sortedLogs.length})</span>
              <span className="text-[10px] text-gray-400 font-normal">Sắp xếp theo ngày mới nhất</span>
            </h4>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {[...sortedLogs].reverse().map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700/60 hover:bg-amber-50/50 dark:hover:bg-gray-700 transition-colors text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                      ⚖️
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <span>{log.date}</span>
                        <span className="text-amber-600 dark:text-amber-400 font-black">{log.weight} kg</span>
                      </div>
                      {log.notes && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1">
                          {log.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteLog(log.id)}
                    className="p-1 text-gray-300 hover:text-rose-500 transition-colors"
                    title="Xóa bản ghi này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        </>
        )}
      </div>

      {/* Fullscreen Popup Modal */}
      {isModalOpen && (
        <WeightChartModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          logs={logs}
          profile={profile}
          onAddLog={onAddLog}
          onDeleteLog={onDeleteLog}
          onUpdateProfile={onUpdateProfile}
        />
      )}
    </div>
  );
});

WeightChartSection.displayName = 'WeightChartSection';
