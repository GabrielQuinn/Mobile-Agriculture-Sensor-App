// Demo page: upload any number of sensor files.
// Each file gets its own graph. Tick "Compare" on 2+ files to see them together.
//
// The page only coordinates things: reading files is done by parseData
// (src/services) and drawing is done by SpectrumChart (src/Visualization).

import { useMemo, useState, type ChangeEvent } from 'react';
import SpectrumChart from './Visualization/spectrumChart';
import { loadSampleData } from './Visualization/sampleData';
import { parseData, ParseDataError } from './services/parseData';
import type { SpectrumReading } from './types/spectrum';

// Gives every loaded file its own id: "file-1", "file-2", ...
// (We don't use crypto.randomUUID because it only works on HTTPS or localhost,
// so it breaks when testing on a phone over the local network.)
let readingCounter = 0;
function createReadingId(): string {
  readingCounter += 1;
  return `file-${readingCounter}`;
}

// Reads one chosen file and parses it with Gabriel's parseData.
// No label is passed, so the sample column's header (e.g. "Sample 1") becomes the label.
async function readAndParseFile(file: File): Promise<SpectrumReading> {
  const fileText = await file.text(); // whole file as text
  return parseData(fileText, createReadingId());
}

// Turns a failed file into a message the user can act on, e.g.
// "data.csv: The file has no "Wavelength (nm)" column."
function describeUploadError(file: File, error: unknown): string {
  if (error instanceof ParseDataError) return `${file.name}: ${error.message}`;
  return `${file.name}: the file could not be read.`;
}

export default function App() {
  const [readings, setReadings] = useState<SpectrumReading[]>([]); // all loaded files
  const [idsToCompare, setIdsToCompare] = useState<string[]>([]); // ids ticked for comparison
  const [uploadErrors, setUploadErrors] = useState<string[]>([]); // files that could not be loaded

  // Runs when the user picks file(s): parse them and add them to the list.
  // Each file is handled on its own, so one bad file doesn't stop the others.
  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const chosenFiles = Array.from(event.target.files ?? []); // browser file list -> normal array
    event.target.value = ''; // so the same file can be picked again

    // allSettled waits for every file and tells us which ones worked and which failed.
    const parseResults = await Promise.allSettled(chosenFiles.map(readAndParseFile));

    const newReadings: SpectrumReading[] = [];
    const errorMessages: string[] = [];
    parseResults.forEach((parseResult, fileIndex) => {
      if (parseResult.status === 'fulfilled') {
        newReadings.push(parseResult.value);
      } else {
        errorMessages.push(describeUploadError(chosenFiles[fileIndex], parseResult.reason));
      }
    });

    setReadings((current) => [...current, ...newReadings]); // keep old files, add new ones
    setUploadErrors(errorMessages);
  }

  // Adds the two lab sample files, using Gabriel's loadSampleData.
  // Each one gets a new id so the samples can be loaded more than once.
  function addSampleFiles() {
    const samples = loadSampleData().map((sample) => ({ ...sample, id: createReadingId() }));
    setReadings((current) => [...current, ...samples]);
    setUploadErrors([]);
  }

  // Tick / untick a file's "Compare" box.
  function toggleCompare(id: string) {
    setIdsToCompare((current) =>
      current.includes(id) ? current.filter((tickedId) => tickedId !== id) : [...current, id],
    );
  }

  // Remove a file (and untick it).
  function removeReading(id: string) {
    setReadings((current) => current.filter((reading) => reading.id !== id));
    setIdsToCompare((current) => current.filter((tickedId) => tickedId !== id));
  }

  // useMemo keeps these lists the same between renders unless their inputs change.
  // That matters because the chart redraws whenever it receives a new list.

  // The ticked files, for the comparison chart.
  const comparedReadings = useMemo(
    () => readings.filter((reading) => idsToCompare.includes(reading.id)),
    [readings, idsToCompare],
  );

  // Each file's own chart gets a one-item list: id -> [reading].
  const singleReadingLists = useMemo(
    () => new Map(readings.map((reading) => [reading.id, [reading]])),
    [readings],
  );

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: 16, textAlign: 'left' }}>
      <h1>Sensor file demo</h1>
      <input
        type="file"
        accept=".csv,.txt"
        multiple
        onChange={addFiles}
        aria-label="Upload sensor CSV files"
      />{' '}
      <button type="button" onClick={addSampleFiles}>
        Load sample files
      </button>
      {/* One message per file that could not be loaded. role="alert" makes screen readers announce it. */}
      {uploadErrors.length > 0 && (
        <ul role="alert">
          {uploadErrors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {/* Comparison graph: only the ticked files. */}
      <h2>Comparison</h2>
      {comparedReadings.length >= 2 ? (
        <SpectrumChart readings={comparedReadings} />
      ) : (
        <p>Tick "Compare" on at least 2 files to compare them.</p>
      )}
      {/* One section per file: name, Compare checkbox, Remove button, graph. */}
      {readings.map((reading, index) => (
        <section key={reading.id}>
          <h2>
            File {index + 1}: {reading.label}
          </h2>
          <label>
            <input
              type="checkbox"
              checked={idsToCompare.includes(reading.id)}
              onChange={() => toggleCompare(reading.id)}
            />{' '}
            Compare
          </label>{' '}
          <button type="button" onClick={() => removeReading(reading.id)}>
            Remove
          </button>
          <SpectrumChart readings={singleReadingLists.get(reading.id) ?? [reading]} />
        </section>
      ))}
    </main>
  );
}
