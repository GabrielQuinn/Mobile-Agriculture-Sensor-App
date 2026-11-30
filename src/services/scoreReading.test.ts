// Tests for scoreReading. Run them with: npm run test
//
// Uses the two real lab files: Sample 2 is the dummy reference (good),
// Sample 1 has no peak in the visible region (bad).
// The small made-up readings check the edge cases: OVRFLW, the ±5% limit, and no data.

import sample1CsvText from '../assets/sample-data-1.csv?raw';
import sample2CsvText from '../assets/sample-data-2.csv?raw';
import { parseData } from './parseData';
import { findPeak, scoreReading } from './scoreReading';
import type { SpectrumReading } from '../types/spectrum';

// Builds a small made-up reading for tests: one absorbance value per wavelength.
function makeReading(wavelengths: number[], absorbance: (number | null)[]): SpectrumReading {
  return { id: 'test', label: 'Test', wavelengths, absorbance };
}

// findPeak: the peak must come from the visible region, never the UV spike or OVRFLW.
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

// scoreReading: uses the dummy settings (450 nm, reference 0.771, ±5%).
describe('scoreReading', () => {
  it('scores Sample 2 (the reference) as good with 0% difference', () => {
    const sample2 = parseData(sample2CsvText, 'sample2', 'Sample 2');
    const result = scoreReading(sample2);
    expect(result.score).toBe('good');
    expect(result.differencePercent).toBeCloseTo(0);
  });

  // Sample 1's visible-region peak is only 0.069 at 450 nm (-91.1%).
  it('scores Sample 1 as bad', () => {
    const sample1 = parseData(sample1CsvText, 'sample1', 'Sample 1');
    expect(scoreReading(sample1).score).toBe('bad');
  });

  // Limits are 0.732 to 0.810 (0.771 ± 5%).
  it('counts a peak just inside ±5% as good and just outside as bad', () => {
    expect(scoreReading(makeReading([740], [0.8])).score).toBe('good'); // +3.8%
    expect(scoreReading(makeReading([740], [0.74])).score).toBe('good'); // -4.0%
    expect(scoreReading(makeReading([740], [0.82])).score).toBe('bad'); // +6.4%
    expect(scoreReading(makeReading([740], [0.72])).score).toBe('bad'); // -6.6%
  });

  it('returns "no data" when there is no valid point above 450 nm', () => {
    const result = scoreReading(makeReading([230, 240], [null, null]));
    expect(result).toEqual({ score: 'no data', peak: null, differencePercent: null });
  });
});
