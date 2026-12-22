import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { driverImageSource } from '@/services/driver-profile';
import { saveContractPdf } from '@/services/save-contract-pdf';
import { useDriverAuth } from '@/stores/driver-auth';
import { downloadContractPdf } from '@/utils/contract-pdf';

export function useContractDownload(reference?: string | null) {
  const { session } = useDriverAuth();
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState('');
  const busy = useRef(false);
  const mounted = useRef(true);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; request.current?.abort(); };
  }, []);
  async function download() {
    if (busy.current) return;
    const file = driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', reference);
    if (!file) { setMessage('Chưa có hợp đồng để tải.'); return; }
    const controller = new AbortController(); request.current = controller;
    busy.current = true; setDownloading(true); setMessage('');
    try {
      const bytes = await downloadContractPdf(file, fetch, controller.signal);
      if (!mounted.current || controller.signal.aborted) return;
      const saved = await saveContractPdf(bytes, `hop-dong-tai-xe-${Date.now()}.pdf`, controller.signal);
      if (saved && mounted.current) setMessage(Platform.OS === 'web' ? 'Đã bắt đầu tải hợp đồng PDF.' : 'Đã lưu hợp đồng PDF vào thư mục bạn chọn.');
    } catch (cause) {
      if (mounted.current && !controller.signal.aborted) setMessage(cause instanceof Error ? cause.message : 'Không thể tải hợp đồng. Vui lòng thử lại.');
    } finally {
      busy.current = false; request.current = null;
      if (mounted.current) setDownloading(false);
    }
  }
  return { downloading, download, message, dismiss: () => setMessage('') };
}
