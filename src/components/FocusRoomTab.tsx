import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Sparkles,
  CheckCircle2,
  Timer,
  AlertCircle,
  Headphones,
  FileText,
} from 'lucide-react';
import { TaskItem } from '../types';
import {
  calculateGlobalWorkPercentages,
  calculateTaskCompletionFraction,
} from './WorkProgressCenter';
import { AmbientSoundMode, soundEngine } from '../utils/soundEngine';

interface FocusRoomTabProps {
  tasks: TaskItem[];
  activeTaskId: string | null;
  onSelectTask: (taskId: string) => void;
  onToggleMainTask: (taskId: string) => void;
  onToggleSubStep: (taskId: string, stepId: string) => void;
  onUpdateTaskNotes: (taskId: string, notes: string) => void;
  onRecordFocusedMinutes: (minutes: number, completedPomodoro: boolean) => void;
}

interface TimerPreset {
  id: string;
  label: string;
  minutes: number;
  isBreak?: boolean;
}

const PRESETS: TimerPreset[] = [
  { id: '25m', label: '25m Focus', minutes: 25 },
  { id: '15m', label: '15m Quick Sprint', minutes: 15 },
  { id: '45m', label: '45m Deep Work', minutes: 45 },
  { id: '5m', label: '5m Break', minutes: 5, isBreak: true },
];

export const FocusRoomTab: React.FC<FocusRoomTabProps> = ({
  tasks,
  activeTaskId,
  onSelectTask,
  onToggleMainTask,
  onToggleSubStep,
  onUpdateTaskNotes,
  onRecordFocusedMinutes,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<TimerPreset>(PRESETS[0]);
  const [secondsLeft, setSecondsLeft] = useState<number>(PRESETS[0].minutes * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [sessionCompletedBanner, setSessionCompletedBanner] = useState<string | null>(null);
  const [ambientMode, setAmbientMode] = useState<AmbientSoundMode>(() =>
    soundEngine.getAmbientSoundMode()
  );

  const elapsedSecondsRef = useRef<number>(0);

  const activeTask =
    tasks.find((t) => t.id === activeTaskId) ||
    tasks.find((t) => !t.completed) ||
    tasks[0] ||
    null;

  useEffect(() => {
    return () => {
      soundEngine.stopAmbientSound();
    };
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          soundEngine.playHarmonicAlarmPhrase();
          if (!selectedPreset.isBreak) {
            onRecordFocusedMinutes(selectedPreset.minutes, true);
          }
          setSessionCompletedBanner(
            `${selectedPreset.label} completed! Great execution momentum.`
          );
          return 0;
        }
        elapsedSecondsRef.current += 1;
        if (!selectedPreset.isBreak && elapsedSecondsRef.current % 60 === 0) {
          onRecordFocusedMinutes(1, false);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, selectedPreset, onRecordFocusedMinutes]);

  const handlePresetChange = (preset: TimerPreset) => {
    setIsRunning(false);
    setSelectedPreset(preset);
    setSecondsLeft(preset.minutes * 60);
    elapsedSecondsRef.current = 0;
    setSessionCompletedBanner(null);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(selectedPreset.minutes * 60);
    elapsedSecondsRef.current = 0;
    setSessionCompletedBanner(null);
  };

  const handleAmbientChange = (mode: AmbientSoundMode) => {
    setAmbientMode(mode);
    soundEngine.setAmbientSound(mode);
  };

  const totalSeconds = selectedPreset.minutes * 60;
  const timerProgress =
    totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timerProgress / 100) * circumference;

  const { completedPercent: globalCompleted, pendingPercent: globalPending } =
    calculateGlobalWorkPercentages(tasks);

  const taskFraction = activeTask ? calculateTaskCompletionFraction(activeTask) : 0;
  const taskDonePercent = Math.round(taskFraction * 100);
  const taskPendingPercent = Math.max(0, 100 - taskDonePercent);

  return (
    <div className="space-y-6 select-none">
      {/* Top Focus Header & Task Switcher */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Timer className="w-5 h-5 text-indigo-500 shrink-0" />
              <span>Dedicated Focus Room</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Execute sub-steps alongside a structured Pomodoro sprint and watch % Work Pending drop live
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0">
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              Global Done: {globalCompleted}%
            </span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-bold">
              Global Pending: {globalPending}%
            </span>
          </div>
        </div>

        {/* Active Task Selector */}
        {tasks.length > 0 && (
          <div className="space-y-1.5">
            <label
              htmlFor="focus-task-select"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Active Focus Task
            </label>
            <select
              id="focus-task-select"
              value={activeTask?.id || ''}
              onChange={(e) => onSelectTask(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {tasks.map((t) => {
                const pct = Math.round(calculateTaskCompletionFraction(t) * 100);
                return (
                  <option key={t.id} value={t.id}>
                    {t.completed ? '✅ ' : '🎯 '}
                    {t.title} ({pct}% Done · {t.priority})
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </section>

      {/* Main Grid: Circular Pomodoro Timer + Live Execution Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Circular Pomodoro Timer + Ambient Soundscape */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center space-y-6 shadow-sm">
          {/* Timer Mode Presets */}
          <div className="grid grid-cols-2 gap-2 w-full">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset)}
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap truncate ${
                  selectedPreset.id === preset.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-500/40'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Circular SVG Countdown Gauge */}
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 220 220">
              <defs>
                <linearGradient id="pomodoro-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366F1" />
                  <stop offset="50%" stopColor="#0EA5E9" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="12"
              />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#pomodoro-grad)"
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-4xl font-extrabold font-mono-tabular tracking-tight text-slate-900 dark:text-white">
                {minsDisplay}:{secsDisplay}
              </span>
              <span className="text-xs font-medium text-indigo-500 dark:text-indigo-400 mt-1">
                {isRunning ? 'Focus Session Active' : selectedPreset.label}
              </span>
            </div>
          </div>

          {sessionCompletedBanner && (
            <div className="w-full rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              🎉 {sessionCompletedBanner}
            </div>
          )}

          {/* Play / Pause / Reset Controls */}
          <div className="flex items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={() => setIsRunning((prev) => !prev)}
              className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4 fill-white shrink-0" />
                  <span>Pause Timer</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white shrink-0" />
                  <span>Start Timer</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[48px] px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Reset</span>
            </button>
          </div>

          {/* Ambient Focus Soundscape Selector */}
          <div className="w-full pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 text-indigo-500" />
              <span>Web Audio Focus Soundscape</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'drone', label: 'Focus Drone' },
                  { id: 'rain', label: 'Soft Rain' },
                ] as { id: AmbientSoundMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleAmbientChange(item.id)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    ambientMode === item.id
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Active Task Objective, Interactive Checklist & Scratchpad */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
          {activeTask ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {activeTask.category} · {activeTask.priority} Priority ·{' '}
                    {activeTask.estimatedMinutes}m Est.
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    {activeTask.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleMainTask(activeTask.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                    activeTask.completed
                      ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                      : 'bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {activeTask.completed ? '100% Completed' : 'Mark Whole Task Done'}
                  </span>
                </button>
              </div>

              {/* Live Task Completed vs Pending Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono-tabular">
                    Task Completed: {taskDonePercent}%
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-mono-tabular flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>% Work Pending: {taskPendingPercent}%</span>
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5 p-0.5">
                  {taskDonePercent > 0 && (
                    <div
                      style={{ width: `${taskDonePercent}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                    />
                  )}
                  {taskPendingPercent > 0 && (
                    <div
                      style={{ width: `${taskPendingPercent}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 opacity-80 transition-all duration-300"
                    />
                  )}
                </div>
              </div>

              {/* What to Do Objective */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5">
                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>What to Do (Deliverable Objective)</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeTask.aiPlan?.whatToDo ||
                    `Focus exclusively on completing "${activeTask.title}".`}
                </p>
              </div>

              {/* Interactive How to Execute Checklist */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  How to Execute Checklist (Tap steps as you complete them)
                </div>

                <ul className="space-y-2.5">
                  {(activeTask.aiPlan?.howToExecute || []).map((step, idx) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => onToggleSubStep(activeTask.id, step.id)}
                        className={`w-full min-h-[48px] p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          step.completed
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-400 dark:text-slate-500'
                            : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 text-slate-900 dark:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center border-2 shrink-0 transition-all ${
                              step.completed
                                ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {step.completed && <Check className="w-4 h-4 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-xs sm:text-sm font-medium ${
                              step.completed ? 'line-through' : ''
                            }`}
                          >
                            <span className="font-mono-tabular text-slate-400 mr-1.5">
                              {idx + 1}.
                            </span>
                            {step.stepTitle}
                          </span>
                        </div>

                        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                          {step.estimatedMinutes}m
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quick Session Scratchpad / Notes */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Quick Session Notes &amp; Links</span>
                </label>
                <textarea
                  rows={2}
                  value={activeTask.notes || ''}
                  onChange={(e) => onUpdateTaskNotes(activeTask.id, e.target.value)}
                  placeholder="Jot down quick blockers, URLs, or thoughts while executing..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No tasks available for Focus Room
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add a task on the Dashboard tab to begin your Pomodoro focus session.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
