import React from 'react';
import {
  Zap,
  Clock,
  Flame,
  CheckCircle2,
  AlertCircle,
  Play,
  Loader2,
  X,
} from 'lucide-react';
import {
  AIPrioritizeRecommendation,
  TaskItem,
  TaskPriority,
} from '../types';

interface WorkProgressCenterProps {
  tasks: TaskItem[];
  dailyStreak: number;
  aiRecommendation: AIPrioritizeRecommendation | null;
  isPrioritizing: boolean;
  onPrioritizeMyDay: () => void;
  onDismissRecommendation: () => void;
  onStartRecommendedTask: (taskId: string) => void;
}

export function calculateTaskCompletionFraction(task: TaskItem): number {
  if (task.completed) return 1;
  const steps = task.aiPlan?.howToExecute || [];
  if (steps.length === 0) return 0;
  const completedCount = steps.filter((s) => s.completed).length;
  return completedCount / steps.length;
}

/**
 * Priority-Weighted Work Progress Calculation:
 * High = 3x weight, Medium = 2x weight, Low = 1x weight.
 * When tasks list is empty (0 tasks), returns 0% Completed and 0% Pending.
 */
export function calculateGlobalWorkPercentages(
  tasks: TaskItem[]
): { completedPercent: number; pendingPercent: number } {
  if (tasks.length === 0) {
    return { completedPercent: 0, pendingPercent: 0 };
  }

  const priorityWeights: Record<TaskPriority, number> = {
    High: 3,
    Medium: 2,
    Low: 1,
  };

  let totalWeight = 0;
  let weightedCompleted = 0;

  for (const task of tasks) {
    const weight = priorityWeights[task.priority] || 1;
    const fraction = calculateTaskCompletionFraction(task);
    totalWeight += weight;
    weightedCompleted += fraction * weight;
  }

  const completedPercent =
    totalWeight > 0 ? Math.round((weightedCompleted / totalWeight) * 100) : 0;
  const pendingPercent = Math.max(0, 100 - completedPercent);

  return { completedPercent, pendingPercent };
}

export const WorkProgressCenter: React.FC<WorkProgressCenterProps> = ({
  tasks,
  dailyStreak,
  aiRecommendation,
  isPrioritizing,
  onPrioritizeMyDay,
  onDismissRecommendation,
  onStartRecommendedTask,
}) => {
  const { completedPercent, pendingPercent } = calculateGlobalWorkPercentages(tasks);

  const totalTasks = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const pendingCount = totalTasks - completedCount;

  const remainingMinutes = tasks.reduce((acc, task) => {
    if (task.completed) return acc;
    const fraction = calculateTaskCompletionFraction(task);
    const remainingForTask = Math.round(task.estimatedMinutes * (1 - fraction));
    return acc + remainingForTask;
  }, 0);

  // SVG Circular Ring Math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completedPercent / 100) * circumference;

  return (
    <section
      aria-label="Work Progress Command Center"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm select-none space-y-5"
    >
      {/* Top Row: Title + AI Prioritize Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            WorkFlow Command Center
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Live sub-step progress · Priority Weighted (High 3x · Medium 2x · Low 1x)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* AI Prioritize My Day Button */}
          <button
            type="button"
            onClick={onPrioritizeMyDay}
            disabled={isPrioritizing || pendingCount === 0}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPrioritizing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Analyzing Day...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 fill-slate-950 shrink-0" />
                <span>⚡ AI Prioritize My Day</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Dual Visual Gauges: Animated SVG Circular Ring + Dual-Color Linear Progress Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pt-1">
        {/* Gauge 1: Animated SVG Circular Progress Ring */}
        <div className="md:col-span-4 flex items-center justify-center sm:justify-start gap-4 bg-slate-50 dark:bg-slate-950/70 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800/80">
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
              <defs>
                <linearGradient id="completed-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366F1" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
                <linearGradient id="pending-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#F43F5E" />
                </linearGradient>
              </defs>
              {/* Pending background track */}
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="url(#pending-ring-grad)"
                strokeWidth="12"
                strokeOpacity="0.24"
              />
              {/* Completed animated progress arc */}
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="url(#completed-ring-grad)"
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold font-mono-tabular text-slate-900 dark:text-white">
                {completedPercent}%
              </span>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Completed
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Work Completed</div>
              <div className="text-lg font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                {completedPercent}% Done
              </div>
            </div>
            <div className="h-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Work Pending</div>
              <div className="text-lg font-bold font-mono-tabular text-amber-600 dark:text-amber-400">
                {pendingPercent}% Left
              </div>
            </div>
          </div>
        </div>

        {/* Gauge 2: Dual-Color Segmented Linear Progress Bar & Live Breakdown */}
        <div className="md:col-span-8 flex flex-col justify-between space-y-4 bg-slate-50 dark:bg-slate-950/70 rounded-2xl p-4 sm:p-5 border border-slate-200/70 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                % Work Completed:{' '}
                <strong className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
                  {completedPercent}%
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                % Work Pending:{' '}
                <strong className="font-mono-tabular text-amber-600 dark:text-amber-400">
                  {pendingPercent}%
                </strong>
              </span>
            </div>
          </div>

          {/* Segmented Dual-Color Linear Bar */}
          <div className="w-full h-5 rounded-xl bg-slate-200 dark:bg-slate-900 p-0.5 overflow-hidden flex items-center gap-1">
            {completedPercent > 0 && (
              <div
                style={{ width: `${completedPercent}%` }}
                className="h-full rounded-l-lg first:rounded-l-lg last:rounded-r-lg bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500 ease-out"
                title={`Work Completed: ${completedPercent}%`}
              />
            )}
            {pendingPercent > 0 && (
              <div
                style={{ width: `${pendingPercent}%` }}
                className="h-full rounded-r-lg first:rounded-l-lg last:rounded-r-lg bg-gradient-to-r from-amber-500 to-rose-500 opacity-85 transition-all duration-500 ease-out"
                title={`Work Pending: ${pendingPercent}%`}
              />
            )}
          </div>

          {/* Quick Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
            <div className="rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200/60 dark:border-slate-800/80">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Tasks</div>
              <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                {totalTasks}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200/60 dark:border-slate-800/80">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Completed</div>
              <div className="text-base font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                {completedCount}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200/60 dark:border-slate-800/80">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Pending</div>
              <div className="text-base font-bold font-mono-tabular text-amber-600 dark:text-amber-400">
                {pendingCount}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200/60 dark:border-slate-800/80">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>Est. Left</span>
              </div>
              <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                {remainingMinutes}m
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200/60 dark:border-slate-800/80">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-orange-500 shrink-0" />
                <span>Streak</span>
              </div>
              <div className="text-base font-bold font-mono-tabular text-orange-500">
                🔥 {dailyStreak}d
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Prioritize My Day Recommendation Card */}
      {aiRecommendation && (
        <div className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-emerald-950/80 border border-indigo-500/40 p-4 sm:p-5 text-white space-y-3 animate-fadeIn">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 fill-amber-300 shrink-0" />
                <span>AI Priority Recommendation — Start This First</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {aiRecommendation.recommendedTaskTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onDismissRecommendation}
              className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss AI Recommendation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {aiRecommendation.reasoning}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-white/10">
            <p className="text-xs text-emerald-300 font-medium">
              💡 Strategy: {aiRecommendation.executionStrategy}
            </p>
            <button
              type="button"
              onClick={() => onStartRecommendedTask(aiRecommendation.recommendedTaskId)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap active:scale-[0.98] transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
              <span>Start in Focus Room</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
