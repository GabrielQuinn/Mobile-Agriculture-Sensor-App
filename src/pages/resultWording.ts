// The words shown with a score, used by the result page and the dashboard card,
// so both always say the same thing.

import type { ScoreResult } from '../services/scoreReading';
import { DUMMY_SCORING_SETTINGS } from '../services/scoringSettings';

export interface ResultWording {
  label: string; // small pill above the headline, e.g. "GOOD"
  headline: string; // e.g. "Sugar detected"
  detail: string; // one sentence with the level
}

export function describeResult(result: ScoreResult): ResultWording {
  const cutoff = DUMMY_SCORING_SETTINGS.goodThresholdPercent;
  const level = result.percent === null ? null : Math.round(result.percent);

  if (result.score === 'good') {
    return {
      label: 'GOOD',
      headline: 'Sugar detected',
      detail: `Sugar level ${level}%, above the ${cutoff}% cutoff.`,
    };
  }
  if (result.score === 'bad') {
    return {
      label: 'BAD',
      headline: 'Little or no sugar detected',
      detail: `Sugar level ${level}%, below the ${cutoff}% cutoff.`,
    };
  }
  return {
    label: 'NO RESULT',
    headline: "We couldn't score this file",
    detail: 'There are no valid readings in the range we analyse. Try another file.',
  };
}

// Shown under every result until the lab gives us its real values.
export const PROVISIONAL_NOTE =
  "Provisional: scored against the lab's two sample files until the lab confirms its reference values.";
