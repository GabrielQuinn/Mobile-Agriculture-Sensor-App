// Demo page: upload any number of sensor files.
// Each file gets its own graph. Tick "Compare" on 2+ files to see them together.
import { useState, type ChangeEvent } from 'react';
import SpectrumChart from './components/SpectrumChart';
import { parseData } from './processing/parseData';
import type { SpectrumReading } from './types/spectrum';

// Reads one chosen file and parses it with Gabriel's parseData.
async function readFile(file: File): Promise<SpectrumReading> {
  const text = await file.text();                 // whole file as text
  const firstLine = text.split('\n')[0];          // e.g. "Wavelength (nm),Sample 1"
  const label = firstLine.split(',')[1]?.trim() || file.name; // sample column name
  return parseData(text, crypto.randomUUID(), label); // random unique id per file
}

export default function App() {
  const [files, setFiles] = useState<SpectrumReading[]>([]);     // all loaded files
  const [compareIds, setCompareIds] = useState<string[]>([]);    // ids ticked for comparison

  // Runs when the user picks file(s): parse them and add them to the list.
  async function addFiles(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []); // browser file list -> normal array
    e.target.value = '';                             // so the same file can be picked again
    const parsed = await Promise.all(chosen.map(readFile)); // parse all, wait for all
    setFiles((old) => [...old, ...parsed]);          // keep old files, add new ones
  }

  // Tick / untick a file's "Compare" box.
  function toggleCompare(id: string) {
    setCompareIds((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );
  }

  // Remove a file (and untick it).
  function removeFile(id: string) {
    setFiles((old) => old.filter((f) => f.id !== id));
    setCompareIds((old) => old.filter((x) => x !== id));
  }

  const compared = files.filter((f) => compareIds.includes(f.id)); // the ticked files

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', padding: 16, textAlign: 'left' }}>
      <h1>Sensor file demo</h1>

      <input type="file" accept=".csv,.txt" multiple onChange={addFiles} />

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
          <button onClick={() => removeFile(f.id)}>Remove</button>
          <SpectrumChart readings={[f]} />
        </section>
      ))}
    </main>
  );
}