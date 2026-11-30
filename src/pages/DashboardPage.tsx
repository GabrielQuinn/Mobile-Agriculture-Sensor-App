// Dashboard: the first screen. Latest result card, quick links, the absorbance
// chart for the lab samples, the trend panel and the recent analyses table.

import ResultFace from '../components/ResultFace';
import type { LatestResult } from '../models/latestResult';
import SpectrumChart from '../Visualization/spectrumChart';
import type { SpectrumReading } from '../types/spectrum';
import type { Page, View } from './navigation';
import { describeResult, PROVISIONAL_NOTE } from './resultWording';

interface Props {
  view: View; // which lab sample(s) the chart shows
  setView: (view: View) => void;
  readings: SpectrumReading[]; // what the chart draws
  sampleReadings: SpectrumReading[]; // the two lab samples, for the records table
  wavelengthRange: string; // e.g. "230–900 nm"
  setPage: (page: Page) => void; // switch to another screen
  showSamples: (sampleId: View) => void; // open the results screen with lab samples
  latest: LatestResult | null; // the last analysis, shown in the Latest Result card
}

export default function DashboardPage({
  view,
  setView,
  readings,
  sampleReadings,
  wavelengthRange,
  setPage,
  showSamples,
  latest,
}: Props) {
  const latestWording = latest ? describeResult(latest.result) : null; // its face's words

  return (
    <div className="dashboard">
      <section className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">FIELD INTELLIGENCE</p>
          <h1>Soil overview</h1>
          <p>Your latest soil results and field insights.</p>
        </div>

        <button className="dashboard-new-button" onClick={() => setPage('analysis')}>
          + New analysis
        </button>
      </section>

      <section className="latest-result-card">
        <div className="latest-result-top">
          <div>
            <span className="card-eyebrow">LATEST RESULT</span>
            <h2>Your latest soil reading</h2>
          </div>
          {!latest && <span className="demo-label">NO ANALYSIS YET</span>}
        </div>

        {latest && latestWording ? (
          // The last file the user analysed: the same face and words as its result page.
          <>
            <div className="result-content">
              <ResultFace score={latest.result.score} />
              <div className={`result-message result-${latest.result.score.replace(' ', '-')}`}>
                <span className="pass-label">{latestWording.label}</span>
                <h2>{latestWording.headline}</h2>
                <p>
                  {latestWording.detail} {PROVISIONAL_NOTE}
                </p>
              </div>
            </div>

            <div className="result-footer">
              <span>{latest.fileName}</span>
              <button className="result-link" onClick={() => setPage('summary')}>
                View result →
              </button>
            </div>
          </>
        ) : (
          // Nothing analysed yet: point the user at the upload.
          <>
            <div className="result-content">
              <div className="smiley-circle">…</div>
              <div className="result-message">
                <h2>No result yet</h2>
                <p>
                  Upload a sensor CSV to get your first soil result. Meanwhile, the lab's sample
                  spectrum is ready to explore below.
                </p>
              </div>
            </div>

            <div className="result-footer">
              <span>Sample laboratory readings · Demonstration</span>
              <button className="result-link" onClick={() => setPage('analysis')}>
                Start an analysis →
              </button>
            </div>
          </>
        )}
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <p className="dashboard-eyebrow">QUICK ANALYSIS</p>
            <h2>Test your soil</h2>
          </div>
        </div>

        <div className="quick-analysis-grid">
          <button
            className="quick-analysis-card csv-quick-card"
            onClick={() => setPage('analysis')}
          >
            <div className="quick-icon csv-quick-icon">
              <span>▤</span>
            </div>
            <div>
              <h3>Upload sensor CSV</h3>
              <p>Wavelength and absorbance readings</p>
            </div>
            <span className="quick-arrow">→</span>
          </button>

          <button
            className="quick-analysis-card photo-quick-card"
            onClick={() => setPage('analysis')}
          >
            <div className="quick-icon photo-quick-icon">
              <span>▧</span>
            </div>
            <div>
              <h3>Scan a test strip</h3>
              <p>Upload a clear strip photo</p>
            </div>
            <span className="quick-arrow">→</span>
          </button>
        </div>
      </section>

      <section className="dashboard-panel spectrum-panel">
        <div className="panel-heading">
          <div>
            <p className="dashboard-eyebrow">LAST DATA INPUT</p>
            <h2>Absorbance spectrum</h2>
            <p>Compare your sample readings across wavelengths.</p>
          </div>
          <span className="demo-label">DEMO DATA</span>
        </div>

        <div className="spectrum-controls">
          <div className="spectrum-legend">
            <span>
              <i className="legend-dot sample-dot"></i>
              Laboratory sample
            </span>
            <span>
              <i className="legend-dot baseline-dot"></i>
              Second sample
            </span>
          </div>

          <select
            className="graph-select"
            value={view}
            onChange={(e) => setView(e.target.value as View)}
          >
            <option value="both">Compare Samples</option>
            <option value="sample1">Sample 1 Only</option>
            <option value="sample2">Sample 2 Only</option>
          </select>
        </div>
        <div className="dashboard-chart">
          <SpectrumChart readings={readings} height={320} />
        </div>

        <div className="chart-caption">
          Absorbance by wavelength for the available laboratory samples. Off-scale readings are
          displayed as gaps.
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
            <strong>Lab samples</strong>
          </div>
        </div>

        <button className="panel-link" onClick={() => showSamples(view)}>
          Open detailed spectrum analysis →
        </button>
      </section>

      <section className="dashboard-panel trend-panel">
        <div className="panel-heading">
          <div>
            <p className="dashboard-eyebrow">SOIL TREND INSIGHTS</p>
            <h2>Trends over time</h2>
            <p>Comparisons of your saved readings over 1–3 weeks will appear here.</p>
          </div>
          <span className="demo-label">ILLUSTRATIVE</span>
        </div>

        <div className="trend-chart-area">
          <div className="trend-chart">
            <svg
              viewBox="0 0 600 190"
              preserveAspectRatio="none"
              role="img"
              aria-label="Example trend chart (illustration only)"
            >
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#70b879" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#70b879" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              <path
                d="M0 145 C65 135 85 120 145 126 S220 100 290 108 S370 75 435 83 S525 48 600 36 L600 190 L0 190 Z"
                fill="url(#trendFill)"
              />

              <path
                d="M0 145 C65 135 85 120 145 126 S220 100 290 108 S370 75 435 83 S525 48 600 36"
                fill="none"
                stroke="#4c9c5d"
                strokeWidth="4"
                strokeLinecap="round"
              />

              {[0, 145, 290, 435, 600].map((x, index) => (
                <circle
                  key={index}
                  cx={x}
                  cy={[145, 126, 108, 83, 36][index]}
                  r="5"
                  fill="#ffffff"
                  stroke="#4c9c5d"
                  strokeWidth="3"
                />
              ))}
            </svg>

            <div className="trend-x-labels">
              <span>May 1</span>
              <span>May 8</span>
              <span>May 15</span>
              <span>May 22</span>
              <span>Today</span>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-panel records-panel">
        <div className="panel-heading">
          <div>
            <p className="dashboard-eyebrow">YOUR RECORDS</p>
            <h2>Recent analyses</h2>
            <p>Open a reading to see its full result.</p>
          </div>

          <button className="panel-link" onClick={() => setPage('history')}>
            View history →
          </button>
        </div>

        <div className="records-table">
          <div className="records-table-header">
            <span>Sample</span>
            <span>Type</span>
            <span>Location</span>
            <span>Result</span>
            <span></span>
          </div>

          {sampleReadings.map((reading) => (
            <div className="records-table-row" key={reading.id}>
              <strong>{reading.label}</strong>
              <span className="record-type">CSV</span>
              <span>—</span>
              <span className="record-demo-status">Demo</span>
              <button
                className="record-view-button"
                onClick={() => showSamples(reading.id as View)}
              >
                View →
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
