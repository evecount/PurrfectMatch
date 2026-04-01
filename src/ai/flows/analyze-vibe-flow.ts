'use server';
/**
 * @fileOverview A dating profile "vibe analyzer" agent.
 *
 * - analyzeVibe - A function that roasts or analyzes the user's onboarding answers.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AnalyzeVibeInputSchema = z.object({
  whoPays: z.string(),
  goal: z.string(),
  time: z.string(),
});
export type AnalyzeVibeInput = z.infer<typeof AnalyzeVibeInputSchema>;

const AnalyzeVibeOutputSchema = z.object({
  analysis: z.string().describe('A witty, slightly teasing analysis of the user based on their dating preferences.'),
  compatabilityScore: z.number().describe('A random fun compatibility score from 0-100.'),
  vibeTitle: z.string().describe('A short, funny title for their dating style (e.g., "The Modern Traditionalist").'),
});
export type AnalyzeVibeOutput = z.infer<typeof AnalyzeVibeOutputSchema>;

export async function analyzeVibe(input: AnalyzeVibeInput): Promise<AnalyzeVibeOutput> {
  return analyzeVibeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeVibePrompt',
  input: { schema: AnalyzeVibeInputSchema },
  output: { schema: AnalyzeVibeOutputSchema },
  prompt: `You are a witty, charming dating expert who loves to "roast" people's preferences in a friendly, playful way (like Hinge's personality).

The user has answered 3 questions:
1. Who pays on the first date: {{{whoPays}}}
2. What are they looking for: {{{goal}}}
3. How much time do they have: {{{time}}}

Analyze their "dating vibe". Be funny, slightly sarcastic, but ultimately encouraging. 
Provide a "Vibe Title" that summarizes them and a fun compatibility score.

Respond in a tone that feels like a Gen-Z/Millennial dating app expert.`,
});

const analyzeVibeFlow = ai.defineFlow(
  {
    name: 'analyzeVibeFlow',
    inputSchema: AnalyzeVibeInputSchema,
    outputSchema: AnalyzeVibeOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
