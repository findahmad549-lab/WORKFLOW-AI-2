import { DailyAnalyticsEntry, FocusSessionStats, TaskItem } from '../types';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function buildLast7DaysHistory(zeroed = false): DailyAnalyticsEntry[] {
  const now = new Date();
  const entries: DailyAnalyticsEntry[] = [];
  const sampleTasks = [1, 2, 1, 3, 2, 2, 1];
  const sampleSteps = [4, 7, 5, 11, 8, 9, 3];
  const sampleMins = [35, 50, 25, 75, 45, 60, 25];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const dateStr = d.toISOString().slice(0, 10);
    const dayLabel = i === 0 ? 'Today' : DAY_NAMES[d.getDay()];
    const idx = 6 - i;
    entries.push({
      date: dateStr,
      dayLabel,
      tasksCompleted: zeroed ? 0 : sampleTasks[idx] || 0,
      stepsCompleted: zeroed ? 0 : sampleSteps[idx] || 0,
      focusMinutes: zeroed ? 0 : sampleMins[idx] || 0,
    });
  }

  return entries;
}

export function getInitialDemoStats(): FocusSessionStats {
  const history = buildLast7DaysHistory(false);
  const totalMins = history.reduce((acc, d) => acc + d.focusMinutes, 0);
  return {
    totalFocusedMinutes: totalMins,
    completedPomodoros: 11,
    dailyStreak: 5,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    weeklyGoalMinutes: 300,
    weeklyHistory: history,
  };
}

export function getZeroedStats(): FocusSessionStats {
  return {
    totalFocusedMinutes: 0,
    completedPomodoros: 0,
    dailyStreak: 0,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    weeklyGoalMinutes: 300,
    weeklyHistory: buildLast7DaysHistory(true),
  };
}

export function getInitialDemoTasks(): TaskItem[] {
  const now = new Date();
  const addMins = (mins: number) => {
    const d = new Date(now.getTime() + mins * 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return [
    {
      id: 'demo-task-1',
      title: 'Finalize Mobile APK Release & Performance Audit',
      category: 'Development',
      priority: 'High',
      estimatedMinutes: 60,
      reminderTime: addMins(20),
      completed: false,
      createdAt: new Date(now.getTime() - 3600 * 1000 * 3).toISOString(),
      notes: 'Verify 512x512 PNG icon under 150 KB and test Light/Dark theme switching.',
      aiPlan: {
        whatToDo:
          'Complete a production readiness audit of the mobile web bundle, verify offline caching and 512x512 icon assets, and validate 60fps touch responsiveness across Android WebViews.',
        howToExecute: [
          {
            id: 'demo-1-step-1',
            stepTitle: 'Audit touch target hitboxes (>= 44px) and sticky navigation bar heights',
            estimatedMinutes: 15,
            completed: true,
          },
          {
            id: 'demo-1-step-2',
            stepTitle: 'Verify hardware Android Back-button history interception for modals and tabs',
            estimatedMinutes: 15,
            completed: true,
          },
          {
            id: 'demo-1-step-3',
            stepTitle: 'Export and validate the 512x512 PNG APK launcher icon (< 150 KB)',
            estimatedMinutes: 15,
            completed: false,
          },
          {
            id: 'demo-1-step-4',
            stepTitle: 'Test Dual-Layer Web Audio marimba alarm and LocalStorage persistence',
            estimatedMinutes: 15,
            completed: false,
          },
        ],
        mistakeToAvoid:
          'Relying solely on browser push notifications without an in-app Web Audio modal fallback for Android APK WebViews.',
        proTip:
          'Test the hardware back-button flow while a modal is open to confirm smooth state popping before packaging.',
        generatedBy: 'gemini',
      },
    },
    {
      id: 'demo-task-2',
      title: 'Publish Product Launch Walkthrough & Feature Showcase',
      category: 'Content Creation',
      priority: 'Medium',
      estimatedMinutes: 45,
      reminderTime: addMins(45),
      completed: false,
      createdAt: new Date(now.getTime() - 3600 * 1000 * 5).toISOString(),
      notes: 'Include link to https://learnpro.ai.studio in description.',
      aiPlan: {
        whatToDo:
          'Create a crisp, high-conversion product demonstration script and visual showcase highlighting live sub-step progress calculation and Gemini AI execution plans.',
        howToExecute: [
          {
            id: 'demo-2-step-1',
            stepTitle: 'Outline the 3 core user pain points solved by real-time sub-step tracking',
            estimatedMinutes: 10,
            completed: true,
          },
          {
            id: 'demo-2-step-2',
            stepTitle: 'Record a 90-second screen capture showing the Command Center and Focus Room',
            estimatedMinutes: 15,
            completed: false,
          },
          {
            id: 'demo-2-step-3',
            stepTitle: 'Write concise release notes and embed the learnpro.ai.studio platform link',
            estimatedMinutes: 10,
            completed: false,
          },
          {
            id: 'demo-2-step-4',
            stepTitle: 'Review final call-to-action links and publish announcement across channels',
            estimatedMinutes: 10,
            completed: false,
          },
        ],
        mistakeToAvoid:
          'Burying the live interactive demo behind a lengthy theoretical introduction.',
        proTip:
          'Lead with the real-time percentage ring moving in the first 5 seconds to capture viewer attention immediately.',
        generatedBy: 'gemini',
      },
    },
    {
      id: 'demo-task-3',
      title: 'Synthesize Weekly Sprint Metrics & Deep Work Review',
      category: 'Work',
      priority: 'Low',
      estimatedMinutes: 30,
      reminderTime: addMins(90),
      completed: true,
      createdAt: new Date(now.getTime() - 3600 * 1000 * 8).toISOString(),
      notes: 'Completed ahead of schedule.',
      aiPlan: {
        whatToDo:
          'Consolidate weekly completed task velocity, category breakdown, and Pomodoro focus minutes into an actionable summary for next week.',
        howToExecute: [
          {
            id: 'demo-3-step-1',
            stepTitle: 'Review completed vs. pending percentages in Priority Weight Mode',
            estimatedMinutes: 10,
            completed: true,
          },
          {
            id: 'demo-3-step-2',
            stepTitle: 'Identify top time-consuming categories in the Analytics tab',
            estimatedMinutes: 10,
            completed: true,
          },
          {
            id: 'demo-3-step-3',
            stepTitle: 'Export JSON backup archive for weekly milestone record-keeping',
            estimatedMinutes: 10,
            completed: true,
          },
        ],
        mistakeToAvoid:
          'Treating low-priority tasks as equal in urgency to high-leverage deliverables.',
        proTip:
          'Use Priority Weight Mode (3x High, 2x Medium, 1x Low) to ensure your progress gauge reflects true impact.',
        generatedBy: 'gemini',
      },
    },
  ];
}
