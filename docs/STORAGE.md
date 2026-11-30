# Storage (version 1): saved readings

Owner: Griffin (Backend Developer 2). Status: version 1 built; open for team review.

## Why

The client wants readings kept in the user's own browser, so users can
reopen them and compare them over time. Nothing goes to a server.

- **FR-08:** show at least 7 days of previous readings.
- **FR-09:** compare readings over 7–21 days. The storage side of this
  is listing readings by date range.
- **FR-10:** export. The storage side of this is a JSON backup file.

## What version 1 stores

Version 1 stores what the app can produce today: the parsed reading and
the details about the sample.

It does **not** store results such as the peak, the derived value or the
verdict. Those depend on Gabe's processing and the lab's thresholds,
which don't exist yet. They will be added later as database version 2,
together with Gabe.

### Approaches considered

- **A. Saved readings only (chosen).** Stores only things that exist
  today, so nothing has to be guessed or redone.
- **B. The full schema from the design document,** with stand-in types
  for results. Not chosen: the team would build on types we invented,
  and those would have to change once processing is defined.

## The saved record

```ts
// src/models/savedSample.ts
interface SavedSample {
  id: string; // never repeats, even after a reload
  label: string; // sample name shown to the user, e.g. "Sample 1"
  fileName: string; // original file name, e.g. "field-3.csv"
  source: 'csv'; // only technical files for now; 'image' comes with paper strips
  capturedAt: string; // ISO date the user gives for the sample (defaults to now)
  savedAt: string; // ISO date the record was saved
  notes?: string;
  reading: SpectrumReading; // the parsed data; reading.id === id
}
```

- **Wavelengths and absorbance are stored exactly as parsed.** `null`
  still means OVRFLW and is never turned into 0.
- **The original file is not stored.** The user keeps their own files,
  and this saves space. The design document lists `rawFile` as optional.

## Database

- **Engine:** IndexedDB, used through Dexie. The database is called
  `excalisys-sensor-app`, and `DB_VERSION = 1`.
- **One store, `samples`,** indexed on `id, capturedAt, label`.
- **Not created yet:** the `results` and `settings` stores from the
  design document. They come later, with the version 2 upgrade.

## How the rest of the app uses it

Everything goes through `src/storage/sampleRepository.ts`. Nothing else
imports Dexie, and ESLint reports an error if a file outside `src/storage`
tries to.

| Function                        | What it does                                                         |
| ------------------------------- | -------------------------------------------------------------------- |
| `saveSample(input)`             | Saves a new reading and returns the saved record with its new id.    |
| `getSample(id)`                 | Returns one record, or `undefined`.                                  |
| `listSamples({ from?, to? })`   | Returns records with `capturedAt` in the range, newest first.        |
| `deleteSample(id)`              | Removes one record.                                                  |
| `exportHistory({ from?, to? })` | Returns the backup file's text (JSON).                               |
| `importHistory(jsonText, mode)` | `mode` is `'merge'` or `'replace'`. Returns `{ imported, skipped }`. |
| `endOfDay(date)`                | The last moment of that day. Use it for `to` (see below).            |

- **Date ranges include both ends, and each end is an exact moment.**
  `new Date(2026, 10, 20)` is midnight at the start of 20 Nov. To include
  the whole last day, pass `to: endOfDay(date)`. A start date after the
  end date, or a date box left empty, gives a `StorageError`.
- **The UI only gets ready-to-show errors.** Problems such as storage
  being blocked (some private or locked-down browser windows), the disk
  being full, the app being updated in another tab, or a bad backup file
  are thrown as a `StorageError` or `HistoryImportError`. Their messages
  are written for the user. Both classes can be imported from
  `sampleRepository.ts`.
- **Ids** come from `crypto.randomUUID()` when it exists. Otherwise
  they're built from `crypto.getRandomValues`, which also works on a
  phone over local Wi-Fi.

## Backup file (JSON)

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-11-29T15:00:00.000Z",
  "samples": [{ "id": "...", "label": "Sample 1", "reading": { "...": "..." } }]
}
```

- **Import checks the file first.** It checks `schemaVersion` and the
  shape of every sample before changing anything, so a bad file leaves
  history untouched.
- **Only known fields are kept.** Anything extra in the file is dropped,
  and dates are rewritten in the app's own format.
- **Merge** skips samples whose id is already saved. **Replace** clears
  history first.
- **CSV summary export** is not part of version 1.

## Not in version 1

- **Results, settings and photos:** these come with version 2.
- **Automatic deletion of old readings:** SD-01 is still open with the
  client, so nothing is ever deleted automatically.
- **Screens:** the history page and the export button belong to the
  frontend developers, who call the functions above.

## Tests

The tests use real Dexie on top of `fake-indexeddb`, which is already
loaded in `src/test/setup.ts`. They cover:

- saving and reading back a record, including OVRFLW nulls
- date-range filtering and newest-first order
- delete
- export and then import, in both merge and replace modes
- rejecting malformed or newer-version backup files
- storage failures turning into a `StorageError`
