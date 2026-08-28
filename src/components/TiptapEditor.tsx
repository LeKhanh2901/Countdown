import React, { useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code2,
  Minus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Undo,
  Redo,
  Sparkles,
  Save,
  Highlighter,
  Eraser,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { soundManager } from '../utils/soundEffects';

interface TiptapEditorProps {
  initialContent: string;
  onSave: (contentHtml: string) => void;
  onCancel?: () => void;
}

export const TiptapEditor: React.FC<TiptapEditorProps> = ({
  initialContent,
  onSave,
  onCancel,
}) => {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [activeHighlightColor, setActiveHighlightColor] = useState('#fef08a'); // default pastel yellow
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);

  // Convert plain markdown lines into HTML if needed so existing initial markdown looks great in TipTap
  const formatInitialContentToHtml = (content: string) => {
    if (content.startsWith('<') || content.includes('<p>') || content.includes('<h3>')) {
      return content;
    }
    // simple markdown to HTML fallback conversion for initial text
    return content
      .split('\n')
      .map((line) => {
        if (line.startsWith('### ')) return `<h3>${line.replace('### ', '')}</h3>`;
        if (line.startsWith('#### ')) return `<h4>${line.replace('#### ', '')}</h4>`;
        if (line.startsWith('## ')) return `<h2>${line.replace('## ', '')}</h2>`;
        if (line.startsWith('# ')) return `<h1>${line.replace('# ', '')}</h1>`;
        if (line.startsWith('- [ ] ')) return `<ul data-type="taskList"><li data-type="taskItem" data-checked="false">${line.replace('- [ ] ', '')}</li></ul>`;
        if (line.startsWith('- [x] ')) return `<ul data-type="taskList"><li data-type="taskItem" data-checked="true">${line.replace('- [x] ', '')}</li></ul>`;
        if (line.startsWith('- ')) return `<ul><li>${line.replace('- ', '')}</li></ul>`;
        if (/^\d+\./.test(line)) return `<ol><li>${line.replace(/^\d+\.\s*/, '')}</li></ol>`;
        if (!line.trim()) return '<p></p>';
        return `<p>${line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</p>`;
      })
      .join('');
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      Highlight.configure({
        multicolor: true,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder: 'Bắt đầu viết cẩm nang, công thức, bài tập, checklist hoặc dán nội dung...',
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-indigo-600 underline font-semibold cursor-pointer',
        },
      }),
    ],
    content: formatInitialContentToHtml(initialContent),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          'prose dark:prose-invert max-w-none focus:outline-none min-h-[300px] p-5 sm:p-6 text-sm sm:text-base leading-relaxed text-gray-800 dark:text-gray-100',
      },
    },
  });

  if (!editor) {
    return (
      <div className="p-8 text-center text-sm text-gray-400">
        Đang khởi tạo trình soạn thảo TipTap...
      </div>
    );
  }

  const handleSetLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Nhập đường dẫn URL:', previousUrl);

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    const validUrl = url.startsWith('http') ? url : `https://${url}`;
    editor.chain().focus().extendMarkRange('link').setLink({ href: validUrl }).run();
    soundManager.playClick();
  };

  const handleInsertTemplate = (templateType: 'routine' | 'checklist' | 'callout' | 'gym') => {
    if (templateType === 'routine') {
      editor
        .chain()
        .focus()
        .insertContent(`
          <h3>☀️ Quy trình Sáng & Tối (Routine Chuẩn)</h3>
          <p><strong>Bước 1:</strong> Làm sạch nhẹ dịu với sản phẩm pH 5.5</p>
          <p><strong>Bước 2:</strong> Cấp ẩm chuyên sâu & nuôi dưỡng màng bảo vệ</p>
          <p><strong>Bước 3:</strong> Khóa ẩm và thoa bảo vệ (Chống nắng ban ngày)</p>
          <ul data-type="taskList">
            <li data-type="taskItem" data-checked="true">Đã hoàn thành bước chuẩn bị</li>
            <li data-type="taskItem" data-checked="false">Duy trì đều đặn 21 ngày liên tục</li>
          </ul>
        `)
        .run();
    } else if (templateType === 'gym') {
      editor
        .chain()
        .focus()
        .insertContent(`
          <h3>🏋️ Kế hoạch Tập Luyện & Nhóm Cơ</h3>
          <p><strong>1. Khởi động (5-7 phút):</strong> Xoay khớp, giãn cơ động, chạy bước nhỏ.</p>
          <p><strong>2. Bài chính (Kháng lực / Hypertrophy):</strong></p>
          <ul>
            <li>Set 1: 12 reps (Khởi động làm quen mức tạ)</li>
            <li>Set 2 & 3: 8-10 reps (Mức tạ thử thách 75% 1RM)</li>
            <li>Set 4: Drop set đến khi kiệt sức (Failure)</li>
          </ul>
          <p><strong>3. Giãn cơ tĩnh & Bổ sung Protein sau tập trong vòng 45 phút.</strong></p>
        `)
        .run();
    } else if (templateType === 'callout') {
      editor
        .chain()
        .focus()
        .insertContent(`
          <blockquote>
            <strong>💡 Mẹo quan trọng (Glow-up Tip):</strong> Kiên trì từng ngày tạo nên sự khác biệt khổng lồ. Luôn lắng nghe cơ thể và ghi chép cảm nhận sau mỗi buổi!
          </blockquote>
        `)
        .run();
    } else if (templateType === 'checklist') {
      editor
        .chain()
        .focus()
        .insertContent(`
          <ul data-type="taskList">
            <li data-type="taskItem" data-checked="false">Mục tiêu 1: Thực hiện đều đặn mỗi sáng</li>
            <li data-type="taskItem" data-checked="false">Mục tiêu 2: Ghi nhật ký & cảm nhận tuần</li>
            <li data-type="taskItem" data-checked="false">Mục tiêu 3: Tự thưởng sau khi hoàn thành chuỗi 7 ngày</li>
          </ul>
        `)
        .run();
    }
    soundManager.playClick();
  };

  const handleSaveDocument = () => {
    const htmlContent = editor.getHTML();
    onSave(htmlContent);
    soundManager.playCelebration();
  };

  const highlightColors = [
    { label: 'Vàng pastel', color: '#fef08a' },
    { label: 'Xanh lá mint', color: '#bbf7d0' },
    { label: 'Xanh dương nhạt', color: '#bae6fd' },
    { label: 'Hồng pastel', color: '#fbcfe8' },
    { label: 'Cam san hô', color: '#fed7aa' },
    { label: 'Tím lavender', color: '#e9d5ff' },
  ];

  return (
    <div
      id="tiptap-editor-container"
      className={`flex flex-col bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg overflow-hidden transition-all duration-300 ${
        isFullScreen ? 'fixed inset-4 z-50 rounded-3xl shadow-2xl' : 'w-full'
      }`}
    >
      {/* Sticky Rich Toolbar */}
      <div className="bg-gray-50/90 dark:bg-gray-800/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-1.5 sticky top-0 z-20">
        {/* Left Toolbar Items */}
        <div className="flex flex-wrap items-center gap-1">
          {/* Headings */}
          <div className="flex items-center bg-white dark:bg-gray-700/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-600/80">
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`p-1.5 rounded-lg text-xs font-bold transition-colors ${
                editor.isActive('heading', { level: 1 })
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Tiêu đề 1 (H1)"
            >
              <Heading1 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`p-1.5 rounded-lg text-xs font-bold transition-colors ${
                editor.isActive('heading', { level: 2 })
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Tiêu đề 2 (H2)"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`p-1.5 rounded-lg text-xs font-bold transition-colors ${
                editor.isActive('heading', { level: 3 })
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Tiêu đề 3 (H3)"
            >
              <Heading3 className="w-4 h-4" />
            </button>
          </div>

          <div className="h-4 w-[1px] bg-gray-300 dark:bg-gray-600 mx-0.5" />

          {/* Basic Formatting */}
          <div className="flex items-center bg-white dark:bg-gray-700/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-600/80">
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('bold')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="In đậm (Ctrl+B)"
            >
              <Bold className="w-4 h-4 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('italic')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="In nghiêng (Ctrl+I)"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('underline')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Gạch chân (Ctrl+U)"
            >
              <UnderlineIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('strike')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Gạch ngang chữ"
            >
              <Strikethrough className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleCode().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('code')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Mã code inline"
            >
              <Code className="w-4 h-4" />
            </button>
          </div>

          {/* Highlight Color Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (editor.isActive('highlight')) {
                  editor.chain().focus().unsetHighlight().run();
                } else {
                  editor.chain().focus().toggleHighlight({ color: activeHighlightColor }).run();
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setShowHighlightPicker(!showHighlightPicker);
              }}
              className={`p-1.5 rounded-xl border border-gray-200/80 dark:border-gray-600/80 flex items-center gap-1 text-xs transition-colors ${
                editor.isActive('highlight')
                  ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/60 dark:text-amber-200'
                  : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Highlight màu (Click chọn / Chuột phải đổi màu)"
            >
              <Highlighter className="w-4 h-4 text-amber-500" />
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/20"
                style={{ backgroundColor: activeHighlightColor }}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHighlightPicker(!showHighlightPicker);
                }}
              />
            </button>

            {/* Color dropdown popover */}
            {showHighlightPicker && (
              <div className="absolute top-full left-0 mt-1 p-2 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 z-30 flex items-center gap-1.5 animate-in fade-in">
                {highlightColors.map((hc) => (
                  <button
                    key={hc.color}
                    type="button"
                    onClick={() => {
                      setActiveHighlightColor(hc.color);
                      editor.chain().focus().toggleHighlight({ color: hc.color }).run();
                      setShowHighlightPicker(false);
                    }}
                    className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 hover:scale-125 transition-transform"
                    style={{ backgroundColor: hc.color }}
                    title={hc.label}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="h-4 w-[1px] bg-gray-300 dark:bg-gray-600 mx-0.5" />

          {/* Lists & Tasks */}
          <div className="flex items-center bg-white dark:bg-gray-700/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-600/80">
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('bulletList')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Danh sách gạch đầu dòng"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('orderedList')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Danh sách đánh số"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleTaskList().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('taskList')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Danh sách hộp kiểm (Task Checklist)"
            >
              <CheckSquare className="w-4 h-4" />
            </button>
          </div>

          {/* Text Alignment */}
          <div className="hidden sm:flex items-center bg-white dark:bg-gray-700/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-600/80">
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive({ textAlign: 'left' })
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Căn trái"
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive({ textAlign: 'center' })
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Căn giữa"
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive({ textAlign: 'right' })
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Căn phải"
            >
              <AlignRight className="w-4 h-4" />
            </button>
          </div>

          {/* Blockquote, CodeBlock, Rule, Link */}
          <div className="flex items-center bg-white dark:bg-gray-700/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-600/80">
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('blockquote')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Trích dẫn (Blockquote)"
            >
              <Quote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('codeBlock')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Khối mã code"
            >
              <Code2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              className="p-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
              title="Đường kẻ ngang phân cách"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSetLink}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                editor.isActive('link')
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
              title="Chèn liên kết URL"
            >
              <LinkIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Undo, Redo, Clear */}
          <div className="flex items-center bg-white dark:bg-gray-700/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-600/80">
            <button
              type="button"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              className="p-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-30"
              title="Hoàn tác (Ctrl+Z)"
            >
              <Undo className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              className="p-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 disabled:opacity-30"
              title="Làm lại (Ctrl+Y)"
            >
              <Redo className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
              className="p-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
              title="Xóa định dạng"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Toolbar: Quick Templates & Fullscreen */}
        <div className="flex items-center gap-1.5 ml-auto">
          {/* Quick Notion Templates Dropdown */}
          <div className="relative group">
            <button
              type="button"
              className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 text-xs font-bold flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden md:inline">Mẫu nhanh</span>
            </button>
            <div className="hidden group-hover:flex flex-col absolute right-0 top-full mt-1 w-48 p-1.5 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 z-30 text-xs animate-in fade-in space-y-0.5">
              <button
                type="button"
                onClick={() => handleInsertTemplate('routine')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-gray-700 font-medium text-gray-800 dark:text-gray-200"
              >
                ☀️ Quy trình Routine chuẩn
              </button>
              <button
                type="button"
                onClick={() => handleInsertTemplate('gym')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-gray-700 font-medium text-gray-800 dark:text-gray-200"
              >
                🏋️ Lịch tập & Set/Reps Gym
              </button>
              <button
                type="button"
                onClick={() => handleInsertTemplate('callout')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-gray-700 font-medium text-gray-800 dark:text-gray-200"
              >
                💡 Khung Mẹo Glow-Up Tip
              </button>
              <button
                type="button"
                onClick={() => handleInsertTemplate('checklist')}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-gray-700 font-medium text-gray-800 dark:text-gray-200"
              >
                ☑️ Checklist kiểm tra tuần
              </button>
            </div>
          </div>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="p-1.5 rounded-xl bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100"
            title={isFullScreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-900 min-h-[320px] max-h-[500px]">
        <EditorContent editor={editor} />
      </div>

      {/* Footer Status Bar & Action Buttons */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-3">
          <span>
            {editor.getText().length} ký tự • {editor.getText().trim().split(/\s+/).filter(Boolean).length} từ
          </span>
          <span className="hidden sm:inline text-gray-400">• TipTap Notion Editor Pro</span>
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 font-semibold transition-colors"
            >
              Hủy
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveDocument}
            className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu tài liệu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
