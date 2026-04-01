'use server';
/**
 * @fileOverview An AI agent that explains the "Daily Question" matching mechanic.
 *
 * - explainAppMechanic - A function that generates a personalized explanation of how the app works.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExplainAppInputSchema = z.object({
  vibeTitle: z.string().describe('The user\'s previously generated vibe title.'),
  userName: z.string().optional().describe('The user\'s name if available.'),
});
export type ExplainAppInput = z.infer<typeof ExplainAppInputSchema>;

const ExplainAppOutputSchema = z.object({
  explanation: z.string().describe('A charismatic explanation of the daily question mechanic.'),
  cta: z.string().describe('A short, punchy call to action.'),
});
export type ExplainAppOutput = z.infer<typeof ExplainAppOutputSchema>;

export async function explainAppMechanic(input: ExplainAppInput): Promise<ExplainAppOutput> {
  return explainAppFlow(input);
}

const prompt = ai.definePrompt({
  name: 'explainAppPrompt',
  input: { schema: ExplainAppInputSchema },
  output: { schema: ExplainAppOutputSchema },
  prompt: `You are a hype-man for a new, revolutionary dating app called "Purrfect Match".
The user just got their vibe title: "{{{vibeTitle}}}".

Explain the unique "Daily Question" mechanic to them:
1. Every single day, EVERYONE on the app gets asked the exact same set of deep, interesting questions.
2. The more questions you answer, the more people you "unlock" visibility with.
3. It's about slow, intentional discovery rather than mindless swiping.

Tone: High energy, visionary, slightly mysterious, and very "Silicon Valley disruption" but friendly.
Refer to them as their Vibe Title (e.g., "Listen up, Modern Traditionalist...").`,
});

const explainAppFlow = ai.defineFlow(
  {
    name: 'explainAppFlow',
    inputSchema: ExplainAppInputSchema,
    outputSchema: ExplainAppOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
