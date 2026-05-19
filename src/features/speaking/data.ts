import type { SpeakingScenario } from './types';

export const SPEAKING_SCENARIOS: SpeakingScenario[] = [
  {
    id: 'speaking-daily-life',
    title: 'Daily life catch-up',
    description: 'Practice short updates about routine, commute, and evening plans.',
    difficulty: 'beginner',
    estimatedDurationMinutes: 5,
    targetSkills: ['small talk', 'daily routine'],
    targetPhrases: ['on my way', 'usually', 'after work'],
  },
  {
    id: 'speaking-coffee-order',
    title: 'Ordering coffee',
    description: 'Practice a simple service conversation with clear, polite requests.',
    difficulty: 'beginner',
    estimatedDurationMinutes: 4,
    targetSkills: ['requests', 'politeness'],
    targetPhrases: ['Could I get', 'for here', 'anything else'],
  },
  {
    id: 'speaking-job-interview',
    title: 'Job interview intro',
    description: 'Summarize experience, strengths, and career motivation in a short session.',
    difficulty: 'intermediate',
    estimatedDurationMinutes: 7,
    targetSkills: ['self-introduction', 'career story'],
    targetPhrases: ['I have experience in', 'one of my strengths', 'I am looking for'],
  },
];
