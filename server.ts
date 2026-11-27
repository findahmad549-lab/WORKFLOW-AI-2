import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // Endpoint 1: Generate AI Action Plan ("What to Do & How to Execute")
  app.post('/api/ai/action-plan', async (req, res) => {
    try {
      const { title, category, priority, estimatedMinutes } = req.body || {};
      if (!title || typeof title !== 'string') {
        res.status(400).json({ error: 'Task title is required.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const prompt = `Create a crisp, practical, high-execution action plan in clean professional English for the following task:
Task Title: "${title}"
Category: ${category || 'Work'}
Priority: ${priority || 'High'}
Total Estimated Duration: ${estimatedMinutes || 45} minutes

Break the task into 4 to 6 concrete, step-by-step actionable sub-tasks whose estimatedMinutes roughly sum up to ${estimatedMinutes || 45} minutes.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an elite productivity architect and execution coach. Respond strictly in clean, concise, actionable English.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              whatToDo: {
                type: Type.STRING,
                description:
                  'A crisp 1-2 sentence summary explaining the exact goal and final deliverable of the task.',
              },
              howToExecute: {
                type: Type.ARRAY,
                description: '4 to 6 concrete, step-by-step actionable sub-tasks.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepTitle: {
                      type: Type.STRING,
                      description: 'Clear, action-verb-led sub-task title in English.',
                    },
                    estimatedMinutes: {
                      type: Type.INTEGER,
                      description: 'Estimated minutes required for this step.',
                    },
                  },
                  required: ['stepTitle', 'estimatedMinutes'],
                },
              },
              mistakeToAvoid: {
                type: Type.STRING,
                description:
                  '1 concise sentence highlighting a common mistake to avoid while doing this task.',
              },
              proTip: {
                type: Type.STRING,
                description: '1 actionable productivity tip to finish the task faster.',
              },
            },
            required: ['whatToDo', 'howToExecute', 'mistakeToAvoid', 'proTip'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('Empty response from Gemini model.');
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to generate AI Action Plan.';
      res.status(500).json({ error: message });
    }
  });

  // Endpoint 2: AI Prioritize My Day
  app.post('/api/ai/prioritize', async (req, res) => {
    try {
      const { tasks, currentTime } = req.body || {};
      if (!Array.isArray(tasks) || tasks.length === 0) {
        res.status(400).json({ error: 'At least one pending task is required.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const prompt = `Current Local Time: ${currentTime || '09:00'}
Analyze these pending tasks and recommend which exact task the user should start FIRST right now and why:
${JSON.stringify(tasks, null, 2)}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an executive time-management strategist. Evaluate priority level, upcoming reminder time, current completion progress, and estimated duration. Respond strictly in clean English.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendedTaskId: {
                type: Type.STRING,
                description: 'The exact id of the pending task the user should start right now.',
              },
              recommendedTaskTitle: {
                type: Type.STRING,
                description: 'The title of the recommended task.',
              },
              reasoning: {
                type: Type.STRING,
                description:
                  '2-3 crisp sentences explaining why this task should be tackled first right now based on priority, duration, and reminder urgency.',
              },
              executionStrategy: {
                type: Type.STRING,
                description:
                  '1 concrete sentence advising how to launch into this task immediately.',
              },
            },
            required: [
              'recommendedTaskId',
              'recommendedTaskTitle',
              'reasoning',
              'executionStrategy',
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('Empty response from Gemini model.');
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to prioritize tasks.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TaskPulse AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
