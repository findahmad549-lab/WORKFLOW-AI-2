import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  LayoutDashboard,
  Timer,
  BarChart3,
  Settings,
  Plus,
  Search,
  Mic,
  MicOff,
  Bell,
  BellRing,
  Sun,
  Moon,
  ExternalLink,
  SlidersHorizontal,
  Trash2,
  ArrowUpDown,
  CheckCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  AIPrioritizeRecommendation,
  FilterMode,
  FocusSessionStats,
  SortMode,
  TaskCategory,
  TaskItem,
  TaskPriority,
} from './types';
import {
  buildLast7DaysHistory,
  getInitialDemoStats,
  getInitialDemoTasks,
  getZeroedStats,
} from './data/demoTasks';
import { soundEngine } from './utils/soundEngine';
import {
  fetchAIActionPlan,
  fetchAIPrioritization,
  generateOfflineActionPlan,
} from './utils/aiFallback';
import { BrandLogo } from './components/BrandLogo';
import { CreatorShowcaseCard } from './components/CreatorShowcaseCard';
import {
  WorkProgressCenter,
  calculateGlobalWorkPercentages,
  calculateTaskCompletionFraction,
} from './components/WorkProgressCenter';
import { TaskCard } from './components/TaskCard';
import { TaskModal } from './components/TaskModal';
import { ReminderAlarmModal } from './components/ReminderAlarmModal';
import { FocusRoomTab } from './components/FocusRoomTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { SettingsTab } from './components/SettingsTab';

const STORAGE_KEYS = {
  TASKS: 'workflow_tasks_v3',
  SETTINGS: 'workflow_settings_v3',
  STATS: 'workflow_stats_v3',
  CLEARED_FLAG: 'workflow_data_cleared_v3',
};

const FILTER_MODES: FilterMode[] = [
  'All',
  'Pending',
  'In Progress',
  'Completed',
  'High Priority',
];

const QUICK_TEMPLATES: {
  label: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  mins: number;
}[] = [
  {
    label: '💻 Code Sprint',
    title: 'Implement & test core feature module',
    category: 'Development',
    priority: 'High',
    mins: 45,
  },
  {
    label: '📚 Deep Study',
    title: 'Complete active recall study session & summary notes',
    category: 'Study',
    priority: 'Medium',
    mins: 40,
  },
  {
    label: '📝 Content Draft',
    title: 'Write high-retention script and visual outline',
    category: 'Content Creation',
    priority: 'High',
    mins: 35,
  },
  {
    label: '📊 Sprint Review',
    title: 'Review key deliverables and prioritize backlog',
    category: 'Work',
    priority: 'Medium',
    mins: 25,
  },
];

export default function App() {
  // 1. Theme, Audio & Notification Permission State
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.isDark === 'boolean') return parsed.isDark;
      }
    } catch {}
    return true;
  });

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Boolean(parsed.isMuted);
      }
    } catch {}
    return false;
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.notificationsEnabled === 'boolean') {
          return parsed.notificationsEnabled;
        }
      }
      if (typeof window !== 'undefined' && 'Notification' in window) {
        return Notification.permission === 'granted';
      }
    } catch {}
    return false;
  });

  const [browserNotificationStatus, setBrowserNotificationStatus] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  const [dismissedPermBanner, setDismissedPermBanner] = useState<boolean>(false);

  // 2. Tasks State (Respects CLEARED_FLAG so cleared state stays empty!)
  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    try {
      if (localStorage.getItem(STORAGE_KEYS.CLEARED_FLAG) === 'true') {
        const savedAfterClear = localStorage.getItem(STORAGE_KEYS.TASKS);
        return savedAfterClear ? JSON.parse(savedAfterClear) : [];
      }
      const saved = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {}
    return getInitialDemoTasks();
  });

  // 3. Focus & Weekly Analytics Stats
  const [stats, setStats] = useState<FocusSessionStats>(() => {
    try {
      if (localStorage.getItem(STORAGE_KEYS.CLEARED_FLAG) === 'true') {
        const savedAfterClear = localStorage.getItem(STORAGE_KEYS.STATS);
        if (savedAfterClear) {
          const parsed = JSON.parse(savedAfterClear);
          if (parsed && Array.isArray(parsed.weeklyHistory)) return parsed;
        }
        return getZeroedStats();
      }
      const saved = localStorage.getItem(STORAGE_KEYS.STATS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.totalFocusedMinutes === 'number') {
          return {
            ...getInitialDemoStats(),
            ...parsed,
            weeklyHistory: Array.isArray(parsed.weeklyHistory)
              ? parsed.weeklyHistory
              : buildLast7DaysHistory(false),
          };
        }
      }
    } catch {}
    return getInitialDemoStats();
  });

  // 4. Navigation, Modals, Sort & Filter States
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('All');
  const [sortMode, setSortMode] = useState<SortMode>('priority');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Quick Input Bar State
  const [quickTitle, setQuickTitle] = useState<string>('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('Work');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('High');
  const [isQuickListening, setIsQuickListening] = useState<boolean>(false);

  // Task Creation / Edit Modal State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  // AI Loading & Recommendation States
  const [generatingTaskIds, setGeneratingTaskIds] = useState<Record<string, boolean>>({});
  const [isPrioritizing, setIsPrioritizing] = useState<boolean>(false);
  const [aiRecommendation, setAiRecommendation] =
    useState<AIPrioritizeRecommendation | null>(null);

  // Alarm Modal State
  const [alarmModalTask, setAlarmModalTask] = useState<TaskItem | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Sync Dark/Light Theme with document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [isDark]);

  // Sync Mute state with Web Audio Sound Engine
  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  // Persist Settings, Tasks & Stats to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SETTINGS,
        JSON.stringify({ isDark, isMuted, notificationsEnabled })
      );
    } catch {}
  }, [isDark, isMuted, notificationsEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
    } catch {}
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
    } catch {}
  }, [stats]);

  // Helper to update Today's entry in Weekly Analytics History
  const updateTodayAnalytics = useCallback(
    (delta: {
      tasksDelta?: number;
      stepsDelta?: number;
      focusDelta?: number;
      pomodorosDelta?: number;
    }) => {
      const todayStr = new Date().toISOString().slice(0, 10);
      setStats((prev) => {
        const existingHistory =
          prev.weeklyHistory && prev.weeklyHistory.length > 0
            ? [...prev.weeklyHistory]
            : buildLast7DaysHistory(true);

        const lastIdx = existingHistory.length - 1;
        const updatedHistory = existingHistory.map((entry, idx) => {
          if (entry.date === todayStr || idx === lastIdx) {
            return {
              ...entry,
              tasksCompleted: Math.max(0, entry.tasksCompleted + (delta.tasksDelta || 0)),
              stepsCompleted: Math.max(0, entry.stepsCompleted + (delta.stepsDelta || 0)),
              focusMinutes: Math.max(0, entry.focusMinutes + (delta.focusDelta || 0)),
            };
          }
          return entry;
        });

        const nextFocusTotal = updatedHistory.reduce((acc, d) => acc + d.focusMinutes, 0);
        const nextPomodoros = Math.max(
          0,
          prev.completedPomodoros + (delta.pomodorosDelta || 0)
        );

        const nextStreak =
          prev.dailyStreak === 0 &&
          ((delta.tasksDelta || 0) > 0 ||
            (delta.stepsDelta || 0) > 0 ||
            (delta.focusDelta || 0) > 0)
            ? 1
            : prev.dailyStreak;

        return {
          ...prev,
          totalFocusedMinutes: nextFocusTotal,
          completedPomodoros: nextPomodoros,
          dailyStreak: nextStreak,
          lastActiveDate: todayStr,
          weeklyHistory: updatedHistory,
        };
      });
    },
    []
  );

  // Add custom Focus/Task log to any specific date in Weekly Analytics
  const handleLogDayActivity = useCallback(
    (date: string, focusMinutes: number, tasksCompleted: number) => {
      setStats((prev) => {
        const existingHistory =
          prev.weeklyHistory && prev.weeklyHistory.length > 0
            ? [...prev.weeklyHistory]
            : buildLast7DaysHistory(true);

        const updatedHistory = existingHistory.map((entry) =>
          entry.date === date
            ? {
                ...entry,
                focusMinutes: Math.max(0, entry.focusMinutes + focusMinutes),
                tasksCompleted: Math.max(0, entry.tasksCompleted + tasksCompleted),
              }
            : entry
        );

        const nextFocusTotal = updatedHistory.reduce((acc, d) => acc + d.focusMinutes, 0);
        return {
          ...prev,
          totalFocusedMinutes: nextFocusTotal,
          dailyStreak: prev.dailyStreak === 0 ? 1 : prev.dailyStreak,
          weeklyHistory: updatedHistory,
        };
      });
      soundEngine.playSubStepTick(true);
    },
    []
  );

  // Delete / Clear a single day's record in Weekly Analytics
  const handleDeleteWeeklyDay = useCallback(
    (date: string) => {
      setStats((prev) => {
        const updatedHistory = (prev.weeklyHistory || []).map((entry) =>
          entry.date === date
            ? { ...entry, focusMinutes: 0, tasksCompleted: 0, stepsCompleted: 0 }
            : entry
        );
        const nextFocusTotal = updatedHistory.reduce((acc, d) => acc + d.focusMinutes, 0);
        return {
          ...prev,
          totalFocusedMinutes: nextFocusTotal,
          weeklyHistory: updatedHistory,
        };
      });
      soundEngine.playSubStepTick(false);
    },
    []
  );

  // Delete / Reset All 7-Day Weekly Analytics
  const handleDeleteAllWeeklyAnalytics = useCallback(() => {
    const zeroStats = getZeroedStats();
    setStats(zeroStats);
    try {
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(zeroStats));
    } catch {}
    soundEngine.playSubStepTick(false);
    showToast('Weekly Analytics and focus minutes deleted.');
  }, [showToast]);

  // Instant Clear All Data Handler (Wipes all tasks, streaks, focus time, weekly analytics, and localStorage)
  const handleClearAllData = useCallback(() => {
    soundEngine.stopAlarmLoop();
    soundEngine.stopAmbientSound();
    const zeroStats = getZeroedStats();
    try {
      localStorage.removeItem(STORAGE_KEYS.TASKS);
      localStorage.removeItem(STORAGE_KEYS.STATS);
      localStorage.setItem(STORAGE_KEYS.CLEARED_FLAG, 'true');
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(zeroStats));
    } catch {}

    setTasks([]);
    setStats(zeroStats);
    setAiRecommendation(null);
    setActiveFocusTaskId(null);
    setAlarmModalTask(null);
    setSearchQuery('');
    setFilterMode('All');
    soundEngine.playSubStepTick(false);
    showToast('All tasks, streaks, and weekly analytics cleared to 0.');
  }, [showToast]);

  // Restore Sample Demo Data Handler
  const handleResetDemoData = useCallback(() => {
    const demoTasks = getInitialDemoTasks();
    const demoStats = getInitialDemoStats();
    try {
      localStorage.removeItem(STORAGE_KEYS.CLEARED_FLAG);
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(demoTasks));
      localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(demoStats));
    } catch {}
    setTasks(demoTasks);
    setStats(demoStats);
    setAiRecommendation(null);
    soundEngine.playTaskCompletionChime();
    showToast('Sample tasks and weekly analytics loaded.');
  }, [showToast]);

  // 5. Android Hardware Back-Button Interception
  const stateRef = useRef({
    alarmModalTask,
    isTaskModalOpen,
    activeTab,
  });
  stateRef.current = { alarmModalTask, isTaskModalOpen, activeTab };

  useEffect(() => {
    window.history.pushState({ app: 'WorkFlow', view: 'dashboard' }, '');

    const handlePopState = () => {
      const current = stateRef.current;
      if (current.alarmModalTask) {
        soundEngine.stopAlarmLoop();
        setAlarmModalTask(null);
        window.history.pushState({ app: 'WorkFlow' }, '');
      } else if (current.isTaskModalOpen) {
        setIsTaskModalOpen(false);
        setEditingTask(null);
        window.history.pushState({ app: 'WorkFlow' }, '');
      } else if (current.activeTab !== 'dashboard') {
        setActiveTab('dashboard');
        window.history.pushState({ app: 'WorkFlow', view: 'dashboard' }, '');
      } else {
        window.history.pushState({ app: 'WorkFlow', view: 'dashboard' }, '');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = (tab: ActiveTab) => {
    if (tab !== activeTab) {
      window.history.pushState({ app: 'WorkFlow', view: tab }, '');
      setActiveTab(tab);
    }
  };

  // 6. Notification Permission & Dual-Layer Reminder System
  const handleRequestAndEnableNotifications = async () => {
    setNotificationsEnabled(true);
    soundEngine.playTaskCompletionChime();

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setBrowserNotificationStatus(perm);
        if (perm === 'granted') {
          try {
            new Notification('🔔 WorkFlow Notifications Permitted!', {
              body: 'System push notifications and in-app reminder alarms are now active.',
            });
          } catch {}
          showToast('Notification permission granted & alerts enabled!');
          return;
        }
      } catch {
        // Ignore iframe browser permission block; fallback to in-app alarm permission
      }
    }

    showToast('WorkFlow Reminder Notifications & Audio Alerts enabled!');
  };

  const handleToggleNotificationsEnabled = () => {
    setNotificationsEnabled((prev) => {
      const next = !prev;
      soundEngine.playSubStepTick(next);
      showToast(
        next
          ? 'WorkFlow Reminder Notifications enabled!'
          : 'WorkFlow Reminder Notifications paused.'
      );
      return next;
    });
  };

  const triggerAlarmForTask = useCallback(
    (task: TaskItem) => {
      setAlarmModalTask(task);
      soundEngine.startAlarmLoop();

      if (
        notificationsEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`⏰ WorkFlow: ${task.title}`, {
            body:
              task.aiPlan?.whatToDo || `Scheduled ${task.priority} priority task reminder.`,
          });
        } catch {}
      }
    },
    [notificationsEnabled]
  );

  useEffect(() => {
    const checkReminders = () => {
      if (alarmModalTask) return;

      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const dateMinuteStamp = `${now.toISOString().slice(0, 10)}-${hhmm}`;

      const dueTask = tasks.find(
        (t) =>
          !t.completed &&
          t.reminderTime === hhmm &&
          t.reminderTriggeredDate !== dateMinuteStamp
      );

      if (dueTask) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === dueTask.id ? { ...t, reminderTriggeredDate: dateMinuteStamp } : t
          )
        );
        triggerAlarmForTask(dueTask);
      }
    };

    const intervalId = window.setInterval(checkReminders, 5000);
    return () => clearInterval(intervalId);
  }, [tasks, alarmModalTask, triggerAlarmForTask]);

  // 7. Task & Sub-Step Mutation Handlers
  const handleToggleMainTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;

    const nextCompleted = !target.completed;
    const prevDoneSteps = (target.aiPlan?.howToExecute || []).filter((s) => s.completed).length;
    const totalSteps = (target.aiPlan?.howToExecute || []).length;

    if (nextCompleted) {
      soundEngine.playTaskCompletionChime();
      updateTodayAnalytics({
        tasksDelta: 1,
        stepsDelta: Math.max(0, totalSteps - prevDoneSteps),
      });
    } else {
      soundEngine.playSubStepTick(false);
      updateTodayAnalytics({
        tasksDelta: -1,
        stepsDelta: -prevDoneSteps,
      });
    }

    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        return {
          ...task,
          completed: nextCompleted,
          aiPlan: {
            ...task.aiPlan,
            howToExecute: (task.aiPlan?.howToExecute || []).map((step) => ({
              ...step,
              completed: nextCompleted,
            })),
          },
        };
      })
    );
  };

  const handleToggleSubStep = (taskId: string, stepId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;

    const currentStep = (target.aiPlan?.howToExecute || []).find((s) => s.id === stepId);
    const nextStepState = !currentStep?.completed;

    const updatedSteps = (target.aiPlan?.howToExecute || []).map((step) =>
      step.id === stepId ? { ...step, completed: nextStepState } : step
    );
    const allStepsDone =
      updatedSteps.length > 0 && updatedSteps.every((step) => step.completed);

    if (allStepsDone && !target.completed) {
      soundEngine.playTaskCompletionChime();
      updateTodayAnalytics({ tasksDelta: 1, stepsDelta: 1 });
    } else if (!allStepsDone && target.completed) {
      soundEngine.playSubStepTick(false);
      updateTodayAnalytics({ tasksDelta: -1, stepsDelta: -1 });
    } else {
      soundEngine.playSubStepTick(nextStepState);
      updateTodayAnalytics({ stepsDelta: nextStepState ? 1 : -1 });
    }

    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        return {
          ...task,
          completed: allStepsDone,
          aiPlan: {
            ...task.aiPlan,
            howToExecute: updatedSteps,
          },
        };
      })
    );
  };

  const handleAddSubStep = (taskId: string, stepTitle: string, estimatedMinutes: number) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const newStep = {
          id: `manual-step-${Date.now()}`,
          stepTitle,
          estimatedMinutes,
          completed: false,
        };
        return {
          ...task,
          completed: false,
          aiPlan: {
            ...task.aiPlan,
            howToExecute: [...(task.aiPlan?.howToExecute || []), newStep],
          },
        };
      })
    );
  };

  const handleEditSubStep = (
    taskId: string,
    stepId: string,
    stepTitle: string,
    estimatedMinutes: number
  ) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        return {
          ...task,
          aiPlan: {
            ...task.aiPlan,
            howToExecute: (task.aiPlan?.howToExecute || []).map((s) =>
              s.id === stepId ? { ...s, stepTitle, estimatedMinutes } : s
            ),
          },
        };
      })
    );
  };

  const handleDeleteSubStep = (taskId: string, stepId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const remaining = (task.aiPlan?.howToExecute || []).filter((s) => s.id !== stepId);
        const allDone = remaining.length > 0 && remaining.every((s) => s.completed);
        return {
          ...task,
          completed: remaining.length > 0 ? allDone : task.completed,
          aiPlan: {
            ...task.aiPlan,
            howToExecute: remaining,
          },
        };
      })
    );
    showToast('Sub-step deleted.');
  };

  const handleUpdateTaskNotes = (taskId: string, notes: string) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, notes } : task))
    );
  };

  const handleDuplicateTask = (task: TaskItem) => {
    const copy: TaskItem = {
      ...task,
      id: `task-${Date.now()}`,
      title: `${task.title} (Copy)`,
      completed: false,
      createdAt: new Date().toISOString(),
      aiPlan: {
        ...task.aiPlan,
        howToExecute: (task.aiPlan?.howToExecute || []).map((s, i) => ({
          ...s,
          id: `dup-step-${Date.now()}-${i}`,
          completed: false,
        })),
      },
    };
    setTasks((prev) => [copy, ...prev]);
    soundEngine.playSubStepTick(true);
    showToast('Task duplicated.');
  };

  const handleClearCompletedTasks = () => {
    const completedCount = tasks.filter((t) => t.completed).length;
    if (completedCount === 0) return;
    setTasks((prev) => prev.filter((t) => !t.completed));
    soundEngine.playSubStepTick(false);
    showToast(`Deleted ${completedCount} completed ${completedCount === 1 ? 'task' : 'tasks'}.`);
  };

  // Generate or Regenerate AI Action Plan ("What to Do & How to Execute")
  const handleGenerateAIPlan = async (task: TaskItem) => {
    setGeneratingTaskIds((prev) => ({ ...prev, [task.id]: true }));
    try {
      const plan = await fetchAIActionPlan(
        task.title,
        task.category,
        task.priority,
        task.estimatedMinutes
      );
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                completed: false,
                aiPlan: plan,
              }
            : t
        )
      );
      soundEngine.playSubStepTick(true);
    } finally {
      setGeneratingTaskIds((prev) => ({ ...prev, [task.id]: false }));
    }
  };

  // Save Task from Modal (Create or Edit)
  const handleSaveTaskModal = async (taskData: {
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimatedMinutes: number;
    reminderTime: string;
    autoGenerateAI: boolean;
  }) => {
    if (editingTask) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id
            ? {
                ...t,
                title: taskData.title,
                category: taskData.category,
                priority: taskData.priority,
                estimatedMinutes: taskData.estimatedMinutes,
                reminderTime: taskData.reminderTime,
                reminderTriggeredDate: undefined,
              }
            : t
        )
      );
      setEditingTask(null);
      showToast('Task updated.');
      return;
    }

    const newTaskId = `task-${Date.now()}`;
    const initialPlan = generateOfflineActionPlan(
      taskData.title,
      taskData.category,
      taskData.priority,
      taskData.estimatedMinutes
    );

    const newTask: TaskItem = {
      id: newTaskId,
      title: taskData.title,
      category: taskData.category,
      priority: taskData.priority,
      estimatedMinutes: taskData.estimatedMinutes,
      reminderTime: taskData.reminderTime,
      completed: false,
      createdAt: new Date().toISOString(),
      aiPlan: initialPlan,
    };

    setTasks((prev) => [newTask, ...prev]);
    soundEngine.playSubStepTick(true);

    if (taskData.autoGenerateAI) {
      await handleGenerateAIPlan(newTask);
    }
  };

  // Quick Input Bar Task Creation
  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;

    const soon = new Date(Date.now() + 30 * 60000);
    const reminderTime = `${String(soon.getHours()).padStart(2, '0')}:${String(
      soon.getMinutes()
    ).padStart(2, '0')}`;

    const newTaskId = `task-${Date.now()}`;
    const initialPlan = generateOfflineActionPlan(trimmed, quickCategory, quickPriority, 30);

    const newTask: TaskItem = {
      id: newTaskId,
      title: trimmed,
      category: quickCategory,
      priority: quickPriority,
      estimatedMinutes: 30,
      reminderTime,
      completed: false,
      createdAt: new Date().toISOString(),
      aiPlan: initialPlan,
    };

    setQuickTitle('');
    setTasks((prev) => [newTask, ...prev]);
    soundEngine.playSubStepTick(true);
    await handleGenerateAIPlan(newTask);
  };

  // 1-Tap Quick Template Handler
  const handleApplyQuickTemplate = async (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    const soon = new Date(Date.now() + 30 * 60000);
    const reminderTime = `${String(soon.getHours()).padStart(2, '0')}:${String(
      soon.getMinutes()
    ).padStart(2, '0')}`;
    const newTaskId = `task-${Date.now()}`;
    const initialPlan = generateOfflineActionPlan(
      tpl.title,
      tpl.category,
      tpl.priority,
      tpl.mins
    );

    const newTask: TaskItem = {
      id: newTaskId,
      title: tpl.title,
      category: tpl.category,
      priority: tpl.priority,
      estimatedMinutes: tpl.mins,
      reminderTime,
      completed: false,
      createdAt: new Date().toISOString(),
      aiPlan: initialPlan,
    };

    setTasks((prev) => [newTask, ...prev]);
    soundEngine.playSubStepTick(true);
    showToast(`Added "${tpl.label}" with AI execution steps.`);
    await handleGenerateAIPlan(newTask);
  };

  // Quick Input Bar Voice-to-Task
  const handleQuickVoiceInput = () => {
    const SpeechRecognitionAPI =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setEditingTask(null);
      setIsTaskModalOpen(true);
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsQuickListening(true);

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setQuickTitle((prev) => (prev ? `${prev} ${transcript}`.trim() : transcript.trim()));
        }
      };

      recognition.onerror = () => {
        setIsQuickListening(false);
      };

      recognition.onend = () => {
        setIsQuickListening(false);
      };

      recognition.start();
    } catch {
      setIsQuickListening(false);
    }
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    soundEngine.playSubStepTick(false);
    showToast('Task deleted.');
  };

  const handleOpenFocusRoom = (taskId: string) => {
    setActiveFocusTaskId(taskId);
    navigateToTab('focus');
  };

  // AI Prioritize My Day Handler
  const handlePrioritizeMyDay = async () => {
    const pendingTasks = tasks.filter((t) => !t.completed);
    if (pendingTasks.length === 0) return;

    setIsPrioritizing(true);
    try {
      const rec = await fetchAIPrioritization(pendingTasks);
      setAiRecommendation(rec);
      soundEngine.playSubStepTick(true);
    } finally {
      setIsPrioritizing(false);
    }
  };

  // Alarm Modal Action Handlers
  const handleAlarmStartFocusNow = (taskId: string) => {
    soundEngine.stopAlarmLoop();
    setAlarmModalTask(null);
    handleOpenFocusRoom(taskId);
  };

  const handleAlarmMarkCompleted = (taskId: string) => {
    soundEngine.stopAlarmLoop();
    setAlarmModalTask(null);
    const target = tasks.find((t) => t.id === taskId);
    if (target && !target.completed) {
      handleToggleMainTask(taskId);
    }
  };

  const handleAlarmSnooze10Min = (taskId: string) => {
    soundEngine.stopAlarmLoop();
    setAlarmModalTask(null);
    const snoozed = new Date(Date.now() + 10 * 60000);
    const newHHMM = `${String(snoozed.getHours()).padStart(2, '0')}:${String(
      snoozed.getMinutes()
    ).padStart(2, '0')}`;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, reminderTime: newHHMM, reminderTriggeredDate: undefined }
          : t
      )
    );
    showToast('Reminder snoozed for +10 minutes.');
  };

  const handleTestReminderAlarm = () => {
    const sampleTask =
      tasks.find((t) => !t.completed) ||
      tasks[0] || {
        id: 'test-alarm-task',
        title: 'High-Impact Execution Sprint (Test Alarm)',
        category: 'Work',
        priority: 'High',
        estimatedMinutes: 25,
        reminderTime: 'Now',
        completed: false,
        createdAt: new Date().toISOString(),
        aiPlan: {
          whatToDo:
            'This is a live test of the WorkFlow Dual-Layer Reminder System with synthesized Web Audio harmonic marimba chimes.',
          howToExecute: [],
          mistakeToAvoid: '',
          proTip: '',
        },
      };
    triggerAlarmForTask(sampleTask);
  };

  const handleRecordFocusedMinutes = useCallback(
    (minutes: number, completedPomodoro: boolean) => {
      updateTodayAnalytics({
        focusDelta: minutes,
        pomodorosDelta: completedPomodoro ? 1 : 0,
      });
    },
    [updateTodayAnalytics]
  );

  // Filter & Sort Tasks
  const priorityRank: Record<TaskPriority, number> = { High: 3, Medium: 2, Low: 1 };

  const filteredAndSortedTasks = tasks
    .filter((task) => {
      const matchesSearch =
        !searchQuery.trim() ||
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.aiPlan?.whatToDo || '').toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      const fraction = calculateTaskCompletionFraction(task);
      if (filterMode === 'Pending') return !task.completed;
      if (filterMode === 'In Progress') return !task.completed && fraction > 0 && fraction < 1;
      if (filterMode === 'Completed') return task.completed;
      if (filterMode === 'High Priority') return task.priority === 'High';
      return true;
    })
    .sort((a, b) => {
      if (sortMode === 'priority') {
        return priorityRank[b.priority] - priorityRank[a.priority];
      }
      if (sortMode === 'reminder') {
        return (a.reminderTime || '23:59').localeCompare(b.reminderTime || '23:59');
      }
      if (sortMode === 'duration') {
        return a.estimatedMinutes - b.estimatedMinutes;
      }
      if (sortMode === 'progress') {
        return calculateTaskCompletionFraction(b) - calculateTaskCompletionFraction(a);
      }
      return 0;
    });

  const { pendingPercent: globalPendingPercent } = calculateGlobalWorkPercentages(tasks);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col pb-24 transition-colors duration-200">
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 select-none">
        {/* Brand Zone */}
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={32} />
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
            WorkFlow
          </span>
        </div>

        {/* Center Desktop Navigation Links */}
        <nav
          aria-label="Primary Desktop Navigation"
          className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400"
        >
          <button
            type="button"
            onClick={() => navigateToTab('dashboard')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'text-indigo-600 dark:text-indigo-400 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigateToTab('focus')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'focus'
                ? 'text-indigo-600 dark:text-indigo-400 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Focus Room
          </button>
          <button
            type="button"
            onClick={() => navigateToTab('analytics')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'analytics'
                ? 'text-indigo-600 dark:text-indigo-400 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => navigateToTab('settings')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'settings'
                ? 'text-indigo-600 dark:text-indigo-400 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Settings
          </button>
        </nav>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Notification Permission Button */}
          <button
            type="button"
            onClick={
              notificationsEnabled
                ? handleToggleNotificationsEnabled
                : handleRequestAndEnableNotifications
            }
            className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              notificationsEnabled
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400'
                : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-600 text-white shadow-sm'
            }`}
            title={
              notificationsEnabled
                ? 'Notifications Permitted & Active (Tap to pause)'
                : 'Allow Notification Permission'
            }
          >
            {notificationsEnabled ? (
              <>
                <BellRing className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Notifications On</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Allow Notifications</span>
              </>
            )}
          </button>

          <a
            href="https://learnpro.ai.studio"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 flex items-center justify-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            title="Explore More Apps at learnpro.ai.studio"
          >
            <span className="hidden lg:inline">learnpro.ai.studio</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="min-h-[38px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            aria-label="Toggle Dark or Light Theme"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Floating Feedback Toast */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-2.5 text-xs font-bold shadow-xl border border-slate-700 dark:border-slate-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Responsive Viewport Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* Interactive Notification Permission Prompt Banner (When not yet enabled) */}
        {!notificationsEnabled && !dismissedPermBanner && (
          <div className="rounded-2xl bg-gradient-to-r from-indigo-600/15 via-sky-500/10 to-emerald-500/15 border border-indigo-500/30 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 select-none">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Enable WorkFlow Notification Permission
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Allow reminder alerts and audio chimes so you never miss a scheduled task deadline.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRequestAndEnableNotifications}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm cursor-pointer whitespace-nowrap"
              >
                Allow Permission
              </button>
              <button
                type="button"
                onClick={() => setDismissedPermBanner(true)}
                className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
                aria-label="Dismiss Notification Banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            {/* 1. Real-Time Work Progress Command Center */}
            <WorkProgressCenter
              tasks={tasks}
              dailyStreak={stats.dailyStreak}
              aiRecommendation={aiRecommendation}
              isPrioritizing={isPrioritizing}
              onPrioritizeMyDay={handlePrioritizeMyDay}
              onDismissRecommendation={() => setAiRecommendation(null)}
              onStartRecommendedTask={handleOpenFocusRoom}
            />

            {/* 2. Quick Task Input Bar + 1-Tap Smart Templates */}
            <section
              aria-label="Quick Task Input"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-sm select-none space-y-3"
            >
              <form
                onSubmit={handleQuickAddSubmit}
                className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
              >
                <div className="relative flex-1 flex items-center">
                  <input
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Add a new task or tap the mic to speak..."
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleQuickVoiceInput}
                    title="Voice-to-Task (en-US)"
                    aria-label="Voice-to-Task Microphone"
                    className={`absolute right-1.5 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      isQuickListening
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'text-slate-400 hover:text-indigo-500 hover:bg-slate-200/50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isQuickListening ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <select
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
                    aria-label="Quick Task Category"
                    className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="Work">Work</option>
                    <option value="Development">Development</option>
                    <option value="Content Creation">Content Creation</option>
                    <option value="Study">Study</option>
                    <option value="Personal">Personal</option>
                  </select>

                  <select
                    value={quickPriority}
                    onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
                    aria-label="Quick Task Priority"
                    className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="High">High (3x)</option>
                    <option value="Medium">Medium (2x)</option>
                    <option value="Low">Low (1x)</option>
                  </select>

                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>Quick Add</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setIsTaskModalOpen(true);
                    }}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    title="Open Full Task Modal with Reminder Time & Duration"
                  >
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span>Full Options</span>
                  </button>
                </div>
              </form>

              {/* 1-Tap Quick Templates Row */}
              <div className="flex items-center gap-2 overflow-x-auto pt-1">
                <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap shrink-0">
                  1-Tap Presets:
                </span>
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => handleApplyQuickTemplate(tpl)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-500/15 dark:hover:bg-indigo-500/20 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 3. Search, Filter, Sort & Quick Bulk Actions Bar */}
            <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 select-none">
              <div
                role="group"
                aria-label="Filter Tasks"
                className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto"
              >
                {FILTER_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      filterMode === mode
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Sort Selector */}
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 h-10">
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    aria-label="Sort Tasks"
                    className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="priority">Sort: Priority</option>
                    <option value="reminder">Sort: Reminder Time</option>
                    <option value="duration">Sort: Duration</option>
                    <option value="progress">Sort: Progress %</option>
                  </select>
                </div>

                {/* Instant Search Input */}
                <div className="relative flex-1 sm:min-w-[190px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tasks..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Delete Completed Tasks */}
                {tasks.some((t) => t.completed) && (
                  <button
                    type="button"
                    onClick={handleClearCompletedTasks}
                    className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Delete Completed Tasks"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Delete Completed</span>
                  </button>
                )}

                {/* Instant Clear All Data Button */}
                {(tasks.length > 0 || stats.dailyStreak > 0 || stats.totalFocusedMinutes > 0) && (
                  <button
                    type="button"
                    onClick={handleClearAllData}
                    className="h-10 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Delete all tasks, streaks, and weekly analytics"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Clear All Data</span>
                  </button>
                )}
              </div>
            </section>

            {/* 4. Task Cards List */}
            <section aria-label="Task Execution List" className="space-y-4">
              {filteredAndSortedTasks.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3 select-none">
                  <p className="text-base font-bold text-slate-800 dark:text-slate-200">
                    {tasks.length === 0
                      ? 'Your WorkFlow board is completely clean (0 tasks)'
                      : 'No matching tasks found'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {tasks.length === 0
                      ? 'Add a new task above, tap a 1-Tap Preset, or load sample tasks below.'
                      : 'Clear your active search or filter to view your execution roadmap.'}
                  </p>
                  {tasks.length === 0 && (
                    <button
                      type="button"
                      onClick={handleResetDemoData}
                      className="mt-2 min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Load Sample Demo Tasks
                    </button>
                  )}
                </div>
              ) : (
                filteredAndSortedTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isGeneratingAI={Boolean(generatingTaskIds[task.id])}
                    onToggleMainTask={handleToggleMainTask}
                    onToggleSubStep={handleToggleSubStep}
                    onAddSubStep={handleAddSubStep}
                    onEditSubStep={handleEditSubStep}
                    onDeleteSubStep={handleDeleteSubStep}
                    onGenerateAIPlan={handleGenerateAIPlan}
                    onOpenFocusRoom={handleOpenFocusRoom}
                    onEditTask={(t) => {
                      setEditingTask(t);
                      setIsTaskModalOpen(true);
                    }}
                    onDuplicateTask={handleDuplicateTask}
                    onUpdateTaskNotes={handleUpdateTaskNotes}
                    onDeleteTask={handleDeleteTask}
                  />
                ))
              )}
            </section>

            {/* 5. Creator Showcase Banner at Bottom of Dashboard Tab */}
            <CreatorShowcaseCard variant="dashboard" />
          </>
        )}

        {activeTab === 'focus' && (
          <FocusRoomTab
            tasks={tasks}
            activeTaskId={activeFocusTaskId}
            onSelectTask={(id) => setActiveFocusTaskId(id)}
            onToggleMainTask={handleToggleMainTask}
            onToggleSubStep={handleToggleSubStep}
            onUpdateTaskNotes={handleUpdateTaskNotes}
            onRecordFocusedMinutes={handleRecordFocusedMinutes}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab
            tasks={tasks}
            stats={stats}
            onLogDayActivity={handleLogDayActivity}
            onDeleteWeeklyDay={handleDeleteWeeklyDay}
            onDeleteAllWeeklyAnalytics={handleDeleteAllWeeklyAnalytics}
            onUpdateWeeklyGoal={(goal) =>
              setStats((prev) => ({ ...prev, weeklyGoalMinutes: goal }))
            }
            onClearAllData={handleClearAllData}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((prev) => !prev)}
            notificationsEnabled={notificationsEnabled}
            browserNotificationStatus={browserNotificationStatus}
            onRequestAndEnableNotifications={handleRequestAndEnableNotifications}
            onToggleNotificationsEnabled={handleToggleNotificationsEnabled}
            onTestReminderAlarm={handleTestReminderAlarm}
            tasks={tasks}
            onImportTasks={(imported) => {
              localStorage.removeItem(STORAGE_KEYS.CLEARED_FLAG);
              setTasks(imported);
            }}
            onDeleteAllWeeklyAnalytics={handleDeleteAllWeeklyAnalytics}
            onClearAllData={handleClearAllData}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Bottom Navigation Bar"
        className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center max-w-6xl mx-auto px-2 select-none"
      >
        <button
          type="button"
          onClick={() => navigateToTab('dashboard')}
          className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
            activeTab === 'dashboard'
              ? 'text-indigo-600 dark:text-indigo-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">
            Dashboard
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateToTab('focus')}
          className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
            activeTab === 'focus'
              ? 'text-indigo-600 dark:text-indigo-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Timer className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">
            Focus Room
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateToTab('analytics')}
          className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
            activeTab === 'analytics'
              ? 'text-indigo-600 dark:text-indigo-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">
            Analytics
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateToTab('settings')}
          className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
            activeTab === 'settings'
              ? 'text-indigo-600 dark:text-indigo-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">
            Settings
          </span>
        </button>
      </nav>

      {/* Task Creation & Edit Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        editingTask={editingTask}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSaveTask={handleSaveTaskModal}
      />

      {/* Layer 2: In-App Full-Screen/Modal Reminder Alarm */}
      <ReminderAlarmModal
        task={alarmModalTask}
        globalPendingPercent={globalPendingPercent}
        onStartFocusNow={handleAlarmStartFocusNow}
        onMarkCompleted={handleAlarmMarkCompleted}
        onSnooze10Min={handleAlarmSnooze10Min}
      />
    </div>
  );
}
