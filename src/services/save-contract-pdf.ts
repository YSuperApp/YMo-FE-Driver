import { Directory, type File } from 'expo-file-system';

export async function saveContractPdf(bytes: Uint8Array<ArrayBuffer>, filename: string, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return false;
  let directory: Directory;
  try { directory = await Directory.pickDirectoryAsync(); }
  catch (cause) {
    const code = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';
    if (/CANCEL(?:L)?ED/i.test(code)) return false;
    throw new Error('Không thể mở nơi lưu tệp. Vui lòng thử lại.');
  }
  if (signal?.aborted) return false;
  let file: File | undefined;
  try {
    file = directory.createFile(filename, 'application/pdf');
    await file.write(bytes);
    if (signal?.aborted) { file.delete(); return false; }
    return true;
  } catch {
    try { if (file?.exists) file.delete(); } catch { /* Best effort cleanup of this newly created file only. */ }
    throw new Error('Không thể lưu PDF vào thư mục đã chọn. Vui lòng chọn lại nơi lưu.');
  }
}
