'use server';

/**
 * @fileOverview An AI-powered chatbot for answering student doubts about learning material.
 *
 * - aiDoubtSolver - A function that handles the doubt-solving process.
 * - AIDoubtSolverInput - The input type for the aiDoubtSolver function.
 * - AIDoubtSolverOutput - The return type for the aiDoubtSolver function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AIDoubtSolverInputSchema = z.object({
  question: z.string().describe('The question asked by the student.'),
  context: z.string().describe('The relevant learning material context.'),
});
export type AIDoubtSolverInput = z.infer<typeof AIDoubtSolverInputSchema>;

const AIDoubtSolverOutputSchema = z.object({
  answer: z.string().describe('The AI-generated answer to the student\'s question.'),
});
export type AIDoubtSolverOutput = z.infer<typeof AIDoubtSolverOutputSchema>;

export async function aiDoubtSolver(input: AIDoubtSolverInput): Promise<AIDoubtSolverOutput> {
  return aiDoubtSolverFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiDoubtSolverPrompt',
  input: {schema: AIDoubtSolverInputSchema},
  output: {schema: AIDoubtSolverOutputSchema},
  prompt: `You are a helpful AI chatbot that answers student questions based on the provided learning material context.

  Context: {{{context}}}

  Question: {{{question}}}

  Answer:`,
});

const aiDoubtSolverFlow = ai.defineFlow(
  {
    name: 'aiDoubtSolverFlow',
    inputSchema: AIDoubtSolverInputSchema,
    outputSchema: AIDoubtSolverOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
