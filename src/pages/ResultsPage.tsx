// Analysis Results: the large absorbance chart, for the uploaded file or the lab samples.
// Also shows a good / bad score for each reading (see src/services/scoreReading.ts).
// The scoring uses dummy settings until the lab confirms the real values.

import { useMemo } from 'react';
import SpectrumChart from '../Visualization/spectrumChart';
import type { SpectrumReading } from '../types/spectrum';
import type { Page } from './navigation';
import { scoreReading } from '../services/scoreReading';
import { DUMMY_SCORING_SETTINGS } from '../services/scoringSettings';

interface Props {
  readings: SpectrumReading[]; // what the chart draws
  wavelengthRange: string; // e.g. "230–900 nm"
  showUploadedReading: boolean; // true = the user's file, false = lab samples
  fileName: string | null; // the analysed file's name, if showing it
  setPage: (page: Page) => void; // switch to another screen
}

export default function ResultsPage({
  readings,
  wavelengthRange,
  showUploadedReading,
  fileName,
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
        <p>
          {showUploadedReading
            ? 'The full spectrum and score for your file.'
            : 'Explore the available laboratory sample readings.'}
        </p>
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
            <strong>{showUploadedReading && fileName ? fileName : 'Lab samples'}</strong>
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
              {/* Peak details only when there is a real peak. */}
              {result.peak && result.percent !== null && (
                <span>
                  Peak {result.peak.absorbance} at {result.peak.wavelength} nm (
                  {result.percent.toFixed(1)}%)
                </span>
              )}
              {/* Bad because there's no real peak (sugar absent, like Sample 1). */}
              {result.score === 'bad' && result.peak === null && (
                <span>
                  No peak found above {DUMMY_SCORING_SETTINGS.ignoreBelowNm} nm (
                  {DUMMY_SCORING_SETTINGS.blankPercent}%)
                </span>
              )}
            </div>
          ))}
        </div>
        {/* Says on screen that these are dummy values. Built from the settings
            (scoringSettings.ts) so it stays correct if the numbers change. */}
        <p>
          Demo scoring with dummy values, not confirmed by the lab: peak above{' '}
          {DUMMY_SCORING_SETTINGS.ignoreBelowNm} nm, scaled so{' '}
          {DUMMY_SCORING_SETTINGS.blankAbsorbance} (Sample 1) ={' '}
          {DUMMY_SCORING_SETTINGS.blankPercent}% and{' '}
          {DUMMY_SCORING_SETTINGS.referencePeakAbsorbance} (Sample 2) ={' '}
          {DUMMY_SCORING_SETTINGS.referencePercent}%. Good at{' '}
          {DUMMY_SCORING_SETTINGS.goodThresholdPercent}% or more.
        </p>
      </section>

      <div className="form-actions">
        {/* Back to the happy / sad face for the file this chart shows. */}
        {showUploadedReading && (
          <button className="secondary-button" onClick={() => setPage('summary')}>
            ← Back to result
          </button>
        )}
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
