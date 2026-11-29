// The errors the storage code throws. Their messages are written for the user,
// so the page can show them on screen as-is (like ParseDataError for files).

import Dexie from 'dexie';

// Saving or loading history failed (storage blocked, disk full, bad date, ...).
export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageError';
  }
}

// A backup file could not be imported (wrong file, damaged, or too new).
export class HistoryImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HistoryImportError';
  }
}

// Turns any error from Dexie/IndexedDB into a StorageError with a helpful message.
// Use it in a catch block: `catch (error) { throw toStorageError(error); }`
export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error; // already has a good message

  // The device has no room left for more data. Browsers often report this as
  // "the save was aborted" with the real reason inside (error.inner), so check both.
  const inner = error instanceof Dexie.DexieError ? error.inner : undefined;
  if (isQuotaError(error) || isQuotaError(inner)) {
    return new StorageError(
      'The device is out of storage space. Delete old readings or export a backup.',
    );
  }

  // The browser won't let the app use IndexedDB at all
  // (for example some private/incognito windows).
  if (
    error instanceof Dexie.MissingAPIError ||
    error instanceof Dexie.OpenFailedError ||
    error instanceof Dexie.DatabaseClosedError
  ) {
    return new StorageError(
      'This browser is blocking storage (for example in a private window), so readings cannot be saved.',
    );
  }

  return new StorageError('The reading could not be saved or loaded.');
}

// True for the "out of space" error, whether it came from Dexie or straight from the browser.
// We check the name rather than using instanceof, because the browser's version
// (a DOMException) is not always an instance of Error.
function isQuotaError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'QuotaExceededError'
  );
}
