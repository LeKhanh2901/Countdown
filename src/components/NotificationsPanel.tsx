'use client';

import React from 'react';
import { Bell, Flame, Trophy, Target, Info, X, CheckCheck } from 'lucide-react';
import { AppNotification, NotificationType } from '@/types';

const ICON_MAP: Record<NotificationType, { icon: React.ElementType; bg: string; text: string }> = {
  reminder: { icon: Bell, bg: 'bg-blue-50 dark:bg-blue-950/50', text: 'text-blue-500' },
  achievement: { icon: Trophy, bg: 'bg-amber-50 dark:bg-amber-950/50', text: 'text-amber-500' },
  streak: { icon: Flame, bg: 'bg-orange-50 dark:bg-orange-950/50', text: 'text-orange-500' },
  goal: { icon: Target, bg: 'bg-indigo-50 dark:bg-indigo-950/50', text: 'text-indigo-500' },
  info: { icon: Info, bg: 'bg-slate-50 dark:bg-gray-700/50', text: 'text-slate-500' },
};

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = React.memo(({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onClearAll,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        id="notifications-panel"
        className="fixed top-0 right-0 z-50 w-full max-w-sm h-full bg-white dark:bg-gray-800 shadow-2xl border-l border-slate-100 dark:border-gray-700 flex flex-col animate-in slide-in-from-right duration-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-gray-700/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Thông báo</h3>
              {unreadCount > 0 && (
                <p className="text-[11px] text-indigo-500 dark:text-indigo-400 font-medium">
                  {unreadCount} thông báo chưa đọc
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Bar */}
        {notifications.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-50 dark:border-gray-700/40">
            <button
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Đánh dấu đã đọc
            </button>
            <button
              onClick={onClearAll}
              className="flex items-center gap-1 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-700 px-2.5 py-1 rounded-lg transition-colors ml-auto"
            >
              <X className="w-3.5 h-3.5" />
              Xóa tất cả
            </button>
          </div>
        )}

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-10">
              <div className="p-4 rounded-3xl bg-slate-50 dark:bg-gray-700/40 mb-3">
                <Bell className="w-8 h-8 text-gray-300 dark:text-gray-500" />
              </div>
              <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                Không có thông báo
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Các nhắc nhở và thành tích sẽ xuất hiện ở đây
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const { icon: Icon, bg, text } = ICON_MAP[notif.type];
              return (
                <div
                  key={notif.id}
                  className={`flex gap-3 p-3 rounded-2xl border transition-colors cursor-pointer ${
                    notif.read
                      ? 'bg-white dark:bg-gray-800/50 border-slate-100 dark:border-gray-700/40'
                      : 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-800/40'
                  }`}
                >
                  {/* Icon */}
                  <div className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${bg} ${text}`}>
                    <Icon className="w-4 h-4" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 block">
                      {notif.time}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="p-3 border-t border-slate-100 dark:border-gray-700/60 text-center">
            <p className="text-[11px] text-gray-400 dark:text-gray-500">
              Mỗi ngày tốt hơn 1% 💪
            </p>
          </div>
        )}
      </div>
    </>
  );
});
NotificationsPanel.displayName = 'NotificationsPanel';
