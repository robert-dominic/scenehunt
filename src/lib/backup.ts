import { parseLibrary } from './library';
import type { Library } from '../types/library';
import { isRecord } from './parse';
import { isoDate } from './format';

const FORMAT = 'scenehunt-library';

export function downloadLibrary(library: Library) {
  const body = JSON.stringify({ format: FORMAT, version: 1, exportedAt: new Date().toISOString(), library }, null, 2);
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `scenehunt-library-${isoDate()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Returns null when the file is not a SceneHunt export. */
export async function readBackup(file: File): Promise<Library | null> {
  try {
    const data: unknown = JSON.parse(await file.text());
    return isRecord(data) && data.format === FORMAT ? parseLibrary(data.library) : null;
  } catch {
    return null;
  }
}
