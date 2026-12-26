import {useMemo, useState} from 'react';

import {Image, Text} from '@/components/localized';
import {paymentQrDataUri} from '@/utils/payment-qr';

export function PaymentQr({payload, size}: {payload: string; size: number}) {
  const [failedPayload, setFailedPayload] = useState<string | null>(null);
  const source = useMemo(() => {
    try {return {uri: paymentQrDataUri(payload)};}
    catch {return null;}
  }, [payload]);
  if (!source || failedPayload === payload) return <Text accessibilityRole="alert">Không thể hiển thị mã QR. Vui lòng tải lại giao dịch.</Text>;
  return <Image source={source} contentFit="contain" cachePolicy="none" transition={0}
    accessibilityLabel="Mã QR thanh toán nạp tiền" accessible onError={() => setFailedPayload(payload)}
    style={{width: size, height: size, backgroundColor: '#FFFFFF'}}/>;
}
