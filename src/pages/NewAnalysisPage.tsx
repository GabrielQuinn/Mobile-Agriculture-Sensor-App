// New Analysis: pick a sensor CSV (read straight away) and, optionally,
// a paper-strip photo. The files themselves are kept in App.tsx, because the
// results screen needs them too.

import type { ChangeEvent } from 'react';
import type { SpectrumReading } from '../types/spectrum';

interface Props {
  csvFile: File | null; // the CSV the user picked
  imageFile: File | null; // the strip photo the user picked
  uploadedReading: SpectrumReading | null; // the CSV after parsing, if it worked
  uploadError: string | null; // why the CSV could not be used
  chooseCsvFile: (event: ChangeEvent<HTMLInputElement>) => void;
  setImageFile: (file: File | null) => void;
  clearFiles: () => void; // "Clear Files"
  showUploadedResults: () => void; // "Continue": open the results for the uploaded CSV
}

export default function NewAnalysisPage({
  csvFile,
  imageFile,
  uploadedReading,
  uploadError,
  chooseCsvFile,
  setImageFile,
  clearFiles,
  showUploadedResults,
}: Props) {
  return (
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

            <span className="image-instruction">Place your paper strip in good lighting</span>
          </label>

          <label htmlFor="image-upload" className="upload-button image-button">
            Choose image
          </label>

          {imageFile && <p className="file-selected">✓ {imageFile.name}</p>}
        </div>
      </section>

      <div className="form-actions">
        <button className="secondary-button" onClick={clearFiles}>
          Clear Files
        </button>

        <button
          className="primary-button"
          disabled={!uploadedReading} // the strip photo is optional until image analysis exists
          onClick={showUploadedResults}
        >
          Continue →
        </button>
      </div>

      <p className="prototype-note">
        Sensor CSV files are read and graphed now. Paper-strip image analysis and the soil result
        will be connected once the lab provides its reference values.
      </p>
    </>
  );
}
