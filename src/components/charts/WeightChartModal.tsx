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
  X,
  Scale,
  Plus,
  Edit2,
} from 'lucide-react';
import { WeightLog, WeightGoalProfile } from '../../types';
import { soundManager } from '../../utils/soundEffects';

interface WeightChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: WeightLog[];
  profile: WeightGoalProfile;
  onAddLog: (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteLog: (id: string) => void;
  onUpdateProfile?: (profile: WeightGoalProfile) => void;
}

export const WeightChartModal: React.FC<WeightChartModalProps> = ({
  isOpen,
  onClose,
  logs,
  profile,
  onAddLog,
  onDeleteLog,
  onUpdateProfile,
}) => {
  const [timeRange, setTimeRange] = useState<'all' | '30d' | '90d'>('all');
  const [isAddingLog, setIsAddingLog] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(false);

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

  // Format data for Recharts
  const chartData = useMemo(() => {
    return filteredLogs.map((log) => {
      const parts = log.date.split('-');
      const displayDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : log.date;
      return {
        ...log,
        displayDate,
        targetWeight: profile.targetWeight,
      };
    });
  }, [filteredLogs, profile.targetWeight]);

  // Width calculation for modal graph
  const chartMinWidth = useMemo(() => {
    if (timeRange === '30d') return Math.max(480, chartData.length * 45);
    if (timeRange === '90d') return Math.max(720, chartData.length * 36);
    return Math.max(920, chartData.length * 32);
  }, [timeRange, chartData.length]);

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

  const totalJourney = Math.abs(startWeight - targetWeight);
  const currentProgress = Math.abs(startWeight - currentWeight);
  const progressToGoal = (isWeightDataEmpty || totalJourney === 0 || startWeight === 0)
    ? 0
    : Math.min(100, Math.round((currentProgress / totalJourney) * 100));

  const heightInM = profile.heightCm > 0 ? profile.heightCm / 100 : 1.65;
  const currentBMI = (heightInM > 0 && currentWeight > 0)
    ? (currentWeight / (heightInM * heightInM)).toFixed(1)
    : '--';

  const getBMIStatus = (bmiStr: string) => {
    if (bmiStr === '--') {
      return { text: 'Chưa có số đo', color: 'text-gray-500 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700' };
    }
    const bmi = parseFloat(bmiStr);
    if (isNaN(bmi) || bmi <= 0) return { text: 'Chưa có số đo', color: 'text-gray-500 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700' };
    if (bmi < 18.5) return { text: 'Thiếu cân', color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 border-amber-200' };
    if (bmi < 23) return { text: 'Chuẩn đẹp', color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200' };
    if (bmi < 25) return { text: 'Thừa cân nhẹ', color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/60 border-orange-200' };
    return { text: 'Cần giảm cân', color: 'text-rose-500 bg-rose-50 dark:bg-rose-950/60 border-rose-200' };
  };
  const bmiStatus = getBMIStatus(currentBMI);

  const weights = chartData.map((d) => d.weight).concat([profile.targetWeight]);
  const minW = Math.max(30, Math.floor(Math.min(...weights) - 1.5));
  const maxW = Math.ceil(Math.max(...weights) + 1.5);

  if (!isOpen) return null;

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-gray-900 w-full max-w-4xl max-h-[92vh] rounded-[28px] shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden animate-scaleUp">
        {/* Modal Top Bar */}
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-purple-500/5 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-500">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                <span>📈 Biểu đồ Cân nặng Toàn màn hình</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                  Phóng to
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Xem chi tiết trực quan, phóng to biểu đồ và theo dõi tiến trình giảm cân
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-2xl text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[calc(92vh-80px)]">
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
            <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-gray-800/80 border border-amber-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase">Hiện tại</span>
              <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                {currentWeight > 0 ? currentWeight : 0} <span className="text-xs font-normal text-gray-500">kg</span>
              </div>
              <span className="text-[10px] text-gray-400">Khởi điểm: {startWeight > 0 ? `${startWeight} kg` : 'Chưa đặt'}</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-gray-800/80 border border-indigo-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">Thay đổi</span>
              <div className={`text-2xl font-black mt-1 ${totalDiff < 0 ? 'text-emerald-500' : totalDiff > 0 ? 'text-rose-500' : 'text-gray-700 dark:text-gray-300'}`}>
                {totalDiff > 0 ? `+${totalDiff}` : totalDiff} <span className="text-xs font-normal">kg</span>
              </div>
              <span className="text-[10px] text-emerald-500 font-bold">
                {hasLogs && sortedLogs.length === 1 ? 'Mốc bắt đầu' : `Đạt ${progressToGoal}% mục tiêu`}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-gray-800/80 border border-purple-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 uppercase">Mục tiêu đích</span>
              <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
                {targetWeight > 0 ? targetWeight : 0} <span className="text-xs font-normal text-gray-500">kg</span>
              </div>
              <span className="text-[10px] text-purple-500">
                {targetWeight > 0 ? `Còn cách ${remainingKg} kg` : 'Chưa đặt mục tiêu'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-gray-800/80 border border-emerald-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Chỉ số BMI</span>
              <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                {currentBMI}
              </div>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border inline-block ${bmiStatus.color}`}>
                {bmiStatus.text}
              </span>
            </div>
          </div>

          {/* Action and Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300 mr-1">Khoảng thời gian:</span>
              <div className="flex items-center bg-gray-200/80 dark:bg-gray-700 p-0.5 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setTimeRange('30d')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    timeRange === '30d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  30 Ngày
                </button>
                <button
                  onClick={() => setTimeRange('90d')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    timeRange === '90d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  3 Tháng
                </button>
                <button
                  onClick={() => setTimeRange('all')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    timeRange === 'all' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  Tất cả ({sortedLogs.length})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsAddingLog(!isAddingLog)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Ghi cân nặng mới</span>
              </button>
              {onUpdateProfile && (
                <button
                  onClick={() => setIsEditingGoal(!isEditingGoal)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Sửa mục tiêu</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Add Log Form inside Modal */}
          {isAddingLog && (
            <form onSubmit={handleSaveNewLog} className="p-4 rounded-2xl bg-amber-50/70 dark:bg-gray-800/90 border border-amber-200 dark:border-amber-700/60 space-y-3 animate-fadeIn">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between">
                <span>📝 Ghi nhận số cân hôm nay</span>
                <button type="button" onClick={() => setIsAddingLog(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">Ngày ghi:</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">Cân nặng (kg):</label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="250"
                    value={logWeight}
                    onChange={(e) => setLogWeight(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white font-bold"
                    placeholder="VD: 56.5"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">Ghi chú:</label>
                  <input
                    type="text"
                    value={logNotes}
                    onChange={(e) => setLogNotes(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
                    placeholder="VD: Cân sáng sớm, chưa ăn..."
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingLog(false)}
                  className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow-xs"
                >
                  Lưu mốc cân
                </button>
              </div>
            </form>
          )}

          {/* Quick Edit Goal Profile */}
          {isEditingGoal && onUpdateProfile && (
            <form onSubmit={handleSaveGoal} className="p-4 rounded-2xl bg-purple-50/70 dark:bg-gray-800/90 border border-purple-200 dark:border-purple-700/60 space-y-3 animate-fadeIn">
              <div className="text-xs font-bold text-purple-900 dark:text-purple-200 flex items-center justify-between">
                <span>🎯 Cài đặt mục tiêu cân nặng</span>
                <button type="button" onClick={() => setIsEditingGoal(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">Mục tiêu (kg):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={targetWeightInput}
                    onChange={(e) => setTargetWeightInput(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">Cân ban đầu (kg):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={startWeightInput}
                    onChange={(e) => setStartWeightInput(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">Chiều cao (cm):</label>
                  <input
                    type="number"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingGoal(false)}
                  className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-xs"
                >
                  Cập nhật mục tiêu
                </button>
              </div>
            </form>
          )}

          {/* Large High-Resolution Chart Viewport */}
          <div className="p-4 rounded-3xl bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-700/80 shadow-xs space-y-2">
            <div className="w-full overflow-x-auto pb-2 scroll-smooth">
              <div style={{ minWidth: `${chartMinWidth}px` }} className="w-full h-80 sm:h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 15, right: 20, left: -10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="modalWeightGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-gray-700" />

                    <XAxis
                      dataKey="displayDate"
                      stroke="#94a3b8"
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      domain={[minW, maxW]}
                      stroke="#94a3b8"
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      tickLine={false}
                      axisLine={false}
                      unit="kg"
                    />

                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload as WeightLog & { displayDate: string };
                          return (
                            <div className="bg-gray-900 text-white p-3.5 rounded-2xl shadow-2xl border border-gray-700 text-xs space-y-1 z-50">
                              <div className="font-bold text-amber-400 flex items-center justify-between gap-6">
                                <span>{data.date}</span>
                                <span className="text-lg font-black text-white">{data.weight} kg</span>
                              </div>
                              {data.notes && (
                                <p className="text-xs text-gray-300 italic pt-1 border-t border-gray-800">
                                  {`"${data.notes}"`}
                                </p>
                              )}
                            </div>
                          );
                        }
                        return null;
                      }}
                    />

                    <ReferenceLine
                      y={profile.targetWeight}
                      stroke="#a855f7"
                      strokeDasharray="4 4"
                      strokeWidth={2}
                      label={{
                        value: `Mục tiêu ${profile.targetWeight}kg`,
                        position: 'right',
                        fill: '#a855f7',
                        fontSize: 12,
                        fontWeight: 'bold',
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="weight"
                      stroke="#f59e0b"
                      strokeWidth={3.5}
                      fillOpacity={1}
                      fill="url(#modalWeightGradient)"
                      activeDot={{ r: 7, fill: '#f59e0b', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-gray-700">
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                👈 Có thể vuốt ngang để xem toàn bộ {chartData.length} mốc cân 👉
              </span>
              <div className="flex items-center gap-3 font-medium">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Cân thực tế
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-b-2 border-dashed border-purple-500 inline-block" /> Mục tiêu ({profile.targetWeight}kg)
                </span>
              </div>
            </div>
          </div>

          {/* Full Log History List */}
          <div className="p-4 rounded-3xl bg-gray-50 dark:bg-gray-850 border border-gray-200 dark:border-gray-700/80">
            <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider mb-2">
              Lịch sử các mốc cân ({sortedLogs.length} mốc)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {sortedLogs.slice().reverse().map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-between text-xs shadow-2xs"
                >
                  <div>
                    <span className="font-black text-gray-900 dark:text-white">{log.weight} kg</span>
                    <div className="text-[10px] text-gray-400">{log.date}</div>
                  </div>
                  <button
                    onClick={() => onDeleteLog(log.id)}
                    className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                    title="Xóa mốc này"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 flex justify-end bg-gray-50/50 dark:bg-gray-800/40">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:opacity-90 transition-opacity"
          >
            Đóng biểu đồ
          </button>
        </div>
      </div>
    </div>
  );
};
