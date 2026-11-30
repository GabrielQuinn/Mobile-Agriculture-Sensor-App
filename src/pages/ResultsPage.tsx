// Analysis Results: the large absorbance chart, for the uploaded file or the lab samples.

import SpectrumChart from '../Visualization/spectrumChart';
import type { SpectrumReading } from '../types/spectrum';
import type { Page } from './navigation';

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
          <SpectrumChart readings={readings} height={380} />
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
