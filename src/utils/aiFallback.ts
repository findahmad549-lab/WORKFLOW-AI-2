import { AIActionPlan, AIPrioritizeRecommendation, TaskCategory, TaskItem, TaskPriority } from '../types';

/**
 * Generates a realistic, structured English execution blueprint offline if the server/API is unreachable.
 */
export function generateOfflineActionPlan(
  title: string,
  category: TaskCategory,
  priority: TaskPriority,
  estimatedMinutes: number
): AIActionPlan {
  const cleanTitle = title.trim() || 'Complete Assigned Objective';
  const totalMins = Math.max(15, estimatedMinutes || 45);

  const m1 = Math.max(5, Math.round(totalMins * 0.18));
  const m2 = Math.max(5, Math.round(totalMins * 0.32));
  const m3 = Math.max(5, Math.round(totalMins * 0.30));
  const m4 = Math.max(5, totalMins - (m1 + m2 + m3));

  const categoryBlueprints: Record<
    TaskCategory,
    {
      whatToDo: string;
      steps: string[];
      mistake: string;
      tip: string;
    }
  > = {
    Development: {
      whatToDo: `Architect, implement, and verify "${cleanTitle}" with clean, maintainable code and zero regressions before deployment.`,
      steps: [
        `Scope requirements, edge cases, and data contracts for "${cleanTitle}"`,
        `Build the core logic and modular component structure`,
        `Wire interactive states, error handling, and boundary validations`,
        `Run end-to-end verification tests and polish UI responsiveness`,
      ],
      mistake: 'Jumping into coding complex edge cases before locking down the primary happy-path data flow.',
      tip: 'Keep a single browser preview open and test each state transition immediately after writing the handler.',
    },
    Work: {
      whatToDo: `Deliver a clear, decision-ready outcome for "${cleanTitle}" aligned with key stakeholder priorities.`,
      steps: [
        `Gather key metrics, context documents, and success criteria for "${cleanTitle}"`,
        `Draft the primary deliverable structure and core talking points`,
        `Refine actionable recommendations and remove ambiguous phrasing`,
        `Perform a final quality review and distribute to stakeholders`,
      ],
      mistake: 'Spending excessive time formatting slides or documents before finalizing the core conclusion.',
      tip: 'Write the executive summary first in three bullet points to anchor the rest of your work.',
    },
    'Content Creation': {
      whatToDo: `Produce a high-retention, polished piece of content for "${cleanTitle}" with a compelling hook and clear call to action.`,
      steps: [
        `Draft 3 high-curiosity hooks and lock in the core narrative angle for "${cleanTitle}"`,
        `Outline the main sections with concrete examples and visual cues`,
        `Produce the full draft in one focused, uninterrupted sprint`,
        `Tighten pacing, verify visual assets, and prepare publishing metadata`,
      ],
      mistake: 'Editing sentence-by-sentence while drafting, which breaks creative momentum and doubles production time.',
      tip: 'Separate writing and editing into two distinct phases—finish the rough draft before fixing polish.',
    },
    Study: {
      whatToDo: `Master the core concepts of "${cleanTitle}" and synthesize actionable recall notes you can apply immediately.`,
      steps: [
        `Skim headings, key formulas, and core questions for "${cleanTitle}"`,
        `Read actively and capture concise summary concepts in your own words`,
        `Test comprehension by solving practice problems without looking at reference material`,
        `Review weak spots and condense key takeaways into a quick-reference checklist`,
      ],
      mistake: 'Passively re-reading or highlighting text without testing active recall from memory.',
      tip: 'Use the Feynman technique: explain the core concept out loud in two plain sentences as if teaching a peer.',
    },
    Personal: {
      whatToDo: `Complete "${cleanTitle}" efficiently so it is completely off your mental backlog today.`,
      steps: [
        `Prepare all needed items, links, or prerequisites for "${cleanTitle}"`,
        `Execute the primary action step without multitasking`,
        `Confirm completion details, receipts, or follow-up dates`,
        `Clear workspace and log any final reference notes`,
      ],
      mistake: 'Postponing small setup friction until later in the day when decision fatigue sets in.',
      tip: 'Apply the 2-minute momentum rule: start the very first physical step within 60 seconds of opening the task.',
    },
  };

  const template = categoryBlueprints[category] || categoryBlueprints.Work;
  const durations = [m1, m2, m3, m4];

  return {
    whatToDo: template.whatToDo,
    howToExecute: template.steps.map((stepTitle, idx) => ({
      id: `step-${Date.now()}-${idx}`,
      stepTitle,
      estimatedMinutes: durations[idx] || 10,
      completed: false,
    })),
    mistakeToAvoid: template.mistake,
    proTip:
      priority === 'High'
        ? `High-Priority Focus: Block distractions for ${totalMins} minutes and tackle Step 1 in the Focus Room right now.`
        : template.tip,
    generatedBy: 'offline-engine',
  };
}

/**
 * Calls server-side Gemini endpoint (/api/ai/action-plan) with automatic offline fallback
 */
export async function fetchAIActionPlan(
  title: string,
  category: TaskCategory,
  priority: TaskPriority,
  estimatedMinutes: number
): Promise<AIActionPlan> {
  try {
    const response = await fetch('/api/ai/action-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, category, priority, estimatedMinutes }),
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    if (!data || ! data.whatToDo || !Array.isArray(data.howToExecute)) {
      throw new Error('Invalid AI Action Plan format.');
    }

    return {
      whatToDo: String(data.whatToDo),
      howToExecute: data.howToExecute.map(
        (step: { stepTitle?: string; estimatedMinutes?: number }, index: number) => ({
          id: `ai-step-${Date.now()}-${index}`,
          stepTitle: String(step.stepTitle || `Action Step ${index + 1}`),
          estimatedMinutes: Number(step.estimatedMinutes) || 10,
          completed: false,
        })
      ),
      mistakeToAvoid: String(
        data.mistakeToAvoid || 'Avoid multitasking across unrelated tabs while executing this task.'
      ),
      proTip: String(
        data.proTip || 'Start a 25-minute Pomodoro timer in the Focus Room to lock in momentum.'
      ),
      generatedBy: 'gemini',
    };
  } catch {
    return generateOfflineActionPlan(title, category, priority, estimatedMinutes);
  }
}

/**
 * Generates an intelligent deterministic prioritization when offline
 */
export function generateOfflinePrioritization(
  pendingTasks: TaskItem[],
  currentTimeHHMM: string
): AIPrioritizeRecommendation {
  const priorityScore: Record<TaskPriority, number> = {
    High: 300,
    Medium: 200,
    Low: 100,
  };

  const toMinutes = (hhmm: string) => {
    const [h, m] = (hhmm || '23:59').split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 1439;
    return h * 60 + m;
  };

  const nowMins = toMinutes(currentTimeHHMM);

  const scored = [...pendingTasks].sort((a, b) => {
    let scoreA = priorityScore[a.priority];
    let scoreB = priorityScore[b.priority];

    const diffA = toMinutes(a.reminderTime) - nowMins;
    const diffB = toMinutes(b.reminderTime) - nowMins;

    // Boost tasks whose reminder time is approaching within 90 minutes or recently passed
    if (diffA >= -30 && diffA <= 90) scoreA += 120 - diffA;
    if (diffB >= -30 && diffB <= 90) scoreB += 120 - diffB;

    // Slight boost for tasks already partially in progress (momentum completion)
    const doneStepsA = a.aiPlan.howToExecute.filter((s) => s.completed).length;
    const doneStepsB = b.aiPlan.howToExecute.filter((s) => s.completed).length;
    if (doneStepsA > 0) scoreA += 45;
    if (doneStepsB > 0) scoreB += 45;

    return scoreB - scoreA;
  });

  const best = scored[0];
  const totalSteps = best.aiPlan.howToExecute.length;
  const completedSteps = best.aiPlan.howToExecute.filter((s) => s.completed).length;
  const nextStep = best.aiPlan.howToExecute.find((s) => !s.completed);

  return {
    recommendedTaskId: best.id,
    recommendedTaskTitle: best.title,
    reasoning: `"${best.title}" carries ${best.priority} Priority (${
      best.priority === 'High' ? '3x' : best.priority === 'Medium' ? '2x' : '1x'
    } weight impact), has a scheduled reminder at ${best.reminderTime || 'today'}, and is currently ${
      totalSteps > 0 ? `${Math.round((completedSteps / totalSteps) * 100)}%` : '0%'
    } complete across ${best.estimatedMinutes} estimated minutes.`,
    executionStrategy: nextStep
      ? `Open the Focus Room for a 25-minute sprint and immediately tackle: "${nextStep.stepTitle}".`
      : `Launch a 25-minute Pomodoro session in the Focus Room and complete the core deliverable without switching tabs.`,
    generatedBy: 'offline-engine',
  };
}

/**
 * Calls server-side Gemini endpoint (/api/ai/prioritize) with automatic offline fallback
 */
export async function fetchAIPrioritization(
  pendingTasks: TaskItem[]
): Promise<AIPrioritizeRecommendation> {
  const now = new Date();
  const currentTimeHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  try {
    const simplified = pendingTasks.map((t) => {
      const total = t.aiPlan.howToExecute.length;
      const done = t.aiPlan.howToExecute.filter((s) => s.completed).length;
      return {
        id: t.id,
        title: t.title,
        category: t.category,
        priority: t.priority,
        estimatedMinutes: t.estimatedMinutes,
        reminderTime: t.reminderTime,
        progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
      };
    });

    const response = await fetch('/api/ai/prioritize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tasks: simplified, currentTime: currentTimeHHMM }),
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    const matched =
      pendingTasks.find((t) => t.id === data.recommendedTaskId) ||
      pendingTasks.find(
        (t) => t.title.toLowerCase() === String(data.recommendedTaskTitle || '').toLowerCase()
      ) ||
      pendingTasks[0];

    return {
      recommendedTaskId: matched.id,
      recommendedTaskTitle: matched.title,
      reasoning: String(
        data.reasoning ||
          `"${matched.title}" has the highest combined priority weight and time sensitivity right now.`
      ),
      executionStrategy: String(
        data.executionStrategy ||
          'Start a 25-minute Focus Room timer and complete the next unchecked sub-step.'
      ),
      generatedBy: 'gemini',
    };
  } catch {
    return generateOfflinePrioritization(pendingTasks, currentTimeHHMM);
  }
}
