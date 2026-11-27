export type TaskCategory =
  | 'Work'
  | 'Development'
  | 'Content Creation'
  | 'Study'
  | 'Personal';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export type ActiveTab = 'dashboard' | 'focus' | 'analytics' | 'settings';

export type FilterMode = 'All' | 'Pending' | 'In Progress' | 'Completed' | 'High Priority';

export type SortMode = 'priority' | 'reminder' | 'duration' | 'progress';

export interface SubStep {
  id: string;
  stepTitle: string;
  estimatedMinutes: number;
  completed: boolean;
}

export interface AIActionPlan {
  whatToDo: string;
  howToExecute: SubStep[];
  mistakeToAvoid: string;
  proTip: string;
  generatedBy?: 'gemini' | 'offline-engine';
}

export interface TaskItem {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  reminderTime: string; // HH:MM (24-hour format)
  reminderTriggeredDate?: string; // YYYY-MM-DD-HH:MM to prevent duplicate firing on the same minute
  completed: boolean;
  createdAt: string;
  notes?: string;
  aiPlan: AIActionPlan;
}

export interface AIPrioritizeRecommendation {
  recommendedTaskId: string;
  recommendedTaskTitle: string;
  reasoning: string;
  executionStrategy: string;
  generatedBy?: 'gemini' | 'offline-engine';
}

export interface DailyAnalyticsEntry {
  date: string; // YYYY-MM-DD
  dayLabel: string; // e.g., 'Mon', 'Tue', 'Today'
  tasksCompleted: number;
  stepsCompleted: number;
  focusMinutes: number;
}

export interface FocusSessionStats {
  totalFocusedMinutes: number;
  completedPomodoros: number;
  dailyStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  weeklyGoalMinutes: number;
  weeklyHistory: DailyAnalyticsEntry[];
}
