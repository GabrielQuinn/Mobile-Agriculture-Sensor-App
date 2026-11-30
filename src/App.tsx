// So Sweet: the whole app. It keeps track of which screen is showing and the
// files the user picked, and passes them to the screens in src/pages.
// Each screen and the sidebar/top bar live in their own file, so people can
// work on different screens without editing the same file.

import { useState, type ChangeEvent } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import NewAnalysisPage from './pages/NewAnalysisPage';
import ResultSummaryPage from './pages/ResultSummaryPage';
import ResultsPage from './pages/ResultsPage';
import type { Page, View } from './pages/navigation';
import { loadSampleData } from './Visualization/sampleData';
import type { LatestResult } from './models/latestResult';
import { describeUploadError, readAndParseFile } from './services/readSensorFile';
import { scoreReading } from './services/scoreReading';
import type { SpectrumReading } from './types/spectrum';

// The two example files from the lab, parsed once when the app starts.
const sampleReadings = loadSampleData();

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [view, setView] = useState<View>('both');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadedReading, setUploadedReading] = useState<SpectrumReading | null>(null); // the parsed CSV
  const [uploadError, setUploadError] = useState<string | null>(null); // why the CSV could not be used
  const [showUploadedReading, setShowUploadedReading] = useState(false); // results: upload or samples?
  const [latest, setLatest] = useState<LatestResult | null>(null); // the last analysis and its score

  const sampleView = view === 'both' ? sampleReadings : sampleReadings.filter((r) => r.id === view);

  // The results screen shows the last analysed file after "View detailed analysis",
  // and the lab samples when opened from the dashboard or history.
  const readings = showUploadedReading && latest ? [latest.reading] : sampleView;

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

  // "Clear Files" on the New Analysis screen.
  function clearFiles() {
    setCsvFile(null);
    setImageFile(null);
    setUploadedReading(null);
    setUploadError(null);
  }

  // "Continue" on the New Analysis screen: score the uploaded file and show
  // the simple result (happy / sad face). The dashboard shows it too.
  function showUploadedResults() {
    if (!uploadedReading || !csvFile) return;
    setLatest({
      reading: uploadedReading,
      fileName: csvFile.name,
      result: scoreReading(uploadedReading),
    });
    setPage('summary');
  }

  // "View detailed analysis" on the result page: the chart for that file.
  function showLatestDetails() {
    setShowUploadedReading(true);
    setPage('results');
  }

  // Lowest and highest wavelength shown, e.g. "230–900 nm".
  const allWavelengths = readings.flatMap((reading) => reading.wavelengths);
  const wavelengthRange = `${Math.min(...allWavelengths)}–${Math.max(...allWavelengths)} nm`;

  return (
    <div className="app-layout">
      <Sidebar page={page} setPage={setPage} />

      <main className="main-content">
        <Topbar page={page} />

        <div className="page-content">
          {page === 'dashboard' && (
            <DashboardPage
              view={view}
              setView={setView}
              readings={readings}
              sampleReadings={sampleReadings}
              wavelengthRange={wavelengthRange}
              setPage={setPage}
              showSamples={showSamples}
              latest={latest}
            />
          )}

          {page === 'analysis' && (
            <NewAnalysisPage
              csvFile={csvFile}
              imageFile={imageFile}
              uploadedReading={uploadedReading}
              uploadError={uploadError}
              chooseCsvFile={chooseCsvFile}
              setImageFile={setImageFile}
              clearFiles={clearFiles}
              showUploadedResults={showUploadedResults}
            />
          )}

          {page === 'summary' && latest && (
            <ResultSummaryPage
              latest={latest}
              showLatestDetails={showLatestDetails}
              setPage={setPage}
            />
          )}

          {page === 'results' && (
            <ResultsPage
              readings={readings}
              wavelengthRange={wavelengthRange}
              showUploadedReading={showUploadedReading}
              fileName={latest?.fileName ?? null}
              setPage={setPage}
            />
          )}

          {page === 'history' && (
            <HistoryPage sampleReadings={sampleReadings} showSamples={showSamples} />
          )}
        </div>
      </main>
    </div>
  );
}
