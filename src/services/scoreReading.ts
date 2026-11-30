// Scores one reading as "good" or "bad" by comparing its peak with the lab reference.
//
// How it works:
//   1. Ignore the UV region (the first spike and the OVRFLW values).
//   2. Find the highest valid absorbance that's left: that's the peak.
//   3. Good if the peak is within ±X% of the lab reference peak, otherwise bad.
//
// DUMMY SETTINGS: placeholder numbers for the demo, NOT confirmed by the lab.
// Replace them once Sanela martic gives the real values (see docs/SCIENTIFIC_OPEN_ITEMS.md).
import type { SpectrumReading } from '../types/spectrum';

export interface ScoringSettings {
  ignoreBelowNm: number; // skip everything below this wavelength (UV region)
  referencePeakAbsorbance: number; // the lab's reference peak height
  allowedVariancePercent: number; // how far from the reference still counts as good
}

export const DUMMY_SCORING_SETTINGS: ScoringSettings = {
  ignoreBelowNm: 450,
  referencePeakAbsorbance: 0.771, // Sample 2's peak (740 nm), used as the dummy reference
  allowedVariancePercent: 5,
};

export type Score = 'good' | 'bad' | 'no data';

export interface ScoreResult {
  score: Score;
  peak: { wavelength: number; absorbance: number } | null; // null = no valid point found
  differencePercent: number | null; // how far the peak is from the reference, e.g. 1.9 or -94.4
}

// Finds the highest valid absorbance at or above `ignoreBelowNm`.
export function findPeak(
  reading: SpectrumReading,
  ignoreBelowNm: number,
): { wavelength: number; absorbance: number } | null {
  let peak: { wavelength: number; absorbance: number } | null = null;

  for (let i = 0; i < reading.wavelengths.length; i++) {
    const wavelength = reading.wavelengths[i];
    const absorbance = reading.absorbance[i];
    if (wavelength < ignoreBelowNm || absorbance === null) continue; // UV region or OVRFLW
    if (peak === null || absorbance > peak.absorbance) {
      peak = { wavelength, absorbance };
    }
  }
  return peak;
}

export function scoreReading(
  reading: SpectrumReading,
  settings: ScoringSettings = DUMMY_SCORING_SETTINGS,
): ScoreResult {
  const peak = findPeak(reading, settings.ignoreBelowNm);
  if (peak === null) return { score: 'no data', peak: null, differencePercent: null };

  // e.g. peak 0.786, reference 0.771 -> +1.9 %
  const differencePercent =
    ((peak.absorbance - settings.referencePeakAbsorbance) / settings.referencePeakAbsorbance) * 100;

  const score = Math.abs(differencePercent) <= settings.allowedVariancePercent ? 'good' : 'bad';
  return { score, peak, differencePercent };
}
