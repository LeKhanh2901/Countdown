import React, { useState, useMemo, useCallback } from 'react';
import {
  X,
  ExternalLink,
  Plus,
  Trash2,
  Check,
  ShoppingBag,
  FileText,
  Globe,
  Edit3,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
  Video,
  BookmarkCheck,
  Search,
  Tag,
  Folder,
  Copy,
  CheckCheck,
  Zap,
  Clock,
  ListTodo,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { MasterCategoryItem, NotionPageLink, NotionSubTask, LinkType, Goal, WeightLog, WeightGoalProfile } from '../types';
import { soundManager } from '../utils/soundEffects';
import { TiptapEditor } from './TiptapEditor';
import { WeightChartSection } from './charts/WeightChartSection';
import { NotionTaskSyncModal } from './NotionTaskSyncModal';

const YoutubeIcon: React.FC<{ className?: string }> = ({ className = 'w-3 h-3' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);


interface NotionCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: MasterCategoryItem | null;
  allCategories: MasterCategoryItem[];
  onSelectCategory: (cat: MasterCategoryItem) => void;
  onUpdateCategory: (updated: MasterCategoryItem) => void;
  weightLogs?: WeightLog[];
  weightProfile?: WeightGoalProfile;
  onAddWeightLog?: (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteWeightLog?: (id: string) => void;
  onUpdateWeightProfile?: (profile: WeightGoalProfile) => void;
  goal?: Goal;
  currentSelectedDate?: string;
  onSyncTasksToDaily?: (
    tasksToSync: { title: string; time?: string; icon?: string; category: string }[],
    targetDates: string[],
    skipDuplicates: boolean
  ) => number | void;
}

// Preset recommended categories & tags for each of the 6 Master pages
const categoryPresetSuggestions: Record<string, { categories: string[]; tags: string[] }> = {
  category_weight: {
    categories: [
      'Nhóm cơ: Toàn thân / Fullbody',
      'Nhóm cơ: Bụng / Core',
      'Nhóm cơ: Mông / Đùi',
      'Nhóm cơ: Ngực / Tay',
      'Nhóm cơ: Lưng / Xô',
      'Cardio & HIIT',
      'Dinh dưỡng & Calo',
      'Theo dõi & Số đo',
    ],
    tags: ['Tại nhà', 'Gym / Tạ', '15 phút', '20 phút', 'Không dụng cụ', 'Thâm hụt calo', 'High protein', 'Meal prep', 'Giảm mỡ', 'Tăng cơ'],
  },
  category_face_skincare_makeup: {
    categories: [
      'Skincare Routine',
      'Treatment & Mụn',
      'Phục hồi màng ẩm (B5/Ceramide)',
      'Makeup Đi học / Đi làm',
      'Makeup Đi tiệc',
      'Sản phẩm Skincare',
      'Tra cứu & Thành phần',
    ],
    tags: ['Da dầu mụn', 'Clean Girl', 'Kem chống nắng', 'AHA/BHA', 'Retinol', 'Vitamin C', 'Dưỡng ẩm', 'Shopee Mall'],
  },
  category_body_skin: {
    categories: [
      'Tẩy tế bào chết Body',
      'Dưỡng ẩm & Sáng da',
      'Trị thâm & Viêm nang lông',
      'Chống nắng Toàn thân',
      'Sản phẩm Body Care',
    ],
    tags: ['Muối tắm / Cafe', 'Niacinamide', 'AHA Body', 'Mềm mịn', 'Shopee', 'Hàng ngày'],
  },
  category_hair: {
    categories: [
      'Chăm sóc Da đầu',
      'Phục hồi & Ủ tóc',
      'Tạo kiểu & Sấy phồng',
      'Kích thích mọc tóc',
      'Sản phẩm Dưỡng tóc',
    ],
    tags: ['Rosemary Oil', 'Serum Argan', 'Mái bay', 'Phồng chân tóc', 'Mặt nạ tóc', 'Không bết'],
  },
  category_teeth_lips: {
    categories: [
      'Tẩy trắng răng',
      'Chỉ nha khoa & Tăm nước',
      'Dưỡng môi & Tẩy da chết',
      'Son môi & Makeup',
      'Sản phẩm Nha khoa',
    ],
    tags: ['Crest 3D', 'Mặt nạ ngủ môi', 'Son bóng juicy', 'Ombre', 'Không ê buốt'],
  },
  category_outfits_shoes: {
    categories: [
      'Phân loại: Áo & Blazer',
      'Phân loại: Quần',
      'Phân loại: Váy & Đầm',
      'Phân loại: Giày dép',
      'Phân loại: Phụ kiện',
      'Style & Phối đồ',
      'Cảm hứng & Moodboard',
      'Tủ đồ Capsule',
    ],
    tags: ['Minimalist', 'Chic', 'Old Money', 'Hack chân dài', 'Lưng cao', 'Blazer', 'Sneaker trắng', 'Loafer', 'Taobao/Shopee'],
  },
};
export const NotionCategoryModal: React.FC<NotionCategoryModalProps> = React.memo(({
  isOpen,
  onClose,
  category,
  allCategories,
  onSelectCategory,
  onUpdateCategory,
  weightLogs = [],
  weightProfile,
  onAddWeightLog,
  onDeleteWeightLog,
  onUpdateWeightProfile,
  goal,
  currentSelectedDate,
  onSyncTasksToDaily,
}) => {
  const isWeightCategory =
    category?.id === 'category_weight' ||
    category?.title.toLowerCase().includes('cân nặng') ||
    category?.title.toLowerCase().includes('weight') ||
    false;

  // Local editing states
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'tasks' | 'notes' | 'links' | 'weight'>('all');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // New subtask state
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [newSubtaskTag, setNewSubtaskTag] = useState('Hàng ngày');
  const [newSubtaskTime, setNewSubtaskTime] = useState('07:00');
  const [newSubtaskIcon] = useState('✨');

  // Links search and filtering states
  const [searchLinkQuery, setSearchLinkQuery] = useState('');
  const [selectedLinkCategory, setSelectedLinkCategory] = useState<string>('all');
  const [selectedPlatformType, setSelectedPlatformType] = useState<string>('all');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  // New link state
  const [isAddingLink, setIsAddingLink] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkType, setNewLinkType] = useState<LinkType>('youtube');
  const [newLinkCategory, setNewLinkCategory] = useState('');
  const [newLinkTags, setNewLinkTags] = useState('');
  const [newLinkDesc, setNewLinkDesc] = useState('');

  // Preset suggestions for current category
  const currentPresets = useMemo(() => {
    return (category ? categoryPresetSuggestions[category.id] : null) || {
      categories: ['Tài liệu chung', 'Video hướng dẫn', 'Sản phẩm mua sắm'],
      tags: ['Quan trọng', 'Tại nhà', 'Shopee', 'Tham khảo'],
    };
  }, [category]);

  const categoryLinks = useMemo(() => category?.links || [], [category?.links]);

  // Extract all unique categories present in the category's links
  const existingCategories = useMemo(() => {
    const set = new Set<string>();
    categoryLinks.forEach((l) => {
      if (l.category) set.add(l.category);
    });
    currentPresets.categories.forEach((c) => set.add(c));
    return Array.from(set);
  }, [categoryLinks, currentPresets.categories]);

  // Extract all unique tags present in the category's links
  const existingTags = useMemo(() => {
    const set = new Set<string>();
    categoryLinks.forEach((l) => {
      if (l.tags && Array.isArray(l.tags)) {
        l.tags.forEach((t) => set.add(t));
      }
    });
    return Array.from(set);
  }, [categoryLinks]);

  // Filtered links
  const filteredLinks = useMemo(() => {
    return categoryLinks.filter((link) => {
      if (selectedPlatformType !== 'all' && link.type !== selectedPlatformType) {
        return false;
      }
      if (selectedLinkCategory !== 'all' && link.category !== selectedLinkCategory) {
        return false;
      }
      if (selectedTagFilter && (!link.tags || !link.tags.includes(selectedTagFilter))) {
        return false;
      }
      if (searchLinkQuery.trim()) {
        const q = searchLinkQuery.toLowerCase();
        const matchesTitle = link.title.toLowerCase().includes(q);
        const matchesDesc = link.description?.toLowerCase().includes(q) || false;
        const matchesCat = link.category?.toLowerCase().includes(q) || false;
        const matchesTags = link.tags?.some((t) => t.toLowerCase().includes(q)) || false;
        const matchesUrl = link.url.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCat && !matchesTags && !matchesUrl) {
          return false;
        }
      }
      return true;
    });
  }, [categoryLinks, selectedPlatformType, selectedLinkCategory, selectedTagFilter, searchLinkQuery]);

  // Subtask handlers
  const handleToggleSubtask = useCallback((taskId: string) => {
    if (!category) return;
    const updatedSubtasks = category.subtasks.map((st) => {
      if (st.id === taskId) {
        const nextState = !st.completed;
        if (nextState) {
          soundManager.playCheck();
        } else {
          soundManager.playUncheck();
        }
        return { ...st, completed: nextState };
      }
      return st;
    });

    const allCompleted = updatedSubtasks.every((s) => s.completed);
    if (allCompleted && updatedSubtasks.length > 0) {
      soundManager.playCelebration();
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
      });
    }

    onUpdateCategory({
      ...category,
      subtasks: updatedSubtasks,
      updatedAt: Date.now(),
    });
  }, [category, onUpdateCategory]);

  const handleAddSubtask = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !newSubtaskText.trim()) return;

    const newSub: NotionSubTask = {
      id: `st_${Date.now()}`,
      text: newSubtaskText.trim(),
      completed: false,
      tag: newSubtaskTag,
      time: newSubtaskTime.trim() || 'Cả ngày',
      icon: newSubtaskIcon || '✨',
    };

    onUpdateCategory({
      ...category,
      subtasks: [...category.subtasks, newSub],
      updatedAt: Date.now(),
    });

    setNewSubtaskText('');
    soundManager.playClick();
  }, [category, newSubtaskText, newSubtaskTag, newSubtaskTime, newSubtaskIcon, onUpdateCategory]);

  const handleDeleteSubtask = useCallback((taskId: string) => {
    if (!category) return;
    onUpdateCategory({
      ...category,
      subtasks: category.subtasks.filter((st) => st.id !== taskId),
      updatedAt: Date.now(),
    });
  }, [category, onUpdateCategory]);

  // Link Handlers
  const handleAddLink = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !newLinkTitle.trim() || !newLinkUrl.trim()) return;

    let platform = 'Website';
    if (newLinkType === 'youtube') platform = 'YouTube';
    else if (newLinkType === 'tiktok') platform = 'TikTok';
    else if (newLinkType === 'shopping') platform = 'Shopee / Shop';
    else if (newLinkType === 'doc') platform = 'Tài liệu Doc';
    else if (newLinkType === 'pinterest') platform = 'Pinterest';

    const parsedTags = newLinkTags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const newLink: NotionPageLink = {
      id: `link_${Date.now()}`,
      title: newLinkTitle.trim(),
      url: newLinkUrl.trim().startsWith('http') ? newLinkUrl.trim() : `https://${newLinkUrl.trim()}`,
      type: newLinkType,
      platformName: platform,
      category: newLinkCategory.trim() || (currentPresets.categories[0] ?? 'Chung'),
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      description: newLinkDesc.trim(),
      createdAt: Date.now(),
    };

    onUpdateCategory({
      ...category,
      links: [newLink, ...category.links],
      updatedAt: Date.now(),
    });

    setNewLinkTitle('');
    setNewLinkUrl('');
    setNewLinkCategory('');
    setNewLinkTags('');
    setNewLinkDesc('');
    setIsAddingLink(false);
    soundManager.playClick();
  }, [category, newLinkTitle, newLinkUrl, newLinkType, newLinkCategory, currentPresets.categories, newLinkTags, newLinkDesc, onUpdateCategory]);

  const handleDeleteLink = useCallback((linkId: string) => {
    if (!category) return;
    onUpdateCategory({
      ...category,
      links: category.links.filter((l) => l.id !== linkId),
      updatedAt: Date.now(),
    });
  }, [category, onUpdateCategory]);

  const handleCopyLink = useCallback((linkUrl: string, id: string) => {
    navigator.clipboard.writeText(linkUrl);
    setCopiedLinkId(id);
    soundManager.playClick();
    setTimeout(() => setCopiedLinkId(null), 2000);
  }, []);

  // Notes Handler using TipTap Editor
  const handleSaveNotesFromTipTap = useCallback((contentHtml: string) => {
    if (!category) return;
    onUpdateCategory({
      ...category,
      notes: contentHtml,
      updatedAt: Date.now(),
    });
    setIsEditingNotes(false);
  }, [category, onUpdateCategory]);

  // Navigation between categories
  const currentIndex = allCategories.findIndex((c) => c.id === category?.id);
  const prevCategory = currentIndex > 0 ? allCategories[currentIndex - 1] : null;
  const nextCategory = currentIndex < allCategories.length - 1 ? allCategories[currentIndex + 1] : null;

  // Render link icon / badge
  const renderLinkBadge = (type: LinkType) => {
    switch (type) {
      case 'youtube':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
            <YoutubeIcon className="w-3 h-3" /> YouTube
          </span>
        );
      case 'tiktok':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-neutral-900 text-white dark:bg-neutral-800">
            <Video className="w-3 h-3 text-pink-400" /> TikTok
          </span>
        );
      case 'shopping':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
            <ShoppingBag className="w-3 h-3" /> Mua sắm
          </span>
        );
      case 'doc':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <FileText className="w-3 h-3" /> Tài liệu
          </span>
        );
      case 'pinterest':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
            <BookmarkCheck className="w-3 h-3" /> Pinterest
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
            <Globe className="w-3 h-3" /> Website
          </span>
        );
    }
  };

  if (!isOpen || !category) return null;

  const completedSubtasksCount = category.subtasks.filter((s) => s.completed).length;
  const totalSubtasksCount = category.subtasks.length;
  const progressPercent = totalSubtasksCount > 0 ? Math.round((completedSubtasksCount / totalSubtasksCount) * 100) : 0;

  return (
    <div
      id="notion-category-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="notion-category-modal-container"
        className="relative w-full max-w-4xl bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200/80 dark:border-gray-700/80 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar & Breadcrumbs */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 truncate">
            <span className="cursor-pointer hover:text-indigo-600 transition-colors" onClick={onClose}>
              Checklist Master
            </span>
            <span>/</span>
            <span className="text-gray-900 dark:text-white font-bold truncate">
              {category.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Category switch buttons */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-xl p-0.5 mr-2">
              <button
                disabled={!prevCategory}
                onClick={() => prevCategory && onSelectCategory(prevCategory)}
                className="p-1 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                title="Mục trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={!nextCategory}
                onClick={() => nextCategory && onSelectCategory(nextCategory)}
                className="p-1 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
                title="Mục sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Notion Document Body */}
        <div className="flex-1 overflow-y-auto">
          {/* Notion Cover Header */}
          <div className={`w-full h-28 sm:h-40 bg-gradient-to-r ${category.coverGradient} relative border-b border-gray-100 dark:border-gray-800 flex items-end p-4 sm:p-5`}>
            <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />
          </div>

          {/* Page Meta & Floating Icon */}
          <div className="px-4 sm:px-8 pb-6">
            <div className="relative -mt-8 sm:-mt-10 mb-3 sm:mb-4 flex items-end justify-between">
              {/* Big Notion Icon */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-white dark:bg-gray-800 shadow-lg border-2 border-white dark:border-gray-700 flex items-center justify-center text-3xl sm:text-5xl select-none">
                {category.icon}
              </div>

              {/* Progress Pill */}
              <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-md px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-2xl shadow-xs border border-gray-200 dark:border-gray-700 text-[11px] sm:text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5 sm:gap-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>
                  {completedSubtasksCount}/{totalSubtasksCount} việc ({progressPercent}%)
                </span>
              </div>
            </div>

            {/* Title & Subtitle */}
            <h1 className="text-xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {category.title}
            </h1>
            <p className="text-xs sm:text-base text-gray-500 dark:text-gray-400 mt-1 font-medium">
              {category.subtitle}
            </p>

            {/* Target Metric Card (if available) */}
            {category.metric && (
              <div className="mt-3 sm:mt-4 p-3 sm:p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      {category.metric.label}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-gray-200">
                      Hiện tại: <span className="font-bold text-gray-900 dark:text-white">{category.metric.current}</span> → Mục tiêu: <span className="font-bold text-indigo-600 dark:text-indigo-400">{category.metric.target}</span>
                    </div>
                  </div>
                </div>

                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-right">
                  Duy trì kỷ luật mỗi ngày 🔥
                </div>
              </div>
            )}

            {/* Sub Tabs Selector */}
            <div className="flex items-center gap-1.5 sm:gap-2 mt-4 sm:mt-6 border-b border-gray-200 dark:border-gray-700 pb-2 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveSubTab('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeSubTab === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                Tổng quan
              </button>

              {isWeightCategory && weightLogs && weightProfile && (
                <button
                  onClick={() => setActiveSubTab('weight')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    activeSubTab === 'weight'
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                  }`}
                >
                  <span>📈 Cân nặng</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">
                    {weightLogs.length}
                  </span>
                </button>
              )}

              <button
                onClick={() => setActiveSubTab('links')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  activeSubTab === 'links'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <span>🔗 Link & Video</span>
                <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-[10px]">
                  {category.links.length}
                </span>
              </button>
              <button
                onClick={() => setActiveSubTab('notes')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  activeSubTab === 'notes'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <span>📝 Cẩm nang</span>
              </button>
              <button
                onClick={() => setActiveSubTab('tasks')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  activeSubTab === 'tasks'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <span>☑️ Checklist</span>
                <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-[10px]">
                  {category.subtasks.length}
                </span>
              </button>
            </div>

            {/* ========================================================================================= */}
            {/* SECTION 0: WEIGHT CHART (Shown if weight category)                                      */}
            {/* ========================================================================================= */}
            {isWeightCategory && weightLogs && weightProfile && onAddWeightLog && onDeleteWeightLog && (activeSubTab === 'all' || activeSubTab === 'weight') && (
              <div className="mt-6 mb-8 p-1 sm:p-2 rounded-3xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-700/60">
                <WeightChartSection
                  logs={weightLogs}
                  profile={weightProfile}
                  onAddLog={onAddWeightLog}
                  onDeleteLog={onDeleteWeightLog}
                  onUpdateProfile={onUpdateWeightProfile}
                />
              </div>
            )}

            {/* ========================================================================================= */}
            {/* SECTION 1: MEDIA, VIDEO & RESOURCE HUB (Categorized & Tagged Links)                      */}
            {/* ========================================================================================= */}
            {(activeSubTab === 'all' || activeSubTab === 'links') && (
              <div className="mt-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                      <span>🔗 Kho Video, YouTube, TikTok, Mua sắm & Tài liệu</span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Phân chia theo nhóm cơ, thể loại đồ mặc, routine và gắn tag tiện tra cứu.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsAddingLink(!isAddingLink)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 text-xs font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm link / video mới
                  </button>
                </div>

                {/* Add Link Form */}
                {isAddingLink && (
                  <form
                    onSubmit={handleAddLink}
                    className="p-4 sm:p-5 rounded-3xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/80 mb-5 space-y-3.5 animate-in fade-in duration-200 shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-indigo-100 dark:border-indigo-900/60 pb-2">
                      <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                        Thêm liên kết, video hoặc đồ mua sắm mới
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAddingLink(false)}
                        className="text-xs text-gray-400 hover:text-gray-600"
                      >
                        Đóng
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                          Tiêu đề link / video <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newLinkTitle}
                          onChange={(e) => setNewLinkTitle(e.target.value)}
                          placeholder="Vd: Bài tập siết cơ bụng 15p / Quần suông ống rộng Shopee..."
                          required
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                          Nền tảng / Loại
                        </label>
                        <select
                          value={newLinkType}
                          onChange={(e) => setNewLinkType(e.target.value as LinkType)}
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 cursor-pointer"
                        >
                          <option value="youtube">🔴 YouTube Video</option>
                          <option value="tiktok">🎵 TikTok Video</option>
                          <option value="shopping">🛍️ Shopee / Mua sắm</option>
                          <option value="doc">📄 Tài liệu Doc / Google Drive</option>
                          <option value="pinterest">📌 Pinterest Inspo</option>
                          <option value="web">🌐 Website khác</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1 flex items-center justify-between">
                          <span>Phân loại / Nhóm cơ / Thể loại</span>
                          <span className="text-[10px] text-indigo-500 font-normal">Gợi ý có sẵn</span>
                        </label>
                        <input
                          type="text"
                          value={newLinkCategory}
                          onChange={(e) => setNewLinkCategory(e.target.value)}
                          placeholder="Chọn gợi ý bên dưới hoặc tự nhập..."
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 mb-1.5"
                        />
                        {/* Quick Category Suggestion Pills */}
                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                          {currentPresets.categories.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setNewLinkCategory(preset)}
                              className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-white dark:bg-gray-800 hover:bg-indigo-100 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 transition-colors"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                          Tags gắn thẻ (Cách nhau bằng dấu phẩy)
                        </label>
                        <input
                          type="text"
                          value={newLinkTags}
                          onChange={(e) => setNewLinkTags(e.target.value)}
                          placeholder="Vd: Tại nhà, 15 phút, Pamela Reif, Mông đùi..."
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 mb-1.5"
                        />
                        {/* Quick Tag Suggestion Pills */}
                        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                          {currentPresets.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                const current = newLinkTags.trim();
                                if (!current) setNewLinkTags(tag);
                                else if (!current.includes(tag)) setNewLinkTags(`${current}, ${tag}`);
                              }}
                              className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-white dark:bg-gray-800 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900 transition-colors"
                            >
                              +{tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                          Đường dẫn URL <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newLinkUrl}
                          onChange={(e) => setNewLinkUrl(e.target.value)}
                          placeholder="https://youtube.com/watch?v=... hoặc shopee.vn/..."
                          required
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                          Ghi chú vắn tắt
                        </label>
                        <input
                          type="text"
                          value={newLinkDesc}
                          onChange={(e) => setNewLinkDesc(e.target.value)}
                          placeholder="Vd: Bài tập đốt mỡ bụng 15p không dụng cụ..."
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-indigo-100 dark:border-indigo-900/60">
                      <button
                        type="button"
                        onClick={() => setIsAddingLink(false)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl transition-colors"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs transition-colors"
                      >
                        Lưu liên kết
                      </button>
                    </div>
                  </form>
                )}

                {/* Filter & Search Bar for Links */}
                <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-200/70 dark:border-gray-700/70 mb-4 space-y-2.5">
                  {/* Search input + Platform filter */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchLinkQuery}
                        onChange={(e) => setSearchLinkQuery(e.target.value)}
                        placeholder="Tìm theo tên bài tập, nhóm cơ, quần áo, thương hiệu, tag..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:ring-1 focus:ring-indigo-500"
                      />
                      {searchLinkQuery && (
                        <button
                          onClick={() => setSearchLinkQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <select
                      value={selectedPlatformType}
                      onChange={(e) => setSelectedPlatformType(e.target.value)}
                      className="px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium cursor-pointer"
                    >
                      <option value="all">🌐 Mọi nền tảng</option>
                      <option value="youtube">🔴 YouTube</option>
                      <option value="tiktok">🎵 TikTok</option>
                      <option value="shopping">🛍️ Shopee / Mua sắm</option>
                      <option value="doc">📄 Tài liệu</option>
                      <option value="pinterest">📌 Pinterest</option>
                      <option value="web">🌐 Website</option>
                    </select>
                  </div>

                  {/* Category Pills Filter (e.g. Nhóm cơ, Thể loại đồ) */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                    <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 flex items-center gap-1 shrink-0">
                      <Folder className="w-3 h-3" /> Nhóm:
                    </span>
                    <button
                      onClick={() => setSelectedLinkCategory('all')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors ${
                        selectedLinkCategory === 'all'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 border border-gray-200 dark:border-gray-600'
                      }`}
                    >
                      Tất cả ({category.links.length})
                    </button>
                    {existingCategories.map((catName) => {
                      const count = category.links.filter((l) => l.category === catName).length;
                      if (count === 0 && selectedLinkCategory !== catName) return null;
                      return (
                        <button
                          key={catName}
                          onClick={() => setSelectedLinkCategory(selectedLinkCategory === catName ? 'all' : catName)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors flex items-center gap-1 ${
                            selectedLinkCategory === catName
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 border border-gray-200 dark:border-gray-600'
                          }`}
                        >
                          <span>{catName}</span>
                          <span className="text-[9px] opacity-80">({count})</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tag Filter Chips if tags exist */}
                  {existingTags.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-gray-200/50 dark:border-gray-700/50 text-xs">
                      <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 flex items-center gap-1 shrink-0">
                        <Tag className="w-3 h-3" /> Tags:
                      </span>
                      {existingTags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setSelectedTagFilter(selectedTagFilter === tag ? null : tag)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold whitespace-nowrap transition-colors ${
                            selectedTagFilter === tag
                              ? 'bg-rose-500 text-white shadow-xs'
                              : 'bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-100 dark:border-indigo-900'
                          }`}
                        >
                          #{tag}
                        </button>
                      ))}
                      {selectedTagFilter && (
                        <button
                          onClick={() => setSelectedTagFilter(null)}
                          className="text-[10px] text-gray-400 hover:text-gray-600 underline ml-1 shrink-0"
                        >
                          Xóa lọc tag
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Link Grid Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredLinks.map((link) => (
                    <div
                      key={link.id}
                      className="group p-4 rounded-2xl bg-white dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/80 hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Badge: Platform + Category Badge */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                          <div className="flex items-center gap-1.5">
                            {renderLinkBadge(link.type)}
                            {link.category && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                                <Folder className="w-2.5 h-2.5" />
                                {link.category}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleCopyLink(link.url, link.id)}
                              className="p-1 text-gray-400 hover:text-indigo-600 rounded transition-colors"
                              title="Sao chép link URL"
                            >
                              {copiedLinkId === link.id ? (
                                <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDeleteLink(link.id)}
                              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 rounded transition-all"
                              title="Xóa link này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Title */}
                        <h4 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white line-clamp-2 mb-1.5 leading-snug">
                          {link.title}
                        </h4>

                        {/* Description */}
                        {link.description && (
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2 mb-2 leading-relaxed">
                            {link.description}
                          </p>
                        )}

                        {/* Tag Chips */}
                        {link.tags && link.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {link.tags.map((t) => (
                              <span
                                key={t}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTagFilter(t);
                                }}
                                className="cursor-pointer px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300 hover:bg-indigo-100 hover:text-indigo-700 transition-colors"
                              >
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Footer URL & Open Link button */}
                      <div className="mt-2 pt-2.5 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between">
                        <span className="text-[10px] text-gray-400 font-mono truncate max-w-[170px]">
                          {link.url.replace(/^https?:\/\/(www\.)?/, '')}
                        </span>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition-all shrink-0"
                        >
                          <span>Mở link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredLinks.length === 0 && (
                  <div className="text-center py-8 text-xs text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-gray-800/30 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                    {searchLinkQuery || selectedLinkCategory !== 'all' || selectedTagFilter
                      ? 'Không tìm thấy link phù hợp với bộ lọc hiện tại. Bấm "Tất cả" hoặc xóa tìm kiếm.'
                      : 'Chưa có link hoặc tài liệu nào trong danh mục này. Bấm nút "Thêm link / video mới" ở trên để lưu trữ!'}
                  </div>
                )}
              </div>
            )}

            {/* ========================================================================================= */}
            {/* SECTION 2: TIPTAP RICH TEXT DOCUMENTATION & NOTES (Full Features)                        */}
            {/* ========================================================================================= */}
            {(activeSubTab === 'all' || activeSubTab === 'notes') && (
              <div className="mt-10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                      <span>📝 Cẩm nang & Tài liệu chi tiết (TipTap Editor)</span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Ghi chép công thức, bài tập, routine sáng tối, mẹo phối đồ và bảng theo dõi.
                    </p>
                  </div>

                  {!isEditingNotes ? (
                    <button
                      onClick={() => setIsEditingNotes(true)}
                      className="px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Mở TipTap soạn thảo</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsEditingNotes(false)}
                      className="px-3 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                    >
                      Đóng trình soạn thảo
                    </button>
                  )}
                </div>

                {/* TipTap Rich Editor or Rendered View */}
                {isEditingNotes ? (
                  <TiptapEditor
                    initialContent={category.notes}
                    onSave={handleSaveNotesFromTipTap}
                    onCancel={() => setIsEditingNotes(false)}
                  />
                ) : (
                  <div
                    onClick={() => setIsEditingNotes(true)}
                    className="cursor-pointer group relative p-5 sm:p-6 rounded-3xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all"
                  >
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-indigo-600 text-white px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 shadow-md">
                      <Edit3 className="w-3 h-3" /> Click để chỉnh sửa
                    </div>

                    <div
                      className="prose dark:prose-invert max-w-none text-sm leading-relaxed text-gray-800 dark:text-gray-200"
                      dangerouslySetInnerHTML={{
                        __html: category.notes.startsWith('<')
                          ? category.notes
                          : category.notes
                              .split('\n')
                              .map((line) => {
                                if (line.startsWith('### ')) return `<h3 class="text-base font-bold text-gray-900 dark:text-white mt-3 mb-1">${line.replace('### ', '')}</h3>`;
                                if (line.startsWith('#### ')) return `<h4 class="text-sm font-bold text-indigo-600 dark:text-indigo-400 mt-2 mb-1">${line.replace('#### ', '')}</h4>`;
                                if (line.startsWith('- ')) return `<div class="flex items-start gap-2 pl-1"><span class="text-indigo-500 font-bold">•</span><span>${line.replace('- ', '')}</span></div>`;
                                if (/^\d+\./.test(line)) return `<div class="pl-1 font-medium">${line}</div>`;
                                if (!line.trim()) return '<div class="h-1"></div>';
                                return `<p class="my-1">${line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</p>`;
                              })
                              .join(''),
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* ========================================================================================= */}
            {/* SECTION 3: CHECKLIST & ACTION TASKS (WITH SYNC TO DAILY CALENDAR)                         */}
            {/* ========================================================================================= */}
            {(activeSubTab === 'all' || activeSubTab === 'tasks') && (
              <div className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                      <ListTodo className="w-4 h-4 text-indigo-500" />
                      <span>Checklist Thói quen & Kế hoạch Hành động</span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Checklist mẫu dùng để tạo thói quen. Bấm <strong>&ldquo;Đồng bộ vào Lịch&rdquo;</strong> để tự động add vào từng ngày, khoảng ngày hoặc toàn bộ lộ trình!
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1.5 rounded-xl border border-indigo-100 dark:border-indigo-900">
                      {completedSubtasksCount}/{totalSubtasksCount} hoàn thành
                    </span>

                    {onSyncTasksToDaily && (
                      <button
                        type="button"
                        onClick={() => setIsSyncModalOpen(true)}
                        disabled={category.subtasks.length === 0}
                        className="px-3.5 py-1.5 text-xs font-black text-white bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none rounded-xl shadow-xs flex items-center gap-1.5 transition-all"
                        title="Đồng bộ các đầu việc mẫu này vào lịch hàng ngày (1 ngày / khoảng ngày / toàn bộ)"
                      >
                        <Zap className="w-3.5 h-3.5 fill-white" />
                        <span>⚡ Đồng bộ vào Lịch</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Notion Sync Quick Action Banner */}
                {category.subtasks.length > 0 && onSyncTasksToDaily && (
                  <div className="mb-3.5 p-3 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                      <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>
                        Đang có <strong>{category.subtasks.length} đầu việc mẫu</strong>. Bạn có thể tự động điền vào lịch cho <strong>1 ngày</strong>, <strong>7-30 ngày tới</strong>, hoặc <strong>toàn bộ đếm ngược</strong>.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSyncModalOpen(true)}
                      className="px-3 py-1 text-xs font-bold text-amber-900 dark:text-amber-100 bg-amber-200/70 dark:bg-amber-800/60 hover:bg-amber-300 dark:hover:bg-amber-700 rounded-lg transition-colors shrink-0"
                    >
                      Mở bảng Đồng bộ ➔
                    </button>
                  </div>
                )}

                {/* Subtask list */}
                <div className="space-y-2">
                  {category.subtasks.map((st) => (
                    <div
                      key={st.id}
                      className="group flex items-center justify-between p-3 rounded-2xl bg-gray-50/80 dark:bg-gray-800/60 border border-gray-200/60 dark:border-gray-700/60 hover:bg-gray-100/80 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleSubtask(st.id)}
                          className={`w-5 h-5 rounded-lg flex items-center justify-center transition-all ${
                            st.completed
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'border-2 border-gray-300 dark:border-gray-600 hover:border-indigo-500'
                          }`}
                        >
                          {st.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        <span
                          onClick={() => handleToggleSubtask(st.id)}
                          className={`text-sm font-medium cursor-pointer truncate transition-colors ${
                            st.completed
                              ? 'line-through text-gray-400 dark:text-gray-500'
                              : 'text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {st.text}
                        </span>

                        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                          {st.time && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                              <Clock className="w-2.5 h-2.5" />
                              {st.time}
                            </span>
                          )}
                          {st.tag && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                              {st.tag}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDeleteSubtask(st.id)}
                          className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 rounded transition-all ml-2"
                          title="Xóa mục này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Subtask Form */}
                <form onSubmit={handleAddSubtask} className="mt-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={newSubtaskText}
                    onChange={(e) => setNewSubtaskText(e.target.value)}
                    placeholder="Thêm thói quen/đầu việc mới (vd: Uống 500ml nước ấm vào sáng sớm)..."
                    className="flex-1 min-w-[200px] px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    value={newSubtaskTime}
                    onChange={(e) => setNewSubtaskTime(e.target.value)}
                    placeholder="Giờ (vd: 07:00 / Sáng)"
                    className="w-28 px-2.5 py-2 text-xs rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                  />
                  <select
                    value={newSubtaskTag}
                    onChange={(e) => setNewSubtaskTag(e.target.value)}
                    className="px-2.5 py-2 text-xs rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 cursor-pointer"
                  >
                    <option value="Hàng ngày">Hàng ngày</option>
                    <option value="Sáng">Sáng</option>
                    <option value="Tối">Tối</option>
                    <option value="Tuần">Tuần</option>
                    <option value="Quan trọng">Quan trọng</option>
                    <option value="Kỷ luật">Kỷ luật</option>
                  </select>
                  <button
                    type="submit"
                    disabled={!newSubtaskText.trim()}
                    className="px-3.5 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-40 transition-colors shrink-0 shadow-xs flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Thêm</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Footer info & switch */}
        <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>
            {category.title} • {category.links.length} liên kết & video • {category.subtasks.length} đầu việc
          </span>
          <div className="flex items-center gap-2">
            {onSyncTasksToDaily && category.subtasks.length > 0 && (
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(true)}
                className="px-3 py-1.5 rounded-xl font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 transition-colors flex items-center gap-1"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Đồng bộ Lịch</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl font-bold bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 transition-colors"
            >
              Đóng trang
            </button>
          </div>
        </div>

        {/* Notion Task Sync to Daily Calendar Modal */}
        {isSyncModalOpen && onSyncTasksToDaily && (
          <NotionTaskSyncModal
            isOpen={isSyncModalOpen}
            onClose={() => setIsSyncModalOpen(false)}
            category={category}
            goal={goal}
            currentSelectedDate={currentSelectedDate}
            onSyncTasks={onSyncTasksToDaily}
          />
        )}
      </div>
    </div>
  );
});

NotionCategoryModal.displayName = 'NotionCategoryModal';
