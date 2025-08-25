import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-notes.ts';
import '@/ai/flows/generate-quizzes.ts';
import '@/ai/flows/ai-doubt-solver.ts';