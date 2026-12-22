import { File, Paths } from 'expo-file-system';

const preference = () => new File(Paths.document, 'ymo-language.json');
let pendingWrite = Promise.resolve();

export async function readLanguagePreference(): Promise<string | null> {
  try { const file = preference(); return file.exists && (file.size ?? 0) < 128 ? await file.text() : null; }
  catch { return null; }
}

export function writeLanguagePreference(value: string): Promise<void> {
  pendingWrite = pendingWrite.catch(() => {}).then(async () => {
    const file = preference(); file.create({ overwrite: true }); await file.write(value);
  });
  return pendingWrite;
}
