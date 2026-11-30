// The numbers the good / bad score depends on. CHANGE THEM HERE.
//
// Every number below is a DUMMY value for the demo, NOT confirmed by the lab.
// When Sanela Martic gives the real values (see docs/SCIENTIFIC_OPEN_ITEMS.md),
// edit them here: scoreReading.ts, the tests and the Results page all read from
// this file, so nothing else needs to change.
//
// How the numbers are used (details in scoreReading.ts):
//   - only look for the peak at or above ignoreBelowNm
//   - it only counts as a peak if it rises at least minPeakRise above the lowest point
//   - the peak height is placed on a scale:
//       blankAbsorbance         -> blankPercent      (Sample 1, sugar absent)
//       referencePeakAbsorbance -> referencePercent  (Sample 2, sugar present)
//   - good if the result is at or above goodThresholdPercent

export interface ScoringSettings {
  ignoreBelowNm: number; // skip everything below this wavelength (UV region)
  minPeakRise: number; // a peak must be at least this much above the lowest point
  blankAbsorbance: number; // absorbance with no sugar (background)
  blankPercent: number; // what the blank counts as on the scale
  referencePeakAbsorbance: number; // absorbance of the reference peak
  referencePercent: number; // what the reference counts as on the scale
  goodThresholdPercent: number; // at or above this percent = good
}

export const DUMMY_SCORING_SETTINGS: ScoringSettings = {
  ignoreBelowNm: 450, // the first spike and OVRFLW are all below this
  minPeakRise: 0.1, // Sample 1 only rises 0.028 (no peak), Sample 2 rises 0.720
  blankAbsorbance: 0.043, // Sample 1's absorbance around 740 nm
  blankPercent: 0, // Griffin's guess; could be e.g. 25 if Sample 1 has some sugar
  referencePeakAbsorbance: 0.771, // Sample 2's peak at 740 nm
  referencePercent: 100, // could be e.g. 75
  goodThresholdPercent: 50, // halfway between the samples (with 0 / 100 or 25 / 75)
};
