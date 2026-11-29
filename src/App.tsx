// Demo page: upload any number of sensor files.
// Each file gets its own graph. Tick "Compare" on 2+ files to see them together.
import { useMemo, useState, type ChangeEvent } from 'react';
import SpectrumChart from './Visualization/spectrumChart';
import { loadSampleData } from './Visualization/sampleData';
import { parseData, ParseDataError } from './services/parseData';
import type { SpectrumReading } from './types/spectrum';

// Unique id per loaded file. (crypto.randomUUID only works on HTTPS or localhost,
// so it breaks when testing on a phone over the local network.)
let lastId = 0;
function newId(): string {
  lastId += 1;
  return `file-${lastId}`;
}

// Reads one chosen file and parses it with Gabriel's parseData.
// The sample column's header becomes the label.
async function readFile(file: File): Promise<SpectrumReading> {
  const text = await file.text(); // whole file as text
  return parseData(text, newId());
}

// Turns a failed file into a message the user can act on.
function describeError(file: File, error: unknown): string {
  if (error instanceof ParseDataError) return `${file.name}: ${error.message}`;
  return `${file.name}: the file could not be read.`;
}

export default function App() {
  const [files, setFiles] = useState<SpectrumReading[]>([]); // all loaded files
  const [compareIds, setCompareIds] = useState<string[]>([]); // ids ticked for comparison
  const [errors, setErrors] = useState<string[]>([]); // files that could not be loaded

  // Runs when the user picks file(s): parse them and add them to the list.
  // Each file is handled on its own, so one bad file doesn't stop the others.
  async function addFiles(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []); // browser file list -> normal array
    e.target.value = ''; // so the same file can be picked again
    const results = await Promise.allSettled(chosen.map(readFile));

    const parsed: SpectrumReading[] = [];
    const failed: string[] = [];
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') parsed.push(result.value);
      else failed.push(describeError(chosen[i], result.reason));
    });

    setFiles((old) => [...old, ...parsed]); // keep old files, add new ones
    setErrors(failed);
  }

  // Adds the two lab sample files, using Gabriel's loadSampleData.
  function addSamples() {
    const samples = loadSampleData().map((r) => ({ ...r, id: newId() }));
    setFiles((old) => [...old, ...samples]);
    setErrors([]);
  }

  // Tick / untick a file's "Compare" box.
  function toggleCompare(id: string) {
    setCompareIds((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  }

  // Remove a file (and untick it).
  function removeFile(id: string) {
    setFiles((old) => old.filter((f) => f.id !== id));
    setCompareIds((old) => old.filter((x) => x !== id));
  }

  // Kept stable between renders so charts only redraw when their data changes.
  const compared = useMemo(
    () => files.filter((f) => compareIds.includes(f.id)),
    [files, compareIds],
  ); // the ticked files
  const singles = useMemo(() => new Map(files.map((f) => [f.id, [f]])), [files]);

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
      <button type="button" onClick={addSamples}>
        Load sample files
      </button>
      {errors.length > 0 && (
        <ul role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {/* Comparison graph: only the ticked files. */}
      <h2>Comparison</h2>
      {compared.length >= 2 ? (
        <SpectrumChart readings={compared} />
      ) : (
        <p>Tick "Compare" on at least 2 files to compare them.</p>
      )}
      {/* One section per file: name, Compare checkbox, Remove button, graph. */}
      {files.map((f, i) => (
        <section key={f.id}>
          <h2>
            File {i + 1}: {f.label}
          </h2>
          <label>
            <input
              type="checkbox"
              checked={compareIds.includes(f.id)}
              onChange={() => toggleCompare(f.id)}
            />{' '}
            Compare
          </label>{' '}
          <button type="button" onClick={() => removeFile(f.id)}>
            Remove
          </button>
          <SpectrumChart readings={singles.get(f.id) ?? [f]} />
        </section>
      ))}
    </main>
  );
}
