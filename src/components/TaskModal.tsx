import React, { useState, useEffect } from 'react';
import { X, Mic, MicOff, Sparkles, Clock, Bell } from 'lucide-react';
import { TaskCategory, TaskItem, TaskPriority } from '../types';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: TaskItem | null;
  onClose: () => void;
  onSaveTask: (taskData: {
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimatedMinutes: number;
    reminderTime: string;
    autoGenerateAI: boolean;
  }) => void;
}

const CATEGORIES: TaskCategory[] = [
  'Work',
  'Development',
  'Content Creation',
  'Study',
  'Personal',
];

const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  editingTask,
  onClose,
  onSaveTask,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [estimatedMinutes, setEstimatedMinutes] = useState('45');
  const [reminderTime, setReminderTime] = useState('10:00');
  const [autoGenerateAI, setAutoGenerateAI] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setCategory(editingTask.category);
      setPriority(editingTask.priority);
      setEstimatedMinutes(String(editingTask.estimatedMinutes));
      setReminderTime(editingTask.reminderTime || '10:00');
      setAutoGenerateAI(false);
    } else {
      const soon = new Date(Date.now() + 15 * 60000);
      const hh = String(soon.getHours()).padStart(2, '0');
      const mm = String(soon.getMinutes()).padStart(2, '0');
      setTitle('');
      setCategory('Work');
      setPriority('High');
      setEstimatedMinutes('45');
      setReminderTime(`${hh}:${mm}`);
      setAutoGenerateAI(true);
    }
    setVoiceFeedback(null);
  }, [editingTask, isOpen]);

  if (!isOpen) return null;

  const handleVoiceInput = () => {
    const SpeechRecognitionAPI =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setVoiceFeedback('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      setVoiceFeedback('Listening in English... Speak your task title now.');

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setTitle((prev) => (prev ? `${prev} ${transcript}`.trim() : transcript.trim()));
          setVoiceFeedback('Voice captured!');
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setVoiceFeedback('Could not capture voice. Please check microphone permissions.');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceFeedback('Unable to start microphone recognition.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSaveTask({
      title: trimmed,
      category,
      priority,
      estimatedMinutes: Math.max(5, parseInt(estimatedMinutes, 10) || 30),
      reminderTime,
      autoGenerateAI,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Top Grab Handle on Mobile */}
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto -mt-1 sm:hidden" />

        <div className="flex items-center justify-between">
          <h2
            id="task-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingTask ? 'Edit Task & Reminder' : 'Create Smart Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Task Title + Voice Input Button */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Task Title
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ship Android APK production build"
                className="w-full h-12 pl-3.5 pr-12 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleVoiceInput}
                title="Voice-to-Task (en-US)"
                aria-label="Speak task title"
                className={`absolute right-1.5 min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'text-slate-400 hover:text-indigo-500 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
            {voiceFeedback && (
              <p className="text-xs text-indigo-500 dark:text-indigo-400">{voiceFeedback}</p>
            )}
          </div>

          {/* Category Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap truncate ${
                    category === cat
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-500/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Priority Level */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Priority (Impacts Weighted Progress)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((prio) => (
                <button
                  key={prio}
                  type="button"
                  onClick={() => setPriority(prio)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    priority === prio
                      ? prio === 'High'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : prio === 'Medium'
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {prio} ({prio === 'High' ? '3x' : prio === 'Medium' ? '2x' : '1x'})
                </button>
              ))}
            </div>
          </div>

          {/* Estimated Duration & Reminder Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>Estimated Duration (Minutes)</span>
              </label>
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-emerald-500" />
                <span>Reminder Alarm Time</span>
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Auto-Generate AI Action Plan Toggle (for new tasks) */}
          {!editingTask && (
            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Auto-Generate ✨ AI Action Plan (What &amp; How)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Populates step-by-step execution checklist immediately
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoGenerateAI}
                onChange={(e) => setAutoGenerateAI(e.target.checked)}
                className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
              />
            </label>
          )}

          {/* Submit & Cancel Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
