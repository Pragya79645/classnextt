'use server';

/**
 * @fileOverview AI-powered quiz generator flow.
 *
 * - generateQuizzes - A function that generates quizzes from provided content.
 * - GenerateQuizzesInput - The input type for the generateQuizzes function.
 * - GenerateQuizzesOutput - The return type for the generateQuizzes function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateQuizzesInputSchema = z.object({
  content: z
    .string()
    .describe("The text content extracted from the uploaded PDF."),
  numQuestions: z.number().min(1).max(20).default(5).describe("The number of questions to generate for each type (MCQ and short answer)."),
});
export type GenerateQuizzesInput = z.infer<typeof GenerateQuizzesInputSchema>;

const GenerateQuizzesOutputSchema = z.object({
  mcqQuestions: z.array(z.string()).describe("An array of multiple-choice questions."),
  shortAnswerQuestions: z.array(z.string()).describe("An array of short answer questions."),
});
export type GenerateQuizzesOutput = z.infer<typeof GenerateQuizzesOutputSchema>;

export async function generateQuizzes(input: GenerateQuizzesInput): Promise<GenerateQuizzesOutput> {
  return generateQuizzesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateQuizzesPrompt',
  input: {schema: GenerateQuizzesInputSchema},
  output: {schema: GenerateQuizzesOutputSchema},
  prompt: `You are an expert educator creating quizzes for students.

  Based on the provided content, generate {{numQuestions}} multiple-choice questions (MCQs) and {{numQuestions}} short answer questions to test the student's understanding of the material.

  Content: {{{content}}}

  Ensure that the MCQs have 4 answer choices each and clearly indicate the correct answer.  Do not provide the answers for the short answer questions.
  The multiple choice question should have choices labeled A, B, C, and D with the correct answer clearly indicated. For example:
  What is the capital of France?
  A) London
  B) Paris (Correct)
  C) Rome
  D) Berlin
  `,
});

const generateQuizzesFlow = ai.defineFlow(
  {
    name: 'generateQuizzesFlow',
    inputSchema: GenerateQuizzesInputSchema,
    outputSchema: GenerateQuizzesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
