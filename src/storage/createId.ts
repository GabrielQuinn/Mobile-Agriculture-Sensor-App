// Makes a random id for a saved reading, e.g. "3f2c9a1e-8b7d-4c6a-9e1f-0a2b3c4d5e6f".
//
// Saved readings stay in the browser between visits, so ids must never repeat.
// (A simple counter like "file-1" starts again at 1 after every reload.)
//
// crypto.randomUUID() is the easy way, but browsers only allow it on HTTPS or
// localhost. When testing on a phone over the local network (plain HTTP) it is
// missing, so we build the same kind of id from crypto.getRandomValues(), which
// works everywhere.

export function createId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // 16 random bytes (numbers from 0 to 255).
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  // Mark it as a "version 4" (random) id, the same format randomUUID makes.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  // Each byte -> two hex characters, then add the dashes: 8-4-4-4-12.
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
