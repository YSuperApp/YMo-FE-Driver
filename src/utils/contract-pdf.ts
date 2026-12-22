type FileSource = { uri: string; headers?: Record<string, string> };
class ContractPdfError extends Error {}
const maxBytes = 10 * 1024 * 1024;

export async function downloadContractPdf(file: FileSource, fetcher: typeof fetch = fetch, signal?: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) cancel();
  const timer = setTimeout(cancel, 30000);
  try {
    const response = await fetcher(file.uri, { headers: file.headers, signal: controller.signal });
    if (response.status === 401) throw new ContractPdfError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    if (!response.ok) throw new ContractPdfError('Không thể tải hợp đồng. Vui lòng thử lại.');
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (type && type !== 'application/pdf' && type !== 'application/octet-stream') throw new ContractPdfError('Tệp hợp đồng hiện tại không phải PDF.');
    if (Number(response.headers.get('content-length')) > maxBytes) throw new ContractPdfError('Hợp đồng vượt quá dung lượng 10 MB.');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) throw new ContractPdfError('Hợp đồng vượt quá dung lượng 10 MB.');
    if (bytes.length < 5 || ![37, 80, 68, 70, 45].every((value, index) => bytes[index] === value)) throw new ContractPdfError('Tệp hợp đồng không phải PDF hợp lệ.');
    return bytes;
  } catch (cause) {
    if (cause instanceof ContractPdfError) throw cause;
    throw new Error('Không thể kết nối để tải hợp đồng. Vui lòng thử lại.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
}
