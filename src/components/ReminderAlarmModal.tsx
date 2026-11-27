import React from 'react';
import { BellRing, Play, CheckCircle2, Clock } from 'lucide-react';
import { TaskItem } from '../types';
import { calculateTaskCompletionFraction } from './WorkProgressCenter';

interface ReminderAlarmModalProps {
  task: TaskItem | null;
  globalPendingPercent: number;
  onStartFocusNow: (taskId: string) => void;
  onMarkCompleted: (taskId: string) => void;
  onSnooze10Min: (taskId: string) => void;
}

export const ReminderAlarmModal: React.FC<ReminderAlarmModalProps> = ({
  task,
  globalPendingPercent,
  onStartFocusNow,
  onMarkCompleted,
  onSnooze10Min,
}) => {
  if (!task) return null;

  const taskPendingPercent = Math.max(
    0,
    100 - Math.round(calculateTaskCompletionFraction(task) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 select-none"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-indigo-500/60 p-6 shadow-2xl shadow-indigo-500/20 text-white space-y-5 relative overflow-hidden">
        {/* Animated Visual Alarm Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center animate-pulse-ring" />
            <BellRing className="w-8 h-8 text-emerald-400 absolute animate-bounce" />
          </div>

          <div className="space-y-1">
            <div className="text-xs font-bold tracking-wider text-emerald-400">
              WorkFlow · Active Reminder Alarm ({task.reminderTime || 'Now'})
            </div>
            <h2 id="alarm-modal-title" className="text-xl font-extrabold text-white">
              {task.title}
            </h2>
          </div>

          {/* Unboxed Metadata & Pending Percentage */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
            <span className="font-semibold text-indigo-300">{task.category}</span>
            <span aria-hidden="true">·</span>
            <span>{task.priority} Priority</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-amber-400 font-bold">
              Task {taskPendingPercent}% Work Pending
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-rose-400 font-semibold">
              Global {globalPendingPercent}% Pending
            </span>
          </div>
        </div>

        {/* What to Do Summary */}
        <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-1.5">
          <div className="text-xs font-bold text-indigo-400">What to Do Right Now</div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {task.aiPlan?.whatToDo ||
              `Execute "${task.title}" now in a focused ${task.estimatedMinutes}-minute sprint.`}
          </p>
        </div>

        {/* 3 Required English Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => onStartFocusNow(task.id)}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 hover:from-indigo-400 hover:to-emerald-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white shrink-0" />
            <span>🚀 Start Focus Now</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onMarkCompleted(task.id)}
              className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>✅ Mark Completed</span>
            </button>

            <button
              type="button"
              onClick={() => onSnooze10Min(task.id)}
              className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>💤 Snooze +10 Min</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
