// Scores one reading as "good" or "bad" from the height of its peak.
//
// How it works (method from Sanela Martic and our meeting notes):
//   1. Ignore the UV region below 450 nm. It holds the first spike and the
//      OVRFLW values, so the highest point there is never the peak we want.
//   2. Find the highest valid absorbance that's left. It only counts as a peak if
//      it has a point on both sides and rises clearly above the lowest point
//      (otherwise it's just the edge of the range or noise, like Sample 1).
//   3. Place the peak height on a scale between the two lab samples:
//        Sample 1 (sugar absent)  = blankPercent     (dummy: 0%)
//        Sample 2 (sugar present) = referencePercent (dummy: 100%)
//   4. Good if the result is at or above goodThresholdPercent (dummy: 50%).
//      No real peak means no sugar: it sits at the blank's level, so bad.
//
// Example with the dummy settings:
//   Sample 2 -> peak 0.771 at 740 nm -> 100% -> good
//   Sample 5 -> peak 0.306 at 740 nm ->  36% -> bad
//   Sample 1 -> no peak above 450 nm ->   0% -> bad
//
// All the numbers live in scoringSettings.ts. Change them there, not here.
// The real version needs the lab's equation from peak height to concentration.

import type { SpectrumReading } from '../types/spectrum';
import type { ScoringSettings } from './scoringSettings';
import { DUMMY_SCORING_SETTINGS } from './scoringSettings';

// "no data" = every value at or above ignoreBelowNm is OVRFLW or missing,
// so there is nothing to score (e.g. a file that is off scale everywhere).
export type Score = 'good' | 'bad' | 'no data';

// What scoreReading returns. The Results page shows all three fields.
export interface ScoreResult {
  score: Score;
  peak: { wavelength: number; absorbance: number } | null; // null = no real peak found
  percent: number | null; // where the reading sits on the scale; null = no data
}

// Finds the highest valid absorbance at or above `ignoreBelowNm`.
// Returns null if there is none. Rows don't need to be in order.
export function findPeak(
  reading: SpectrumReading,
  ignoreBelowNm: number,
): { wavelength: number; absorbance: number } | null {
  let peak: { wavelength: number; absorbance: number } | null = null; // highest point so far

  for (let i = 0; i < reading.wavelengths.length; i++) {
    const wavelength = reading.wavelengths[i];
    const absorbance = reading.absorbance[i];
    if (wavelength < ignoreBelowNm || absorbance === null) continue; // UV region or OVRFLW
    if (peak === null || absorbance > peak.absorbance) {
      peak = { wavelength, absorbance }; // new highest point
    }
  }
  return peak;
}

// Checks that the highest point is a real peak, not the edge of the range or noise.
// Sample 1 has no real peak: its highest point is the first one (450 nm) and it
// only rises 0.028 above the lowest point.
export function isRealPeak(
  reading: SpectrumReading,
  peak: { wavelength: number; absorbance: number },
  settings: ScoringSettings,
): boolean {
  const i = reading.wavelengths.indexOf(peak.wavelength); // where the peak is in the lists

  // 1. Needs a valid point on both sides, inside the range we search.
  //    (No need to check they're lower: the peak is already the highest point.)
  const before = reading.absorbance[i - 1];
  const after = reading.absorbance[i + 1]; // undefined if the peak is the last row
  const hasPointBefore =
    before !== undefined && before !== null && reading.wavelengths[i - 1] >= settings.ignoreBelowNm;
  const hasPointAfter = after !== undefined && after !== null;
  if (!hasPointBefore || !hasPointAfter) return false;

  // 2. Must rise clearly above the lowest valid point in the range.
  let lowest = peak.absorbance;
  for (let j = 0; j < reading.wavelengths.length; j++) {
    const absorbance = reading.absorbance[j];
    if (reading.wavelengths[j] < settings.ignoreBelowNm || absorbance === null) continue;
    if (absorbance < lowest) lowest = absorbance;
  }
  return peak.absorbance - lowest >= settings.minPeakRise;
}

// Places a peak height on the scale between the blank and the reference.
// Kept on its own so it can be swapped for the lab's real equation later.
//   fraction: 0 at the blank, 1 at the reference (e.g. peak 0.306 -> 0.361)
//   percent:  the fraction stretched between blankPercent and referencePercent
// Subtracting the blank removes the background that's there even with no sugar.
export function toPercent(peakAbsorbance: number, settings: ScoringSettings): number {
  const fraction =
    (peakAbsorbance - settings.blankAbsorbance) /
    (settings.referencePeakAbsorbance - settings.blankAbsorbance);
  return settings.blankPercent + fraction * (settings.referencePercent - settings.blankPercent);
}

// Scores one reading. Uses the dummy settings unless others are passed in,
// e.g. scoreReading(reading, labSettings) once the lab gives real values.
export function scoreReading(
  reading: SpectrumReading,
  settings: ScoringSettings = DUMMY_SCORING_SETTINGS,
): ScoreResult {
  const peak = findPeak(reading, settings.ignoreBelowNm);
  if (peak === null) return { score: 'no data', peak: null, percent: null };

  // Highest point isn't a real peak = the sugar is absent (like Sample 1):
  // it sits at the blank's level on the scale, so bad.
  if (!isRealPeak(reading, peak, settings)) {
    return { score: 'bad', peak: null, percent: settings.blankPercent };
  }

  const percent = toPercent(peak.absorbance, settings);

  // No upper limit: more sugar than Sample 2 is still good.
  const score = percent >= settings.goodThresholdPercent ? 'good' : 'bad';
  return { score, peak, percent };
}
