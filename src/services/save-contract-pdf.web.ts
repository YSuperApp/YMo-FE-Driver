export async function saveContractPdf(bytes: Uint8Array<ArrayBuffer>, filename: string, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return false;
  const uri = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  try {
    const link = document.createElement('a');
    link.href = uri; link.download = filename;
    document.body.appendChild(link); link.click(); link.remove();
    return true;
  } finally { setTimeout(() => URL.revokeObjectURL(uri), 1000); }
}
