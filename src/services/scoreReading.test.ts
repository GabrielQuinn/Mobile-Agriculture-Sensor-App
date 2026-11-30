// Tests for scoreReading. Run them with: npm run test
//
// Uses the two real lab files: Sample 2 is the reference (good),
// Sample 1 has no peak in the visible region (bad).
// The small made-up readings check the edge cases: OVRFLW, the edge of the range,
// noise, the 50% threshold, a different scale, and no data.

import sample1CsvText from '../assets/sample-data-1.csv?raw';
import sample2CsvText from '../assets/sample-data-2.csv?raw';
import { parseData } from './parseData';
import { findPeak, isRealPeak, scoreReading, toPercent } from './scoreReading';
import { DUMMY_SCORING_SETTINGS } from './scoringSettings';
import type { SpectrumReading } from '../types/spectrum';

// Builds a small made-up reading for tests: one absorbance value per wavelength.
function makeReading(wavelengths: number[], absorbance: (number | null)[]): SpectrumReading {
  return { id: 'test', label: 'Test', wavelengths, absorbance };
}

// A made-up reading with one clear peak at 740 nm (low points either side).
function makePeak(height: number): SpectrumReading {
  return makeReading([730, 740, 750], [0.05, height, 0.05]);
}

// findPeak: the highest point must come from the visible region, never the UV spike or OVRFLW.
describe('findPeak', () => {
  it('ignores the UV spike and finds the 740 nm peak in Sample 2', () => {
    const sample2 = parseData(sample2CsvText, 'sample2', 'Sample 2');
    expect(findPeak(sample2, 450)).toEqual({ wavelength: 740, absorbance: 0.771 });
  });

  it('skips OVRFLW (null) values', () => {
    const reading = makeReading([500, 600, 700], [0.2, null, 0.1]);
    expect(findPeak(reading, 450)).toEqual({ wavelength: 500, absorbance: 0.2 });
  });

  it('returns null when nothing valid is left', () => {
    const reading = makeReading([230, 500], [3.5, null]);
    expect(findPeak(reading, 450)).toBeNull();
  });
});

// isRealPeak: the highest point must not be the edge of the range or just noise.
describe('isRealPeak', () => {
  const settings = DUMMY_SCORING_SETTINGS;

  it('accepts the 740 nm peak in Sample 2', () => {
    const sample2 = parseData(sample2CsvText, 'sample2', 'Sample 2');
    expect(isRealPeak(sample2, { wavelength: 740, absorbance: 0.771 }, settings)).toBe(true);
  });

  it('rejects a highest point at the edge of the range', () => {
    const reading = makeReading([450, 460, 470], [0.5, 0.1, 0.05]);
    expect(isRealPeak(reading, { wavelength: 450, absorbance: 0.5 }, settings)).toBe(false);
  });

  it('rejects a bump smaller than minPeakRise (noise)', () => {
    const reading = makeReading([500, 510, 520], [0.04, 0.06, 0.04]);
    expect(isRealPeak(reading, { wavelength: 510, absorbance: 0.06 }, settings)).toBe(false);
  });
});

// toPercent: blank -> blankPercent, reference -> referencePercent.
describe('toPercent', () => {
  it('puts the blank at 0% and the reference at 100% (dummy scale)', () => {
    expect(toPercent(0.043, DUMMY_SCORING_SETTINGS)).toBeCloseTo(0);
    expect(toPercent(0.771, DUMMY_SCORING_SETTINGS)).toBeCloseTo(100);
    expect(toPercent(0.306, DUMMY_SCORING_SETTINGS)).toBeCloseTo(36.1, 1);
  });

  it('follows the settings when the scale changes, e.g. 25% / 75%', () => {
    const settings = { ...DUMMY_SCORING_SETTINGS, blankPercent: 25, referencePercent: 75 };
    expect(toPercent(0.043, settings)).toBeCloseTo(25);
    expect(toPercent(0.771, settings)).toBeCloseTo(75);
    expect(toPercent(0.306, settings)).toBeCloseTo(43.1, 1);
  });
});

// scoreReading: uses the dummy settings (blank 0.043 = 0%, 0.771 = 100%, good at 50%+).
describe('scoreReading', () => {
  it('scores Sample 2 (the reference) as good at 100%', () => {
    const sample2 = parseData(sample2CsvText, 'sample2', 'Sample 2');
    const result = scoreReading(sample2);
    expect(result.score).toBe('good');
    expect(result.percent).toBeCloseTo(100);
  });

  // Sample 1 has no peak above 450 nm (sugar absent): bad, at the blank's level.
  it('scores Sample 1 as bad at 0% with no peak', () => {
    const sample1 = parseData(sample1CsvText, 'sample1', 'Sample 1');
    expect(scoreReading(sample1)).toEqual({ score: 'bad', peak: null, percent: 0 });
  });

  // 50% is at a peak of 0.407.
  it('counts a peak above 50% as good and below as bad', () => {
    expect(scoreReading(makePeak(0.42)).score).toBe('good'); // 51.8%
    expect(scoreReading(makePeak(0.39)).score).toBe('bad'); // 47.7%
    expect(scoreReading(makePeak(0.959)).score).toBe('good'); // 125.8%: more sugar is still good
  });

  // With the cut-off halfway between the samples, 25/75 gives the same answers as 0/100.
  it('gives the same good / bad answers on a 25% / 75% scale', () => {
    const settings = { ...DUMMY_SCORING_SETTINGS, blankPercent: 25, referencePercent: 75 };
    expect(scoreReading(makePeak(0.42), settings).score).toBe('good'); // 50.9%
    expect(scoreReading(makePeak(0.39), settings).score).toBe('bad'); // 48.8%
  });

  it('returns "no data" when there is no valid point above 450 nm', () => {
    const result = scoreReading(makeReading([230, 240], [null, null]));
    expect(result).toEqual({ score: 'no data', peak: null, percent: null });
  });
});
