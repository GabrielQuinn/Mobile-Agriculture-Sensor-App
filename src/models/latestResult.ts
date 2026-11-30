// The most recent analysis the user ran: the uploaded reading and its score.
// App.tsx keeps it so the result page and the dashboard can both show it.

import type { ScoreResult } from '../services/scoreReading';
import type { SpectrumReading } from '../types/spectrum';

export interface LatestResult {
  reading: SpectrumReading; // the parsed CSV
  fileName: string; // e.g. "field-3.csv"
  result: ScoreResult; // good / bad / no data, from scoreReading
}
