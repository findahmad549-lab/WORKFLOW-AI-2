import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Upload,
  FileJson,
  RotateCcw,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CreatorShowcaseCard } from './CreatorShowcaseCard';
import { TaskItem } from '../types';

interface SettingsTabProps {
  isDark: boolean;
  onToggleTheme: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  notificationsEnabled: boolean;
  browserNotificationStatus: string;
  onRequestAndEnableNotifications: () => void;
  onToggleNotificationsEnabled: () => void;
  onTestReminderAlarm: () => void;
  tasks: TaskItem[];
  onImportTasks: (importedTasks: TaskItem[]) => void;
  onDeleteAllWeeklyAnalytics: () => void;
  onClearAllData: () => void;
  onResetDemoData: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  isDark,
  onToggleTheme,
  isMuted,
  onToggleMute,
  notificationsEnabled,
  browserNotificationStatus,
  onRequestAndEnableNotifications,
  onToggleNotificationsEnabled,
  onTestReminderAlarm,
  tasks,
  onImportTasks,
  onDeleteAllWeeklyAnalytics,
  onClearAllData,
  onResetDemoData,
}) => {
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = () => {
    const payload = {
      appName: 'WorkFlow',
      exportedAt: new Date().toISOString(),
      tasks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setBackupFeedback('Backup exported as JSON successfully.');
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(String(event.target?.result || '{}'));
        const list = Array.isArray(parsed) ? parsed : parsed.tasks;
        if (!Array.isArray(list)) {
          throw new Error('Invalid JSON backup structure.');
        }
        onImportTasks(list);
        setBackupFeedback(`Imported ${list.length} tasks successfully!`);
      } catch {
        setBackupFeedback('Invalid JSON backup file. Please select a valid WorkFlow export.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 select-none">
      {/* 1. Prominent Creator Showcase Banner at Top of Settings Tab */}
      <CreatorShowcaseCard variant="settings" />

      {/* 2. Brand Identity Card (Clean without APK PNG Downloader) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <BrandLogo size={56} />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                WorkFlow
              </h2>
              <span className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400 font-semibold">
                Smart Execution Suite
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Priority-Weighted Progress (High 3x · Medium 2x · Low 1x) · AI Execution Guides · 7-Day Weekly Analytics
            </p>
          </div>
        </div>
      </section>

      {/* 3. Notification Permission & Dual-Layer Alarm Center */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BellRing className="w-4 h-4 text-indigo-500" />
              <span>Notification Permission &amp; Alarms</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Grant notification permission and manage in-app + system reminder alerts.
            </p>
          </div>

          {/* Permission Status Box */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Notification Permission Status
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {notificationsEnabled
                  ? browserNotificationStatus === 'granted'
                    ? 'System Push + In-App Alarm Permitted & Active'
                    : 'WorkFlow Alerts Enabled (In-App + Web Audio Active)'
                  : 'Notifications Currently Paused'}
              </div>
            </div>

            <button
              type="button"
              onClick={
                notificationsEnabled
                  ? onToggleNotificationsEnabled
                  : onRequestAndEnableNotifications
              }
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-all ${
                notificationsEnabled
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
              }`}
            >
              {notificationsEnabled ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Permitted &amp; Active</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4 shrink-0" />
                  <span>Allow Notifications</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onTestReminderAlarm}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <BellRing className="w-4 h-4 shrink-0" />
            <span>🔔 Test Reminder Alarm &amp; Sound</span>
          </button>
        </section>

        {/* Display Theme & Synthesized Audio Controls */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Theme &amp; Audio Preferences
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Light and Dark mode or mute synthesized Web Audio chimes.
            </p>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                Visual Theme
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isDark ? 'Dark Mode Active (Indigo & Emerald)' : 'Light Mode Active (Crisp Slate)'}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Switch to Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span>Switch to Dark Mode</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                Synthesized Marimba Chimes
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Web Audio API completion &amp; alarm tones
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-500" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-500" />
                  <span>Sound Active</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* 4. Data Management, Delete Options & Backup Archive */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Delete Data, Reset Analytics &amp; JSON Backups
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Delete all tasks, streaks, and weekly analytics immediately, or export/import JSON backups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Instant Clear All Data Button */}
          <button
            type="button"
            onClick={() => {
              onClearAllData();
              setBackupFeedback(
                'All data deleted! Tasks (0), streaks (0), focus minutes (0), and weekly analytics have been completely wiped.'
              );
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>🗑️ Clear All Data (Delete Everything)</span>
          </button>

          {/* Delete Weekly Analytics Only */}
          <button
            type="button"
            onClick={() => {
              onDeleteAllWeeklyAnalytics();
              setBackupFeedback('Weekly Analytics and focus minutes reset to 0.');
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Delete Weekly Analytics</span>
          </button>

          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <FileJson className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Export Backup (JSON)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Import Backup</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDemoData();
              setBackupFeedback('Sample demo tasks and weekly analytics restored!');
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-600 dark:text-indigo-300 text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Load Sample Demo Data</span>
          </button>
        </div>

        {backupFeedback && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {backupFeedback}
          </div>
        )}
      </section>
    </div>
  );
};
