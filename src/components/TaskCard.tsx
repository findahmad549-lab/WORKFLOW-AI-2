import React, { useState } from 'react';
import {
  Check,
  Sparkles,
  Play,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Edit3,
  Clock,
  Bell,
  AlertTriangle,
  Lightbulb,
  Loader2,
  Copy,
  FileText,
} from 'lucide-react';
import { TaskItem } from '../types';
import { calculateTaskCompletionFraction } from './WorkProgressCenter';

interface TaskCardProps {
  task: TaskItem;
  isGeneratingAI: boolean;
  onToggleMainTask: (taskId: string) => void;
  onToggleSubStep: (taskId: string, stepId: string) => void;
  onAddSubStep: (taskId: string, stepTitle: string, estimatedMinutes: number) => void;
  onEditSubStep: (
    taskId: string,
    stepId: string,
    stepTitle: string,
    estimatedMinutes: number
  ) => void;
  onDeleteSubStep: (taskId: string, stepId: string) => void;
  onGenerateAIPlan: (task: TaskItem) => void;
  onOpenFocusRoom: (taskId: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDuplicateTask: (task: TaskItem) => void;
  onUpdateTaskNotes: (taskId: string, notes: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  isGeneratingAI,
  onToggleMainTask,
  onToggleSubStep,
  onAddSubStep,
  onEditSubStep,
  onDeleteSubStep,
  onGenerateAIPlan,
  onOpenFocusRoom,
  onEditTask,
  onDuplicateTask,
  onUpdateTaskNotes,
  onDeleteTask,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepMins, setNewStepMins] = useState('10');
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editingStepTitle, setEditingStepTitle] = useState('');
  const [editingStepMins, setEditingStepMins] = useState('10');

  const completionFraction = calculateTaskCompletionFraction(task);
  const taskPercentDone = Math.round(completionFraction * 100);
  const taskPercentPending = Math.max(0, 100 - taskPercentDone);

  const steps = task.aiPlan?.howToExecute || [];
  const completedStepsCount = steps.filter((s) => s.completed).length;

  const handleAddStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStepTitle.trim();
    if (!trimmed) return;
    const mins = Math.max(1, parseInt(newStepMins, 10) || 10);
    onAddSubStep(task.id, trimmed, mins);
    setNewStepTitle('');
    setNewStepMins('10');
  };

  const startEditingStep = (stepId: string, currentTitle: string, currentMins: number) => {
    setEditingStepId(stepId);
    setEditingStepTitle(currentTitle);
    setEditingStepMins(String(currentMins));
  };

  const saveEditedStep = (stepId: string) => {
    const trimmed = editingStepTitle.trim();
    if (trimmed) {
      onEditSubStep(task.id, stepId, trimmed, Math.max(1, parseInt(editingStepMins, 10) || 10));
    }
    setEditingStepId(null);
  };

  const priorityTextColor =
    task.priority === 'High'
      ? 'text-rose-500 dark:text-rose-400 font-semibold'
      : task.priority === 'Medium'
      ? 'text-amber-600 dark:text-amber-400 font-semibold'
      : 'text-sky-600 dark:text-sky-400 font-medium';

  return (
    <article
      className={`rounded-2xl border transition-all select-none ${
        task.completed
          ? 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800/70'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm'
      }`}
    >
      {/* Top Card Header */}
      <div className="p-4 sm:p-5 flex flex-col gap-3.5">
        <div className="flex items-start gap-3">
          {/* Main Task Checkbox (44x44px touch target) */}
          <button
            type="button"
            onClick={() => onToggleMainTask(task.id)}
            aria-label={
              task.completed
                ? `Mark "${task.title}" as incomplete`
                : `Mark "${task.title}" as 100% complete`
            }
            className="min-h-[44px] min-w-[44px] -m-1.5 flex items-center justify-center shrink-0 cursor-pointer group"
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center border-2 transition-all ${
                task.completed
                  ? 'bg-gradient-to-br from-indigo-500 to-emerald-500 border-transparent text-white shadow-sm'
                  : taskPercentDone > 0
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                  : 'border-slate-300 dark:border-slate-700 group-hover:border-indigo-400'
              }`}
            >
              {task.completed ? (
                <Check className="w-4 h-4 stroke-[3]" />
              ) : taskPercentDone > 0 ? (
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
              ) : null}
            </span>
          </button>

          {/* Title & Clean Unboxed Metadata */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3
                className={`text-base sm:text-lg font-bold leading-snug break-words ${
                  task.completed
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {task.title}
              </h3>

              {/* Live Task Completion Percentage Readout */}
              <div className="shrink-0 text-right">
                <span
                  className={`text-sm font-extrabold font-mono-tabular ${
                    taskPercentDone === 100
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : taskPercentDone > 0
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {taskPercentDone}% Done
                </span>
                <div className="text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500">
                  {taskPercentPending}% Left
                </div>
              </div>
            </div>

            {/* Unboxed Metadata Line with · separators */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {task.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className={priorityTextColor}>{task.priority} Priority</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-tabular">
                <Clock className="w-3 h-3 shrink-0" />
                {task.estimatedMinutes}m
              </span>
              {task.reminderTime && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-indigo-600 dark:text-indigo-400">
                    <Bell className="w-3 h-3 shrink-0" />
                    {task.reminderTime}
                  </span>
                </>
              )}
              {steps.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {completedStepsCount}/{steps.length} steps
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mini Task Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
          <div
            style={{ width: `${taskPercentDone}%` }}
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
          />
        </div>

        {/* Primary Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* ▶️ Focus Button */}
            <button
              type="button"
              onClick={() => onOpenFocusRoom(task.id)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-white shrink-0" />
              <span>▶️ Focus</span>
            </button>

            {/* ✨ AI Action Plan (What & How) Button */}
            <button
              type="button"
              onClick={() => {
                setExpanded(true);
                onGenerateAIPlan(task);
              }}
              disabled={isGeneratingAI}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 font-semibold text-xs flex items-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isGeneratingAI ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500 shrink-0" />
                  <span>Generating Plan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>✨ AI Action Plan (What &amp; How)</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicateTask(task)}
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              title="Duplicate Task"
              aria-label="Duplicate Task"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEditTask(task)}
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              title="Edit Task Details"
              aria-label="Edit Task Details"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteTask(task.id)}
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center transition-colors cursor-pointer"
              title="Delete Task"
              aria-label="Delete Task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="min-h-[40px] px-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-expanded={expanded}
            >
              <span>{expanded ? 'Hide Plan' : 'Show Plan'}</span>
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Execution Blueprint Section */}
      {expanded && (
        <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-950/50 p-4 sm:p-5 rounded-b-2xl space-y-4">
          {/* What to Do Objective */}
          {task.aiPlan?.whatToDo && (
            <div className="space-y-1">
              <div className="text-xs font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
                What to Do (Goal &amp; Deliverable)
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {task.aiPlan.whatToDo}
              </p>
            </div>
          )}

          {/* How to Execute Interactive Sub-Step Checklist */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                How to Execute ({completedStepsCount}/{steps.length} Completed · {taskPercentDone}%)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Tick steps to update global progress live
              </span>
            </div>

            {steps.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-1">
                No execution sub-steps yet. Click &ldquo;✨ AI Action Plan (What &amp; How)&rdquo; or add a custom step below.
              </p>
            ) : (
              <ul className="space-y-2">
                {steps.map((step, index) => {
                  const isEditingThis = editingStepId === step.id;
                  return (
                    <li
                      key={step.id}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 transition-all ${
                        step.completed
                          ? 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/50'
                          : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800'
                      }`}
                    >
                      {isEditingThis ? (
                        <div className="flex-1 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editingStepTitle}
                            onChange={(e) => setEditingStepTitle(e.target.value)}
                            className="flex-1 min-w-[160px] h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                            aria-label="Edit step title"
                          />
                          <input
                            type="number"
                            min={1}
                            max={240}
                            value={editingStepMins}
                            onChange={(e) => setEditingStepMins(e.target.value)}
                            className="w-16 h-9 px-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono-tabular text-slate-900 dark:text-white"
                            aria-label="Edit step minutes"
                          />
                          <button
                            type="button"
                            onClick={() => saveEditedStep(step.id)}
                            className="h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStepId(null)}
                            className="h-9 px-2.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleSubStep(task.id, step.id)}
                            className="flex-1 flex items-center gap-3 text-left min-h-[38px] cursor-pointer group"
                          >
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0 ${
                                step.completed
                                  ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                  : 'border-slate-300 dark:border-slate-700 group-hover:border-emerald-400'
                              }`}
                            >
                              {step.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </span>
                            <span
                              className={`text-xs sm:text-sm leading-snug ${
                                step.completed
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className="font-mono-tabular text-slate-400 dark:text-slate-500 mr-1.5">
                                {index + 1}.
                              </span>
                              {step.stepTitle}
                            </span>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                              {step.estimatedMinutes}m
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                startEditingStep(step.id, step.stepTitle, step.estimatedMinutes)
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Edit Sub-Step"
                              aria-label="Edit Sub-Step"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSubStep(task.id, step.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                              title="Delete Sub-Step"
                              aria-label="Delete Sub-Step"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Add Custom Sub-Step Form */}
            <form onSubmit={handleAddStepSubmit} className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={newStepTitle}
                onChange={(e) => setNewStepTitle(e.target.value)}
                placeholder="Add custom execution step..."
                className="flex-1 min-w-[180px] h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={newStepMins}
                  onChange={(e) => setNewStepMins(e.target.value)}
                  className="w-16 h-10 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  title="Estimated Minutes"
                  aria-label="Sub-step estimated minutes"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">min</span>
                <button
                  type="submit"
                  className="h-10 px-3.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Step</span>
                </button>
              </div>
            </form>
          </div>

          {/* Mistake to Avoid & Pro Tip Row */}
          {(task.aiPlan?.mistakeToAvoid || task.aiPlan?.proTip) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {task.aiPlan.mistakeToAvoid && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 space-y-1">
                  <div className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Mistake to Avoid</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {task.aiPlan.mistakeToAvoid}
                  </p>
                </div>
              )}

              {task.aiPlan.proTip && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 space-y-1">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>Pro Execution Tip</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {task.aiPlan.proTip}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Inline Task Scratchpad / Notes */}
          <div className="pt-1 space-y-1">
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <FileText className="w-3 h-3 text-indigo-500" />
              <span>Task Notes &amp; Reference Links</span>
            </label>
            <input
              type="text"
              value={task.notes || ''}
              onChange={(e) => onUpdateTaskNotes(task.id, e.target.value)}
              placeholder="Add quick notes, links, or reminders for this task..."
              className="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}
    </article>
  );
};
