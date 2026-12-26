import QRCode from 'qrcode';

export function paymentQrDataUri(payload: string): string {
  // The SVG below contains only ASCII. Encode locally without a browser btoa/Node Buffer dependency.
  const svg = paymentQrSvg(payload);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let encoded = '';
  for (let i = 0; i < svg.length; i += 3) {
    const a = svg.charCodeAt(i), b = svg.charCodeAt(i + 1) || 0, c = svg.charCodeAt(i + 2) || 0;
    encoded += alphabet[a >> 2] + alphabet[((a & 3) << 4) | (b >> 4)]
      + (i + 1 < svg.length ? alphabet[((b & 15) << 2) | (c >> 6)] : '=')
      + (i + 2 < svg.length ? alphabet[c & 63] : '=');
  }
  return `data:image/svg+xml;base64,${encoded}`;
}

export function paymentQrSvg(payload: string): string {
  if (typeof payload !== 'string' || payload.length > 2048 || !/^000201[^\u0000-\u001f\u007f]*6304[0-9a-f]{4}$/i.test(payload)) {
    throw new Error('Mã QR thanh toán không hợp lệ.');
  }
  const {modules} = QRCode.create(payload, {errorCorrectionLevel: 'M'});
  const size = modules.size + 8;
  let path = '';
  for (let row = 0; row < modules.size; row++) for (let col = 0; col < modules.size; col++) {
    if (modules.get(row, col)) path += `M${col + 4},${row + 4}h1v1h-1z`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="white"/><path d="${path}" fill="black"/></svg>`;
}
