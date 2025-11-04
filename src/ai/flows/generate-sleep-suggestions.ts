'use server';

/**
 * @fileOverview A sleep suggestion generation AI agent.
 *
 * - generateSleepSuggestions - A function that generates personalized sleep habit suggestions.
 * - GenerateSleepSuggestionsInput - The input type for the generateSleepSuggestions function.
 * - GenerateSleepSuggestionsOutput - The return type for the generateSleepSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSleepSuggestionsInputSchema = z.object({
  sleepData: z
    .string()
    .describe(
      'A detailed summary of the user\'s sleep data including quality score, sleep duration, deep sleep ratio, awakenings, snoring duration, and noise disturbances.'
    ),
});
export type GenerateSleepSuggestionsInput = z.infer<
  typeof GenerateSleepSuggestionsInputSchema
>;

const GenerateSleepSuggestionsOutputSchema = z.object({
  suggestions: z
    .string()
    .describe('Personalized, actionable suggestions for improving sleep habits, formatted as a bulleted list.'),
});
export type GenerateSleepSuggestionsOutput = z.infer<
  typeof GenerateSleepSuggestionsOutputSchema
>;

export async function generateSleepSuggestions(
  input: GenerateSleepSuggestionsInput
): Promise<GenerateSleepSuggestionsOutput> {
  return generateSleepSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSleepSuggestionsPrompt',
  input: {schema: GenerateSleepSuggestionsInputSchema},
  output: {schema: GenerateSleepSuggestionsOutputSchema},
  prompt: `You are a world-class sleep scientist. Your goal is to provide actionable advice to improve sleep quality based on detailed data.

Analyze the following sleep data summary. Identify the most significant factors negatively impacting the user's sleep quality score.

Provide a concise, easy-to-understand report with personalized suggestions. Structure your response with a brief overview, followed by a bulleted list of 2-4 key recommendations. Focus on the most impactful changes the user can make.

Sleep Data:
{{{sleepData}}}

Begin your analysis now.`,
});

const generateSleepSuggestionsFlow = ai.defineFlow(
  {
    name: 'generateSleepSuggestionsFlow',
    inputSchema: GenerateSleepSuggestionsInputSchema,
    outputSchema: GenerateSleepSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
