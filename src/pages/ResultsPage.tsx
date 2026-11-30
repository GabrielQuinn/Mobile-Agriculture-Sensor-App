// Analysis Results: the large absorbance chart, for the uploaded file or the lab samples.
// Also shows a good / bad score for each reading (see src/services/scoreReading.ts).
// The scoring uses dummy settings until the lab confirms the real values.

import { useMemo } from 'react';
import SpectrumChart from '../Visualization/spectrumChart';
import type { SpectrumReading } from '../types/spectrum';
import type { Page } from './navigation';
import { scoreReading, DUMMY_SCORING_SETTINGS } from '../services/scoreReading';

interface Props {
  readings: SpectrumReading[]; // what the chart draws
  wavelengthRange: string; // e.g. "230–900 nm"
  showUploadedReading: boolean; // true = the user's file, false = lab samples
  csvFile: File | null; // the uploaded file, for its name
  setPage: (page: Page) => void; // switch to another screen
}

export default function ResultsPage({
  readings,
  wavelengthRange,
  showUploadedReading,
  csvFile,
  setPage,
}: Props) {
  // Score every reading. Also give the chart the scored peak (reading.peak),
  // so it marks the 740 nm peak instead of the UV spike.
  // `?? undefined`: no peak found -> the chart falls back to its highest point.
  // useMemo: only re-score when the readings change, not on every re-render.
  const scored = useMemo(
    () =>
      readings.map((reading) => {
        const result = scoreReading(reading);
        return { reading: { ...reading, peak: result.peak ?? undefined }, result };
      }),
    [readings],
  );
  // Just the readings (with their peaks), in the shape SpectrumChart expects.
  const chartReadings = useMemo(() => scored.map((item) => item.reading), [scored]);

  return (
    <>
      <section className="page-intro">
        <p className="eyebrow">SOIL ANALYSIS</p>
        <h1>Analysis Results</h1>
        <p>Explore the available laboratory sample readings.</p>
      </section>

      <section className="dashboard-panel spectrum-panel">
        <div className="panel-heading">
          <div>
            <p className="dashboard-eyebrow">SPECTRUM DATA</p>
            <h2>Absorbance spectrum</h2>
            <p>Wavelength and absorbance readings.</p>
          </div>
          <span className="demo-label">{showUploadedReading ? 'YOUR FILE' : 'DEMO DATA'}</span>
        </div>

        <div className="spectrum-legend">
          {readings.map((reading) => (
            <span key={reading.id}>
              <i className="legend-dot sample-dot"></i>
              {reading.label}
            </span>
          ))}
        </div>

        <div className="dashboard-chart">
          <SpectrumChart readings={chartReadings} height={380} />
        </div>

        <div className="spectrum-stats">
          <div className="spectrum-stat">
            <span>Available readings</span>
            <strong>{readings.length}</strong>
          </div>
          <div className="spectrum-stat">
            <span>Wavelength range</span>
            <strong>{wavelengthRange}</strong>
          </div>
          <div className="spectrum-stat">
            <span>Data source</span>
            <strong>{showUploadedReading && csvFile ? csvFile.name : 'Lab samples'}</strong>
          </div>
        </div>

        {/* Good / bad score for each reading (dummy settings, not lab-confirmed).
            "<label> score" (not just the label) so the text doesn't clash with the
            legend above, which App.test.tsx looks up by label. */}
        <div className="spectrum-stats">
          {scored.map(({ reading, result }) => (
            <div className="spectrum-stat" key={reading.id}>
              <span>{reading.label} score</span>
              <strong>{result.score.toUpperCase()}</strong>
              {/* Peak details only when there is a peak ("no data" has none). */}
              {result.peak && result.differencePercent !== null && (
                <span>
                  Peak {result.peak.absorbance} at {result.peak.wavelength} nm (
                  {result.differencePercent.toFixed(1)}% from reference)
                </span>
              )}
            </div>
          ))}
        </div>
        {/* Says on screen that these are dummy values. Built from the settings
            so it stays correct if the numbers change. */}
        <p>
          Demo scoring with dummy values, not confirmed by the lab: peak above{' '}
          {DUMMY_SCORING_SETTINGS.ignoreBelowNm} nm within ±
          {DUMMY_SCORING_SETTINGS.allowedVariancePercent}% of{' '}
          {DUMMY_SCORING_SETTINGS.referencePeakAbsorbance}.
        </p>
      </section>

      <div className="form-actions">
        <button className="secondary-button" onClick={() => setPage('dashboard')}>
          Back to Dashboard
        </button>
        <button className="primary-button" onClick={() => setPage('analysis')}>
          New Analysis
        </button>
      </div>
    </>
  );
}
