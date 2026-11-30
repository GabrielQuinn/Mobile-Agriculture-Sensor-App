import { useState, type ChangeEvent } from 'react';
import SpectrumChart from './Visualization/spectrumChart';
import { loadSampleData } from './Visualization/sampleData';
import { describeUploadError, readAndParseFile } from './services/readSensorFile';
import type { SpectrumReading } from './types/spectrum';
import logo from './assets/logo.png';

// The two example files from the lab, parsed once when the app starts.
const sampleReadings = loadSampleData();

type Page = 'dashboard' | 'analysis' | 'results' | 'history';
type View = 'sample1' | 'sample2' | 'both';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [view, setView] = useState<View>('both');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadedReading, setUploadedReading] = useState<SpectrumReading | null>(null); // the parsed CSV
  const [uploadError, setUploadError] = useState<string | null>(null); // why the CSV could not be used
  const [showUploadedReading, setShowUploadedReading] = useState(false); // results: upload or samples?

  const sampleView = view === 'both' ? sampleReadings : sampleReadings.filter((r) => r.id === view);

  // The results screen shows the uploaded file after "Continue",
  // and the lab samples when opened from the dashboard or history.
  const readings = showUploadedReading && uploadedReading ? [uploadedReading] : sampleView;

  // Runs when the user picks a CSV: read and parse it straight away, so any
  // problem with the file is shown before they press Continue.
  async function chooseCsvFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = ''; // so the same file can be picked again
    setCsvFile(file);
    setUploadedReading(null);
    setUploadError(null);
    if (!file) return;

    try {
      setUploadedReading(await readAndParseFile(file));
    } catch (error) {
      setUploadError(describeUploadError(file, error));
    }
  }

  // Opens the results screen with the lab samples (from the dashboard or history).
  function showSamples(sampleId: View) {
    setView(sampleId);
    setShowUploadedReading(false);
    setPage('results');
  }

  // Lowest and highest wavelength shown, e.g. "230–900 nm".
  const allWavelengths = readings.flatMap((reading) => reading.wavelengths);
  const wavelengthRange = `${Math.min(...allWavelengths)}–${Math.max(...allWavelengths)} nm`;

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <img src={logo} alt="So Sweet logo" className="brand-logo" />
          <div>
            <h2>So Sweet</h2>
            <span>Soil Health Insights</span>
          </div>
        </div>

        <nav className="navigation">
          <p className="nav-heading">MENU</p>

          <button
            className={page === 'dashboard' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('dashboard')}
          >
            <span>⌂</span> Dashboard
          </button>

          <button
            className={page === 'analysis' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('analysis')}
          >
            <span>＋</span> New Analysis
          </button>

          <button
            className={page === 'history' ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage('history')}
          >
            <span>◷</span> History
          </button>

          <p className="nav-heading support-heading">SUPPORT</p>

          <button className="nav-item" onClick={() => alert('Help and support coming soon.')}>
            <span>?</span> Help & Support
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">U</div>
          <div>
            <strong>Research User</strong>
            <span>Soil Research</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">So Sweet / </span>
            <strong>
              {page === 'dashboard' && 'Dashboard'}
              {page === 'analysis' && 'New Analysis'}
              {page === 'results' && 'Analysis Results'}
              {page === 'history' && 'History'}
            </strong>
          </div>

          <div className="topbar-status">
            <span className="status-dot"></span>
            Local Workspace
          </div>
        </header>

        <div className="page-content">
          {/* DASHBOARD */}
          {page === 'dashboard' && (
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
                  <span className="demo-label">DEMO DATA</span>
                </div>

                <div className="result-content">
                  <div className="smiley-circle">☺</div>

                  <div className="result-message">
                    <span className="pass-label">PASS</span>
                    <h2>Meets requirement</h2>
                    <p>
                      Your last reading matches the lab baseline. The absorbance spectrum is ready
                      to explore.
                    </p>
                  </div>
                </div>

                <div className="result-footer">
                  <span>Sample laboratory readings · Demonstration</span>
                  <button className="result-link" onClick={() => showSamples(view)}>
                    View detailed analysis →
                  </button>
                </div>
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
                  Absorbance by wavelength for the available laboratory samples. Off-scale readings
                  are displayed as gaps.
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
                    <h2>Improving over time</h2>
                    <p>Example soil health trend visualization.</p>
                  </div>
                  <span className="demo-label">ILLUSTRATIVE</span>
                </div>

                <div className="trend-chart-area">
                  <div className="trend-y-labels">
                    <span>100</span>
                    <span>75</span>
                    <span>50</span>
                    <span>25</span>
                    <span>0</span>
                  </div>

                  <div className="trend-chart">
                    <svg
                      viewBox="0 0 600 190"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Illustrative upward soil health trend"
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

                <div className="trend-summary">
                  <div>
                    <span>Period change</span>
                    <strong className="trend-positive">+9 pts</strong>
                  </div>
                  <div>
                    <span>Average score</span>
                    <strong>76 / 100</strong>
                  </div>
                  <div>
                    <span>Pattern</span>
                    <strong>Illustrative trend</strong>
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

                  {sampleReadings.map((reading, index) => (
                    <div className="records-table-row" key={reading.id}>
                      <strong>{reading.label}</strong>
                      <span className="record-type">CSV</span>
                      <span>{index === 0 ? 'North field' : 'South field'}</span>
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
          )}

          {/* NEW ANALYSIS - ONLY ONE VERSION */}
          {page === 'analysis' && (
            <>
              <section className="page-intro">
                <p className="eyebrow">NEW PROJECT</p>
                <h1>Start a New Analysis</h1>
                <p>Upload your sensor readings and paper-strip image to prepare a soil analysis.</p>
              </section>

              <section className="upload-grid">
                {/* SENSOR CSV CARD */}
                <div className="upload-card">
                  <div className="upload-card-heading">
                    <span className="upload-number">01</span>
                    <div className="upload-icon csv-icon">▤</div>
                  </div>

                  <h2>Sensor Data</h2>
                  <p>Upload your CSV file containing wavelength and absorbance readings.</p>

                  <input
                    id="csv-upload"
                    className="hidden-file-input"
                    type="file"
                    accept=".csv"
                    onChange={chooseCsvFile}
                  />

                  <label htmlFor="csv-upload" className="upload-dropzone csv-dropzone">
                    <span className="upload-symbol">↑</span>
                    <strong>Drop your CSV here</strong>
                    <span>or click to browse · CSV files</span>
                  </label>

                  <label htmlFor="csv-upload" className="upload-button csv-button">
                    Choose CSV file
                  </label>

                  {csvFile && uploadedReading && <p className="file-selected">✓ {csvFile.name}</p>}
                  {/* role="alert" makes screen readers announce the problem. */}
                  {uploadError && (
                    <p className="upload-error" role="alert">
                      {uploadError}
                    </p>
                  )}
                </div>

                {/* PAPER STRIP IMAGE CARD */}
                <div className="upload-card">
                  <div className="upload-card-heading">
                    <span className="upload-number">02</span>
                    <div className="upload-icon image-icon">▧</div>
                  </div>

                  <h2>Paper Strip Image</h2>
                  <p>Upload a photograph of your soil testing paper strip.</p>

                  <input
                    id="image-upload"
                    className="hidden-file-input"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  />

                  <label htmlFor="image-upload" className="upload-dropzone image-dropzone">
                    <strong>Paper test strip preview</strong>

                    <div className="test-strip">
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>

                    <span className="image-instruction">
                      Place your paper strip in good lighting
                    </span>
                  </label>

                  <label htmlFor="image-upload" className="upload-button image-button">
                    Choose image
                  </label>

                  {imageFile && <p className="file-selected">✓ {imageFile.name}</p>}
                </div>
              </section>

              <div className="form-actions">
                <button
                  className="secondary-button"
                  onClick={() => {
                    setCsvFile(null);
                    setImageFile(null);
                    setUploadedReading(null);
                    setUploadError(null);
                  }}
                >
                  Clear Files
                </button>

                <button
                  className="primary-button"
                  disabled={!uploadedReading} // the strip photo is optional until image analysis exists
                  onClick={() => {
                    setShowUploadedReading(true);
                    setPage('results');
                  }}
                >
                  Continue →
                </button>
              </div>

              <p className="prototype-note">
                Sensor CSV files are read and graphed now. Paper-strip image analysis and the soil
                result will be connected once the lab provides its reference values.
              </p>
            </>
          )}

          {/* ANALYSIS RESULTS */}
          {page === 'results' && (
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
                  <span className="demo-label">
                    {showUploadedReading ? 'YOUR FILE' : 'DEMO DATA'}
                  </span>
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
          )}

          {/* HISTORY */}
          {page === 'history' && (
            <>
              <section className="page-intro">
                <p className="eyebrow">YOUR WORKSPACE</p>
                <h1>Analysis History</h1>
                <p>Browse the available sample readings.</p>
              </section>

              <section className="history-card">
                <div className="history-header">
                  <h2>Previous Samples</h2>
                  <span>{sampleReadings.length} samples</span>
                </div>

                {sampleReadings.map((reading) => (
                  <div className="recent-row" key={reading.id}>
                    <div className="sample-icon">⌁</div>
                    <div className="recent-info">
                      <strong>{reading.label}</strong>
                      <span>Wavelengths: 230–900 nm</span>
                    </div>
                    <span className="sample-tag">Lab sample</span>
                    <button
                      className="small-button"
                      onClick={() => showSamples(reading.id as View)}
                    >
                      View
                    </button>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
