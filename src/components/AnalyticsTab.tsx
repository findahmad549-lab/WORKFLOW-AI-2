import React, { useState } from 'react';
import {
  BarChart3,
  Clock,
  Flame,
  CheckCircle2,
  Layers,
  Calendar,
  TrendingUp,
  Trash2,
  Plus,
} from 'lucide-react';
import {
  FocusSessionStats,
  TaskCategory,
  TaskItem,
  TaskPriority,
} from '../types';
import {
  calculateGlobalWorkPercentages,
  calculateTaskCompletionFraction,
} from './WorkProgressCenter';

interface AnalyticsTabProps {
  tasks: TaskItem[];
  stats: FocusSessionStats;
  onLogDayActivity: (date: string, focusMinutes: number, tasksCompleted: number) => void;
  onDeleteWeeklyDay: (date: string) => void;
  onDeleteAllWeeklyAnalytics: () => void;
  onUpdateWeeklyGoal: (goalMinutes: number) => void;
  onClearAllData: () => void;
}

const CATEGORIES: TaskCategory[] = [
  'Work',
  'Development',
  'Content Creation',
  'Study',
  'Personal',
];

const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];

type WeeklyMetricType = 'focusMinutes' | 'tasksCompleted' | 'stepsCompleted';

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  tasks,
  stats,
  onLogDayActivity,
  onDeleteWeeklyDay,
  onDeleteAllWeeklyAnalytics,
  onUpdateWeeklyGoal,
  onClearAllData,
}) => {
  const [weeklyMetric, setWeeklyMetric] = useState<WeeklyMetricType>('focusMinutes');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const weeklyHistory = stats.weeklyHistory || [];
  const [selectedDate, setSelectedDate] = useState<string>(
    () => weeklyHistory[weeklyHistory.length - 1]?.date || new Date().toISOString().slice(0, 10)
  );
  const [customMins, setCustomMins] = useState<string>('25');
  const [customTasks, setCustomTasks] = useState<string>('1');

  const { completedPercent, pendingPercent } = calculateGlobalWorkPercentages(tasks);

  const totalSteps = tasks.reduce(
    (sum, t) => sum + (t.aiPlan?.howToExecute?.length || 0),
    0
  );
  const completedSteps = tasks.reduce(
    (sum, t) =>
      sum + (t.aiPlan?.howToExecute?.filter((s) => s.completed).length || 0),
    0
  );

  const weeklyTotalFocus = weeklyHistory.reduce((acc, d) => acc + d.focusMinutes, 0);
  const weeklyTotalTasks = weeklyHistory.reduce((acc, d) => acc + d.tasksCompleted, 0);
  const weeklyTotalSteps = weeklyHistory.reduce((acc, d) => acc + d.stepsCompleted, 0);

  const weeklyGoal = Math.max(60, stats.weeklyGoalMinutes || 300);
  const weeklyGoalPercent = Math.min(100, Math.round((weeklyTotalFocus / weeklyGoal) * 100));

  const bestDayEntry =
    weeklyHistory.length > 0
      ? [...weeklyHistory].sort((a, b) => b[weeklyMetric] - a[weeklyMetric])[0]
      : null;

  const maxBarValue = Math.max(
    1,
    ...weeklyHistory.map((d) => d[weeklyMetric])
  );

  const showBanner = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, parseInt(customMins, 10) || 0);
    const tCount = Math.max(0, parseInt(customTasks, 10) || 0);
    if (mins === 0 && tCount === 0) return;
    const targetDate =
      selectedDate || weeklyHistory[weeklyHistory.length - 1]?.date || new Date().toISOString().slice(0, 10);
    onLogDayActivity(targetDate, mins, tCount);
    showBanner(`Added +${mins}m focus and +${tCount} task(s) to ${targetDate}.`);
  };

  return (
    <div className="space-y-6 select-none">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-500 shrink-0" />
            <span>WorkFlow Execution &amp; Weekly Analytics</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            7-day performance telemetry, daily activity logs, and category completion rates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onDeleteAllWeeklyAnalytics();
              showBanner('All 7-day Weekly Analytics and focus records have been deleted.');
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Delete Weekly Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClearAllData();
              showBanner('All tasks, streaks, focus minutes, and weekly analytics cleared to 0.');
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Clear All Data</span>
          </button>
        </div>
      </div>

      {feedbackBanner && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          {feedbackBanner}
        </div>
      )}

      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-1 shadow-sm">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Work Completed</span>
          </div>
          <div className="text-2xl font-extrabold font-mono-tabular text-emerald-600 dark:text-emerald-400">
            {completedPercent}%
          </div>
          <div className="text-[11px] text-slate-400 font-mono-tabular">
            {pendingPercent}% Work Pending
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-1 shadow-sm">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>Sub-Steps Executed</span>
          </div>
          <div className="text-2xl font-extrabold font-mono-tabular text-slate-900 dark:text-white">
            {completedSteps}/{totalSteps}
          </div>
          <div className="text-[11px] text-slate-400 font-mono-tabular">
            {totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0}% step accuracy
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-1 shadow-sm">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-500 shrink-0" />
            <span>Total Minutes Focused</span>
          </div>
          <div className="text-2xl font-extrabold font-mono-tabular text-slate-900 dark:text-white">
            {stats.totalFocusedMinutes}m
          </div>
          <div className="text-[11px] text-slate-400 font-mono-tabular">
            {stats.completedPomodoros} Pomodoro sessions
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-1 shadow-sm">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
            <span>Execution Streak</span>
          </div>
          <div className="text-2xl font-extrabold font-mono-tabular text-orange-500">
            🔥 {stats.dailyStreak} Days
          </div>
          <div className="text-[11px] text-slate-400">
            {stats.dailyStreak > 0 ? 'Active daily momentum' : 'Complete a task to start streak'}
          </div>
        </div>
      </div>

      {/* 7-Day Weekly Performance Analytics Section */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500 shrink-0" />
              <span>7-Day Weekly Performance Analytics</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Weekly Totals: {weeklyTotalFocus}m focused · {weeklyTotalTasks} tasks done ·{' '}
              {weeklyTotalSteps} sub-steps completed
            </p>
          </div>

          {/* Metric Switcher */}
          <div
            role="group"
            aria-label="Weekly Chart Metric"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 self-start"
          >
            <button
              type="button"
              onClick={() => setWeeklyMetric('focusMinutes')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                weeklyMetric === 'focusMinutes'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Focus Minutes
            </button>
            <button
              type="button"
              onClick={() => setWeeklyMetric('tasksCompleted')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                weeklyMetric === 'tasksCompleted'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tasks Done
            </button>
            <button
              type="button"
              onClick={() => setWeeklyMetric('stepsCompleted')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                weeklyMetric === 'stepsCompleted'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sub-Steps
            </button>
          </div>
        </div>

        {/* 7-Day Interactive Vertical Bar Chart */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-6">
            {weeklyHistory.map((day) => {
              const val = day[weeklyMetric];
              const heightPercent =
                val > 0 ? Math.max(12, Math.round((val / maxBarValue) * 100)) : 4;
              const isToday = day.dayLabel === 'Today';

              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full gap-2 group"
                >
                  <span
                    className={`text-[11px] font-mono-tabular font-bold ${
                      isToday
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {val}
                    {weeklyMetric === 'focusMinutes' ? 'm' : ''}
                  </span>

                  <div className="w-full max-w-[42px] h-28 bg-slate-200/70 dark:bg-slate-800/70 rounded-xl flex items-end overflow-hidden p-0.5">
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full rounded-lg transition-all duration-500 ${
                        val === 0
                          ? 'bg-slate-300 dark:bg-slate-700'
                          : isToday
                          ? 'bg-gradient-to-t from-indigo-600 to-emerald-400'
                          : 'bg-gradient-to-t from-indigo-500/80 to-sky-400/80'
                      }`}
                    />
                  </div>

                  <span
                    className={`text-xs font-semibold ${
                      isToday
                        ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add / Log Custom Weekly Analytics Entry Form */}
        <form
          onSubmit={handleLogSubmit}
          className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Select Day
              </label>
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              >
                {weeklyHistory.map((d) => (
                  <option key={d.date} value={d.date}>
                    {d.dayLabel} ({d.date})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Add Focus Minutes
              </label>
              <input
                type="number"
                min={0}
                max={480}
                value={customMins}
                onChange={(e) => setCustomMins(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono-tabular text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Add Tasks Completed
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={customTasks}
                onChange={(e) => setCustomTasks(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono-tabular text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add to Weekly Log</span>
          </button>
        </form>

        {/* Day-by-Day Weekly Breakdown with Individual Delete Option */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              Daily Breakdown &amp; Manage Records (Delete Individual Day Data)
            </h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Tap Delete on any day to clear its stats
            </span>
          </div>

          <div className="divide-y divide-slate-200/70 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 overflow-hidden">
            {weeklyHistory.map((day) => {
              const hasData =
                day.focusMinutes > 0 || day.tasksCompleted > 0 || day.stepsCompleted > 0;
              return (
                <div
                  key={day.date}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-14 text-xs font-bold text-slate-900 dark:text-white">
                      {day.dayLabel}
                    </span>
                    <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                      {day.date}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      {day.focusMinutes}m focus
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {day.tasksCompleted} tasks
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {day.stepsCompleted} steps
                    </span>

                    <button
                      type="button"
                      disabled={!hasData}
                      onClick={() => {
                        onDeleteWeeklyDay(day.date);
                        showBanner(`Deleted analytics data for ${day.dayLabel} (${day.date}).`);
                      }}
                      className="ml-2 min-h-[34px] px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-35 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      title={`Delete analytics for ${day.dayLabel}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weekly Focus Goal Progress & Best Day Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Weekly Deep Work Goal ({weeklyTotalFocus}m / {weeklyGoal}m)
              </span>
              <span className="font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400">
                {weeklyGoalPercent}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${weeklyGoalPercent}%` }}
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Adjust Weekly Target:</span>
              <div className="flex items-center gap-1.5">
                {[150, 300, 450, 600].map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => onUpdateWeeklyGoal(target)}
                    className={`px-2 py-0.5 rounded font-mono-tabular cursor-pointer ${
                      weeklyGoal === target
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {target}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-4 flex flex-col justify-between space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Weekly Execution Velocity Insights
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {bestDayEntry && bestDayEntry[weeklyMetric] > 0 ? (
                <>
                  Peak performance day:{' '}
                  <strong className="text-indigo-600 dark:text-indigo-400">
                    {bestDayEntry.dayLabel} ({bestDayEntry.date})
                  </strong>{' '}
                  with{' '}
                  <strong className="font-mono-tabular">
                    {bestDayEntry.focusMinutes}m focused
                  </strong>
                  , <strong className="font-mono-tabular">{bestDayEntry.tasksCompleted} tasks</strong>
                  , and{' '}
                  <strong className="font-mono-tabular">
                    {bestDayEntry.stepsCompleted} sub-steps
                  </strong>{' '}
                  executed.
                </>
              ) : (
                'No weekly activity recorded yet. Complete a task or add focus time above to build your 7-day trend.'
              )}
            </p>
            <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              Daily Average: {Math.round(weeklyTotalFocus / 7)}m focus ·{' '}
              {(weeklyTotalTasks / 7).toFixed(1)} tasks/day
            </div>
          </div>
        </div>
      </section>

      {/* Category & Priority Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Completion Rates by Category */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-500 shrink-0" />
              <span>Completion Rate by Category</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Live sub-step math</span>
          </div>

          <div className="space-y-4">
            {CATEGORIES.map((category) => {
              const catTasks = tasks.filter((t) => t.category === category);
              const count = catTasks.length;
              const avgCompletion =
                count > 0
                  ? Math.round(
                      (catTasks.reduce(
                        (acc, t) => acc + calculateTaskCompletionFraction(t),
                        0
                      ) /
                        count) *
                        100
                    )
                  : 0;

              return (
                <div key={category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {category}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {count} {count === 1 ? 'task' : 'tasks'} ·{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {avgCompletion}%
                      </strong>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${avgCompletion}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Priority Weight Distribution */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Priority Distribution &amp; Weight Impact
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              High 3x · Med 2x · Low 1x
            </span>
          </div>

          <div className="space-y-4">
            {PRIORITIES.map((priority) => {
              const prioTasks = tasks.filter((t) => t.priority === priority);
              const count = prioTasks.length;
              const avgDone =
                count > 0
                  ? Math.round(
                      (prioTasks.reduce(
                        (acc, t) => acc + calculateTaskCompletionFraction(t),
                        0
                      ) /
                        count) *
                        100
                    )
                  : 0;
              const totalEstMins = prioTasks.reduce(
                (acc, t) => acc + t.estimatedMinutes,
                0
              );

              const barColor =
                priority === 'High'
                  ? 'from-rose-500 to-amber-500'
                  : priority === 'Medium'
                  ? 'from-amber-500 to-emerald-500'
                  : 'from-sky-500 to-indigo-500';

              return (
                <div
                  key={priority}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {priority} Priority (
                        {priority === 'High' ? '3x' : priority === 'Medium' ? '2x' : '1x'} Weight)
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {count} {count === 1 ? 'task' : 'tasks'} · {totalEstMins}m total estimated
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <div className="text-base font-extrabold text-slate-900 dark:text-white">
                        {avgDone}% Done
                      </div>
                      <div className="text-[11px] text-amber-500">
                        {count > 0 ? 100 - avgDone : 0}% Pending
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${avgDone}%` }}
                      className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
