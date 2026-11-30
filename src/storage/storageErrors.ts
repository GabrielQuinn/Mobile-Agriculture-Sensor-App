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

  // Dexie often wraps the browser's real error: "the save was aborted" with the
  // reason inside (error.inner), or "some rows failed" with a list (error.failures).
  // So we look at the error itself AND at what it wraps.
  const wrapped = wrappedErrors(error);

  // The device has no room left for more data.
  if ([error, ...wrapped].some(isQuotaError)) {
    return new StorageError(
      'The device is out of storage space. Delete old readings or export a backup.',
    );
  }

  // The browser won't let the app use IndexedDB at all
  // (for example some private/incognito windows).
  if ([error, ...wrapped].some(isBlockedStorageError)) {
    return new StorageError(
      'This browser is blocking storage (for example in a private window), so readings cannot be saved.',
    );
  }

  // The database was closed or changed underneath us, usually because a newer
  // version of the app is open in another tab. Reloading picks up the new version.
  if (error instanceof Dexie.DatabaseClosedError || error instanceof Dexie.VersionError) {
    return new StorageError('The app was updated in another tab. Reload the page and try again.');
  }

  return new StorageError('The reading could not be saved or loaded.');
}

// The errors Dexie keeps inside another error, if any.
function wrappedErrors(error: unknown): unknown[] {
  if (error instanceof Dexie.BulkError) return error.failures; // one per failed row
  if (error instanceof Dexie.DexieError && error.inner) return [error.inner];
  return [];
}

// True when the browser refuses to open IndexedDB at all.
function isBlockedStorageError(error: unknown): boolean {
  return error instanceof Dexie.MissingAPIError || error instanceof Dexie.OpenFailedError;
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
